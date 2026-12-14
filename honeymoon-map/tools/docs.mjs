// 바우처·표·보험 PDF 목록 (honeymoon-map 폴더 기준 경로) — build_maps.mjs 와 render_docs.mjs 가 같이 씀
// g: 묶음 · d: 날짜 · t: 이름 · s: 덧붙임 · b: 꼭 지킬 것 버튼 글자 · f: PDF 경로
// PDF를 바꾸거나 추가하면: node tools/render_docs.mjs (쪽 이미지 다시 만들기) → node tools/build_maps.mjs
export const DOCS = {
  adria:    { g: '호텔', d: '12/21', t: 'Hotel Adria', s: '프라하 · 3박', b: '바우처', f: '바우처/1. 호텔/1221 프라하 Adria 김석현 신민아.pdf' },
  oldinn:   { g: '호텔', d: '12/24', t: 'Hotel Oldinn', s: '체스키크룸로프 · 1박', b: '바우처', f: '바우처/1. 호텔/1224 체스키 Oldinn 김석현 신민아.pdf' },
  leonardo: { g: '호텔', d: '12/25', t: 'Leonardo Westbahnhof', s: '비엔나 · 3박', b: '바우처', f: '바우처/1. 호텔/1225 비엔나 Leonardo Hotel Vienna Westbahnhof 김석현 신민아.pdf' },
  nemzeti:  { g: '호텔', d: '12/28', t: 'Nemzeti MGallery', s: '부다페스트 · 3박', b: '바우처', f: '바우처/1. 호텔/1228 부다페스트 NEMZETI BUDAPEST – MGALLERY 김석현 신민아.pdf' },
  shuttle:  { g: '교통', d: '12/25', t: '셔틀 체스키 → 잘츠부르크', s: 'CK Shuttle · 09:15', b: '바우처', f: '바우처/2. 교통/1225 (1) 체스키-잘츠부르트 셔틀 (김석현 신민아).pdf' },
  westbahn: { g: '교통', d: '12/25', t: '열차 잘츠부르크 → 비엔나 서역', s: 'WESTbahn 929 · 18:52 · 2장', b: '표 보기', f: '바우처/2. 교통/1225 (2) 잘츠부르크-비엔나서역 (김석현 신민아).pdf' },
  oebb:     { g: '교통', d: '12/27', t: '열차 비엔나 ↔ 할슈타트 왕복', s: 'ÖBB 단체표 + 좌석 예약', b: '표 보기', f: '바우처/2. 교통/1227 비엔나-할슈타트 왕복 (김석현 신민아).pdf' },
  rjx:      { g: '교통', d: '12/28', t: '열차 비엔나 → 부다페스트', s: 'RJX 165 · 18:42 · A4 출력 필요', b: '표 보기', f: '바우처/2. 교통/1228 비엔나-부다페스트 (김석현 신민아).pdf' },
  bath:     { g: '입장권', d: '12/30', t: '세체니 온천 패스트트랙', s: '전용 탈의실 · 11:00 입장 마감 · 2장', b: '입장권', f: '바우처/3. 기타/1230 부다페스트 세체니온천 (김석현 신민아).pdf' },
  ins_en:   { g: '여행자보험', d: '', t: '영문 보험 증명서', s: '여권과 함께 보여주는 용', b: '증명서', f: '보험 약관 및 증권/김석현외 1명 영문 증권.pdf' },
  ins_ko:   { g: '여행자보험', d: '', t: '보험 가입증명서 (한글)', s: '한화손해보험 · 12/21~1/2', b: '증명서', f: '보험 약관 및 증권/김석현외 1명 증권.pdf' },
  ins_sum:  { g: '여행자보험', d: '', t: '보장 내용 요약', s: '보상되는 것·안 되는 것', b: '요약', f: '보험 약관 및 증권/한화보험보장내역 요약.pdf' },
  ins_full: { g: '여행자보험', d: '', t: '약관 전문', s: '긴 문서 · PDF로 열려요', b: '약관', pdfOnly: true, f: '보험 약관 및 증권/해외여행보험 약관.pdf' },
};
export const docHref = k => { if (!DOCS[k]) throw new Error('unknown doc: ' + k); return DOCS[k].f.split('/').map(encodeURIComponent).join('/'); };
