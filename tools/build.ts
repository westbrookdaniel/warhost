// Bundle the client into client/dist.
const r = await Bun.build({ entrypoints: ['client/src/main.ts'], outdir: 'client/dist', target: 'browser', minify: process.argv.includes('--min'), sourcemap: 'linked' });
if (!r.success) { for (const l of r.logs) console.error(l); process.exit(1); }
console.log('built', r.outputs.map(o => o.path.split('/').pop()).join(', '));
export {};
