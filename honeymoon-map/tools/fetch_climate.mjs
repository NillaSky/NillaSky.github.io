// 도시별 12/21~1/1 평년 날씨를 Open-Meteo 과거 관측(ERA5)에서 만들어 data/climate.json 에 저장.
// 한 번만 실행하면 됨: node tools/fetch_climate.mjs  (이후 build_maps.mjs 가 이 파일을 읽음)
// 날짜마다 앞뒤 3일(7일 창) × 10년(2015~2024) = 약 70일치 평균이라 하루하루 들쭉날쭉하지 않음.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CITIES = {
  prague:    { lat: 50.0875, lng: 14.4214, elev: 200 },
  krumlov:   { lat: 48.8109, lng: 14.3152, elev: 490 },
  salzburg:  { lat: 47.8095, lng: 13.0550, elev: 425 },
  hallstatt: { lat: 47.5622, lng: 13.6493, elev: 511 },
  vienna:    { lat: 48.2082, lng: 16.3738, elev: 180 },
  budapest:  { lat: 47.4979, lng: 19.0402, elev: 105 },
};
const YEARS = [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024];
const DAYS = ['12-21', '12-22', '12-23', '12-24', '12-25', '12-26', '12-27', '12-28', '12-29', '12-30', '12-31'];
const WIN = 3;

const r1 = x => Math.round(x * 10) / 10;
const out = { source: 'Open-Meteo Historical Weather API (ERA5), 2015–2024, ±3일 창 평균', cities: {} };

for (const [key, c] of Object.entries(CITIES)) {
  const url = 'https://archive-api.open-meteo.com/v1/archive?' + new URLSearchParams({
    latitude: c.lat, longitude: c.lng, elevation: c.elev,
    start_date: '2015-12-10', end_date: '2025-01-05',
    daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum,sunshine_duration',
    timezone: 'Europe/Berlin',
  });
  const res = await fetch(url);
  if (!res.ok) throw new Error(key + ' ' + res.status + ' ' + await res.text());
  const { daily: d } = await res.json();
  const byDate = new Map(d.time.map((t, i) => [t, i]));
  out.cities[key] = {};
  for (const md of DAYS) {
    const [m, dd] = md.split('-').map(Number);
    const rows = [];
    for (const y of YEARS) {
      for (let k = -WIN; k <= WIN; k++) {
        const t = new Date(Date.UTC(y, m - 1, dd + k)).toISOString().slice(0, 10);
        const i = byDate.get(t);
        if (i !== undefined && d.temperature_2m_max[i] != null) rows.push(i);
      }
    }
    const avg = f => rows.reduce((s, i) => s + f(i), 0) / rows.length;
    out.cities[key][md] = {
      tmax: r1(avg(i => d.temperature_2m_max[i])),
      tmin: r1(avg(i => d.temperature_2m_min[i])),
      wet: Math.round(avg(i => d.precipitation_sum[i] >= 1 ? 1 : 0) * 100),   // 비·눈 1mm 이상 온 날 %
      snow: Math.round(avg(i => d.snowfall_sum[i] >= 0.5 ? 1 : 0) * 100),     // 눈 0.5cm 이상 온 날 %
      sun: r1(avg(i => d.sunshine_duration[i] / 3600)),                       // 하루 평균 햇빛 시간
      n: rows.length,
    };
  }
  console.log(key, JSON.stringify(out.cities[key]['12-25']));
}
fs.writeFileSync(path.join(ROOT, 'data/climate.json'), JSON.stringify(out, null, 1) + '\n', 'utf8');
console.log('saved data/climate.json');
