/**
 * BattleScreen — the multiplayer hub: lobby (mode/difficulty, create, join
 * by code, quick match, weekly leaderboard), matchmaking, the waiting room,
 * and the in-battle views.
 */
import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Check, Copy, Swords, Trophy, Users } from "lucide-react";

import { ActionButton } from "@/components/ActionButton";
import { useSettings } from "@/hooks/useSettings";
import { difficultyLabel, type StringKey } from "@/lib/i18n";
import { fetchLeaderboard, type LbResponse } from "@/lib/battle/client";
import type { BattleDifficulty, BattleError, BattleMode } from "@/lib/battle/types";
import { useBattle } from "@/lib/battle/useBattle";
import { formatTime } from "@/lib/stats";
import { cn } from "@/lib/utils";

import { playerColor } from "./BattleBoard";
import { BattlePlayView } from "./BattlePlayView";

const DIFFICULTIES: BattleDifficulty[] = ["easy", "medium", "hard", "expert"];

// ---------- weekly leaderboard ----------

export function LeaderboardPanel({ myId, refreshKey }: { myId: string; refreshKey: number }) {
  const { t, settings } = useSettings();
  const [data, setData] = useState<LbResponse | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchLeaderboard()
      .then((d) => {
        if (alive) {
          setError(false);
          setData(d);
        }
      })
      .catch(() => {
        if (alive) setError(true);
      });
    return () => {
      alive = false;
    };
  }, [refreshKey]);

  return (
    <section className="w-full rounded-2xl bg-card p-4 ring-1 ring-border">
      <div className="mb-2 flex items-center gap-2">
        <Trophy size={18} className="text-amber-500" />
        <h2 className="text-base font-bold text-foreground">{t("lbTitle")}</h2>
      </div>
      <p className="mb-3 text-xs text-muted-foreground">{t("lbSubtitle")}</p>
      {error ? (
        <p className="py-4 text-center text-sm text-muted-foreground">{t("fatalLost")}</p>
      ) : !data ? (
        <div className="space-y-2 py-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-9 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      ) : data.entries.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted-foreground">{t("lbEmpty")}</p>
      ) : (
        <div className="flex flex-col gap-1">
          {data.entries.slice(0, 100).map((row) => {
            const isMe = row.playerId === myId;
            return (
              <div
                key={`${row.playerId}-${row.rank}`}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm",
                  isMe ? "bg-primary/10 ring-1 ring-primary/30" : "bg-muted/40",
                )}
              >
                <span className="w-6 text-center text-xs font-bold tabular-nums text-muted-foreground">{row.rank}</span>
                <span className="min-w-0 flex-1 truncate font-semibold text-foreground">
                  {row.name}
                  {isMe && <span className="ml-1 text-xs font-normal text-muted-foreground">({t("lbYou")})</span>}
                </span>
                <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                  {difficultyLabel(settings.language, row.difficulty)}
                </span>
                <span className="w-14 shrink-0 text-right text-xs tabular-nums text-muted-foreground">
                  {formatTime(row.finishMs)}
                </span>
                <span className="w-16 shrink-0 text-right text-sm font-bold tabular-nums text-primary">
                  {Math.round(row.score)} {t("lbPts")}
                </span>
              </div>
            );
          })}
        </div>
      )}
      <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground/70">{t("lbScoreNote")}</p>
    </section>
  );
}

// ---------- lobby ----------

function Lobby({ battle }: { battle: ReturnType<typeof useBattle> }) {
  const { t, settings } = useSettings();
  const navigate = useNavigate();
  const [mode, setMode] = useState<BattleMode>("race");
  const [difficulty, setDifficulty] = useState<BattleDifficulty>("medium");
  const [nameDraft, setNameDraft] = useState(battle.nickname);
  const [code, setCode] = useState("");
  const [lbKey] = useState(0);
  const [joinError, setJoinError] = useState<string | null>(null);

  const needsName = battle.nickname.trim().length === 0;

  return (
    <div className="flex w-full max-w-md flex-col gap-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate({ to: "/" })}
          className="rounded-xl p-2 text-muted-foreground hover:bg-accent"
          aria-label={t("backHome")}
        >
          <ArrowLeft size={22} />
        </button>
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
            <Swords size={24} className="text-primary" />
            {t("battleTitle")}
          </h1>
          <p className="text-xs text-muted-foreground">{t("battleTagline")}</p>
        </div>
      </div>

      {/* Nickname */}
      <div className="rounded-2xl bg-card p-4 ring-1 ring-border">
        <label className="mb-1.5 block text-sm font-semibold text-foreground" htmlFor="battle-nickname">
          {t("nicknameLabel")}
        </label>
        <input
          id="battle-nickname"
          value={nameDraft}
          onChange={(e) => setNameDraft(e.target.value)}
          onBlur={() => battle.setNickname(nameDraft)}
          placeholder={t("nicknamePlaceholder")}
          maxLength={24}
          className="w-full rounded-xl bg-background px-3 py-2.5 text-base text-foreground ring-1 ring-border focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        />
      </div>

      {/* Mode */}
      <div className="grid grid-cols-2 gap-3">
        {(["race", "garden"] as BattleMode[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={cn(
              "rounded-2xl p-4 text-left ring-1 transition-all active:scale-[0.98]",
              mode === m ? "bg-primary/10 ring-2 ring-primary/50" : "bg-card ring-border hover:bg-accent",
            )}
          >
            <p className="flex items-center gap-1.5 font-bold text-foreground">
              {m === "garden" ? <span>🌻</span> : <span>🏁</span>}
              {t(m === "race" ? "modeRace" : "modeGarden")}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {t(m === "race" ? "modeRaceDesc" : "modeGardenDesc")}
            </p>
          </button>
        ))}
      </div>

      {/* Difficulty */}
      <div className="flex gap-2">
        {DIFFICULTIES.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setDifficulty(d)}
            className={cn(
              "flex-1 rounded-xl py-2.5 text-sm font-semibold transition-all active:scale-95",
              difficulty === d ? "bg-primary text-primary-foreground" : "bg-card text-foreground ring-1 ring-border hover:bg-accent",
            )}
          >
            {difficultyLabel(settings.language, d)}
          </button>
        ))}
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-2.5">
        <ActionButton
          variant="primary"
          fullWidth
          icon={<Swords size={20} />}
          disabled={needsName}
          onClick={() => battle.createRoom(mode, difficulty)}
        >
          {t("createRoom")}
        </ActionButton>
        <ActionButton
          variant="secondary"
          fullWidth
          icon={<Users size={20} />}
          disabled={needsName}
          onClick={() => battle.quickMatch(mode, difficulty)}
        >
          {t("quickMatch")}
        </ActionButton>
        <div className="flex gap-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 4))}
            placeholder={t("roomCodePlaceholder")}
            inputMode="text"
            autoCapitalize="characters"
            maxLength={4}
            className="min-w-0 flex-1 rounded-xl bg-card px-3 py-2.5 text-center text-lg font-bold tracking-[0.3em] text-foreground ring-1 ring-border focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          />
          <ActionButton
            variant="secondary"
            disabled={needsName || code.trim().length !== 4}
            onClick={() => {
              setJoinError(null);
              void battle.joinRoom(code).then((ok) => {
                if (!ok) setJoinError("err");
              });
            }}
          >
            {t("joinRoom")}
          </ActionButton>
        </div>
        {joinError && battle.fatal && <p className="text-center text-sm text-destructive">{fatalText(battle.fatal, t)}</p>}
      </div>

      <LeaderboardPanel myId={battle.playerId} refreshKey={lbKey} />
    </div>
  );
}

// ---------- matchmaking ----------

function Matchmaking({ battle }: { battle: ReturnType<typeof useBattle> }) {
  const { t } = useSettings();
  return (
    <div className="flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-6 px-6 text-center">
      <div className="relative">
        <div className="h-16 w-16 animate-spin rounded-full border-4 border-muted border-t-primary" />
      </div>
      <div>
        <p className="text-lg font-bold text-foreground">{t("quickWaiting")}</p>
        <p className="mt-1 text-sm tabular-nums text-muted-foreground">
          {battle.matchmakingSeconds}s · {battle.queueCount} {t("inQueueCount")}
        </p>
      </div>
      <ActionButton variant="ghost" onClick={battle.cancelMatchmaking}>
        {t("cancel")}
      </ActionButton>
    </div>
  );
}

// ---------- waiting room ----------

function WaitingRoom({ battle }: { battle: ReturnType<typeof useBattle> }) {
  const { t } = useSettings();
  const snap = battle.snapshot;
  if (!snap) return null;
  const isHost = snap.hostId === snap.you;

  return (
    <div className="flex w-full max-w-md flex-col gap-5">
      <div className="rounded-2xl bg-card p-5 text-center ring-1 ring-border">
        <p className="text-sm text-muted-foreground">{t("roomCodePlaceholder")}</p>
        <p className="my-2 text-4xl font-bold tracking-[0.35em] text-foreground">{snap.code}</p>
        <CopyCodeButton code={snap.code} />
        <p className="mt-2 text-xs text-muted-foreground">{t("shareCodeHint")}</p>
      </div>

      <div className="rounded-2xl bg-card p-4 ring-1 ring-border">
        <p className="mb-2 text-sm font-semibold text-foreground">
          {t("playersInRoom")} · {snap.players.length}/4
        </p>
        <div className="flex flex-col gap-1.5">
          {snap.players.map((p) => (
            <div key={p.id} className="flex items-center gap-2.5 rounded-lg bg-muted/40 px-3 py-2 text-sm">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: playerColor(snap.players, p.id) }} />
              <span className="flex-1 truncate font-semibold text-foreground">
                {p.name}
                {p.id === snap.you && <span className="ml-1 text-xs font-normal text-muted-foreground">({t("lbYou")})</span>}
              </span>
              {p.host && <span className="text-xs text-muted-foreground">★</span>}
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2.5">
        {isHost ? (
          <ActionButton variant="primary" fullWidth disabled={snap.players.length < 2} onClick={battle.startMatch}>
            {t("startBattle")}
          </ActionButton>
        ) : (
          <p className="text-center text-sm text-muted-foreground">{t("waitingHost")}</p>
        )}
        <ActionButton variant="ghost" fullWidth onClick={battle.leave}>
          {t("leaveRoom")}
        </ActionButton>
      </div>
    </div>
  );
}

function CopyCodeButton({ code }: { code: string }) {
  const { t } = useSettings();
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="mx-auto flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-muted-foreground hover:bg-accent"
      onClick={() => {
        void navigator.clipboard?.writeText(code).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      }}
    >
      {copied ? <Check size={14} className="text-green-600" /> : <Copy size={14} />}
      <span className="sr-only">{copied ? t("gotIt") : t("joinRoom")}</span>
    </button>
  );
}

// ---------- helpers ----------

function fatalText(fatal: BattleError, t: (k: StringKey) => string): string {
  switch (fatal) {
    case "roomFull":
      return t("fatalRoomFull");
    case "matchStarted":
      return t("fatalMatchStarted");
    case "roomNotFound":
      return t("fatalNotFound");
    case "noPlayers":
      return t("fatalNoPlayers");
    default:
      return t("fatalLost");
  }
}

// ---------- container ----------

export function BattleScreen() {
  const battle = useBattle();
  const { t } = useSettings();
  const [confirmLeave, setConfirmLeave] = useState(false);

  const snap = battle.snapshot;

  // Fatal errors during matchmaking / joining show as an overlay card.
  const showFatal = battle.fatal != null && battle.screen !== "room";

  let body: React.ReactNode;
  if (battle.screen === "matchmaking") {
    body = <Matchmaking battle={battle} />;
  } else if (battle.screen === "room" && snap) {
    if (snap.phase === "lobby") {
      body = <WaitingRoom battle={battle} />;
    } else {
      body = (
        <div className="flex w-full max-w-md flex-col gap-3">
          <BattlePlayView
            snapshot={snap}
            elapsedMs={battle.elapsedMs}
            draftDeadlineIn={battle.draftDeadlineIn}
            lastWrong={battle.lastWrong}
            onPick={battle.pickDigit}
            onFill={battle.fillCell}
            onHint={battle.useHint}
          />
          {snap.phase === "finished" ? (
            <div className="flex w-full flex-col gap-2.5">
              <ActionButton variant="primary" fullWidth onClick={battle.backToLobby}>
                {t("backHome")}
              </ActionButton>
            </div>
          ) : (
            <ActionButton variant="ghost" fullWidth onClick={() => setConfirmLeave(true)}>
              {t("leaveRoom")}
            </ActionButton>
          )}
        </div>
      );
    }
  } else {
    body = <Lobby battle={battle} />;
  }

  return (
    <div className="flex min-h-dvh flex-col items-center px-4 py-6">
      {body}

      {/* Retry / reconnect banner */}
      {battle.screen === "room" && battle.conn === "retrying" && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-foreground/90 px-4 py-2 text-sm text-background shadow-lg">
          {t("reconnecting")}
        </div>
      )}

      {/* Leave confirmation */}
      {confirmLeave && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 p-6">
          <div className="w-full max-w-xs animate-fade-up rounded-2xl bg-card p-5 text-center shadow-xl ring-1 ring-border">
            <p className="font-bold text-foreground">{t("confirmLeave")}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t("confirmLeaveDesc")}</p>
            <div className="mt-4 flex flex-col gap-2">
              <ActionButton variant="destructive" fullWidth onClick={battle.leave}>
                {t("leaveRoom")}
              </ActionButton>
              <ActionButton variant="ghost" fullWidth onClick={() => setConfirmLeave(false)}>
                {t("stay")}
              </ActionButton>
            </div>
          </div>
        </div>
      )}

      {/* Fatal error card */}
      {showFatal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 p-6">
          <div className="w-full max-w-xs animate-fade-up rounded-2xl bg-card p-5 text-center shadow-xl ring-1 ring-border">
            <p className="font-bold text-foreground">{fatalText(battle.fatal!, t)}</p>
            <div className="mt-4">
              <ActionButton variant="primary" fullWidth onClick={battle.backToLobby}>
                {t("gotIt")}
              </ActionButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
