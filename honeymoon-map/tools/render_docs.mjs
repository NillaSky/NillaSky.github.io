// 바우처 PDF → 쪽 이미지(doc-img/키-쪽.webp) 만들기. 팝업에서 PDF 대신 이 이미지를 보여줌 (폰마다 PDF 표시가 달라서).
// 실행: node tools/render_docs.mjs → 나오는 주소를 크롬에서 열면 pdf.js(CDN)가 그려서 저장하고 서버가 끝남
//   그다음 node tools/build_maps.mjs 로 팝업 목록·sw.js 저장 목록을 다시 만든다.
// tools/docs.mjs 에서 pdfOnly 인 문서(약관처럼 긴 것)는 이미지로 만들지 않고 원본 PDF로만 연다.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DOCS, docHref } from './docs.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'doc-img');
const PORT = Number(process.env.PORT || 8765);
const WIDTH = 1400;      // 이미지 가로 픽셀 (QR이 선명하게)
const QUALITY = 0.9;     // webp 품질
const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38';

const list = Object.keys(DOCS).filter(k => !DOCS[k].pdfOnly).map(k => ({ k, url: '/' + docHref(k) }));

const page = `<!DOCTYPE html><html lang="ko"><meta charset="utf-8"><title>render docs</title>
<pre id="log">시작…</pre>
<script type="module">
import * as pdfjs from '${PDFJS}/build/pdf.min.mjs';
pdfjs.GlobalWorkerOptions.workerSrc = '${PDFJS}/build/pdf.worker.min.mjs';
const log = t => { document.getElementById('log').textContent += '\\n' + t; };
const list = ${JSON.stringify(list)};
const sizes = {};
for (const { k, url } of list) {
  const pdf = await pdfjs.getDocument({ url, cMapUrl: '${PDFJS}/cmaps/', cMapPacked: true, standardFontDataUrl: '${PDFJS}/standard_fonts/' }).promise;
  sizes[k] = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const pg = await pdf.getPage(n);
    const base = pg.getViewport({ scale: 1 });
    const viewport = pg.getViewport({ scale: ${WIDTH} / base.width });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width); canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    await pg.render({ canvasContext: ctx, viewport }).promise;
    const blob = await new Promise(r => canvas.toBlob(r, 'image/webp', ${QUALITY}));
    await fetch('/__save?name=' + encodeURIComponent(k + '-' + n + '.webp'), { method: 'POST', body: blob });
    sizes[k].push([canvas.width, canvas.height]);
    log(k + ' ' + n + '/' + pdf.numPages);
  }
  await pdf.destroy();
}
await fetch('/__done', { method: 'POST', body: JSON.stringify(sizes) });
log('끝');
</script></html>`;

const TYPES = { '.pdf': 'application/pdf', '.html': 'text/html; charset=utf-8' };
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (f.endsWith('.webp')) fs.unlinkSync(path.join(OUT, f));

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'POST') {
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => {
      const body = Buffer.concat(chunks);
      if (url.pathname === '/__save') {
        const name = path.basename(url.searchParams.get('name') || '');
        if (!/^\w+-\d+\.webp$/.test(name)) { res.writeHead(400).end(); return; }
        fs.writeFileSync(path.join(OUT, name), body);
        res.writeHead(204).end();
      } else if (url.pathname === '/__done') {
        fs.writeFileSync(path.join(OUT, 'pages.json'), JSON.stringify(JSON.parse(body.toString('utf8')), null, 1) + '\n');
        res.writeHead(204).end();
        console.log('done:', Object.entries(JSON.parse(body.toString('utf8'))).map(([k, v]) => `${k} ${v.length}쪽`).join(', '));
        setTimeout(() => process.exit(0), 200);
      } else res.writeHead(404).end();
    });
    return;
  }
  if (url.pathname === '/' || url.pathname === '/__render') { res.writeHead(200, { 'content-type': TYPES['.html'] }).end(page); return; }
  const file = path.join(ROOT, decodeURIComponent(url.pathname));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
server.listen(PORT, '127.0.0.1', () => console.log(`크롬에서 열기: http://127.0.0.1:${PORT}/__render`));
