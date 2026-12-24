// Lets the game watch its own run: plays it on autopilot in headless Chrome and saves pictures.
//   node test/shoot.mjs <out dir> [url] [seconds | js:<expression> | down:<key> | up:<key> | wait:<ms> | reload ...]
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const [out, url = 'http://127.0.0.1:5180/?auto=1', ...shots] = process.argv.slice(2);
const W = +(process.env.W ?? 1280), H = +(process.env.H ?? 720), port = 9300 + process.pid % 600;
mkdirSync(out, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'longboard-'));
const chrome = spawn(process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', `--window-size=${W},${H}`, 'about:blank'], { stdio: 'ignore' });
const wait = ms => new Promise(r => setTimeout(r, ms));
let code = 0;
try {
  let page;
  for (let i = 0; i < 60 && !page; i++) { await wait(150); page = await fetch(`http://127.0.0.1:${port}/json`).then(r => r.json()).then(l => l.find(t => t.type === 'page')).catch(() => null); }
  const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const open = new Map();
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { open.get(d.id)(d); open.delete(d.id); }
    else if (d.method === 'Runtime.exceptionThrown') { code = 1; console.log('EXCEPTION', d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text); }
    else if (d.method === 'Runtime.consoleAPICalled') console.log(d.params.type, d.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 1500)); };
  const send = (method, params = {}) => new Promise(r => { open.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const run = async e => { const r = (await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result; return r.exceptionDetails ? 'ERR ' + r.exceptionDetails.exception?.description : r.result.value; };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: +(process.env.DPR ?? 1), mobile: !!process.env.PHONE });
  if (process.env.PHONE) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const fingers = new Map();                   // press:#id  release:#id  tap:#id (PHONE=1)
  const finger = async (sel, down) => { const p = await run(`(()=>{const r=document.querySelector('${sel}').getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()`); if (down) fingers.set(sel, { ...p, id: fingers.size + 1 }); else fingers.delete(sel); await send('Input.dispatchTouchEvent', { type: down ? 'touchStart' : 'touchEnd', touchPoints: [...fingers.values()] }); };
  const t0 = Date.now(); await send('Page.navigate', { url });
  while (Date.now() - t0 < 30000 && !await run('!!window.game')) await wait(100);
  console.log('ready in', Date.now() - t0, 'ms;', await run('(()=>{const g=game.renderer.getContext(),e=g.getExtension("WEBGL_debug_renderer_info");return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):"?"})()'));
  let n = 0;
  for (const s of shots.length ? shots : ['1', '8', '10', '12']) {
    const [verb, arg] = s.split(':');          // down:ArrowUp  up:ArrowUp  wait:1500
    if (verb === 'press' || verb === 'release') { await finger(arg, verb === 'press'); continue; }
    if (verb === 'tap') { await finger(arg, true); await wait(60); await finger(arg, false); await wait(60); continue; }
    if (verb === 'wait') { await wait(+arg); continue; }
    if (verb === 'reload') { await send('Page.reload'); await wait(500); while (!await run('!!window.game')) await wait(100); await wait(500); continue; }
    if (verb === 'down' || verb === 'up') { await send('Input.dispatchKeyEvent', { type: verb === 'down' ? 'rawKeyDown' : 'keyUp', code: arg, key: arg === 'Space' ? ' ' : arg }); continue; }
    const r = await run(s.startsWith('js:') ? `(async()=>JSON.stringify(await (${s.slice(3)})))()` : `JSON.stringify(game.advance(${+s}))`);
    const pic = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
    const f = join(out, `${String(n++).padStart(2, '0')}.jpg`); writeFileSync(f, Buffer.from(pic.result.data, 'base64')); console.log(f.split('/').pop(), s.slice(0, 60), r);
  }
} catch (e) { code = 1; console.log('FAILED', e); }
chrome.kill(); await wait(300); try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { }
process.exit(code);
