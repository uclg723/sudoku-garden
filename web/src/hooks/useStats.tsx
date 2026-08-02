/**
 * Statistics context hook — persists local stats to localStorage.
 */
import { useCallback, useEffect, useState } from "react";
import createContextHook from "@nkzw/create-context-hook";

import {
  emptyStats,
  recordCompletion as recordComp,
  recordStart as recordStartFn,
  type Stats,
} from "@/lib/stats";
import type { Difficulty } from "@/lib/sudoku/types";
import { loadJSON, saveJSON } from "@/lib/storage";

const STATS_KEY = "stats";

function useStatsState() {
  const [stats, setStats] = useState<Stats>(() => loadJSON<Stats>(STATS_KEY, emptyStats()));

  useEffect(() => {
    saveJSON(STATS_KEY, stats);
  }, [stats]);

  const recordStart = useCallback((d: Difficulty) => {
    setStats((prev) => recordStartFn(prev, d));
  }, []);

  const recordCompletion = useCallback(
    (d: Difficulty, elapsedMs: number, hintsUsed: number, isDaily: boolean, today: string) => {
      setStats((prev) => recordComp(prev, d, elapsedMs, hintsUsed, isDaily, today));
    },
    [],
  );

  const reset = useCallback(() => setStats(emptyStats()), []);

  return { stats, recordStart, recordCompletion, reset };
}

export const [StatsProvider, useStats] = createContextHook(useStatsState);
