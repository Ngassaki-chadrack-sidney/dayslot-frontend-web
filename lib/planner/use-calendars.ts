"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";

import {
  addDaysToKey,
  dateAndTimeToIso,
  isoToTime,
  toDateKey,
} from "@/components/planner/planner-data";
import { createClient } from "@/lib/supabase/client";

import {
  fetchCalendarSources,
  setCalendarVisibility,
  setCalendarWriteTarget,
} from "./api";
import {
  disconnectGoogleAccount,
  getGoogleConnectUrl,
  syncGoogleCalendars,
} from "./google-calendar";
import type { IcsEvent } from "./ics";
import type { CalendarEvent } from "./types";

const STORAGE_KEY = "dayslot.ics.calendars.v1";

export type IcsProvider = "google" | "apple" | "other";

export type IcsSubscription = {
  id: string;
  name: string;
  url: string;
  provider: IcsProvider;
  color: string;
  visible: boolean;
};

const PALETTE = [
  "#0ea5e9",
  "#8b5cf6",
  "#f59e0b",
  "#10b981",
  "#ec4899",
  "#f97316",
  "#14b8a6",
];

function normalizeUrl(input: string) {
  const trimmed = input.trim();
  if (/^webcal:\/\//i.test(trimmed)) {
    return trimmed.replace(/^webcal:\/\//i, "https://");
  }
  return trimmed;
}

function loadSubscriptions(): IcsSubscription[] {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as IcsSubscription[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => item && item.id && item.url);
  } catch {
    return [];
  }
}

function saveSubscriptions(subscriptions: IcsSubscription[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(subscriptions));
}

export function useCalendarSources(
  userId: string,
  startKey: string,
  endKey: string,
) {
  const [supabase] = useState(() => createClient());
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["calendar-sources", userId, startKey, endKey],
    queryFn: () =>
      fetchCalendarSources(
        supabase,
        userId,
        dateAndTimeToIso(startKey, "00:00"),
        dateAndTimeToIso(addDaysToKey(endKey, 1), "00:00"),
      ),
    staleTime: 30_000,
  });

  async function invalidateSources() {
    await queryClient.invalidateQueries({
      queryKey: ["calendar-sources", userId],
    });
  }

  async function toggleVisible(id: string, visible: boolean) {
    await setCalendarVisibility(supabase, id, visible);
    await invalidateSources();
  }

  async function connectGoogle() {
    const url = await getGoogleConnectUrl(supabase);
    window.location.assign(url);
  }

  async function syncGoogle() {
    const result = await syncGoogleCalendars(supabase);
    await invalidateSources();
    return result;
  }

  async function disconnectGoogle(accountId: string) {
    await disconnectGoogleAccount(supabase, accountId);
    await invalidateSources();
  }

  async function setWriteTarget(accountId: string, calendarId: string | null) {
    await setCalendarWriteTarget(supabase, accountId, calendarId);
    await invalidateSources();
  }

  return {
    accounts: query.data?.accounts ?? [],
    calendars: query.data?.calendars ?? [],
    events: query.data?.events ?? [],
    isPending: query.isPending,
    error: query.error,
    refetch: query.refetch,
    toggleVisible,
    connectGoogle,
    syncGoogle,
    disconnectGoogle,
    setWriteTarget,
  };
}

export function useIcsSubscriptions() {
  const [subscriptions, setSubscriptions] = useState<IcsSubscription[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setSubscriptions(loadSubscriptions());
    setReady(true);
  }, []);

  function persist(next: IcsSubscription[]) {
    setSubscriptions(next);
    saveSubscriptions(next);
  }

  function addSubscription(input: {
    name: string;
    url: string;
    provider: IcsProvider;
  }) {
    const url = normalizeUrl(input.url);
    const next: IcsSubscription = {
      id: crypto.randomUUID(),
      name: input.name.trim() || "Calendrier",
      url,
      provider: input.provider,
      color: PALETTE[subscriptions.length % PALETTE.length],
      visible: true,
    };
    persist([...subscriptions, next]);
    return next;
  }

  function removeSubscription(id: string) {
    persist(subscriptions.filter((item) => item.id !== id));
  }

  function toggleSubscription(id: string, visible: boolean) {
    persist(
      subscriptions.map((item) =>
        item.id === id ? { ...item, visible } : item,
      ),
    );
  }

  return {
    subscriptions,
    ready,
    addSubscription,
    removeSubscription,
    toggleSubscription,
  };
}

function toCalendarEvent(
  event: IcsEvent,
  subscription: IcsSubscription,
): CalendarEvent {
  return {
    id: `ics-${subscription.id}-${event.id}`,
    title: event.title,
    date: toDateKey(new Date(event.startsAt)),
    start: isoToTime(event.startsAt),
    end: isoToTime(event.endsAt),
    calendar: subscription.name,
    color: subscription.color,
    source: "ics",
    allDay: event.allDay,
    readOnly: true,
  };
}

export function useIcsEvents(
  subscriptions: IcsSubscription[],
  startKey: string,
  endKey: string,
) {
  const visible = useMemo(
    () => subscriptions.filter((item) => item.visible),
    [subscriptions],
  );

  const signature = visible
    .map((item) => `${item.id}:${item.url}`)
    .sort()
    .join("|");

  const query = useQuery({
    queryKey: ["ics-events", signature, startKey, endKey],
    enabled: visible.length > 0,
    queryFn: async () => {
      const startIso = dateAndTimeToIso(startKey, "00:00");
      const endIso = dateAndTimeToIso(addDaysToKey(endKey, 1), "00:00");

      const results = await Promise.all(
        visible.map(async (subscription) => {
          const params = new URLSearchParams({
            url: subscription.url,
            start: startIso,
            end: endIso,
          });
          try {
            const response = await fetch(`/api/calendars/ics?${params}`);
            if (!response.ok) return [] as CalendarEvent[];
            const data = (await response.json()) as { events?: IcsEvent[] };
            return (data.events ?? []).map((event) =>
              toCalendarEvent(event, subscription),
            );
          } catch {
            return [] as CalendarEvent[];
          }
        }),
      );

      return results.flat();
    },
    staleTime: 60_000,
  });

  return {
    events: query.data ?? [],
    isFetching: query.isFetching,
    refetch: query.refetch,
  };
}
