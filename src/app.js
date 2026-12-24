(function () {
  const { run } = JoinEngine;
  const $ = (id) => document.getElementById(id);

  const QUERY = [
    ['select', 'SELECT posts.*, users.*'],
    ['from', 'FROM posts'],
    ['follows', 'JOIN follows ON posts.sender_id = follows.followee_id'],
    ['users', 'JOIN users ON posts.sender_id = users.id'],
    ['where', 'WHERE follows.follower_id = current_user'],
    ['order', 'ORDER BY posts.timestamp DESC'],
    ['limit', 'LIMIT 1000'],
  ];
  // Until the final steps, show only the columns the joins use.
  const KEYS = { posts: ['id', 'sender_id'], follows: ['follower_id', 'followee_id'], users: ['id', 'screen_name'] };

  let frames = [];
  let at = 0;
  let timer = null;

  // Which query line a step belongs to. In "filter first" order, the query's
  // follows and posts lines swap places, since joining works in either direction.
  function lineOf(step) {
    if (step.op === 'from') return step.table === 'posts' ? 'from' : 'follows';
    if (step.op === 'join') return step.table === 'posts' ? 'from' : step.table;
    return step.op;
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function columns(table, op) {
    if (op === 'limit') return Object.keys(JoinData[table][0]);
    if (op === 'order' && table === 'posts') return [...KEYS.posts, 'timestamp'];
    return KEYS[table];
  }

  // rows: running rows. mark(i): class for row i. keys: 'table.column' cells to underline.
  // leaving: a table whose columns are drawn only so the animation can fold them away.
  function tableFigure(title, rows, { tables, op, mark = () => '', keys = [], leaving }) {
    const fig = el('figure');
    const cap = el('figcaption', '', title + ' ');
    cap.append(el('span', '', `${rows.length} row${rows.length === 1 ? '' : 's'}`));
    fig.append(cap);
    if (!rows.length) { fig.append(el('p', 'empty', 'Nothing here yet.')); return fig; }

    const table = el('table');
    const head = el('thead');
    const group = el('tr', 'group');
    const names = el('tr');
    const cls = (t) => t + (t === leaving ? ' leaving' : '');
    tables.forEach((t) => {
      const cols = columns(t, op);
      const th = el('th', cls(t), t);
      th.colSpan = cols.length;
      group.append(th);
      cols.forEach((c) => {
        const name = el('th', cls(t), c);
        name.dataset.col = `${t}.${c}`;
        names.append(name);
      });
    });
    head.append(group, names);
    const body = el('tbody');
    rows.forEach((row, i) => {
      const tr = el('tr', mark(i));
      tr.dataset.row = i;
      tables.forEach((t) => columns(t, op).forEach((c) => {
        const td = el('td', cls(t) + (keys.includes(`${t}.${c}`) ? ' key' : ''), row[t][c]);
        td.dataset.col = `${t}.${c}`;
        tr.append(td);
      }));
      body.append(tr);
    });
    table.append(head, body);
    const wrap = el('div', 'scroll');
    wrap.append(table);
    fig.append(wrap);
    return fig;
  }

  function draw() {
    const f = frames[at];
    const { op, table } = f.step;
    $('note').textContent = f.note;
    $('count').textContent = `${at + 1} of ${frames.length}`;
    $('back').disabled = at === 0;
    $('next').disabled = at === frames.length - 1;
    $('play').textContent = timer ? 'Pause' : 'Play';
    for (const b of $('query').children) {
      if (b.dataset.line === lineOf(f.step)) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
    }

    const inTables = f.input.length ? Object.keys(f.input[0]) : [];
    const outTables = f.output.length ? Object.keys(f.output[0]) : [];
    const inputs = [];
    let mark;
    if (op === 'join') {
      const keys = [f.step.left.join('.')];
      inputs.push(tableFigure('Running result', f.input, {
        tables: inTables, op, keys, mark: (i) => (i === f.active ? 'on' : 'dim'),
      }));
      inputs.push(tableFigure(`Joining ${table}`, JoinData[table].map((r) => ({ [table]: r })), {
        tables: [table], op, keys: [`${table}.${f.step.right}`], mark: (i) => (f.matches.includes(i) ? 'on' : 'dim'),
      }));
      mark = (i) => (i >= f.firstNew ? 'new' : '');
    } else if (op === 'where') {
      inputs.push(tableFigure('Before the filter', f.input, {
        tables: inTables, op, mark: (i) => (f.kept[i] ? '' : 'gone'),
      }));
    }
    $('inputs').replaceChildren(...inputs);
    const title = op === 'limit' ? 'Final result' : op === 'join' ? 'New running result' : 'Running result';
    // SELECT draws the follows columns once more so they can be seen folding away.
    const fold = op === 'select' && Motion.enabled() && inTables.includes('follows');
    const output = fold
      ? tableFigure(title, f.input, { tables: inTables, op, leaving: 'follows' })
      : tableFigure(title, f.output, { tables: outTables, op, mark });
    $('output').replaceChildren(output);
    Motion.play(f, { note: $('note'), inputs, output, fresh: fresh(op) });
  }

  // Columns that first appear at this step.
  function fresh(op) {
    if (op === 'order') return ['posts.timestamp'];
    if (op !== 'limit') return [];
    return Object.keys(JoinData).flatMap((t) => columns(t, 'limit')
      .filter((c) => !columns(t, 'order').includes(c)).map((c) => `${t}.${c}`));
  }

  function go(i) { at = Math.max(0, Math.min(frames.length - 1, i)); draw(); }
  function stop() { clearInterval(timer); timer = null; }
  function reset() {
    stop();
    frames = run(JoinData, { plan: $('plan').value, currentUser: Number($('user').value) });
    go(0);
  }

  QUERY.forEach(([line, text]) => {
    const b = el('button', '', text);
    b.dataset.line = line;
    b.onclick = () => { stop(); go(frames.findIndex((f) => lineOf(f.step) === line)); };
    $('query').append(b);
  });
  JoinData.users.forEach((u) => $('user').append(new Option(`${u.id} (${u.screen_name})`, u.id)));
  $('user').value = '17055506';
  $('user').onchange = $('plan').onchange = reset;
  $('back').onclick = () => { stop(); go(at - 1); };
  $('next').onclick = () => { stop(); go(at + 1); };
  $('play').onclick = () => {
    if (timer) { stop(); draw(); return; }
    if (at === frames.length - 1) at = 0;
    timer = setInterval(() => { if (at >= frames.length - 2) stop(); go(at + 1); }, 2500);
    draw();
  };
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'SELECT') return;
    if (e.key === 'ArrowRight') $('next').click();
    if (e.key === 'ArrowLeft') $('back').click();
  });
  reset();
})();
