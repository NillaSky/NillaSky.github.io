// 장소(P)와 날짜별 일정(cz/at/hu)의 단일 소스.
// 실행: node tools/build_maps.mjs
//  - index.html 의 <!-- DAYS --> ~ <!-- /DAYS --> 구간을 다시 생성
//  - data/honeymoon_places.csv (구글 내 지도 가져오기용) 를 다시 씀
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DOCS, docHref } from './docs.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

// key: [표시 이름, 구글맵 검색어/주소, 날짜, 종류, 메모]
const P = {
  // Prague
  prg_air:   ['프라하 공항', 'Václav Havel Airport Prague', '12/21', '교통', '도착 후 한인 기사 픽업'],
  adria:     ['Hotel Adria (프라하 숙소)', 'Hotel Adria Prague, Václavské náměstí 26, 110 00 Praha 1', '12/21–24', '숙소', '확정 · 조식 포함 · 도시세 1인 1박 50 CZK'],
  wmarket:   ['바츨라프 광장 크리스마스 마켓', 'Wenceslas Square Christmas Market, Praha', '12/21', '명소', '호텔 바로 앞, 첫날 저녁'],
  oldtown:   ['구시가지 광장 크리스마스 마켓', 'Staroměstské náměstí, Praha', '12/21, 12/23', '명소', '첫날 저녁 산책 · 12/23 오후 골목 구경'],
  clock:     ['천문시계탑 전망대', 'Prague Astronomical Clock, Staroměstské nám. 1, Praha', '12/21–22', '명소', '12/21 정각 인형극 · 전망대는 12/22 투어 포함 (그날 원하는 시간에 자유입장)'],
  castle:    ['프라하성', 'Prague Castle, Hradčany, Praha', '12/22', '명소', '시내투어 포함'],
  strahov:   ['스트라호프 수도원', 'Strahov Monastery, Strahovské nádvoří 1, Praha', '12/22', '명소', '시내투어 포함'],
  charles:   ['까를교', 'Charles Bridge, Praha', '12/22–23', '명소', '12/22 시내투어 · 12/23 해 질 무렵 건너기'],
  powder:    ['화약탑', 'Powder Tower, náměstí Republiky 5, Praha', '12/22', '명소', '시내투어 포함'],
  wenceslas: ['바츨라프 광장', 'Wenceslas Square, Praha', '12/22', '명소', '호텔 바로 앞'],
  vysehrad:  ['비셰흐라드', 'Vyšehrad, V Pevnosti, Praha 2', '12/23', '명소', '자유일정 오전 산책'],
  louvre:    ['카페 루브르', 'Café Louvre, Národní 22, Praha 1', '12/23', '식당', '1902년 클래식 카페, 점심'],
  kampa:     ['캄파 섬', 'Kampa Island, Praha', '12/23', '명소', '강변 산책'],
  terasa:    ['테라사 우 즐라테 스투드녜', 'Terasa U Zlaté studně, U Zlaté studně 4, Praha 1', '12/23', '식당', '추천 전망 디너, 가려면 예약'],
  lokal:     ['Lokál Dlouhá', 'Lokál Dlouhá, Dlouhá 33, Praha 1', '12/23', '식당', '부담 없는 체코 맥주집 (대안)'],
  // Cesky Krumlov
  oldinn:    ['Hotel Oldinn (체스키 숙소)', 'Hotel Oldinn, náměstí Svornosti 12, 381 01 Český Krumlov', '12/24', '숙소', '확정 · 조식 포함 · 이브 디너 가능 (가려면 예약)'],
  shuttle:   ['셔틀 탑승장 (관광안내소 앞)', 'náměstí Svornosti 2, 381 01 Český Krumlov', '12/25', '교통', '09:15 출발 (15분 전 도착) · 잘츠부르크 중앙역 Lastenstraße 출구 하차'],
  ckcastle:  ['체스키크룸로프 성', 'Český Krumlov Castle, Zámek 59, Český Krumlov', '12/24', '명소', '차량투어 포함'],
  seminar:   ['세미나르니 정원 전망대', 'Seminární zahrada, Český Krumlov', '12/24', '명소', '마을 전경 뷰포인트'],
  barber:    ['이발사의 다리', 'Lazebnický most, Český Krumlov', '12/24', '명소', '저녁·아침 산책'],
  ckvitus:   ['성 비투스 성당 (체스키)', 'Kostel sv. Víta, Horní 156, 381 01 Český Krumlov', '12/24', '명소', '추천 · 이브 자정 미사, 시간 현지 확인'],
  // Salzburg
  szghbf:    ['잘츠부르크 중앙역', 'Salzburg Hauptbahnhof, Südtiroler Platz 1, 5020 Salzburg', '12/25', '교통', '12:30 셔틀 하차 (Lastenstraße 출구) · 락커 보관 · 18:52 WESTbahn 비엔나행'],
  mirabell:  ['미라벨 정원', 'Mirabellgarten, Mirabellplatz, 5020 Salzburg', '12/25', '명소', '성과 대성당이 한 화면에'],
  makartsteg:['마카르트 다리', 'Makartsteg Salzburg bridge', '12/25', '명소', '사랑의 자물쇠'],
  domplatz:  ['돔 광장 크리스마스 마켓', 'Salzburger Christkindlmarkt', '12/25', '식당', '25일 11~18시, 점심'],
  mozart:    ['모차르트 생가', 'Mozarts Geburtshaus, Getreidegasse 9, 5020 Salzburg', '12/25', '명소', '€13, 성탄절 운영 확인'],
  dom:       ['잘츠부르크 대성당', 'Salzburger Dom, Domplatz 1a, 5020 Salzburg', '12/25', '명소', '무료, 예배 시간 피하기'],
  stpeter:   ['장크트 페터 수도원 · 슈티프츠쿨리나리움', 'St. Peter Stiftskulinarium, St.-Peter-Bezirk 1, 5020 Salzburg', '12/25', '식당', '오래된 레스토랑, 예약'],
  festungsbahn:['성 푸니쿨라 승강장', 'FestungsBahn, Festungsgasse 4, 5020 Salzburg', '12/25', '교통', '성까지 푸니쿨라'],
  festung:   ['호헨잘츠부르크성', 'Hohensalzburg Fortress, Mönchsberg 34, 5020 Salzburg', '12/25', '명소', '€16.5 (푸니쿨라 포함), 일몰 전망'],
  nonnberg:  ['논베르크 수도원', 'Stift Nonnberg, Nonnberggasse 2, 5020 Salzburg', '12/25', '명소', '무료, 성에서 걸어 내려가는 길'],
  moench:    ['묀히스베르크 엘리베이터', 'Mönchsberg Aufzug, Gstättengasse 13, 5020 Salzburg', '12/25', '명소', '성 휴관 시 대안 전망'],
  // Vienna
  westbf:    ['비엔나 서역', 'Wien Westbahnhof', '12/25, 12/27', '교통', '호텔까지 도보 2분 · 12/25 21:22 도착 (WESTbahn 929)'],
  leonardo:  ['Leonardo Hotel Westbahnhof (비엔나 숙소)', 'Leonardo Hotel Vienna Westbahnhof, Matrosengasse 6-8, 1060 Wien', '12/25–28', '숙소', '확정 · 조식 포함'],
  wienhbf:   ['비엔나 중앙역', 'Wien Hauptbahnhof', '12/27–28', '교통', '12/27 할슈타트 08:57 출발·20:32 도착 · 12/28 18:42 RJX 165 부다페스트행 (3~12번 승강장)'],
  u_stephans:['슈테판플라츠 지하철역 (투어 미팅)', 'U-Bahn Stephansplatz, 1010 Wien', '12/26', '교통', '10:00 비엔나 시내투어 미팅 · 10분 전 도착'],
  stephans:  ['슈테판 대성당', 'Stephansdom, Stephansplatz 3, 1010 Wien, Austria', '12/26', '명소', '시내투어 출발 (미팅은 바로 앞 슈테판플라츠 지하철역)'],
  oper:      ['비엔나 국립오페라하우스', 'Wiener Staatsoper, Opernring 2, 1010 Wien', '12/26', '명소', '시내투어 포함'],
  schoen:    ['쇤부른 궁전 · 크리스마스 마켓', 'Schloss Schönbrunn, Schönbrunner Schloßstraße 47, 1130 Wien', '12/26', '명소', '투어 종료 지점, 마켓 1/6까지'],
  sperl:     ['카페 슈페를', 'Café Sperl, Gumpendorfer Straße 11, 1060 Wien', '12/28', '식당', '클래식 비엔나 카페, 나슈마르크트에서 도보 5분'],
  belvedere: ['벨베데레 궁전', 'Oberes Belvedere Wien', '12/28', '명소', '클림트 「키스」, 마켓 12/31까지'],
  figl:      ['피글뮐러', 'Figlmüller Wollzeile, Wollzeile 5, 1010 Wien', '12/26', '식당', '추천 · 슈니첼, 가려면 예약'],
  plachutta: ['플라후타', 'Plachutta Wollzeile, Wollzeile 38, 1010 Wien', '12/26', '식당', '추천 · 피글뮐러 대안, 타펠슈피츠'],
  naschmarkt:['나슈마르크트', 'Wiener Naschmarkt', '12/28', '명소', '월요일 영업'],
  riesenrad: ['프라터 대관람차', 'Wiener Riesenrad, Riesenradplatz 1, 1020 Wien', '12/28', '명소', '윈터마켓 1/6까지'],
  // Budapest
  keleti:    ['부다페스트 켈레티역', 'Budapest-Keleti', '12/28', '교통', '21:29 도착 (RJX 165)'],
  nemzeti:   ['Hotel Nemzeti MGallery (부다 숙소)', 'Hotel Nemzeti Budapest MGallery, József krt. 4, 1088 Budapest', '12/28–31', '숙소', '확정 · 조식 포함 · 체크인 15:00 · 체크아웃 12:00'],
  chain:     ['세체니 다리 앞 (스냅 미팅)', '47.4995956,19.0472386', '12/29', '명소', '야경 스냅 미팅 · 세체니 다리 앞 삼각형 보도블럭 (일몰 + 30분)'],
  batthyany: ['바차니 광장 (국회의사당 맞은편)', 'Batthyány tér, Budapest', '12/29', '명소', '야경 스냅 포인트'],
  bastion:   ['어부의 요새', "Fisherman's Bastion, Budapest", '12/29', '명소', '야경 스냅이 끝나는 곳'],
  rosenstein:['로젠슈타인', 'Rosenstein Vendéglő, Mosonyi u. 3, 1087 Budapest', '12/29', '식당', '추천 · 헝가리 전통 요리, 호텔과 같은 동네 · 스냅 후 저녁'],
  vorosmarty:['뵈뢰스마르티 광장 마켓', 'Vörösmarty tér, Budapest', '12/30', '명소', '11~21시'],
  basilica:  ['성 이슈트반 대성당', 'Szent István-bazilika, Szent István tér 1, 1051 Budapest', '12/30', '명소', '17:30부터 조명 쇼'],
  menza:     ['멘자', 'Menza, Liszt Ferenc tér 2, 1061 Budapest', '12/29', '식당', '추천 · 오리 스테이크·굴라시, 호텔에서 걸어서 15분 · 로젠슈타인 대신'],
  gundel:    ['군델', 'Gundel Restaurant, Gundel Károly út 4, 1146 Budapest', '12/30', '식당', '추천 · 세체니 온천 바로 옆 · 연말 영업시간 확인'],
  newyork:   ['뉴욕 카페', 'New York Café, Erzsébet krt. 9-11, 1073 Budapest', '12/30', '식당', '추천 · 가려면 예약'],
  szechenyi: ['세체니 온천', 'Széchenyi Thermal Bath, Állatkerti krt. 9-11, 1146 Budapest', '12/30', '명소', '패스트트랙 · 전용 탈의실 · 11:00 입장 마감, 10:30까지 도착'],
  bud_air:   ['부다페스트 공항', 'Budapest Liszt Ferenc International Airport', '12/31', '교통', '출발 3시간 30분 전 도착'],
  // Hallstatt 당일치기 (12/27)
  attnang:   ['아트낭푸흐하임역', 'Attnang-Puchheim station', '12/27', '교통', '갈 때 환승역 (REX 70, Selzthal행)'],
  hallstatt_bf:['할슈타트역', 'Bahnhof Hallstatt', '12/27', '교통', '마을 건너편 호숫가 · 역 앞 선착장에서 배'],
  hallstatt_markt:['할슈타트 마을 선착장', 'ATO Hallstatt Market Boat Station', '12/27', '교통', '역 ↔ 마을 배, 열차 시간에 맞춰 운항 · 현금'],
  hallstatt_square:['할슈타트 마르크트 광장', 'Hallstatt Market Square', '12/27', '명소', '마을 중심, 점심'],
  hallstatt_church:['할슈타트 개신교 교회', 'Evangelische Pfarrkirche Hallstatt, 4830 Hallstatt', '12/27', '명소', '물가의 하얀 첨탑'],
  hallstatt_catholic:['할슈타트 가톨릭 교회', 'Katholische Pfarrkirche Hallstatt, 4830 Hallstatt', '12/27', '명소', '계단 위, 지붕과 호수 전망'],
  linz:      ['린츠 중앙역', 'Linz Central Station', '12/27', '교통', '돌아올 때 환승: 18:56 도착 IC 1119 → 19:17 RJX 567'],
  hallstatt_view:['할슈타트 엽서 전망 포인트', 'Hallstatt Viewpoint, Gosaumühlstraße, 4830 Hallstatt', '12/27', '명소', '마을 북쪽 · 해 지기 전에 사진'],
  // 자유일정 추천 (선택) — 메모 앞에 '추천'
  slavia:    ['카바르나 슬라비아', 'Kavárna Slavia, Smetanovo nábřeží 1012/2, Praha 1', '12/23', '식당', '추천 · 국민극장 맞은편 강변 클래식 카페'],
  savoy:     ['카페 사보이', 'Café Savoy, Vítězná 124/5, Praha 5', '12/23', '식당', '추천 · 레기교 건너 바로, 아침·브런치'],
  dancing:   ['댄싱 하우스', 'Tančící dům Praha', '12/23', '명소', '추천 · 국민극장에서 강변 따라 10분'],
  klementinum:['클레멘티눔 바로크 도서관', 'Klementinum, Praha 1', '12/23', '명소', '추천 · 가이드투어로만 입장, 연말 운영 확인'],
  ufleku:    ['우 플레쿠', 'U Fleků, Křemencova 11, Praha 1', '12/23', '식당', '추천 · 오래된 양조 맥주홀, 흑맥주'],
  letna:     ['레트나 공원 전망', 'Letenské sady, Praha 7', '12/23', '명소', '추천 · 블타바강 다리들이 한눈에'],
  albertina: ['알베르티나', 'Albertina, Albertinaplatz 1, 1010 Wien', '12/28', '명소', '추천 · 모네~피카소, 오페라하우스 옆'],
  sisi:      ['호프부르크 시시 박물관', 'Sisi Museum, Hofburg, Michaelerkuppel, 1010 Wien', '12/28', '명소', '추천 · 황실 아파트'],
  sacher:    ['카페 자허', 'Café Sacher Wien, Philharmoniker Straße 4, 1010 Wien', '12/28', '식당', '추천 · 원조 자허토르테'],
  karlskirche:['카를 성당', 'Karlskirche, Karlsplatz 10, 1040 Wien', '12/28', '명소', '추천 · 나슈마르크트에서 도보 5분'],
  parliament:['국회의사당', 'Hungarian Parliament Building, Kossuth Lajos tér 1-3, 1055 Budapest', '12/29', '명소', '추천 · 밖에서 보기 · 내부 투어는 온라인 예매, 연말 운영 확인'],
  market:    ['중앙시장', 'Great Market Hall, Vámház krt. 1-3, 1093 Budapest', '12/29', '식당', '추천 · 2층 랑고시 점심, 일요일 휴무'],
  shoes:     ['다뉴브 강변 신발 기념비', 'Shoes on the Danube Bank, Budapest', '12/29', '명소', '추천 · 국회의사당 남쪽 강변'],
  promenade: ['다뉴브 강변 산책로', 'Vigadó tér, Budapest', '12/30', '명소', '일몰 · 강 건너 부다성과 세체니 다리'],
  gerbeaud:  ['제르보', 'Gerbeaud, Vörösmarty tér 7-8, 1051 Budapest', '12/30', '식당', '1858년 카페, 마켓 바로 앞 · 점심'],
  synagogue: ['도하니 거리 시나고그', 'Dohány Street Synagogue, Dohány u. 2, 1074 Budapest', '12/31', '명소', '호텔에서 걸어서 10분 · 토요일 휴관'],
  szimpla:   ['심플라 케르트', 'Szimpla Kert, Kazinczy u. 14, 1075 Budapest', '12/30', '식당', '추천 · 폐허 바, 저녁 한 잔'],
};

const MODE = { walking: '도보', transit: '대중교통', driving: '차량', train: '열차' };

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;' }[c]));
const q = s => encodeURIComponent(s);
const need = k => { if (!P[k]) throw new Error('unknown place: ' + k); return P[k]; };

const searchUrl = k => 'https://www.google.com/maps/search/?api=1&query=' + q(need(k)[1]);
function dirUrl(o, d, mode, via = []) {
  const gm = mode === 'train' ? 'transit' : mode;
  let u = 'https://www.google.com/maps/dir/?api=1&origin=' + q(need(o)[1]) +
          '&destination=' + q(need(d)[1]) + '&travelmode=' + gm;
  if (via.length) u += '&waypoints=' + q(via.map(v => need(v)[1]).join('|'));
  return u;
}
const short = k => need(k)[0].replace(/\s*\(.*?\)/g, '');
// 출발지를 비우면 구글맵이 '내 위치'에서 출발
function hereUrl(d, mode, via = []) {
  const gm = mode === 'train' ? 'transit' : mode;
  let u = 'https://www.google.com/maps/dir/?api=1&destination=' + q(need(d)[1]) + '&travelmode=' + gm;
  if (via.length) u += '&waypoints=' + q(via.map(v => need(v)[1]).join('|'));
  return u;
}
const PIN = '<svg class="pin" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="11" r="2.2" fill="currentColor"/></svg>';
const ext = (href, text, cls = '') => `<a${cls ? ` class="${cls}"` : ''} href="${esc(href)}" target="_blank" rel="noopener">${text}</a>`;

// ---------- 바우처·표·보험 (목록은 tools/docs.mjs, 쪽 이미지는 doc-img/ — render_docs.mjs 가 만듦) ----------
const DOC_IC = '<svg class="doc-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l5 5v13H7z M14 3v5h5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
// 누르면 팝업(#docView)에 쪽 이미지를 띄움. pdfOnly(약관처럼 긴 것)는 원본 PDF를 새 창으로
const docBtn = (k, cls, inner) => DOCS[k].pdfOnly
  ? `<a class="${cls}" href="${docHref(k)}" target="_blank" rel="noopener">${inner}<span class="sr-only"> (PDF, 새 창)</span></a>`
  : `<button type="button" class="${cls}" data-doc="${k}" aria-haspopup="dialog">${inner}</button>`;
const fxDoc = k => docBtn(k, 'fx-map fx-doc', `${DOC_IC}${esc(DOCS[k].b)}<span class="sr-only">: ${esc(DOCS[k].t)}</span>`);
// 쪽 이미지 크기 (render_docs.mjs 가 doc-img/pages.json 에 씀)
const PAGES_FILE = path.join(ROOT, 'doc-img/pages.json');
const PAGES = fs.existsSync(PAGES_FILE) ? JSON.parse(fs.readFileSync(PAGES_FILE, 'utf8')) : {};
for (const k of Object.keys(DOCS)) if (!DOCS[k].pdfOnly && !PAGES[k]) throw new Error(`doc-img 에 ${k} 쪽 이미지가 없어요. node tools/render_docs.mjs 먼저`);
const docImgs = k => PAGES[k].map(([w, h], i) => ({ src: `doc-img/${k}-${i + 1}.webp`, w, h }));

const blk = (title, inner) =>`<section class="blk"><h4>${title}</h4>${inner}</section>`;

const INC = ' <span class="tag">포함</span>';
const NEW = '';  // '변경' 이력 태그는 표시하지 않음
const note = (kind, t) => `<p class="note ${kind}">${t}</p>`;
const flow = (...xs) => '<ol class="flow" aria-label="투어 순서">' + xs.map(x => `<li>${x}</li>`).join('') + '</ol>';

// ---------- 하루 흐름의 일반 줄 (꼭 지킬 것이 아닌 것) ----------
// st(시간, 내용, { opt: 선택, note, place: 지도 버튼, go: [출발, 도착, mode, { via, here, hereMode }] })
//  go 의 '여기서' 목적지: 기본은 도착지(열차는 출발역), here 로 바꾸고 here: null 이면 숨김
const st = (time, text, o = {}) => ({ step: true, time, text, ...o });
// 기상: 첫 일정·체크아웃·조식을 보고 넉넉하게 잡은 시간 (투어 날은 미팅 1시간 30분 전)
const wake = (time, note) => st(time, '기상 · 씻고 준비', { note });
const isClock = t => /^~?\d{2}:\d{2}/.test(t);
const timeHtml = t => esc(t).replace('~', '<wbr>~');
function stepItem(s) {
  let side = '';
  if (s.go) {
    const [o, d, mode, r = {}] = s.go, via = r.via || [];
    const target = r.here === null ? null : (r.here || (mode === 'train' ? o : d));
    const hm = r.hereMode || (mode === 'train' ? 'transit' : mode);
    const path = [o, ...via, d].map(short).join(' → ');
    side += ext(dirUrl(o, d, mode, via), `${MODE[mode]}<span class="sr-only"> 길찾기: ${esc(path)}</span> <span aria-hidden="true">↗</span>`, `fx-map go-${mode}`);
    if (target) side += `<a class="fx-here" href="${esc(hereUrl(target, hm, target === d ? via : []))}" target="_blank" rel="noopener">${PIN}여기서<span class="sr-only">부터 ${esc(short(target))}까지 길찾기</span></a>`;
  } else if (s.place) {
    side += ext(searchUrl(s.place), `지도<span class="sr-only">: ${esc(short(s.place))}</span> <span aria-hidden="true">↗</span>`, 'fx-map');
  }
  return `<li class="st${s.opt ? ' opt' : ''}">` +
    `<span class="fx-time${isClock(s.time) ? ' mono' : ''}">${timeHtml(s.time)}</span>` +
    `<div class="fx-main"><p class="st-text">${s.text}${s.opt ? ' <span class="tag opt">선택</span>' : ''}</p>` +
    (s.note ? `<p class="fx-note">${esc(s.note)}</p>` : '') + `</div>` +
    (side ? `<div class="fx-side">${side}</div>` : '') + `</li>`;
}
// 식사: '포함'이 들어가면 강조, '예약'이 들어가면 예약 색
const meals = list => `<ul class="meals" aria-label="식사">` +
  list.map(m => `<li class="${/포함/.test(m) ? 'inc' : /예약/.test(m) ? 'bk' : ''}">${esc(m)}</li>`).join('') + '</ul>';

// ---------- 꼭 지킬 것 (고정 일정) ----------
// status: ok 확정 · tbd 미정(바우처·답변 대기) · book 예약 필요(체크박스) · doc: DOCS 키 (바우처·표 PDF 버튼)
const STATUS = { ok: '확정', tbd: '미정', book: '예약 필요' };
const KIND = { stay: '숙소', move: '교통', tour: '투어', book: '예약', ticket: '입장' };
const fx = (time, kind, label, o = {}) => ({ time, kind, label, status: 'ok', ...o });
const allFixed = [];   // 모아보기용

// inPlan: 날짜 카드의 하루 흐름 안 (sub: 투어 순서 같은 덧붙임, 모아보기·안내판에선 안 보임)
function fixedItem(f, iso, inPlan = false) {
  const hm = /^\d{2}:\d{2}/.exec(f.time);
  const at = hm ? ` data-at="${iso}T${hm[0]}${f.tz || '+01:00'}"` : '';
  let map = '';
  if (f.dir) map = ext(dirUrl(...f.dir), '길찾기 <span aria-hidden="true">↗</span>', 'fx-map');
  else if (f.place) map = ext(searchUrl(f.place), '지도 <span aria-hidden="true">↗</span>', 'fx-map');
  const hereTo = f.here === null ? null : (f.here || (f.dir ? f.dir[1] : f.place));
  const hereMode = f.hereMode || (f.dir && f.dir[2] === 'walking' ? 'walking' : 'transit');
  const here = hereTo ? `<a class="fx-here" href="${esc(hereUrl(hereTo, hereMode))}" target="_blank" rel="noopener" aria-label="내 위치에서 ${esc(short(hereTo))}까지 길찾기">${PIN}여기서 가기</a>` : '';
  const check = f.status === 'book'
    ? `<label class="fx-check"><input type="checkbox" data-check="${f.id}"><span>예약함</span></label>` : '';
  return `<li class="fx s-${f.status}"${at}>` +
    `<span class="fx-time${isClock(f.time) ? ' mono' : ''}">${f.time === '미정' ? '시간 미정' : timeHtml(f.time)}</span>` +
    `<div class="fx-main"><p class="fx-label"><span class="fx-kind k-${f.kind}">${KIND[f.kind]}</span>${esc(f.label)}</p>` +
    (f.note ? `<p class="fx-note">${esc(f.note)}</p>` : '') +
    (inPlan && f.sub ? `<div class="fx-sub">${f.sub}</div>` : '') + `</div>` +
    `<div class="fx-side"><span class="pill ${f.status}">${STATUS[f.status]}</span>${f.doc ? fxDoc(f.doc) : ''}${map}${here}${check}</div></li>`;
}
const fixedList = (items, iso) => `<ul class="fixed" aria-label="꼭 지킬 것">${items.map(f => fixedItem(f, iso)).join('')}</ul>`;
// 하루 흐름: 꼭 지킬 것(fx)과 일반 줄(st)을 시간 순서대로 한 목록에
const planList = (items, iso) => blk('하루 흐름', `<ol class="plan">${items.map(x => x.step ? stepItem(x) : fixedItem(x, iso, true)).join('')}</ol>`);

// 날짜 → ISO (12월은 2026, 1월은 2027)
const isoOf = d => { const [m, dd] = d.split('/').map(Number); return `${m === 12 ? 2026 : 2027}-${String(m).padStart(2, '0')}-${String(dd).padStart(2, '0')}`; };
const seenIds = new Set();

// ---------- 일몰 시간 (NOAA 근사식, 오차 1~2분, 중부유럽 겨울 UTC+1) ----------
const rad = x => x * Math.PI / 180, deg = r => r * 180 / Math.PI;
function sunTime(iso, lat, lng, zenith) {
  const [y, m, dd] = iso.split('-').map(Number);
  const N = Math.round((Date.UTC(y, m - 1, dd) - Date.UTC(y, 0, 0)) / 864e5);
  const lngHour = lng / 15, t = N + (18 - lngHour) / 24;
  const M = 0.9856 * t - 3.289;
  let L = (M + 1.916 * Math.sin(rad(M)) + 0.020 * Math.sin(rad(2 * M)) + 282.634) % 360; if (L < 0) L += 360;
  let RA = deg(Math.atan(0.91764 * Math.tan(rad(L)))) % 360; if (RA < 0) RA += 360;
  RA = (RA + (Math.floor(L / 90) * 90 - Math.floor(RA / 90) * 90)) / 15;
  const sinDec = 0.39782 * Math.sin(rad(L)), cosDec = Math.cos(Math.asin(sinDec));
  const cosH = (Math.cos(rad(zenith)) - sinDec * Math.sin(rad(lat))) / (cosDec * Math.cos(rad(lat)));
  const T = deg(Math.acos(cosH)) / 15 + RA - 0.06571 * t - 6.622;
  let local = (T - lngHour + 1) % 24; if (local < 0) local += 24;
  const mins = Math.round(local * 60);
  return String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');
}
const SUN_CITY = {
  prague:   { ko: '프라하', lat: 50.0875, lng: 14.4214 },
  krumlov:  { ko: '체스키크룸로프', lat: 48.8109, lng: 14.3152 },
  salzburg: { ko: '잘츠부르크', lat: 47.8095, lng: 13.0550 },
  vienna:   { ko: '비엔나', lat: 48.2082, lng: 16.3738 },
  budapest: { ko: '부다페스트', lat: 47.4979, lng: 19.0402 },
  hallstatt: { ko: '할슈타트', lat: 47.5622, lng: 13.6493 },
};
// 그날 해 질 무렵 있을 도시
const SUN_AT = { '12/21': 'prague', '12/22': 'prague', '12/23': 'prague', '12/24': 'krumlov', '12/25': 'salzburg',
  '12/26': 'vienna', '12/27': 'hallstatt', '12/28': 'vienna', '12/29': 'budapest', '12/30': 'budapest', '12/31': 'budapest' };
const SUN_ICON = '<svg class="sun-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18h18M6.5 18a5.5 5.5 0 0 1 11 0M12 6.5V9M5.4 9.9l1.7 1.7M18.6 9.9l-1.7 1.7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
// ---------- 날씨 평년값 (tools/fetch_climate.mjs 가 만든 data/climate.json) ----------
// 카드엔 평년값을 넣고, 16일 이내가 되면 페이지 스크립트가 Open-Meteo 예보로 바꿔 보여줌 (옷차림 문구도 스크립트가 계산)
const CLIMATE_FILE = path.join(ROOT, 'data/climate.json');
const CLIMATE = fs.existsSync(CLIMATE_FILE) ? JSON.parse(fs.readFileSync(CLIMATE_FILE, 'utf8')).cities : {};
function wxInfo(d) {
  const key = SUN_AT[d], c = SUN_CITY[key];
  const n = CLIMATE[key] && CLIMATE[key][d.replace('/', '-').replace(/-(\d)$/, '-0$1')];
  if (!c || !n) return null;
  return { ...n, key, city: c.ko, lat: c.lat, lng: c.lng, hi: Math.round(n.tmax), lo: Math.round(n.tmin) };
}
function sunInfo(d) {
  const c = SUN_CITY[SUN_AT[d]]; if (!c) return null;
  const iso = isoOf(d);
  return { set: sunTime(iso, c.lat, c.lng, 90.833), dusk: sunTime(iso, c.lat, c.lng, 96), city: c.ko };
}

// plan: 하루 흐름 (fx 꼭 지킬 것 + st 일반 줄, 시간 순서대로) / body: 하루 흐름 위에 항상 보이는 주의 note
// notes·places: '더보기' / recs: '추천 더보기' / stay: 그날 밤 숙소 / where: 그날 도시 / meal: 식사 목록
function day(c, n, d, w, title, { where = '', meal = [], tags = '', plan = [], body = '', notes = '', places = [], recs = [], stay = null } = {}) {
  let id = 'd' + d.replace('/', '');
  while (seenIds.has(id)) id += 'b';
  seenIds.add(id);
  const iso = isoOf(d);
  const fixed = plan.filter(x => !x.step);
  if (fixed.length) allFixed.push({ id, iso, n, d, w: w.split(' · ')[0], c, items: fixed });
  let stayHtml = '';
  const TAXI_KEYS = ['adria', 'oldinn', 'leonardo', 'nemzeti'];
  if (stay) stayHtml = `<p class="stay"><svg class="stay-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18V7M3 14h18v4M21 14v-2.5A2.5 2.5 0 0 0 18.5 9H11v5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="7" cy="11" r="1.8" fill="none" stroke="currentColor" stroke-width="1.8"/></svg><span class="sl">오늘 밤</span>${P[stay] ? ext(searchUrl(stay), esc(short(stay))) : esc(stay)}` +
    (P[stay] ? `<a class="stay-here" href="${esc(hereUrl(stay, 'transit'))}" target="_blank" rel="noopener" aria-label="내 위치에서 ${esc(short(stay))}까지 길찾기">${PIN}호텔로</a>` : '') +
    (TAXI_KEYS.includes(stay) ? `<button type="button" class="taxi-btn" data-taxi="${stay}">택시에 보여주기</button>` : '') + `</p>`;
  let more = '';
  if (notes) {
    more += `<details class="more"><summary>메모</summary><div class="more-body">${notes}</div></details>`;
  }
  if (recs.length) {
    more += `<details class="more recs"><summary>추천 더보기 ${recs.length}곳</summary><ul class="rec-list">` +
      recs.map(k => `<li><span class="rec-type">${esc(P[k][3])}</span><div>${ext(searchUrl(k), esc(short(k)))}<small>${esc(P[k][4].replace(/^추천 · /, ''))}</small></div></li>`).join('') +
      `</ul></details>`;
  }
  const metaBits = [];
  const timed = fixed.filter(x => /^\d{2}:\d{2}/.test(x.time));
  timed.forEach(x => metaBits.push(`${x.time.slice(0, 5)} ${x.tag || KIND[x.kind]}`));
  const books = fixed.filter(x => x.status === 'book').length;
  if (books) metaBits.push(`예약 ${books}`);
  fixed.filter(x => x.kind === 'tour' && x.status === 'tbd' && !/^\d{2}:\d{2}/.test(x.time))
    .forEach(x => metaBits.push(`${x.tag || '투어'} 시간 미정`));
  // 일몰: 밤에 도착하는 카드(부다페스트 12/28)는 빼고
  const sun = (c === 'hu' && d === '12/28') ? null : sunInfo(d);
  if (sun) metaBits.push(`일몰 ${sun.set}`);
  const sunHtml = sun ? `<p class="sun">${SUN_ICON}<span>일몰 <b class="mono">${sun.set}</b>` +
    `<span class="sun-dusk"> · <span class="mono">${sun.dusk}</span>까지 하늘이 밝아요</span></span><span class="sun-city">${sun.city}</span></p>` : '';

  const wx = (c === 'hu' && d === '12/28') ? null : wxInfo(d);
  if (wx) metaBits.push(`${wx.hi}°/${wx.lo}°`);
  const wxHtml = wx ? `<div class="wx" data-lat="${wx.lat}" data-lng="${wx.lng}" data-date="${iso}" data-tmax="${wx.tmax}" data-tmin="${wx.tmin}" data-wet="${wx.wet}">` +
    `<p class="wx-row"><span class="wx-k">평년</span><span class="wx-t"><b class="mono">${wx.hi}°</b> / <span class="mono">${wx.lo}°</span></span>` +
    `<span class="wx-p">비·눈 온 날 ${wx.wet}%</span><span class="sun-city">${wx.city}</span></p>` +
    `<p class="wx-fc" hidden></p>` +
    `<p class="wx-wear"><span class="wx-k">옷차림</span><b></b></p>` +
    (wx.key === 'hallstatt' ? `<p class="wx-note">산에 둘러싸인 호숫가라 실제로는 평년값보다 춥고 일찍 그늘이 져요.</p>` : '') +
    `</div>` : '';

  const hasBody = plan.length || body || meal.length || stay || more;
  const sum = `<span class="date" aria-hidden="true"><span class="n">${n}</span><span class="d">${d}</span><span class="w">${w}</span></span>` +
    `<span class="day-where">${esc(where)}</span>` +
    `<h3 class="title"><span class="sr-only">${n} ${d} ${w}, </span>${title}${tags}</h3>` +
    (metaBits.length ? `<span class="day-meta">${metaBits.join(' · ')}</span>` : '');
  const inner = sunHtml + wxHtml + (meal.length ? meals(meal) : '') +
    body + (plan.length ? planList(plan, iso) : '') + stayHtml + more;
  return `<li><article class="day ${c}" id="${id}" data-date="${iso}">` +
    (hasBody
      ? `<details class="day-d"><summary class="day-sum">${sum}<span class="chev" aria-hidden="true"></span></summary><div class="body">${inner}</div></details>`
      : `<div class="day-sum static">${sum}</div>`) +
    `</article></li>`;
}
const cz = (...a) => day('cz', ...a), at = (...a) => day('at', ...a), hu = (...a) => day('hu', ...a);

const CZ = [
  cz('DAY 1', '12/21', '월', '인천 출발, 프라하 도착', { where: '프라하', meal: ['석식 자유 · 마켓에서 가볍게'],
    body: note('warn', '<b>EES 첫 등록:</b> 입국 때 지문·얼굴 등록으로 줄이 길 수 있어요. 픽업 기사는 <b>1시간 기다린 뒤 철수</b>(환불 안 됨)하니, 늦어질 것 같으면 카톡 <b>ynoshelp</b>로 미리 알리세요.'),
    plan: [wake('04:30', '06:05까지 관악역 정류장 (버스 10분 전) · 집에서 정류장까지 시간에 맞춰 조정'),
           fx('06:17', 'move', '공항버스 관악역 → 인천공항 2터미널', { tz: '+09:00', here: null, tag: '버스', note: '관악역 공항버스 정류장 (안양시 만안구 경수대로 1234) · 경기공항리무진 · 좌석 19·20번 · 10분 전엔 정류장에 · 2터미널에서 내리기 · 한국 시간' }),
           fx('10:50', 'move', '인천 출발 KE969', { tz: '+09:00', here: null, tag: '출국', note: '인천 2터미널 3층 출국장 대한항공 카운터 · 07:50까지 (3시간 전) · 한국 시간' }),
           fx('16:20', 'move', '프라하 공항 도착 KE969', { here: null, tag: '도착', place: 'prg_air', note: '1터미널 · 해는 이미 졌어요 · 입국 심사(EES)·짐 찾기로 1시간 넘게 걸릴 수 있어요' }),
           fx('~17:30', 'tour', '공항 픽업 (한인 기사)', { here: null, tag: '픽업', dir: ['prg_air', 'adria', 'driving'], note: '짐 찾으면 카톡 ynoshelp로 도착 알리기 · 기사는 1시간 대기 후 철수 (연장은 현장 추가금) · 21시 넘어 도착하면 야간 할증 10~30유로 현장 결제' }),
           fx('~18:30', 'stay', 'Hotel Adria 체크인', { place: 'adria', doc: 'adria', note: '여권·바우처 · 도시세 1인 1박 50 CZK 현장 결제 · 조식 시작 시간 물어보기 (12/24는 07:30에 체크아웃) · 1시간쯤 쉬고 나가기' }),
           st('19:30', '바츨라프 광장 크리스마스 마켓 (호텔 바로 앞)', { opt: true, go: ['adria', 'wmarket', 'walking'] }),
           st('19:50', '구시가지 광장 크리스마스 마켓 · 트리와 조명 켜진 틴 성당', { opt: true, go: ['wmarket', 'oldtown', 'walking'] }),
           st('20:10', '마켓에서 저녁: 소시지·뜨르들로·따뜻한 와인', { opt: true }),
           st('21:00', '천문시계 정각 인형극 (피곤하면 건너뛰기)', { opt: true, place: 'clock' }),
           st('~21:30', '호텔 복귀, 일찍 자기', { note: '구시가지 광장에서 걸어서 10분', go: ['oldtown', 'adria', 'walking'] })],
    notes: note('tip', '13시간 넘게 비행한 뒤라 한국 시간으론 새벽이에요. <b>다음 날 하루 종일 투어</b>라 2시간 정도 산책으로 끝내요. 피곤하면 호텔 앞 바츨라프 광장 마켓만 보고 들어와도 충분해요.') +
      note('tip', '천문시계탑 전망대는 12/22 투어에 포함돼 있어요. 첫날은 아래에서 인형극만 봐요.'),
    places: ['adria', 'wmarket', 'oldtown', 'clock'], stay: 'adria' }),
  cz('DAY 2', '12/22', '화', '프라하 전일 시내투어', { tags: INC, where: '프라하', meal: ['조식 호텔', '중식 포함 · 치즈튀김·굴라시·스비치코바·꼴레뇨 중 (음료 1잔)', '석식 자유'],
    plan: [wake('07:30', '09:00 로비 미팅 · 시차 때문에 새벽에 깰 수 있어요'),
           fx('09:00', 'tour', '프라하 전일 시내투어', { tag: '시내투어', place: 'adria', here: null, note: '미팅: 호텔 로비 · 가이드 EUJU (카톡 eujupraha) · 늦으면 환불 안 돼요 · 택시 이동 1회 포함 · 성 언덕·돌길을 하루 종일 걸어요, 편한 신발·따뜻한 옷',
             sub: flow('프라하성 내부·성비투스·구왕궁', '황금소로', '스트라호프 수도원', '체코식 중식', '까를교', '구시가지 광장', '천문시계탑 전망대', '시민회관·화약탑', '바츨라프 광장') }),
           st('투어 후', '호텔 근처에서 저녁, 일찍 쉬기', { opt: true, note: '시차 때문에 가장 피곤한 날이에요 · 내일은 자유일정 · 힘이 남으면 구시가지 광장 야경 정도만', place: 'adria' })],
    notes: note('tip', '<b>천문시계탑 전망대는 오늘 원하는 시간에 자유입장</b>이에요 (투어 포함 입장권). 해 지는 시간(' + sunInfo('12/22').set + ') 전후가 가장 예뻐요. 언제 올라갈지 투어 때 가이드와 정하세요.') +
      note('tip', '마지막에 들르는 <b>마뉴팍투라·아포테카</b>는 체코 바디·스킨케어 기념품 가게예요.'),
    places: ['castle', 'strahov', 'charles', 'clock', 'powder', 'wenceslas'], stay: 'adria' }),
  // 자유일정 — 여행사 일정 없음. 아래는 추천 코스(전부 선택). 강 동쪽(비셰흐라드·구시가지) → 까를교 한 번 건너 → 서쪽(캄파·성 아래)
  cz('DAY 3', '12/23', '수', '프라하 자유일정', { where: '프라하', meal: ['조식 호텔', '중식 자유', '석식 자유'],
    body: note('tip', '여행사 일정이 없는 <b>자유일정</b>이에요. 아래는 추천 코스라 마음대로 바꾸거나 빼도 돼요. 강을 한 번만 건너도록 짰어요.'),
    plan: [wake('08:00', '자유일정이라 여유롭게 · 조식 먹고 10시 출발'),
           st('10:00', '비셰흐라드 산책 (지하철 C선)', { opt: true, note: '교통권: Lítačka 30분권 2장 · 타기 직전 활성화', go: ['adria', 'vysehrad', 'transit'] }),
           st('12:15', '카페 루브르 점심', { opt: true, note: '교통권: 새 30분권 2장 (아침 표는 30분 지나면 끝나요)', go: ['vysehrad', 'louvre', 'transit'] }),
           st('14:00', '구시가지 크리스마스 마켓·골목 구경', { opt: true, note: '틴 성당·하벨 시장도 근처 · 클레멘티눔 도서관은 가이드투어로만 입장, 연말 운영 확인', go: ['louvre', 'oldtown', 'walking'] }),
           st('15:45', `일몰 무렵 까를교 건너기 (${sunInfo('12/23').set})`, { opt: true, note: `하늘이 푸르고 다리 조명이 켜질 때 · ${sunInfo('12/23').dusk}까지 하늘이 밝아요 · 흐리면 불 켜지는 야경`, go: ['oldtown', 'charles', 'walking'] }),
           st('17:15', '캄파 섬 저녁 산책', { opt: true, go: ['charles', 'kampa', 'walking'] }),
           st('18:30', '테라사 우 즐라테 스투드녜 디너', { opt: true, note: '전망 디너 · 가려면 예약 · 성 아래 언덕길 걸어서 10분', go: ['kampa', 'terasa', 'walking'] }),
           st('귀가', '레스토랑 → 호텔 (밤 언덕길이라 택시·Bolt 추천)', { opt: true, go: ['terasa', 'adria', 'driving'] }),
           st('오늘 중', '물·간식 사두기', { opt: true, note: '24일 오후부터 25일까지 상점이 대부분 닫아요 · 선물·필요한 물건도 오늘 · 이브 디너 예약을 못 했으면 내일 저녁거리도' }),
           st('밤', '카톡(eujupraha)으로 내일 미팅 시간 확인', { note: '전날 안내가 와요 · 밤까지 안 오면 먼저 물어보기 · 짐 싸기' })],
    places: ['vysehrad', 'louvre', 'oldtown', 'charles', 'kampa', 'terasa'], stay: 'adria' }),
  cz('DAY 4', '12/24', '목 · 이브', '체스키크룸로프 차량투어, 체스키 1박', { tags: INC + NEW, where: '프라하 → 체스키크룸로프', meal: ['조식 호텔', '중식 포함 · 그릴믹스 또는 립 (음료 1잔)', '석식 자유 · 이브라 식당이 일찍 닫아요'],
    plan: [wake('06:30', '08:00 전후 호텔 앞 미팅 · 체크아웃하고 짐 모두 챙겨서 나가요'),
           st('07:00', '호텔 조식', { note: '시작 시간은 첫날 체크인 때 확인 · 늦게 열면 간단히 먹고 나와요' }),
           st('07:30', 'Adria 체크아웃, 짐 모두 챙기기', { note: '오늘 밤은 체스키에서 자요 · 도시세를 아직 안 냈으면 이때 · 캐리어는 투어 차에 싣고 다녀요' }),
           fx('08:00', 'tour', '체스키크룸로프 차량투어 (프라하 출발)', { tag: '체스키 투어', here: null, dir: ['adria', 'oldinn', 'driving'], note: '미팅: 호텔 앞 · 08:00 전후, 정확한 시간은 전날 카톡(eujupraha)으로 와요 · 전용 차량 · 수신기용 3.5mm 유선 이어폰 챙기기 · 투어 내내 캐리어는 차에 두고 다녀요 · 늦으면 환불 안 돼요',
             sub: flow('체스키크룸로프 성', '이발사의 다리', '에곤 쉴레 갤러리 (외관)', '망토다리', '스보르노스티 광장', '세미나르니 정원', '중세식 중식') }),
           fx('투어 후', 'stay', '하차 장소에서 짐 찾아 Hotel Oldinn까지 걸어가서 체크인', { place: 'oldinn', doc: 'oldinn', hereMode: 'walking', note: '호텔까지는 우리끼리 이동해요 (가이드 답변) · 하차 장소는 현지 사정에 따라 달라지지만 마을이 작아 멀지 않아요 · 돌길이라 캐리어는 천천히 · 체크인 전이면 짐만 맡기고 자유시간 · 도시세 1인 1박 2유로 현장 결제' }),
           st('저녁', 'Oldinn 레스토랑 이브 디너', { opt: true, note: '출발 전에 호텔 메일로 예약해 두기 · 이브라 다른 식당은 일찍 닫아요 · 시간과 성탄 코스인지 확인 · 예약을 못 했으면 12/23에 사 둔 저녁거리 (포트·컵라면)', place: 'oldinn' }),
           st('저녁 후', '산책: 성 → 세미나르니 정원 → 이발사의 다리', { opt: true, go: ['oldinn', 'oldinn', 'walking', { via: ['ckcastle', 'seminar', 'barber'], here: null }] })],
    notes: note('warn', '<b>성 내부·성탑은 12/24·25 휴관일 가능성이 높아요</b> (작년 기준). 투어는 성 외관·정원 위주일 수 있으니 여행사에 확인하세요.') +
      note('tip', '<b>관광객이 빠진 저녁 마을</b>을 둘이서 걸어보세요. 조명 켜진 성과 강변이 이번 여행에서 가장 조용한 밤이 될 거예요.'),
    places: ['oldinn', 'ckcastle', 'seminar', 'barber'], stay: 'oldinn' }),
];

const AT = [
  at('DAY 5', '12/25', '금 · 성탄', '체스키 → 잘츠부르크 반나절 → 비엔나', { tags: NEW, where: '체스키 → 잘츠부르크 → 비엔나', meal: ['조식 호텔', '점심 돔 광장 마켓', '저녁 잘츠부르크에서'],
    body: note('warn', '<b>성탄절이라 비엔나 도착(21:22) 후엔 문 연 식당이 거의 없어요.</b> 저녁은 잘츠부르크에서 해결하거나 마켓·역에서 사 가세요.'),
    plan: [wake('07:00', '조식 → 08:15 산책 → 08:45 체크아웃 · 짐은 전날 밤에 싸 두기'),
           st('08:15', '체스키 아침 산책', { opt: true }),
           st('08:45', 'Oldinn 체크아웃, 짐 챙겨서 셔틀 타는 곳으로', { note: '같은 광장 관광안내소 앞 · 걸어서 1~2분 · 09:00(15분 전)까지 도착', go: ['oldinn', 'shuttle', 'walking', { here: null }] }),
           // 잘츠부르크 관광(12:40~16:30)은 시티패스 없이 짠 추천 코스라 전부 선택 (16:30 저녁 해결만 필수)
           fx('09:15', 'move', '셔틀 체스키 → 잘츠부르크 중앙역', { tag: '셔틀', doc: 'shuttle', dir: ['oldinn', 'shuttle', 'walking'], note: '탑승: 관광안내소 앞 메인 광장 (nám. Svornosti 2, 같은 광장) · 결제 완료라 현장에서 낼 돈 없어요 (기사 팁은 자유) · 긴급할 때만 CK Shuttle +420 607 803 423' }),
           st('12:30', '잘츠부르크 중앙역 도착 (Lastenstraße 출구), 락커 보관', { note: '유로 동전 · 성탄절이라 락커가 다 찼거나 캐리어가 안 들어가면 짐 보관 앱(Bounce 등)으로 역 근처 보관소 찾기', place: 'szghbf' }),
           st('12:50', '미라벨 정원 → 마카르트 다리 → 돔 광장', { opt: true, go: ['szghbf', 'domplatz', 'walking', { via: ['mirabell', 'makartsteg'] }] }),
           st('13:15', '돔 광장 크리스마스 마켓 점심 (25일 11~18시)', { opt: true, place: 'domplatz' }),
           st('14:00', '게트라이데 거리 → 대성당 → 성 푸니쿨라', { opt: true, go: ['domplatz', 'festungsbahn', 'walking', { via: ['mozart', 'dom'] }] }),
           st('15:00', `푸니쿨라로 호헨잘츠부르크성, 일몰 ${sunInfo('12/25').set}경`, { opt: true, note: '흐리면 일몰 대신 불 켜지는 구시가지 야경 · 비 오면 성 안 박물관 위주 · 16:30엔 내려오기', place: 'festung' }),
           st('16:30', '저녁 해결: 마켓에서 먹거나 사 가기', { note: '성탄 밤 비엔나엔 문 연 식당이 거의 없어요 · 사서 열차에서 먹으면 시간이 남아요', place: 'domplatz' }),
           st('17:30', '역 도착, 짐 찾기', { note: '18:20(30분 전)까지 승강장에 · 택시 10분쯤, 걸으면 25분쯤 · 교통권 필요 없어요', go: ['domplatz', 'szghbf', 'driving'] }),
           fx('18:52', 'move', '잘츠부르크 → 비엔나 서역 (WESTbahn 929)', { here: 'szghbf', tag: '비엔나행 열차', doc: 'westbahn', dir: ['szghbf', 'westbf', 'train'], note: '12호차 아래층 210A·210B · ÖBB가 아닌 WESTbahn 열차라 이 열차만 타요 · 21:22 비엔나 서역 도착' }),
           fx('~21:30', 'stay', 'Leonardo Westbahnhof 체크인', { dir: ['westbf', 'leonardo', 'walking'], doc: 'leonardo', note: '서역에서 도보 2분 (Matrosengasse 6-8) · 체크인 때 보증금(카드·현금)과 도시세' })],
    notes: note('tip', '<b>셔틀이 13시 넘어 도착하면</b> 미라벨을 건너뛰고 바로 구시가지로 가세요. 크리스마스 연휴라 관광지·식당이 닫았을 수 있어요.') +
      note('tip', '성 입장권(€16.5, 푸니쿨라 포함)은 현장에서 사요. 성이 휴관이면 묀히스베르크 엘리베이터로 바꾸세요.') +
      note('tip', '<b>비가 오면</b> 이날은 이틀에 하루꼴로 비·눈이 와요(최근 10년). 미라벨·마켓은 짧게 보고, 성 안 박물관·대성당·모차르트 생가 같은 실내와 카페 위주로 바꾸세요. 우산은 꼭 챙기세요.'),
    places: ['shuttle', 'szghbf', 'mirabell', 'domplatz', 'mozart', 'dom', 'festung', 'moench'], stay: 'leonardo' }),
  at('DAY 6', '12/26', '토 · 공휴일', '비엔나 시내 가이드투어', { tags: INC, where: '비엔나', meal: ['조식 호텔', '소시지·커피 시음 타임 (간식비는 따로)', '석식 자유'],
    body: note('warn', '<b>26일은 오스트리아 공휴일</b>이라 상점은 대부분 닫아요. 식당·카페·크리스마스 마켓은 대체로 열어요.'),
    plan: [wake('08:30', '10:00 미팅 · 09:20쯤 호텔 출발'),
           st('09:20', '호텔 → 슈테판플라츠 지하철역', { note: 'U3 Westbahnhof → Stephansplatz (환승 없음, 15분쯤) · 교통권: 오늘은 WienMobil 24시간권 2장, 08:40 이후로 시작하면 내일 아침 08:00 트램(20분쯤)까지 같은 표로 돼요', go: ['leonardo', 'u_stephans', 'transit'] }),
           fx('10:00', 'tour', '비엔나 시내 가이드투어 (쇤부른 포함)', { tag: '비엔나 투어', place: 'u_stephans', note: '미팅: 슈테판플라츠(Stephansplatz) 지하철역 · 10분 전 도착, 늦으면 안 기다려요 · 가이드 SENATOUR (카톡 servusvienna) · 수신기용 3.5mm 이어폰 (끝이 둥근 것) · 경찰 검문이 있을 수 있어 여권 지참 · 쇤부른까지 지하철로 가요 (교통비 불포함 → 오늘 24시간권) · 14시쯤 쇤부른에서 끝나요',
             sub: flow('슈테판 대성당', '그라벤·성 페터 성당', '미카엘 광장·콜마르크트', '호프부르크 왕궁·영웅광장', '국립오페라하우스', '소시지·커피 시음', '쇤부른 궁전 (40개 방, 패스트트랙)', '글로리에떼 전망') }),
           st('오후', '쇤부른 궁전 크리스마스 마켓 (1/6까지)', { opt: true, place: 'schoen' }),
           st('저녁', '피글뮐러 슈니첼 디너', { opt: true, note: '가려면 예약', go: ['schoen', 'figl', 'transit'] }),
           st('귀가', '피글뮐러 → 호텔', { opt: true, go: ['figl', 'leonardo', 'transit'] }),
           st('자기 전', '내일 할슈타트 날씨 확인', { note: '열차표는 오늘(12/26)까지 무료 취소 · 눈·비가 심해 가기 어렵겠으면 오늘 안에 ÖBB에서 취소' })],
    notes: note('tip', '투어가 <b>14시쯤 쇤부른</b>에서 끝나고 오후는 자유시간이에요. 궁전 앞 크리스마스 마켓을 구경하고 저녁에 피글뮐러로 가세요.') +
      note('tip', '<b>내일(12/27)은 할슈타트 당일치기</b>예요. 08:00에 호텔을 나서니 일찍 쉬세요. 표 PDF와 대표자 여권을 미리 챙겨두세요.'),
    places: ['u_stephans', 'stephans', 'oper', 'schoen', 'figl'], stay: 'leonardo' }),
  // 할슈타트 당일치기 — ÖBB 2인 단체 정가표(열차 지정 없음, 12/27~28 유효, 12/26까지 무료 취소). 좌석은 표 PDF 기준
  at('DAY 7', '12/27', '일', '할슈타트 당일치기', { where: '비엔나 → 할슈타트 → 비엔나', meal: ['조식 호텔 (일요일 7시부터)', '점심 할슈타트', '저녁 할슈타트에서 일찍'],
    body: note('warn', '<b>대표자 여권 + 표 PDF</b> 필수 (두 사람 함께 다니기). 배는 <b>현금</b>이에요.'),
    plan: [wake('06:15', '08:00 호텔 출발 · 여권·표 PDF·배 탈 현금은 전날 밤에 챙겨 두기'),
           st('07:00', '호텔 조식 (일요일은 7시 시작)'),
           st('08:00', '호텔 출발 → 중앙역', { note: '트램 18번 (Stadion 방향) 또는 Bolt · 어제 24시간권이 아직 유효한지 앱에서 확인', go: ['leonardo', 'wienhbf', 'transit'] }),
           fx('08:57', 'move', '비엔나 중앙역 → 할슈타트 (IC 546)', { tag: '할슈타트행 열차', status: 'ok', doc: 'oebb', here: 'wienhbf', dir: ['wienhbf', 'attnang', 'train'], note: '5호차 125(창가)·126(통로) · 10:58 아트낭푸흐하임에서 11:09 REX 70 (Selzthal행, 자유석)으로 환승 · REX는 표에 없는 열차라 전날 ÖBB 앱에서 시간 확인' }),
           fx('12:24', 'move', '할슈타트역 도착 → 배 타고 마을로', { tag: '할슈타트 도착', status: 'ok', here: null, place: 'hallstatt_bf', note: '역 바로 앞 선착장 · 약 10분 · 현금 · 마을에 내리면 선착장 시간표 사진 찍기' }),
           st('12:40', '점심 (마르크트 광장 주변)', { opt: true, go: ['hallstatt_markt', 'hallstatt_square', 'walking'] }),
           st('13:30', '호숫가 산책 · 개신교 교회 · 가톨릭 교회 전망', { opt: true, go: ['hallstatt_square', 'hallstatt_catholic', 'walking', { via: ['hallstatt_church'] }] }),
           st('14:30', '엽서 전망 포인트 (산 그림자 지기 전에)', { opt: true, go: ['hallstatt_catholic', 'hallstatt_view', 'walking'] }),
           st('15:30', `카페 · 일몰 ${sunInfo('12/27').set}경 · 불 켜지는 마을`, { opt: true }),
           st('16:00', '저녁 해결: 할슈타트에서 이른 저녁 또는 사 가기', { note: '일요일 밤이라 비엔나엔 열린 곳이 적어요 · 린츠 환승 21분 동안 역에서 사도 돼요' }),
           fx('16:30', 'move', '마을 선착장 → 배 → 할슈타트역', { tag: '돌아가는 배', status: 'tbd', place: 'hallstatt_markt', hereMode: 'walking', note: '17:03 열차에 맞춘 배 (보통 열차 20~25분 전) · 찍어둔 시간표로 확인 · 15분 전 대기' }),
           // 올 때는 표(좌석 예약) 기준: IC 1119 린츠까지 → RJX 567 비엔나 중앙역
           fx('17:03', 'move', '할슈타트 → 린츠 (IC 1119)', { tag: '비엔나행 열차', status: 'ok', doc: 'oebb', here: null, dir: ['hallstatt_bf', 'linz', 'train'], note: '16호차 46(창가)·44(통로) · 18:56 린츠 도착' }),
           fx('19:17', 'move', '린츠 → 비엔나 중앙역 (RJX 567)', { tag: '린츠 환승', status: 'ok', here: null, place: 'linz', note: '34호차 41(창가)·43(통로) · 린츠에서 21분 뒤 · 공항행이라 중앙역에서 꼭 내리기' }),
           st('20:32', '비엔나 중앙역 도착 → 호텔', { note: '트램 18번 또는 Bolt · 20분쯤 · 트램이면 WienMobil 1회권 2장', go: ['wienhbf', 'leonardo', 'transit'] })],
    notes: note('tip', '표가 <b>열차 지정 없는 정가표</b>라 열차를 놓쳐도 같은 날 다른 열차를 탈 수 있어요. 목적지가 "WIEN"이라 <b>서역에서 내려도 유효</b>해요. 좌석 예약은 표에 적힌 열차(IC 546, IC 1119 린츠까지, RJX 567)에만 있어요.') +
      note('warn', '소금광산·스카이워크는 겨울 운영이 확인되지 않았어요. 마을 산책 위주로 다니세요. 산에 둘러싸여 15:30쯤부터 그늘이 져요.'),
    places: ['wienhbf', 'attnang', 'hallstatt_bf', 'hallstatt_markt', 'hallstatt_square', 'hallstatt_church', 'hallstatt_catholic', 'hallstatt_view', 'linz'], stay: 'leonardo' }),
  at('DAY 8', '12/28', '월', '비엔나 자유시간 → 부다페스트', { where: '비엔나 → 부다페스트', meal: ['조식 호텔', '점심 자유', '저녁은 열차 타기 전에'],
    plan: [wake('08:00', '체크아웃 전에 짐 싸기 · 저녁 열차라 오후 4시 반엔 호텔로 돌아와요'),
           fx('체크아웃', 'stay', 'Leonardo 체크아웃, 짐 맡기기', { place: 'leonardo', here: null, note: '레이트 체크아웃 30유로 · 짐 보관 가능 여부 확인' }),
           st('오전', '벨베데레 궁전 (클림트 「키스」)', { opt: true, note: '교통권: 오늘은 탈 때마다 WienMobil 1회권', go: ['leonardo', 'belvedere', 'transit'] }),
           st('점심', '나슈마르크트', { opt: true, go: ['belvedere', 'naschmarkt', 'transit'] }),
           st('오후', '카페 슈페를 (도보 5분)', { opt: true, note: '2026년 리노베이션 뒤 10월에 다시 열었다는 소식 · 가기 전 구글맵에서 영업 확인', go: ['naschmarkt', 'sperl', 'walking'] }),
           st('16:15', '카페 슈페를 → 호텔, 짐 찾기', { note: '교통권: WienMobil 1회권', go: ['sperl', 'leonardo', 'transit'] }),
           st('16:45', '호텔 → 비엔나 중앙역 (택시 추천)', { note: '짐이 있어서 택시·Bolt · 20분쯤', go: ['leonardo', 'wienhbf', 'driving'] }),
           st('17:15', '저녁 해결: 중앙역에서 먹거나 사서 타기', { note: '부다페스트 도착이 21:29라 그 뒤엔 먹기 어려워요 · 중앙역 안에 식당·마트가 많아요 · 18:10까지 3~12번 승강장으로', place: 'wienhbf' }),
           fx('18:42', 'move', '비엔나 중앙역 → 부다페스트 켈레티 (RJX 165)', { here: 'wienhbf', tag: '부다행 열차', doc: 'rjx', dir: ['wienhbf', 'keleti', 'train'], note: '24호차 81(창가)·83(통로) · 이 열차만 탈 수 있고 환불 안 돼요 · 국경을 넘어서 A4로 출력한 표와 여권을 보여줘요 · 21:29 켈레티 도착' })],
    notes: note('tip', '벨베데레·카페 슈페를은 12/27 할슈타트 때문에 이날로 옮겼어요. 벨베데레 크리스마스 마켓은 12/31까지 해요.'),
    places: ['belvedere', 'naschmarkt', 'sperl', 'wienhbf'] }),
];

const HU = [
  hu('DAY 8', '12/28', '밤 도착', '부다페스트 도착', { where: '부다페스트',
    plan: [fx('~22:00', 'stay', 'Hotel Nemzeti 체크인', { hereMode: 'driving', tag: '호텔 도착', doc: 'nemzeti', dir: ['keleti', 'nemzeti', 'driving'], note: '21:29 켈레티 도착 → Bolt 5~10분 (짐이 있어서) · 체크인 때 보증금(카드)과 도시세 4% · 체크아웃은 12:00 · 프런트에 12/31 15:00 공항 택시 예약 부탁하기' })],
    body: note('warn', '<b>밤늦게 켈레티역에 내리면 역 앞 호객 택시는 피하세요.</b> 짐이 있으니 Bolt 앱으로 불러서 가요.'),
    places: ['keleti', 'nemzeti'], stay: 'nemzeti' }),
  hu('DAY 9', '12/29', '화', '낮엔 페스트 강변, 저녁 야경 스냅', { tags: INC, where: '부다페스트', meal: ['조식 호텔', '점심 중앙시장 (추천)', '석식 자유'],
    body: note('tip', '<b>스냅 말고는 자유일정</b>이에요. 낮 코스는 추천이라 마음대로 바꾸거나 빼도 돼요. 전날 밤늦게 도착하니 오전은 느긋하게.'),
    plan: [wake('09:00', '전날 밤늦게 도착해서 늦잠 · 호텔 조식 마감 시간 확인'),
           st('12:00', '중앙시장 점심 (2층 랑고시)', { opt: true, note: '교통권: 낮 코스까지 다 돌면 여기서 BudapestGO 24시간권 시작 (밤 스냅 이동, 내일 아침 온천 가는 것까지 돼요) · 낮 코스를 빼면 탈 때마다 30분권', go: ['nemzeti', 'market', 'transit'] }),
           st('13:30', '2번 트램으로 강변 따라 국회의사당 (밖에서 보기)', { opt: true, note: '내부 투어는 온라인 예매 필수·1시간쯤 · 연말 운영 확인', go: ['market', 'parliament', 'transit'] }),
           st('14:00', '다뉴브 강변 신발 기념비', { opt: true, go: ['parliament', 'shoes', 'walking'] }),
           st('14:45', '호텔에서 스냅용 옷으로 갈아입기', { go: ['shoes', 'nemzeti', 'transit'] }),
           st('15:40', '호텔 → 세체니 다리 앞 (미팅 장소)', { note: 'M2로 데악 광장까지 가서 걸어가요 (모두 20분쯤, 16:00쯤 도착) · 교통권: 24시간권이 없으면 BudapestGO 30분권을 탈 때마다 (촬영 중 이동 포함 3번쯤) · 데이터 켜두기', go: ['nemzeti', 'chain', 'transit'] }),
           fx('16:30', 'tour', '야경 투어 스냅 (2시간)', { tag: '스냅', status: 'ok', place: 'chain', note: `미팅: 세체니 다리 앞 삼각형 보도블럭 (세체니 이슈트반 광장) · 일몰(${sunInfo('12/29').set}) + 30분 기준이라 정확한 시간·장소는 촬영 전에 카톡(wield2000)으로 와요 · 10분 전 도착, 늦으면 안 기다려요`,
             sub: flow('세체니 다리 (부다성 배경)', '국회의사당 맞은편', '어부의 요새') }),
           st('~18:30', '스냅 끝, 어부의 요새 → 호텔 쪽으로', { note: '바차니 광장까지 걸어서 M2 · 30분권이면 새로 2장', go: ['bastion', 'nemzeti', 'transit'] }),
           st('저녁', '로젠슈타인 (헝가리 전통 요리)', { opt: true, note: '가려면 19:30 이후로 예약 · 호텔과 같은 동네라 스냅 끝나고 바로 가면 돼요', go: ['bastion', 'rosenstein', 'transit'] })],
    notes: note('tip', '스냅은 <b>1차 보정 원본 200장 + 정밀 보정 2장</b>을 받아요. 원본은 30일 안에, 보정본은 고른 뒤 30일 안에 구글 드라이브로 와요. 음료·대중교통·입장료는 따로예요. 사람이 많으면 두 그룹으로 나눠 시작 시간이 다를 수 있어요.'),
    places: ['market', 'parliament', 'shoes', 'chain', 'batthyany', 'bastion', 'rosenstein'], stay: 'nemzeti' }),
  // 12/30 세체니 온천 (바우처 12/30만 유효) → 오후는 페스트 쪽 추천 코스. 부다 언덕은 전날 스냅으로 봤으니 강을 건너지 않음
  hu('DAY 10', '12/30', '수', '세체니 온천, 오후 페스트 산책', { tags: INC, where: '부다페스트', meal: ['조식 호텔', '점심 자유', '석식 자유'],
    body: note('warn', '<b>온천은 11:00 입장 마감</b>이에요. 10:30까지 도착하세요. 입장권은 오늘(12/30)만 돼요.') +
      note('tip', '오후는 여행사 일정이 없는 <b>자유일정</b>이에요. 아래는 추천 코스라 마음대로 바꾸거나 빼도 돼요.'),
    plan: [wake('07:30', '조식 → 09:30 출발 · 온천 용품 챙기기'),
           st('09:30', '호텔 → 세체니 온천', { note: 'M2 → 데악 광장에서 M1 환승 → Széchenyi fürdő역 · 20분쯤 · 교통권: 어제 12시쯤 시작한 24시간권이 있으면 그대로 (시작 24시간 뒤까지), 없으면 BudapestGO 30분권 2장 (지하철끼리 갈아타도 그대로)', go: ['nemzeti', 'szechenyi', 'transit'] }),
           fx('10:00', 'ticket', '세체니 온천 (패스트트랙 · 전용 탈의실)', { tag: '온천', doc: 'bath', place: 'szechenyi', here: null, note: '11:00 입장 마감 · 역에서 나와 오른쪽 건물 정면의 패스트트랙 전용 입구 · 수영복(래쉬가드 안 됨)·슬리퍼·수건·방수팩, 레일풀은 수영모 · 2~3시간' }),
           st('13:00', '온천 → 뵈뢰스마르티 광장', { note: 'M1 한 번에 종점 Vörösmarty tér · 24시간권이 끝났으면 30분권 2장', go: ['szechenyi', 'vorosmarty', 'transit'] }),
           st('13:30', '제르보 점심 (1858년 카페)', { opt: true, place: 'gerbeaud' }),
           st('14:30', '뵈뢰스마르티 광장 크리스마스 마켓 (제르보 바로 앞)', { opt: true, place: 'vorosmarty' }),
           st('15:30', `다뉴브 강변에서 일몰 (${sunInfo('12/30').set})`, { opt: true, note: '부다성·세체니 다리가 강 건너로 보여요 · 흐리면 일몰 대신 불 켜지는 야경', go: ['vorosmarty', 'promenade', 'walking'] }),
           st('17:30', '성 이슈트반 대성당 조명 쇼', { opt: true, go: ['promenade', 'basilica', 'walking'] }),
           st('19:00', '뉴욕 카페 저녁', { opt: true, note: '가려면 예약 · 예약하면 줄 안 서요', go: ['basilica', 'newyork', 'transit'] }),
           st('귀가', '뉴욕 카페 → 호텔', { opt: true, go: ['newyork', 'nemzeti', 'walking'] }),
           st('자기 전', '짐 싸기 (내일 12:00 체크아웃)', { note: '젖은 수영복은 지퍼백에 · 내일 저녁 비행기' })],
    places: ['szechenyi', 'gerbeaud', 'vorosmarty', 'promenade', 'basilica', 'newyork'], stay: 'nemzeti' }),
  hu('DAY 11', '12/31', '목', '부다페스트 자유시간 → 공항', { where: '부다페스트 → 인천', meal: ['조식 호텔', '점심 자유'],
    body: note('warn', '<b>출국에도 EES 등록</b>이 있고 연말이라 붐벼요. 19:30 출발이라 <b>16:00 공항 도착</b>(3시간 30분 전)을 목표로, 호텔에서 15:00쯤 출발해요. 12/31 오후는 일찍 닫는 곳이 많아요.'),
    plan: [wake('08:00', '조식 · 체크아웃은 12:00'),
           st('10:00', '도하니 거리 시나고그 (유럽에서 가장 큰 유대교 회당)', { opt: true, note: '호텔에서 걸어서 10분 · 입장권 필요 · 연말 운영 확인', go: ['nemzeti', 'synagogue', 'walking'] }),
           fx('12:00', 'stay', 'Nemzeti 체크아웃, 짐 맡기기', { tag: '체크아웃', place: 'nemzeti', here: null, note: '도시세(4%)를 아직 안 냈으면 이때 · 짐은 프런트에 맡기기' }),
           st('12:30', '점심 (호텔 근처)', { opt: true, note: '기내식은 출발하고 한참 뒤에 나와요' }),
           st('14:30', '호텔에서 짐 찾기'),
           fx('15:00', 'book', '호텔 → 공항 이동', { tag: '공항 이동', hereMode: 'driving', status: 'book', id: 'r-airport', dir: ['nemzeti', 'bud_air', 'driving'], note: '15:40쯤 도착, 늦어도 16:00 (차로 30~40분) · 패키지 미포함 · 추천: 12/28 체크인 때 프런트에 택시 예약 (연말 오후라 Bolt는 비싸거나 잘 안 잡힐 수 있어요) · 다른 방법: Bolt / 공항버스 100E (교통권이 안 되고 전용 표)' }),
           fx('19:30', 'move', '부다페스트 → 인천 KE964', { here: null, tag: '귀국편', place: 'bud_air', note: '2B터미널 · 1/1 14:10 인천 도착' })],
    notes: note('tip', '<b>택스리펀</b> 받을 물건이 있으면 공항에서 30분쯤 더 걸려요. 체코·오스트리아에서 산 것도 마지막에 EU를 나가는 부다페스트 공항에서 세관 확인을 받아요. 물건은 부치기 전에 보여줘야 해요.'),
    places: ['synagogue', 'nemzeti', 'bud_air'], stay: '기내 1박' }),
  hu('DAY 12', '1/1', '금', '인천 도착', { where: '인천',
    plan: [fx('14:10', 'move', '인천 도착 KE964', { tz: '+09:00', here: null, tag: '도착', note: '인천 2터미널 · 한국 시간' })] }),
];

const section = (cls, title, nights, days) =>
  `<section class="city ${cls}" aria-labelledby="city-${cls}"><div class="city-head"><h2 id="city-${cls}"><button type="button" class="city-tg" aria-expanded="true" aria-controls="days-${cls}">${title}<span class="city-chev" aria-hidden="true"></span></button></h2><span class="nights">${nights}</span></div>` +
  `<ol class="days" id="days-${cls}">${days.join('')}</ol></section>\n`;


// 꼭 지킬 일정 모아보기
const flat = allFixed.flatMap(g => g.items);
const cnt = s => flat.filter(f => f.status === s).length;
const fixedAll = `<section class="sec fixed-all" aria-labelledby="fixedAllTitle"><details class="card">` +
  `<summary><span class="fa-head"><h2 id="fixedAllTitle">꼭 지킬 일정</h2>` +
  `<span class="fa-count"><span class="pill ok">확정 ${cnt('ok')}</span><span class="pill tbd">미정 ${cnt('tbd')}</span><span class="pill book">예약 필요 <span data-book-count>${cnt('book')}</span></span></span></span></summary>` +
  `<p class="hint">숙소·교통·투어·예약처럼 시간을 꼭 지켜야 하는 것만 모았어요. 투어는 늦으면 환불이 안 되니 미팅 10분 전에 도착하세요.</p>` +
  `<ol class="fa-days">` + allFixed.map(g =>
    `<li class="fa-day ${g.c}"><h3><a href="#${g.id}"><span class="mono">${g.d}</span> ${g.w} <span class="fa-n">${g.n}</span></a></h3>${fixedList(g.items, g.iso)}</li>`).join('') +
  `</ol></details></section>\n`;

// ---------- 여행 노선도 (일정 탭 맨 위) ----------
// 역: kind stay(숙박 ●) / day(당일 ○) / air(공항) · days = 그 역에 있는 날 (오늘 탭 미니 노선도가 이걸로 '지금 여기'를 찾음)
// host: 당일치기 지선이 붙는 역 · mini: 오늘 탭 미니 노선도에 쓰는 짧은 이름 (없으면 미니에서 뺌)
// 다리(leg): 역 사이 이동 · a/b = 선 색이 바뀌는 나라
const ROUTE = [
  { key: 'icn1', kind: 'air', name: '인천 출발', when: '12/21 · 10:50', to: 'd1221', days: [] },
  { leg: '비행기 13시간 30분', sub: 'KE969 · 프라하 16:20 도착', a: 'cz', b: 'cz' },
  { key: 'prague', kind: 'stay', c: 'cz', cty: '체코', name: '프라하', mini: '프라하', when: '12/21–12/24 · 3박', hotel: 'adria', to: 'd1221', days: ['12/21', '12/22', '12/23', '12/24'] },
  { leg: '차량투어 약 3시간', sub: '12/24 08:00 · 짐은 투어 차에', a: 'cz', b: 'cz' },
  { key: 'ck', kind: 'stay', c: 'cz', name: '체스키크룸로프', mini: '체스키', when: '12/24–12/25 · 1박', hotel: 'oldinn', to: 'd1224', days: ['12/24', '12/25'] },
  { leg: '셔틀 약 3시간 15분', sub: '12/25 09:15 → 12:30 · 국경 넘어 오스트리아', a: 'cz', b: 'at' },
  { key: 'salzburg', kind: 'day', c: 'at', cty: '오스트리아', name: '잘츠부르크', mini: '잘츠부르크', when: '12/25 · 반나절', to: 'd1225', days: ['12/25'] },
  { leg: '열차 2시간 30분', sub: '12/25 18:52 → 21:22 서역 · WESTbahn', a: 'at', b: 'at' },
  { key: 'vienna', kind: 'stay', c: 'at', name: '비엔나', mini: '비엔나', when: '12/25–12/28 · 3박', hotel: 'leonardo', to: 'd1226', days: ['12/25', '12/26', '12/28'] },
  { key: 'hallstatt', kind: 'day', c: 'at', branch: true, host: 'vienna', name: '할슈타트', when: '12/27 · 당일치기', note: '열차 편도 3시간 30분 · 왕복', to: 'd1227', days: ['12/27'] },
  { leg: '열차 2시간 47분', sub: '12/28 18:42 → 21:29 켈레티 · 국경 넘어 헝가리', a: 'at', b: 'hu' },
  { key: 'budapest', kind: 'stay', c: 'hu', cty: '헝가리', name: '부다페스트', mini: '부다페스트', when: '12/28–12/31 · 3박', hotel: 'nemzeti', to: 'd1228b', days: ['12/28', '12/29', '12/30', '12/31'] },
  { leg: '비행기 약 10시간 40분', sub: 'KE964 · 12/31 19:30 출발 · 기내 1박', a: 'hu', b: 'hu' },
  { key: 'icn2', kind: 'air', name: '인천 도착', when: '1/1 · 14:10', to: 'd11', days: ['1/1'] },
];
const routeHtml = `<section class="sec route-sec" aria-labelledby="routeTitle"><div class="card route-card">` +
  `<div class="route-head"><h2 id="routeTitle">여행 노선도</h2><p class="rt-legend"><span class="rt-k k-stay"></span>숙박 <span class="rt-k k-day"></span>당일 · 역을 누르면 그날 일정으로</p></div>` +
  `<ol class="route" id="route">` + ROUTE.map(r => {
    if (r.leg) return `<li class="rt-leg${r.leg.startsWith('비행기') ? ' fly' : ''}" style="--a:var(--${r.a});--b:var(--${r.b})"><span class="rt-mode">${esc(r.leg)}</span><small>${esc(r.sub)}</small></li>`;
    const attrs = ` data-key="${r.key}" data-days="${r.days.map(isoOf).join(' ')}"` +
      (r.mini ? ` data-mini="${esc(r.mini)}"` : '') + (r.host ? ` data-host="${r.host}"` : '') + (r.to ? ` data-to="${r.to}"` : '');
    return `<li class="rt-stop k-${r.kind}${r.c ? ' ' + r.c : ''}${r.branch ? ' branch' : ''}"${attrs}>` +
      `<a href="#${r.to}"><span class="rt-dot" aria-hidden="true"></span><span class="rt-txt">` +
      (r.cty ? `<span class="rt-cty">${r.cty}</span>` : '') +
      `<b class="rt-name">${esc(r.name)}</b><span class="rt-when">${esc(r.when)}</span>` +
      (r.hotel ? `<span class="rt-hotel">${esc(short(r.hotel))}</span>` : '') +
      (r.note ? `<span class="rt-hotel">${esc(r.note)}</span>` : '') +
      `</span><span class="rt-here">지금 여기</span></a></li>`;
  }).join('') + `</ol></div></section>\n`;

const generated = '<!-- DAYS -->\n' + routeHtml + fixedAll +
  section('cz', '프라하 · 체스키크룸로프', '12/21 – 12/25 · 3박 + 1박 · 체코', CZ) +
  section('at', '잘츠부르크 · 비엔나', '12/25 – 12/28 · 반나절 + 3박 · 오스트리아', AT) +
  section('hu', '부다페스트', '12/28 – 12/31 · 3박 · 헝가리', HU) +
  '<!-- /DAYS -->';

// ---------- 정보 탭 '바우처 · 표 · 보험' 목록 ----------
const DOC_GROUPS = ['호텔', '교통', '입장권', '여행자보험'];
const docsHtml = '<!-- DOCS -->\n' +
  `<section class="sec" aria-labelledby="docsTitle"><div class="sec-head"><h2 id="docsTitle">바우처 · 표 · 보험</h2>` +
  `<p class="lead">누르면 바로 크게 열려요. 검표·체크인 때 이 화면을 그대로 보여주세요. 사이트를 한 번 열어 두면 인터넷이 끊겨도 열려요.</p></div>` +
  `<div class="docs card">` + DOC_GROUPS.map(g =>
    `<h3 class="doc-g">${g}</h3><ul class="doc-list">` + Object.keys(DOCS).filter(k => DOCS[k].g === g).map(k => {
      const d = DOCS[k];
      return '<li>' + docBtn(k, 'doc', `${DOC_IC}<span class="doc-t"><b>${esc(d.t)}</b><small>${d.d ? `<span class="mono">${d.d}</span> · ` : ''}${esc(d.s)}</small></span>` +
        `<span class="doc-open" aria-hidden="true">${d.pdfOnly ? 'PDF ↗' : '보기'}</span>`) + '</li>';
    }).join('') + `</ul>`).join('') +
  `</div></section>\n` +
  // 팝업이 쓰는 목록: 이름, 원본 PDF, 쪽 이미지
  `<script type="application/json" id="docData">${JSON.stringify(Object.fromEntries(Object.keys(DOCS).filter(k => !DOCS[k].pdfOnly).map(k => [k, { t: DOCS[k].t, d: DOCS[k].d, pdf: docHref(k), pages: docImgs(k) }]))).replace(/</g, '\\u003c')}</script>\n<!-- /DOCS -->`;

function between(src, open, close, body, name) {
  const a = src.indexOf(open), b = src.indexOf(close);
  if (a < 0 || b < 0) throw new Error(`${name} 에 ${open} / ${close} 표시가 없어요`);
  return src.slice(0, a) + body + src.slice(b + close.length);
}
const file = path.join(ROOT, 'index.html');
let src = fs.readFileSync(file, 'utf8');
src = between(src, '<!-- DAYS -->', '<!-- /DAYS -->', generated, 'index.html');
src = between(src, '<!-- DOCS -->', '<!-- /DOCS -->', docsHtml, 'index.html');
fs.writeFileSync(file, src, 'utf8');

// 서비스 워커가 미리 저장할 쪽 이미지 목록
const swFile = path.join(ROOT, 'sw.js');
const swList = '// DOCS\nconst DOCS = [\n' + Object.keys(DOCS).filter(k => !DOCS[k].pdfOnly).flatMap(k => docImgs(k).map(p => `  './${p.src}',`)).join('\n') + '\n];\n// /DOCS';
fs.writeFileSync(swFile, between(fs.readFileSync(swFile, 'utf8'), '// DOCS', '// /DOCS', swList, 'sw.js'), 'utf8');
for (const k of Object.keys(DOCS)) if (!fs.existsSync(path.join(ROOT, DOCS[k].f))) throw new Error('PDF 없음: ' + DOCS[k].f);

// 좌표: 구글맵에서 검색어(P의 주소 칸)로 확인한 위치. 내 지도 가져오기가 주소 검색에 실패하지 않게 위도·경도로 넣는다.
// 검색어를 바꾸면 그 장소 좌표도 다시 확인해서 data/coords.json 을 고친다 (세 번째 값이 확인할 때 쓴 검색어)
const COORDS = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/coords.json'), 'utf8'));
const stale = Object.keys(P).filter(k => !COORDS[k] || COORDS[k][2] !== P[k][1]);
if (stale.length) console.warn('좌표 다시 확인 필요 (data/coords.json):', stale.join(' '));
const cell = v => /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
const rows = [['이름', '주소', '날짜', '종류', '메모', '위도', '경도', '구글맵'],
  ...Object.keys(P).map(k => [...P[k], String(COORDS[k]?.[0] ?? ''), String(COORDS[k]?.[1] ?? ''), searchUrl(k)])];
fs.writeFileSync(path.join(ROOT, 'data/honeymoon_places.csv'), rows.map(r => r.map(cell).join(',')).join('\r\n') + '\r\n', 'utf8');

console.log('places', Object.keys(P).length, 'steps', (generated.match(/class="st[ "]/g) || []).length, 'days', seenIds.size, 'fixed', flat.length, `(ok ${cnt('ok')} / tbd ${cnt('tbd')} / book ${cnt('book')})`);
