// Matchmaker UX probe: queue-count broadcasts and the solo-waiter release.
// Usage: node scripts/matchmaker-probe.mjs [ws-base]
const BASE = process.argv[2] ?? "wss://2zfu1ef50qgyr1nxlc2ue-multiplayer.rork.live";

function connect(id, name, mode = "race", difficulty = "hard") {
  const url = `${BASE}/matchmake?mode=${mode}&difficulty=${difficulty}&playerId=${id}&name=${encodeURIComponent(name)}`;
  const ws = new WebSocket(url);
  const got = [];
  const waiters = [];
  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data);
    const i = waiters.findIndex((f) => f.match(msg));
    if (i !== -1) waiters.splice(i, 1)[0].resolve(msg);
    else got.push(msg);
  };
  const wait = (match, ms = 40000) =>
    new Promise((resolve, reject) => {
      const i = got.findIndex(match);
      if (i !== -1) return resolve(got.splice(i, 1)[0]);
      const t = setTimeout(() => reject(new Error("timeout")), ms);
      waiters.push({ match, resolve: (m) => { clearTimeout(t); resolve(m); } });
    });
  return { ws, wait, got, closeCode: new Promise((res) => { ws.onclose = (e) => res(e.code); }) };
}

// 1. Solo waiter is released after WAIT_MS instead of waiting forever.
const solo = connect("solo-probe", "獨孤俠");
await new Promise((r) => setTimeout(r, 1500));
const queued1 = solo.got.find((m) => m.t === "queued");
console.log("solo queued count:", queued1?.count);
const soloMsg = await solo.wait((m) => m.t === "solo", 30000);
const code = await solo.closeCode;
console.log("solo released with message + close", code);
if (code !== 4010) throw new Error(`expected close 4010, got ${code}`);

// 2. A second waiter receives the count update.
const a = connect("a-probe", "阿甲");
await new Promise((r) => setTimeout(r, 1000));
const b = connect("b-probe", "阿乙");
const qa = await a.wait((m) => m.t === "queued" && m.count >= 2);
console.log("after second join, A sees:", qa.count, "in queue");
// Clean up: leave the queue so the pair doesn't start a match.
for (const c of [a, b]) { try { c.ws.close(1000, "bye"); } catch { /* ok */ } }
console.log("OK: queue counts broadcast and solo waiters released");
process.exit(0);
