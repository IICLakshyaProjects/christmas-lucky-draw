"use client";

import { useCallback, useEffect, useState } from "react";
import { buKey, type DrawRecord, type Participant } from "@/lib/participants";

/**
 * Shared app state, kept in localStorage so that:
 *  - an accidental refresh during the event loses nothing, and
 *  - the admin panel (/admin) and the draw screen (/) stay in sync live,
 *    even when they are open in different tabs/windows of the same browser.
 */
const STORE = "xmas-lucky-draw-v1";

export type Settings = { title: string; subtitle: string; winnerCount: 1 | 2; excludePrevious: boolean; onePerBU: boolean; sound: boolean };
export const DEFAULT_SETTINGS: Settings = {
  title: "Christmas Lucky Draw",
  subtitle: "Christmas Celebration · 22 December 2026",
  winnerCount: 1,
  excludePrevious: true,
  onePerBU: true, // once someone from a business unit wins, nobody else from that unit can
  sound: true,
};

export type Data = { participants: Participant[]; history: DrawRecord[]; settings: Settings };
const EMPTY: Data = { participants: [], history: [], settings: DEFAULT_SETTINGS };

function read(raw: string | null): Data {
  if (!raw) return EMPTY;
  try {
    const d = JSON.parse(raw);
    return {
      participants: d.participants ?? [],
      history: d.history ?? [],
      settings: { ...DEFAULT_SETTINGS, ...(d.settings ?? {}) },
    };
  } catch {
    return EMPTY; // ignore corrupt storage
  }
}

type Updater<T> = T | ((prev: T) => T);
const apply = <T,>(u: Updater<T>, prev: T): T => (typeof u === "function" ? (u as (p: T) => T)(prev) : u);

export function useLuckyDrawStore() {
  const [loaded, setLoaded] = useState(false);
  const [data, setData] = useState<Data>(EMPTY);

  useEffect(() => {
    setData(read(localStorage.getItem(STORE)));
    setLoaded(true);
    // Another tab (admin ↔ draw screen) changed the data: pick it up.
    const onStorage = (e: StorageEvent) => { if (e.key === STORE) setData(read(e.newValue)); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const update = useCallback((fn: (d: Data) => Data) => {
    setData((prev) => {
      const next = fn(prev);
      try { localStorage.setItem(STORE, JSON.stringify(next)); } catch { /* storage full/blocked */ }
      return next;
    });
  }, []);

  const setParticipants = useCallback((u: Updater<Participant[]>) => update((d) => ({ ...d, participants: apply(u, d.participants) })), [update]);
  const setHistory = useCallback((u: Updater<DrawRecord[]>) => update((d) => ({ ...d, history: apply(u, d.history) })), [update]);
  const setSettings = useCallback((u: Updater<Settings>) => update((d) => ({ ...d, settings: apply(u, d.settings) })), [update]);

  const wonIds = new Set(data.history.flatMap((r) => r.winners.map((w) => w.id)));
  // Units that already have a winner (taken from the log, so it survives re-uploading the list).
  const wonBUs = new Set(data.history.flatMap((r) => r.winners.map(buKey)).filter((k): k is string => k !== null));
  const buBlocked = (p: Participant) => data.settings.onePerBU && buKey(p) !== null && wonBUs.has(buKey(p)!);
  const eligible = data.participants.filter((p) => !(data.settings.excludePrevious && wonIds.has(p.id)) && !buBlocked(p));

  return { loaded, ...data, setParticipants, setHistory, setSettings, wonIds, wonBUs, buBlocked, eligible };
}
