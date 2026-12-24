// Runs the timeline query one step at a time and records a frame for each step.
// A running row is { posts: {...}, follows: {...}, users: {...} }: one part per joined table.
(function (root) {
  const PLANS = {
    written: [
      { op: 'from', table: 'posts' },
      { op: 'join', table: 'follows', left: ['posts', 'sender_id'], right: 'followee_id' },
      { op: 'join', table: 'users', left: ['posts', 'sender_id'], right: 'id' },
      { op: 'where' }, { op: 'select' }, { op: 'order' }, { op: 'limit' },
    ],
    // Same query, but filter first and start from the current user's follows.
    filterFirst: [
      { op: 'from', table: 'follows' },
      { op: 'where' },
      { op: 'join', table: 'posts', left: ['follows', 'followee_id'], right: 'sender_id' },
      { op: 'join', table: 'users', left: ['posts', 'sender_id'], right: 'id' },
      { op: 'select' }, { op: 'order' }, { op: 'limit' },
    ],
  };

  const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

  function joinNote(step, value, n) {
    const [t, c] = step.left;
    const start = `This row has ${t}.${c} = ${value}. `;
    const col = `${step.table}.${step.right}`;
    if (n === 0) return start + `No ${col} matches, so the row is dropped.`;
    if (n === 1) return start + `One ${col} matches, so the row gets wider.`;
    return start + `${n} rows in ${step.table} match, so the row is copied ${n} times, once per match.`;
  }

  function run(data, { plan = 'written', currentUser, limit = 1000 }) {
    const frames = [];
    let rows = [];
    PLANS[plan].forEach((step, stepIndex) => {
      const add = (f) => frames.push({ step, stepIndex, input: rows, ...f });

      if (step.op === 'from') {
        rows = data[step.table].map((r) => ({ [step.table]: r }));
        frames.push({ step, stepIndex, input: [], output: rows,
          note: `Start with every row of ${step.table}. This is the running result.` });
      } else if (step.op === 'join') {
        const out = [];
        const [t, c] = step.left;
        rows.forEach((row, active) => {
          const matches = [];
          data[step.table].forEach((r, i) => { if (r[step.right] === row[t][c]) matches.push(i); });
          const firstNew = out.length;
          matches.forEach((i) => out.push({ ...row, [step.table]: data[step.table][i] }));
          add({ active, matches, firstNew, output: out.slice(), note: joinNote(step, row[t][c], matches.length) });
        });
        if (!rows.length) add({ active: -1, matches: [], firstNew: 0, output: [], note: 'There are no rows left to match.' });
        rows = out;
      } else if (step.op === 'where') {
        const kept = rows.map((r) => r.follows.follower_id === currentUser);
        const out = rows.filter((_, i) => kept[i]);
        add({ kept, output: out,
          note: `Keep rows where follows.follower_id = ${currentUser}: ${out.length} of ${count(rows.length, 'row')} stay.` });
        rows = out;
      } else if (step.op === 'select') {
        const out = rows.map((r) => ({ posts: r.posts, users: r.users }));
        add({ output: out, note: 'Keep only the posts and users columns. The follows columns did their job and go away.' });
        rows = out;
      } else if (step.op === 'order') {
        const out = rows.slice().sort((a, b) => b.posts.timestamp - a.posts.timestamp);
        add({ output: out, note: 'Sort by posts.timestamp, newest first.' });
        rows = out;
      } else if (step.op === 'limit') {
        const out = rows.slice(0, limit);
        add({ output: out, note: out.length
          ? `Keep at most ${limit} rows. There are only ${out.length}, so this is the finished timeline.`
          : 'No rows survived, so this timeline is empty.' });
        rows = out;
      }
    });
    return frames;
  }

  const api = { run, PLANS };
  if (typeof module !== 'undefined') module.exports = api;
  else root.JoinEngine = api;
})(globalThis);
