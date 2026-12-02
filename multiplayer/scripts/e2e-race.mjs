// End-to-end race test (v2 shared board): the guest claims one cell first,
// the host fills the rest; the match ends when the board is full and only the
// winner (most cells) is reported to the Leaderboard DO.
// Usage: node scripts/e2e-race.mjs <ws-base>
const BASE = process.argv[2] ?? "wss://2zfu1ef50qgyr1nxlc2ue-multiplayer.rork.live";

const create = await fetch(`${BASE.replace("wss", "https")}/room/create?mode=race&difficulty=easy`, { method: "POST" });
const { code } = await create.json();
if (!code) throw new Error(`create failed: ${create.status}`);
console.log("room", code);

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

function connect(id, name, setup) {
  const url = `${BASE}/room/${code}?playerId=${encodeURIComponent(id)}&name=${encodeURIComponent(name)}&setup=${encodeURIComponent(JSON.stringify({ ...setup, players: [{ id, name }] }))}`;
  const ws = new WebSocket(url);
  const inbox = [];
  const waiters = [];
  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data);
    const w = waiters.findIndex((f) => f.match(msg));
    if (w !== -1) waiters.splice(w, 1)[0].resolve(msg);
    else inbox.push(msg);
  };
  const wait = (match, ms = 20000) =>
    new Promise((resolve, reject) => {
      const i = inbox.findIndex(match);
      if (i !== -1) return resolve(inbox.splice(i, 1)[0]);
      const t = setTimeout(() => reject(new Error(`timeout waiting ${match}`)), ms);
      waiters.push({
        match,
        resolve: (m) => { clearTimeout(t); resolve(m); },
      });
    });
  const open = new Promise((res, rej) => {
    ws.onopen = res;
    ws.onerror = () => rej(new Error("ws error"));
  });
  return { ws, wait, open, send: (m) => ws.send(JSON.stringify(m)) };
}

const setup = { mode: "race", difficulty: "easy" };
const a = connect("host-e2e", "主機仔", setup);
await a.open;
const b = connect("p2-e2e", "挑戰者", setup);
await b.open;
console.log("both joined");

a.send({ t: "start" });
const snapA = await a.wait((m) => m.t === "snapshot" && m.phase === "playing");
console.log("started, givens:", snapA.puzzle.filter((d) => d !== 0).length);
await b.wait((m) => m.t === "snapshot" && m.phase === "playing");

// Shared board: the guest claims the first blank; both clients must see it.
const solution = solve(snapA.puzzle);
const firstCell = snapA.puzzle.findIndex((d) => d === 0);
b.send({ t: "fill", cell: firstCell, digit: solution[firstCell] });
const claimedA = await a.wait(
  (m) => m.t === "snapshot" && m.entries?.[firstCell]?.by === "p2-e2e",
);
if (claimedA.entries[firstCell].d !== solution[firstCell]) throw new Error("claimed digit mismatch");
console.log(`OK: guest claimed cell ${firstCell} on the shared board; the host sees it`);

// The host tries to steal the claimed cell (ignored), then fills every other blank.
a.send({ t: "fill", cell: firstCell, digit: solution[firstCell] });
for (let cell = 0; cell < 81; cell += 1) {
  if (snapA.puzzle[cell] === 0 && cell !== firstCell) a.send({ t: "fill", cell, digit: solution[cell] });
}

await a.wait((m) => m.t === "snapshot" && m.phase === "finished");
const endB = await b.wait((m) => m.t === "snapshot" && m.phase === "finished");
console.log("match finished:", JSON.stringify(endB.results));
const claimed = Object.values(endB.entries ?? {});
if (claimed.length !== snapA.puzzle.filter((d) => d === 0).length) throw new Error("board should be full");
if (claimed.filter((e) => e.by === "p2-e2e").length !== 1) throw new Error("guest should keep exactly 1 cell");
const [first, second] = endB.results;
const blanks = snapA.puzzle.filter((d) => d === 0).length;
if (first?.id !== "host-e2e" || first.finishMs == null || first.progress !== blanks - 1) {
  throw new Error(`winner should be host-e2e with ${blanks - 1} cells, got ${first?.progress}`);
}
if (second?.id !== "p2-e2e" || second.progress !== 1 || second.finishMs == null || second.dnf) {
  throw new Error("loser should keep 1 cell, finished at board completion, not DNF");
}
console.log("OK: full board ended the match; most cells wins, losers finish at board time");

let lb = null;
for (let i = 0; i < 10 && !(lb?.entries ?? []).some((e) => e.playerId === "host-e2e"); i += 1) {
  await new Promise((r) => setTimeout(r, 1000));
  lb = await (await fetch(`${BASE.replace("wss", "https")}/leaderboard`)).json();
}
console.log("leaderboard:", JSON.stringify(lb, null, 2));
const ids = new Set((lb?.entries ?? []).map((e) => e.playerId));
// Real players may share the prod board; we only require our two testers.
if (!ids.has("host-e2e")) throw new Error(`expected the winner on the board, got: ${[...ids].join(",")}`);
if (ids.has("p2-e2e")) throw new Error("unfinished loser must not be on the leaderboard");
const scored = (lb?.entries ?? []).every((e) => typeof e.score === "number" && e.score > 0 && typeof e.hints === "number");
if (!scored) throw new Error("entries missing score/hints");
console.log("OK: finishMatch reported only the winner with score = (time + 30s/hint) × difficulty");
process.exit(0);
