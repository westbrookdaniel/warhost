// Drive the real client in headless Chrome for playtests + screenshots.
// bun run tools/play.ts <url> <outdir> [script...]   script steps: click:x,y  key:K  wait:ms  shot:name  rclick:x,y  type:TEXT
import { chromium } from 'playwright-core';
const [url, out, ...steps] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 864 } });
const logs: string[] = [];
page.on('console', m => logs.push(`[${m.type()}] ${m.text()}`)); page.on('pageerror', e => logs.push(`[pageerror] ${e.message}`));
await page.goto(url); await page.waitForTimeout(1200);
const box = await page.locator('canvas').boundingBox(); const sx = box!.width / 640, sy = box!.height / 432;
const at = (s: string) => { const [x, y] = s.split(',').map(Number); return [box!.x + x * sx, box!.y + y * sy] as const; };
for (const st of steps) {
  const [k, v] = [st.slice(0, st.indexOf(':')), st.slice(st.indexOf(':') + 1)];
  if (k === 'click') { const [x, y] = at(v); await page.mouse.click(x, y); }
  if (k === 'rclick') { const [x, y] = at(v); await page.mouse.click(x, y, { button: 'right' }); }
  if (k === 'drag') { const [a, b] = v.split('>'); const [x0, y0] = at(a), [x1, y1] = at(b); await page.mouse.move(x0, y0); await page.mouse.down(); await page.mouse.move(x1, y1, { steps: 6 }); await page.mouse.up(); }
  if (k === 'move') { const [x, y] = at(v); await page.mouse.move(x, y); }
  if (k === 'key') await page.keyboard.press(v);
  if (k === 'down') await page.keyboard.down(v);
  if (k === 'up') await page.keyboard.up(v);
  if (k === 'type') await page.keyboard.type(v);
  if (k === 'wait') await page.waitForTimeout(Number(v));
  if (k === 'shot') await page.screenshot({ path: `${out}/${v}.png` });
  if (k === 'eval') console.log(await page.evaluate(v));
  if (k === 'evalfile') console.log(await page.evaluate(await Bun.file(v).text()));
}
console.log(logs.slice(-15).join('\n'));
await browser.close();
