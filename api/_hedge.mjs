// The chain's node now and then sits on a request for six to ten seconds while the next one is answered at once.
// So a read that has not been answered in time is asked again alongside the first, and the first good answer wins.
// Only for reads: nothing that goes through here changes state.
export function hedge(ask, { after = [1500, 3500], good = (r) => r && r.status === 200 } = {}) {
  return new Promise((ok, fail) => {
    const timers = []; let open = 0, last = null, err = null, done = false;
    const end = (fn, v) => { if (done) return; done = true; timers.forEach(clearTimeout); fn(v); };
    const go = () => {
      open++;
      Promise.resolve().then(ask).then((r) => { if (good(r)) return end(ok, r); last = r; }, (e) => { err = e; }).then(() => {
        // a refusal is the caller's to retry, with its own pause
        if (--open === 0 && !done) end(last ? ok : fail, last || err);
      });
    };
    go();
    after.forEach((ms) => timers.push(setTimeout(() => { if (!done) go(); }, ms)));
  });
}
