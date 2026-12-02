// Browser battle demo: two real browsers play one match on the deployed web
// app — the guest fills a few cells first (they appear on the host's board in
// the guest's colour), then the host solves everything and wins; the guest
// sees the Game Over results screen.
//
// The preview page is server-rendered, so clicks only work once React has
// hydrated; headless hydration timing is erratic, so every step verifies its
// effect and retries, clicking via JS when Playwright's actionability checks
// keep failing.
// Usage: node scripts/browser-battle-demo.mjs <site-url>
import { mkdir } from "node:fs/promises";

const SITE = process.argv[2] ?? "https://2zfu1ef50qgyr1nxlc2ue-web.rork.live";
const OUT = ".rork/tmp/battle-demo";
const { chromium } = await import("/usr/local/lib/node_modules/playwright/index.mjs");

// Same solver the e2e race script uses.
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

// Seeds identity + Chinese UI, and taps the page's own WebSocket so the test
// can read snapshots (puzzle, phase) and send fills through the real client.
function init({ id, name }) {
  try {
    sessionStorage.setItem("rorkQA", "1");
    localStorage.setItem("sudoku-garden:settings", JSON.stringify({ language: "zh-TW" }));
  } catch {}
  window.__battle = { snap: null, sockets: [], wsEvents: [] };
  const Orig = window.WebSocket;
  function Wrapped(url, protocols) {
    const ws = protocols === undefined ? new Orig(url) : new Orig(url, protocols);
    window.__battle.wsEvents.push(`new ${String(url).slice(0, 70)}`);
    if (String(url).includes("/room/")) {
      window.__battle.sockets.push(ws);
      ["open", "error", "close"].forEach((ev) =>
        ws.addEventListener(ev, () => window.__battle.wsEvents.push(`${ev} ${ws.readyState}`)),
      );
      ws.addEventListener("message", (e) => {
        try {
          const m = JSON.parse(String(e.data));
          if (m.t === "snapshot") window.__battle.snap = m;
        } catch {}
      });
    }
    return ws;
  }
  Wrapped.prototype = Orig.prototype;
  Wrapped.CONNECTING = 0;
  Wrapped.OPEN = 1;
  Wrapped.CLOSING = 2;
  Wrapped.CLOSED = 3;
  window.WebSocket = Wrapped;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch();
const viewport = { width: 390, height: 844 };

async function player(id, name) {
  const ctx = await browser.newContext({ viewport, isMobile: true, hasTouch: true });
  await ctx.addInitScript(init, { id, name });
  const page = await ctx.newPage();
  await page.goto(`${SITE}/battle`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#battle-nickname", { timeout: 30_000 });

  // Wait for hydration: click a difficulty pill until it reacts, then restore
  // the default. Also types the nickname (the SSR page starts with it empty).
  const click = (text) =>
    page.evaluate(
      (t) => [...document.querySelectorAll("button")].find((x) => x.textContent.trim() === t)?.click(),
      text,
    );
  const active = (text) =>
    page.evaluate((t) => {
      const b = [...document.querySelectorAll("button")].find((x) => x.textContent.trim() === t);
      return !!b && b.className.includes("bg-primary");
    }, text);

  for (let i = 0; i < 30; i += 1) {
    await page.fill("#battle-nickname", name);
    await page.evaluate(() => document.getElementById("battle-nickname")?.blur());
    await click("簡單");
    await sleep(400);
    if (await active("簡單")) break;
  }
  if (!(await active("簡單"))) throw new Error("page never became interactive");
  await click("中等"); // default difficulty back

  // Confirm the nickname actually saved (the lobby re-enables its buttons).
  for (let i = 0; i < 10; i += 1) {
    if (await page.evaluate(() => localStorage.getItem("sudoku-garden.battle.nickname") === name)) break;
    await page.fill("#battle-nickname", name);
    await page.evaluate(() => document.getElementById("battle-nickname")?.blur());
    await sleep(500);
  }
  return page;
}

try {
  const host = await player("webdemo-winner", "示範阿姐");

  // Host opens a room (race · medium), verified by the room code arriving.
  let code = "";
  for (let i = 0; i < 15 && !code; i += 1) {
    await host.evaluate(() => [...document.querySelectorAll("button")].find((x) => x.textContent.trim() === "開房")?.click());
    for (let j = 0; j < 10 && !code; j += 1) {
      await sleep(1000);
      code = (await host.evaluate(() => window.__battle?.snap?.code ?? "")) ?? "";
    }
  }
  if (!code) {
    console.log("DEBUG:", JSON.stringify(await host.evaluate(() => ({
      wsEvents: window.__battle.wsEvents,
      body: document.body.innerText.slice(0, 80),
      nick: localStorage.getItem("sudoku-garden.battle.nickname"),
    }))));
    throw new Error("room code never arrived");
  }
  console.log("room:", code);

  // Only now load the guest browser: a second open page seems to throttle
  // the first one's event handling in headless mode.
  const guest = await player("webdemo-loser", "示範細妹");

  // Guest joins by code, verified by the host seeing two players.
  const codeInput = guest.getByPlaceholder("房間碼");
  for (let i = 0; i < 10; i += 1) {
    const inRoom = await guest.evaluate(() => document.body.innerText.includes("分享呢個房間碼"));
    const two = await host.evaluate(() => (window.__battle?.snap?.players?.length ?? 0) >= 2);
    if (inRoom || two) break;
    await codeInput.fill(code);
    await guest.evaluate(() => [...document.querySelectorAll("button")].find((x) => x.textContent.trim() === "加入")?.click());
    await sleep(1500);
  }
  await host.waitForFunction(() => window.__battle?.snap?.players?.length >= 2, null, { timeout: 20_000 });

  // Host starts; both pages must reach the playing phase.
  for (let i = 0; i < 10; i += 1) {
    await host.evaluate(() => [...document.querySelectorAll("button")].find((x) => x.textContent.trim() === "開始對戰")?.click());
    const playing = await guest.evaluate(() => window.__battle?.snap?.phase === "playing");
    if (playing) break;
    await sleep(1500);
  }
  await host.waitForFunction(() => window.__battle?.snap?.phase === "playing", null, { timeout: 20_000 });
  console.log("match started");

  // Guest fills the first few blanks: the host must see them live in the
  // guest's colour via oppEntries — the “rival is closing in” moment.
  const puzzle = await host.evaluate(() => window.__battle.snap.puzzle);
  const solution = solve(puzzle);
  const fills = [];
  for (let cell = 0; cell < 81; cell += 1) {
    if (puzzle[cell] === 0) fills.push({ t: "fill", cell, digit: solution[cell] });
  }
  const guestFills = fills.slice(0, 4);
  await guest.evaluate((msgs) => {
    const ws = window.__battle.sockets.find((s) => s.readyState === 1);
    if (!ws) throw new Error("no open room socket");
    for (const m of msgs) ws.send(JSON.stringify(m));
  }, guestFills);
  await host.waitForFunction(
    () => Object.values(window.__battle?.snap?.oppEntries ?? {}).some((arr) => arr.some((v) => v > 0)),
    null,
    { timeout: 20_000 },
  );
  await host.waitForTimeout(600);
  await mkdir(OUT, { recursive: true });
  await host.screenshot({ path: `${OUT}/oppdigits.png` });
  console.log("captured: opponent digits live on the host board");

  // Host solves the whole board through the real client socket; the server
  // judges every fill and ends the match on the first finisher.
  await host.evaluate((msgs) => {
    const ws = window.__battle.sockets.find((s) => s.readyState === 1);
    if (!ws) throw new Error("no open room socket");
    for (const m of msgs) ws.send(JSON.stringify(m));
  }, fills);

  // First finisher ends the match for everyone.
  await host.waitForFunction(() => window.__battle?.snap?.phase === "finished", null, { timeout: 30_000 });
  await guest.waitForFunction(() => window.__battle?.snap?.phase === "finished", null, { timeout: 30_000 });
  console.log("match finished — both browsers see the results");

  // Let the balloons rise before capturing.
  await host.waitForTimeout(3200);
  await host.screenshot({ path: `${OUT}/winner.png` });
  await guest.screenshot({ path: `${OUT}/gameover.png` });

  const results = await host.evaluate(() => window.__battle.snap.results);
  console.log("results:", JSON.stringify(results));
} finally {
  await browser.close().catch(() => {});
}
