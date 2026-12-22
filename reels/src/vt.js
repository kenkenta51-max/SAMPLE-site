// virtual-time shim injected before page scripts
(() => {
  let now = 0, id = 0; const q = []; let timers = [];
  const realST = window.setTimeout.bind(window);
  performance.now = () => now;
  const D0 = 1797000000000; Date.now = () => D0 + now;
  window.requestAnimationFrame = cb => { q.push([++id, cb]); return id; };
  window.cancelAnimationFrame = i => { const k = q.findIndex(e => e[0] === i); if (k >= 0) q.splice(k, 1); };
  window.setTimeout = (cb, ms = 0, ...a) => { timers.push({ id: ++id, t: now + ms, cb, a }); return id; };
  window.clearTimeout = i => { timers = timers.filter(t => t.id !== i); };
  window.setInterval = (cb, ms = 0, ...a) => { timers.push({ id: ++id, t: now + ms, cb, a, iv: Math.max(ms, 1) }); return id; };
  window.clearInterval = window.clearTimeout;
  window.__step = dt => {
    now += dt;
    const due = timers.filter(t => t.t <= now).sort((a, b) => a.t - b.t);
    for (const t of due) {
      if (t.iv) t.t += t.iv; else timers = timers.filter(x => x !== t);
      try { typeof t.cb === 'function' && t.cb(...t.a); } catch (e) { console.error(e); }
    }
    const c = q.splice(0);
    for (const [, cb] of c) { try { cb(now); } catch (e) { console.error(e); } }
  };
})();
