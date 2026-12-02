// Debug helper: join a room by code as a guest, then fill N cells once the
// match starts. Used to play an opponent against the emulator/app.
// Usage: node scripts/join-fill.mjs <ws-base> <code> <playerId> <name> <fills>
const [BASE, code, id, name, fillArg] = process.argv.slice(2);
const FILLS = Number(fillArg ?? 5);
if (!BASE || !code || !id || !name) throw new Error("usage: node join-fill.mjs <ws-base> <code> <id> <name> [fills]");

function solve(grid) {
  const g = grid.slice();
  const peek = (i) => {
    const r = Math.floor(i / 9), c = i % 9;
    let used = 0;
    for (let k = 0; k < 9; k += 1) {
      used |= 1 << g[r * 9 + k];
      used |= 1 << g[k * 9 + c];
      used |= 1 << g[(Math.floor(r / 3) * 3 + Math.floor(k / 3)) * 9 + (Math.floor(c / 3) * 3 + (k % 3))];
    }
    return used;
  };
  const go = () => {
    const i = g.indexOf(0);
    if (i === -1) return true;
    const used = peek(i);
    for (let d = 1; d <= 9; d += 1) {
      if (!(used & (1 << d))) {
        g[i] = d;
        if (go()) return true;
        g[i] = 0;
      }
    }
    return false;
  };
  if (!go()) throw new Error("unsolvable");
  return g;
}

const url = `${BASE}/room/${code}?playerId=${encodeURIComponent(id)}&name=${encodeURIComponent(name)}`;
const ws = new WebSocket(url);
let latest = null;
const inbox = [];
const waiters = [];
ws.onmessage = (e) => {
  const msg = JSON.parse(e.data);
  latest = msg;
  const w = waiters.findIndex((f) => f.match(msg));
  if (w !== -1) waiters.splice(w, 1)[0].resolve(msg);
  else inbox.push(msg);
};
const wait = (match, ms = 30000) =>
  new Promise((resolve, reject) => {
    const i = inbox.findIndex(match);
    if (i !== -1) return resolve(inbox.splice(i, 1)[0]);
    const t = setTimeout(() => reject(new Error("timeout")), ms);
    waiters.push({ match, resolve: (m) => { clearTimeout(t); resolve(m); } });
  });
await new Promise((res, rej) => {
  ws.onopen = res;
  ws.onerror = () => rej(new Error("ws error"));
});
console.log("joined", code);

const start = await wait((m) => m.t === "snapshot" && (m.phase === "playing" || m.phase === "lobby"));
if (start.phase !== "playing") {
  console.log("waiting for host to start…");
  await wait((m) => m.t === "snapshot" && m.phase === "playing", 120000);
}
console.log("playing");

// Draft phase (garden): pick the first free digit whenever it is my turn.
if (latest.draft) {
  for (let k = 0; k < 9; k += 1) {
    if (latest.draft?.order?.[latest.draft.idx] === id) {
      const taken = new Set((latest.draft?.taken ?? []).map((tk) => tk.digit));
      const d = [1, 2, 3, 4, 5, 6, 7, 8, 9].find((d) => !taken.has(d));
      ws.send(JSON.stringify({ t: "pick", digit: d }));
      await new Promise((r) => setTimeout(r, 800));
    } else break;
  }
  await wait((m) => m.t === "snapshot" && m.phase === "playing" && !m.draft, 30000);
}

const puzzle = latest.puzzle ?? [];
const solution = solve(puzzle);
let filled = 0;
for (let cell = 0; cell < 81 && filled < FILLS; cell += 1) {
  if (puzzle[cell] === 0 && !latest.entries?.[cell]) {
    ws.send(JSON.stringify({ t: "fill", cell, digit: solution[cell] }));
    filled += 1;
    await new Promise((r) => setTimeout(r, 400));
  }
}
console.log(`filled ${filled} cells as ${name} (${id})`);
await new Promise((r) => setTimeout(r, 1500));
console.log("entries on shared board:", JSON.stringify(latest.entries));
process.exit(0);
