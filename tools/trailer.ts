// Renders the trailer: a stepped server + the real client at /?trailer, captured frame by frame (no dropped
// frames, no real-time pressure), piped to ffmpeg. `bun run tools/trailer.ts [out-dir]`
// Output: warhost-trailer-4k.mp4 (integer 5x pixels, pillarboxed to 3840x2160) and warhost-trailer-1080p.mp4.
import { chromium } from 'playwright-core';
const out = process.argv[2] ?? 'art/trailer';
await Bun.$`mkdir -p ${out}`;
const PORT = 8097;
await Bun.$`bun run tools/build.ts`.quiet();
const server = Bun.spawn(['bun', 'run', 'server/main.ts'], { env: { ...process.env, PORT: String(PORT), WARHOST_TRAILER: '1' }, stdout: 'ignore', stderr: 'inherit' });
await Bun.sleep(1200);
const raw = `${out}/frames.raw.mp4`;
const ff = Bun.spawn(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '60', '-c:v', 'png', '-i', '-', '-c:v', 'libx264rgb', '-crf', '0', '-preset', 'ultrafast', raw], { stdin: 'pipe' });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 640, height: 432 } });
  page.on('console', m => { if (m.type() === 'error') console.error('page:', m.text()); });
  await page.goto(`http://localhost:${PORT}/?trailer`);
  await page.waitForFunction(() => (window as any).__S?.scene === 'title', null, { timeout: 30000 });
  await page.evaluate(() => (window as any).__trailerStart());
  const t0 = performance.now();
  for (let n = 0; ; n++) {
    const r = await page.evaluate(() => (window as any).__trailerFrame());
    ff.stdin.write(Buffer.from(r.png.slice(22), 'base64'));
    if (n % 120 === 0) console.log(`frame ${n} (${(n / 60).toFixed(1)} s) ${((performance.now() - t0) / 1000).toFixed(0)}s wall`);
    if (process.env.MAXF && n >= Number(process.env.MAXF)) break;
    if (r.done) break;
  }
  const wav = await page.evaluate(() => (window as any).__trailerAudio());
  if (wav) await Bun.write(`${out}/audio.wav`, Buffer.from(wav, 'base64'));
} finally { await browser.close(); ff.stdin.end(); await ff.exited; server.kill(); }
await Bun.$`ffmpeg -y -loglevel error -i ${raw} -i ${out}/audio.wav -vf scale=3200:2160:flags=neighbor,pad=3840:2160:320:0:black -c:v libx264 -crf 12 -preset slow -pix_fmt yuv420p -af loudnorm=I=-16:TP=-1.5:LRA=11 -ar 48000 -c:a aac -b:a 192k -shortest -movflags +faststart ${out}/warhost-trailer-4k.mp4`;
await Bun.$`ffmpeg -y -loglevel error -i ${out}/warhost-trailer-4k.mp4 -vf scale=1920:1080:flags=lanczos -c:v libx264 -crf 16 -preset slow -pix_fmt yuv420p -c:a copy -movflags +faststart ${out}/warhost-trailer-1080p.mp4`;
await Bun.$`rm ${raw} ${out}/audio.wav`;
console.log(`done: ${out}/warhost-trailer-4k.mp4, ${out}/warhost-trailer-1080p.mp4`);
