// Probe for the /room/<code>/check HTTP pre-check endpoint (browser joins).
// Usage: node scripts/check-probe.mjs <https-base>
const BASE = process.argv[2] ?? "https://multiplayer-431926.rork.app";

const create = await fetch(`${BASE}/room/create?mode=race&difficulty=easy`, { method: "POST" });
const { code } = await create.json();
if (!code) throw new Error(`create failed: ${create.status}`);
console.log("room", code);

let failed = 0;
function expect(name, cond, extra = "") {
  console.log(`${cond ? "PASS" : "FAIL"} ${name}${extra ? ` — ${extra}` : ""}`);
  if (!cond) failed += 1;
}

function withTimeout(p, ms, what) {
  return Promise.race([
    p,
    new Promise((_, rej) => setTimeout(() => rej(new Error(`timeout: ${what}`)), ms)),
  ]);
}

function waitFor(ws, pred) {
  return new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error("timeout waiting snapshot")), 15000);
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (pred(m)) {
        clearTimeout(t);
        res(m);
      }
    };
  });
}

// 1. Before the host ever connects, the room does not exist yet.
let r = await fetch(`${BASE}/room/${code}/check?playerId=guest-1`);
expect("unknown room -> 404", r.status === 404, String(r.status));

// 2. Host connects; now the room exists and a guest may join.
const hostWs = new WebSocket(
  `${BASE.replace("https", "wss")}/room/${code}?playerId=host-1&name=Host&setup=${encodeURIComponent(
    JSON.stringify({ mode: "race", difficulty: "easy", players: [{ id: "host-1", name: "Host" }] }),
  )}`,
);
await withTimeout(
  new Promise((res, rej) => {
    hostWs.onopen = res;
    hostWs.onclose = (e) => rej(new Error(`host closed ${e.code}`));
  }),
  15000,
  "host open",
);
await withTimeout(waitFor(hostWs, (m) => m.t === "snapshot"), 15000, "host snapshot");

// Guest joins too: the server needs 2 players before start is accepted.
const guestWs = new WebSocket(
  `${BASE.replace("https", "wss")}/room/${code}?playerId=guest-1&name=Guest`,
);
await withTimeout(
  new Promise((res, rej) => {
    guestWs.onopen = res;
    guestWs.onclose = (e) => rej(new Error(`guest closed ${e.code}`));
  }),
  15000,
  "guest open",
);
await withTimeout(waitFor(guestWs, (m) => m.t === "snapshot"), 15000, "guest snapshot");

r = await fetch(`${BASE}/room/${code}/check?playerId=guest-1`);
expect("open lobby -> 200", r.status === 200, String(r.status));

// 3. Host is already a member: its own check passes too.
r = await fetch(`${BASE}/room/${code}/check?playerId=host-1`);
expect("host member -> 200", r.status === 200, String(r.status));

// 4. Start the match, then a new player must be refused with 409.
hostWs.send(JSON.stringify({ t: "start" }));
await withTimeout(waitFor(hostWs, (m) => m.t === "snapshot" && m.phase === "playing"), 15000, "playing");
r = await fetch(`${BASE}/room/${code}/check?playerId=late-guest`);
expect("started -> 409 started", r.status === 409 && (r.headers.get("x-battle-reason") ?? "").includes("started"), String(r.status));

// 5. A nonexistent code is 404, not a crash.
r = await fetch(`${BASE}/room/ZZZZ/check?playerId=x`);
expect("bad code -> 404", r.status === 404, String(r.status));

hostWs.close();
guestWs.close();
console.log(failed === 0 ? "ALL PASS" : `${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
