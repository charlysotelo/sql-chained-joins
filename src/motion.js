// Animates the change each step makes, after app.js has drawn the step's tables.
// Cells carry data-col ("table.column") and rows carry data-row (row index),
// so a cell can be found again in another table and flown there.
// Nothing here changes what a step shows: with reduced motion, or in a browser
// without the Web Animations API, the page just skips straight to each state.
(function (root) {
  const EASE = 'cubic-bezier(.2, .7, .2, 1)';
  const reduce = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : { matches: true };
  let running = [];
  let layer = null;

  const enabled = () => !reduce.matches && typeof Element !== 'undefined' && 'animate' in Element.prototype;

  function stop() {
    running.forEach((a) => a.cancel());
    running = [];
    if (layer) layer.replaceChildren();
  }

  function anim(el, keyframes, opts) {
    const a = el.animate(keyframes, { easing: EASE, fill: 'backwards', ...opts });
    running.push(a);
    return a;
  }

  const rowOf = (fig, i) => fig && fig.querySelector(`tbody tr[data-row="${i}"]`);
  const rowsOf = (fig) => (fig ? [...fig.querySelectorAll('tbody tr')] : []);
  const cells = (tr) => (tr ? [...tr.querySelectorAll('td')] : []);
  const cellOf = (tr, col) => tr && tr.querySelector(`td[data-col="${col}"]`);

  // A copy of a cell's value flies from src to dst. dst stays hidden until it lands.
  function fly(src, dst, delay, duration = 600) {
    if (!src || !dst) return;
    if (!layer) {
      layer = document.createElement('div');
      layer.className = 'motion-layer';
      layer.setAttribute('aria-hidden', 'true');
      document.body.append(layer);
    }
    const s = src.getBoundingClientRect();
    const d = dst.getBoundingClientRect();
    const look = getComputedStyle(dst);
    const ghost = document.createElement('div');
    ghost.className = 'ghost';
    ghost.textContent = dst.textContent;
    Object.assign(ghost.style, {
      left: `${s.left}px`, top: `${s.top}px`, width: `${d.width}px`, height: `${d.height}px`,
      padding: look.padding, font: look.font, color: look.color, background: look.backgroundColor,
    });
    layer.append(ghost);
    anim(dst, [{ opacity: 0 }, { opacity: 0 }], { duration: delay + duration });
    const a = anim(ghost, [
      { transform: 'translate(0, 0)', opacity: 0 },
      { transform: 'translate(0, 0)', opacity: 1, offset: 0.1 },
      { transform: `translate(${d.left - s.left}px, ${d.top - s.top}px)`, opacity: 1 },
    ], { delay, duration, fill: 'both' });
    a.onfinish = () => ghost.remove();
  }

  // Rows slide in one after another.
  function enter(trs, delay = 0) {
    trs.forEach((tr, i) => cells(tr).forEach((td) => anim(td, [
      { opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' },
    ], { delay: delay + i * 70, duration: 420 })));
  }

  // A highlighted cell lights up from the dimmed look. Colors come from the
  // stylesheet, so the animation follows the light or dark theme.
  function light(tds, delay = 0) {
    const muted = getComputedStyle(document.documentElement).getPropertyValue('--muted').trim();
    tds.forEach((td) => {
      const look = getComputedStyle(td);
      anim(td, [
        { backgroundColor: 'rgba(0, 0, 0, 0)', color: muted }, { backgroundColor: look.backgroundColor, color: look.color },
      ], { delay, duration: 320 });
    });
  }

  function from(f, { output }) {
    enter(rowsOf(output));
  }

  // The current row and its matches light up. Each match makes a new row:
  // the running row's values and the matched row's values fly down and meet.
  // A row with no match shakes and the output stays as it was.
  function join(f, { inputs, output }) {
    const [runFig, tableFig] = inputs;
    const active = rowOf(runFig, f.active);
    light(cells(active));
    f.matches.forEach((m) => light(cells(rowOf(tableFig, m)), 120));
    if (!f.matches.length) {
      cells(active).forEach((td) => anim(td, [
        { transform: 'none' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' },
        { transform: 'translateX(-4px)' }, { transform: 'translateX(3px)' }, { transform: 'none' },
      ], { delay: 320, duration: 480, easing: 'ease-in-out' }));
      return;
    }
    const prefix = `${f.step.table}.`;
    rowsOf(output).filter((tr) => Number(tr.dataset.row) >= f.firstNew).forEach((tr, k) => {
      const match = rowOf(tableFig, f.matches[k]);
      cells(tr).forEach((td, j) => {
        const src = td.dataset.col.startsWith(prefix) ? match : active;
        fly(cellOf(src, td.dataset.col), td, 280 + k * 220 + j * 30);
      });
    });
  }

  // Dropped rows are struck through, then the rows that stay fly down.
  function where(f, { inputs, output }) {
    const before = rowsOf(inputs[0]);
    const kept = [];
    before.forEach((tr, i) => {
      if (f.kept[i]) { kept.push(tr); return; }
      const tds = cells(tr);
      tds.forEach((td, j) => {
        anim(td, [{ backgroundSize: '0% 1px', opacity: 1 }, { backgroundSize: '100% 1px', opacity: 0.5 }],
          { delay: 150 + i * 60 + (j * 360) / tds.length, duration: 360 / tds.length + 40, easing: 'linear' });
      });
    });
    rowsOf(output).forEach((tr, k) => {
      cells(tr).forEach((td, j) => fly(cellOf(kept[k], td.dataset.col), td, 650 + k * 140 + j * 25));
    });
  }

  // The follows columns fade, then fold away.
  function select(f, { output }) {
    const leaving = [...output.querySelectorAll('.leaving')];
    leaving.forEach((el) => {
      const look = getComputedStyle(el);
      const a = anim(el, [
        { opacity: 1, fontSize: look.fontSize, paddingLeft: look.paddingLeft, paddingRight: look.paddingRight },
        { opacity: 0, fontSize: look.fontSize, paddingLeft: look.paddingLeft, paddingRight: look.paddingRight, offset: 0.45 },
        { opacity: 0, fontSize: '0px', paddingLeft: '0px', paddingRight: '0px' },
      ], { delay: 250, duration: 900, fill: 'both' });
      a.onfinish = () => el.remove();
    });
  }

  // The timestamps appear, then each row slides from its old place to its new one.
  function order(f, { output, fresh }) {
    const trs = rowsOf(output);
    const tops = trs.map((tr) => tr.getBoundingClientRect().top);
    trs.forEach((tr, n) => {
      cells(tr).forEach((td) => {
        if (fresh.includes(td.dataset.col)) {
          anim(td, [{ opacity: 0 }, { opacity: 1 }], { duration: 350 });
        }
      });
      const was = f.input.indexOf(f.output[n]);
      if (was < 0 || was === n) return;
      const dy = tops[was] - tops[n];
      cells(tr).forEach((td) => anim(td, [{ transform: `translateY(${dy}px)` }, { transform: 'none' }],
        { delay: 450, duration: 750 }));
    });
  }

  // The rest of the columns appear, and the finished result glows once.
  function limit(f, { output, fresh }) {
    const cols = [...output.querySelectorAll('thead tr:last-child th')].map((th) => th.dataset.col);
    output.querySelectorAll('[data-col]').forEach((el) => {
      if (!fresh.includes(el.dataset.col)) return;
      anim(el, [{ opacity: 0, transform: 'translateX(-6px)' }, { opacity: 1, transform: 'none' }],
        { delay: cols.indexOf(el.dataset.col) * 60, duration: 420 });
    });
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
    anim(output, [
      { boxShadow: '0 0 0 0 transparent' },
      { boxShadow: `0 0 0 3px ${accent}`, offset: 0.4 },
      { boxShadow: '0 0 0 0 transparent' },
    ], { delay: 300, duration: 1200 });
  }

  const STEPS = { from, join, where, select, order, limit };

  // frame: the step's frame from JoinEngine. figs: { note, inputs, output, fresh }.
  function play(f, figs) {
    stop();
    if (!enabled()) return;
    anim(figs.note, [{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 300 });
    const step = STEPS[f.step.op];
    if (step) step(f, { fresh: [], ...figs });
  }

  root.Motion = { play, stop, enabled };
})(globalThis);
