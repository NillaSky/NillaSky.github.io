-- 가계부 DB 구조 (Supabase SQL Editor에서 실행)
-- 접근: members 표에 이메일이 있는 로그인 사용자만 읽고 쓸 수 있음.
-- members 행(이메일·이름)은 공개 저장소에 올리지 않도록 이 파일에 쓰지 않고 대시보드에서 직접 넣는다.

-- 가계부를 같이 쓰는 사람
create table if not exists public.members (
  email text primary key,
  name  text not null
);
alter table public.members enable row level security;

-- 로그인한 사람이 members에 있는지 (RLS 정책에서 사용)
create or replace function public.is_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.members m
    where lower(m.email) = lower(auth.jwt() ->> 'email')
  );
$$;
revoke execute on function public.is_member() from public, anon;
grant execute on function public.is_member() to authenticated;

drop policy if exists "members: 멤버만 조회" on public.members;
create policy "members: 멤버만 조회" on public.members
  for select to authenticated
  using ((select public.is_member()));

-- 수입·지출 내역 (금액은 원 단위 정수)
create table if not exists public.entries (
  id         bigint generated always as identity primary key,
  day        date not null default current_date,
  kind       text not null check (kind in ('expense', 'income')),
  amount     integer not null check (amount > 0),
  category   text not null,
  memo       text not null default '',
  payer      text not null default '',
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists entries_day_idx on public.entries (day desc);
alter table public.entries enable row level security;

drop policy if exists "entries: 멤버만 조회" on public.entries;
create policy "entries: 멤버만 조회" on public.entries
  for select to authenticated using ((select public.is_member()));
drop policy if exists "entries: 멤버만 추가" on public.entries;
create policy "entries: 멤버만 추가" on public.entries
  for insert to authenticated with check ((select public.is_member()));
drop policy if exists "entries: 멤버만 수정" on public.entries;
create policy "entries: 멤버만 수정" on public.entries
  for update to authenticated
  using ((select public.is_member())) with check ((select public.is_member()));
drop policy if exists "entries: 멤버만 삭제" on public.entries;
create policy "entries: 멤버만 삭제" on public.entries
  for delete to authenticated using ((select public.is_member()));

-- 수정 시각 자동 갱신
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists entries_touch on public.entries;
create trigger entries_touch before update on public.entries
  for each row execute function public.touch_updated_at();

-- Data API 권한 (자동 부여를 끈 프로젝트라 직접 부여). 비로그인(anon)에는 아무것도 주지 않음.
revoke all on public.entries, public.members from anon;
grant select, insert, update, delete on public.entries to authenticated;
grant select on public.members to authenticated;
grant all on public.entries, public.members to service_role;

-- 같이 쓰는 사람이 저장한 내역을 바로 반영 (Realtime, RLS 적용됨)
alter publication supabase_realtime add table public.entries;

-- =====================================================================
-- 모으기·예산·고정 기록 (2026-12 추가)
-- =====================================================================

-- 목표 (결혼자금, 여행, 비상금 …). 금액은 원 단위, 큰 금액도 담도록 bigint
create table if not exists public.goals (
  id         bigint generated always as identity primary key,
  name       text not null check (length(name) between 1 and 30),
  target     bigint not null check (target > 0),
  due        date,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 목표에 넣은 돈 (뺀 돈은 음수)
create table if not exists public.goal_deposits (
  id         bigint generated always as identity primary key,
  goal_id    bigint not null references public.goals (id) on delete cascade,
  day        date not null default current_date,
  amount     bigint not null check (amount <> 0),
  memo       text not null default '',
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists goal_deposits_goal_idx on public.goal_deposits (goal_id, day desc);

-- 한 달 예산 (분류 이름 또는 '전체'). 매달 같은 금액을 쓴다
create table if not exists public.budgets (
  category   text primary key,
  amount     integer not null check (amount > 0),
  updated_at timestamptz not null default now()
);

-- 매달 같은 날 나가는(들어오는) 고정 기록
create table if not exists public.recurring (
  id           bigint generated always as identity primary key,
  day_of_month smallint not null check (day_of_month between 1 and 31),
  kind         text not null check (kind in ('expense', 'income')),
  amount       integer not null check (amount > 0),
  category     text not null,
  memo         text not null default '',
  payer        text not null default '',
  created_at   timestamptz not null default now()
);

-- 고정 기록에서 넣은 내역은 어느 고정 기록인지 남긴다. 같은 달에 두 번 들어가지 않게 막음
alter table public.entries
  add column if not exists recurring_id bigint references public.recurring (id) on delete set null;
create unique index if not exists entries_recurring_month_idx
  on public.entries (recurring_id, (date_trunc('month', day::timestamp)))
  where recurring_id is not null;

-- 자산 로드맵 계산기 설정 (한 줄만)
create table if not exists public.plan (
  id         smallint primary key default 1 check (id = 1),
  assets     bigint not null default 0 check (assets >= 0),
  monthly    bigint not null default 0 check (monthly >= 0),
  rate       numeric(4, 2) not null default 0 check (rate between 0 and 30),
  target     bigint not null default 0 check (target >= 0),
  updated_at timestamptz not null default now()
);

-- RLS: 모두 members에 있는 사람만 읽고 쓴다
do $$
declare t text;
begin
  foreach t in array array['goals', 'goal_deposits', 'budgets', 'recurring', 'plan'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "%s: 멤버만" on public.%I', t, t);
    execute format('create policy "%s: 멤버만" on public.%I for all to authenticated
                    using ((select public.is_member())) with check ((select public.is_member()))', t, t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

drop trigger if exists goals_touch on public.goals;
create trigger goals_touch before update on public.goals
  for each row execute function public.touch_updated_at();
drop trigger if exists budgets_touch on public.budgets;
create trigger budgets_touch before update on public.budgets
  for each row execute function public.touch_updated_at();
drop trigger if exists plan_touch on public.plan;
create trigger plan_touch before update on public.plan
  for each row execute function public.touch_updated_at();

-- 실시간 반영 (처음 한 번만 실행. 이미 들어 있으면 오류가 나니 이 줄은 건너뛰면 됨)
alter publication supabase_realtime add table
  public.goals, public.goal_deposits, public.budgets, public.recurring, public.plan;

-- 자동으로 넣은 고정 기록을 그달에 지웠으면, 그달에는 다시 자동으로 넣지 않도록 기억
create table if not exists public.recurring_skips (
  recurring_id bigint not null references public.recurring (id) on delete cascade,
  month        date not null check (extract(day from month) = 1),
  created_at   timestamptz not null default now(),
  primary key (recurring_id, month)
);
alter table public.recurring_skips enable row level security;
drop policy if exists "recurring_skips: 멤버만" on public.recurring_skips;
create policy "recurring_skips: 멤버만" on public.recurring_skips for all to authenticated
  using ((select public.is_member())) with check ((select public.is_member()));
revoke all on public.recurring_skips from anon;
grant select, insert, update, delete on public.recurring_skips to authenticated;
grant all on public.recurring_skips to service_role;
alter publication supabase_realtime add table public.recurring_skips;

-- 달별 합계 (흐름 탭: 최근 12개월 그래프·연간 요약). 내역이 많아도 한 번에 가볍게 가져오도록 DB에서 합산.
-- security_invoker: 보는 사람 권한으로 entries를 읽어서 RLS(멤버만)가 그대로 적용된다
create or replace view public.monthly_totals with (security_invoker = on) as
  select date_trunc('month', day)::date as month,
         coalesce(sum(amount) filter (where kind = 'income'), 0)::bigint  as income,
         coalesce(sum(amount) filter (where kind = 'expense'), 0)::bigint as expense,
         count(*)::int as n
  from public.entries
  group by 1;
revoke all on public.monthly_totals from anon;
grant select on public.monthly_totals to authenticated;
