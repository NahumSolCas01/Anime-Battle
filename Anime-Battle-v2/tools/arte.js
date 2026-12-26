// Genera las imágenes de img/ a partir de tools/escenas.js. Uso: node tools/arte.js [nombre ...] (necesita Playwright)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(); p.on('pageerror', (e) => console.log(e.stack)); await p.goto('file://' + path.join(__dirname, 'arte.html'));
  const out = path.join(__dirname, '..', 'img'); fs.mkdirSync(out, { recursive: true }); let tot = 0;
  for (const k of await p.evaluate(() => Object.keys(A))) { if (process.argv.length > 2 && !process.argv.slice(2).some((q) => k.startsWith(q))) continue; const d = await p.evaluate((k) => A[k]().toDataURL('image/webp', k === 'fondo' ? .84 : .78), k), buf = Buffer.from(d.split(',')[1], 'base64'); fs.writeFileSync(path.join(out, k + '.webp'), buf); tot += buf.length; console.log(k, (buf.length / 1024).toFixed(0) + ' KB'); }
  console.log('Total', (tot / 1e6).toFixed(2) + ' MB'); await b.close();
})();
