// Takes pictures of every scene so you can see your work before showing it.
// node tools/look.mjs            -> shots/ (Node 22 or later, Chrome or Chromium installed)
// CHROME=/path/to/chrome node tools/look.mjs
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), out = path.join(root, 'shots'), profile = fs.mkdtempSync(path.join(os.tmpdir(), 'blue-rim-'));
const onPath = n => (process.env.PATH || '').split(path.delimiter).map(d => path.join(d, n)).find(f => fs.existsSync(f));
const chrome = process.env.CHROME || ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'].map(onPath).find(Boolean)
  || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].find(f => fs.existsSync(f));
if (!chrome) { console.error('Chrome not found. Set CHROME to its path.'); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
const port = 9400 + process.pid % 500, sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = spawn(chrome, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
let problems = 0;
try {
  let tab; for (let i = 0; i < 60 && !tab; i++) { await sleep(250); try { tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'); } catch {} }
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
  let n = 0; const waiting = {};
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) waiting[m.id](m.result ?? m); else if (m.method === 'Runtime.exceptionThrown') { problems++; console.log('ERROR', m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); } };
  const send = (method, params = {}) => new Promise(r => { waiting[++n] = r; ws.send(JSON.stringify({ id: n, method, params })); });
  const run = async x => { const r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) { problems++; console.log('ERROR', x.slice(0, 70), r.exceptionDetails.exception?.description); } return r.result?.value; };
  const shot = async name => { fs.writeFileSync(path.join(out, name + '.png'), Buffer.from((await send('Page.captureScreenshot')).data, 'base64')); console.log(name); };
  await send('Runtime.enable'); await send('Page.enable');
  for (const [device, width, height] of [['desktop', 1440, 900], ['phone', 390, 844]]) for (const scheme of ['light', 'dark']) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 500 });
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] });
    await send('Page.navigate', { url: pathToFileURL(path.join(root, 'index.html')).href });
    for (let i = 0; i < 60; i++) { await sleep(250); if (await run(`document.readyState === 'complete' && typeof startStreet === 'function' && !!view.scene`)) break; }
    await run(`document.documentElement.style.scrollBehavior = 'auto'; 0`);
    await run(`localStorage.clear(); setWorld({ ...WORLD }); dressBro(); localStorage.clear()`); // start from the defaults, not the last look
    const id = `${device}-${scheme}`, at = async (y, name) => { await run(`scrollTo(0, ${y})`); await sleep(700); await run('for (let i = 0; i < 160; i++) live(.025)'); await sleep(700); await shot(`${id}-${name}`); };
    await at('0', '1-street'); await at('travel() + 3', '2-close-up'); await at(`$('order').offsetTop`, '3-order'); await at(`$('contact').offsetTop`, '4-contact'); await at('1e6', '5-footer');
    if (scheme === 'light') for (const look of ['autumn', 'rain', 'snow']) { await run(`document.querySelector('[data-look=${look}]').click()`); await at('0', `6-${look}`); }
    const wide = await run('document.documentElement.scrollWidth - innerWidth'); if (wide > 0) { problems++; console.log(`ERROR ${id} scrolls sideways by ${wide}px`); }
  }
} finally { browser.kill(); await sleep(500); fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 }); }
console.log(problems ? `${problems} problem(s)` : 'no errors'); process.exitCode = problems ? 1 : 0;
