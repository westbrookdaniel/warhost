// Trailer recording (/?trailer): time only moves when the recorder asks for the next frame, so every frame of
// the video renders exactly, however long capture takes. Imported first so everything sees the fake clock.
export const TRAILER = new URLSearchParams(location.search).has('trailer');
if (TRAILER) {
  let vt = 0; const q: FrameRequestCallback[] = [];
  performance.now = () => vt;
  window.requestAnimationFrame = (cb: FrameRequestCallback) => { q.push(cb); return q.length; };
  (window as any).__vframe = (ms: number) => { vt += ms; for (const f of q.splice(0)) f(vt); };
}
