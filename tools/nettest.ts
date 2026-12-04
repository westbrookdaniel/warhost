// Netcode checks against a running server: 2 real clients in one room, bandwidth, reconnect with seat token.
import { chromium } from 'playwright-core';
const URL = process.argv[2] || 'http://localhost:8091';
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const mk = async () => { const p = await browser.newPage({ viewport: { width: 1280, height: 864 } }); const errs: string[] = []; p.on('pageerror', e => errs.push(e.message)); await p.goto(URL); await p.waitForTimeout(1000); return { p, errs }; };
const A = await mk(), B = await mk();
const click = async (pg: any, x: number, y: number) => { const b = (await pg.locator('canvas').boundingBox())!; await pg.mouse.click(b.x + x * b.width / 640, b.y + y * b.height / 432); };
await click(A.p, 320, 231); await A.p.waitForTimeout(800);
const code = (await A.p.evaluate(() => location.pathname.slice(1)));
await B.p.goto(`${URL}/${code}`); await B.p.waitForTimeout(1500);
console.log('room', code, 'B joined url', await B.p.evaluate(() => location.pathname));
await click(A.p, 228, 340); await A.p.waitForTimeout(300); // fill bots
await click(A.p, 320, 364); await A.p.waitForTimeout(18000); // start + pick phase passes
const bytes0 = await B.p.evaluate(() => (window as any).__net?.bytesIn ?? -1);
await A.p.waitForTimeout(10000);
const bytes1 = await B.p.evaluate(() => (window as any).__net?.bytesIn ?? -1);
console.log(`B downstream ≈ ${((bytes1 - bytes0) * 8 / 10 / 1000).toFixed(1)} kbps`);
// reconnect: kill B's socket, it should rejoin its seat
await B.p.evaluate(() => (window as any).__net.ws.close());
await B.p.waitForTimeout(3000);
console.log('B after reconnect: scene', await B.p.evaluate(() => (window as any).__S.scene), 'you', await B.p.evaluate(() => (window as any).__S.you), 'netUp', await B.p.evaluate(() => (window as any).__S.netUp));
// full reload of B: should resume the match via stored seat token
await B.p.reload(); await B.p.waitForTimeout(4000);
console.log('B after reload: scene', await B.p.evaluate(() => (window as any).__S.scene), 'phase', await B.p.evaluate(() => (window as any).__S.meta?.phase));
console.log('errors A', A.errs.slice(0, 3), 'B', B.errs.slice(0, 3));
await browser.close();
