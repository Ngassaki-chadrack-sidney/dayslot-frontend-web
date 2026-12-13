"use client";

import { Pause, Play, RotateCcw } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const DEFAULT_FOCUS_SECONDS = 25 * 60;
const MAX_FOCUS_MINUTES = 999;
const FOCUS_PRESETS = [5, 15, 25, 45, 60];

type TimerState = {
  duration: number;
  remainingMs: number;
  /** Heure de fin (ms epoch) quand le minuteur tourne, sinon `null`. */
  endsAt: number | null;
};

type FocusTimerValue = {
  duration: number;
  remaining: number;
  running: boolean;
  toggle: () => void;
  pause: () => void;
  reset: () => void;
  setDuration: (seconds: number) => void;
};

const FocusTimerContext = createContext<FocusTimerValue | null>(null);

/**
 * Garde le minuteur en vie au-dessus des vues : changer d'onglet « Tâches /
 * Agenda » démonte la Timebox mais pas ce provider. Le temps restant est calculé
 * à partir de l'heure de fin, donc un onglet en arrière-plan ne le décale pas.
 */
export function FocusTimerProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [timer, setTimer] = useState<TimerState>({
    duration: DEFAULT_FOCUS_SECONDS,
    remainingMs: DEFAULT_FOCUS_SECONDS * 1000,
    endsAt: null,
  });
  const alarmRef = useRef<HTMLAudioElement | null>(null);
  const { endsAt } = timer;

  const stopAlarm = useCallback(() => {
    const alarm = alarmRef.current;
    if (!alarm) return;
    alarm.pause();
    alarm.currentTime = 0;
  }, []);

  useEffect(() => {
    if (endsAt === null) {
      return;
    }

    let done = false;

    const sync = () => {
      if (done) return;
      const left = endsAt - Date.now();

      if (left > 0) {
        const remainingMs = Math.ceil(left / 1000) * 1000;
        setTimer((current) =>
          current.remainingMs === remainingMs
            ? current
            : { ...current, remainingMs },
        );
        return;
      }

      done = true;
      setTimer((current) => ({ ...current, remainingMs: 0, endsAt: null }));
      const alarm = alarmRef.current;
      if (alarm) {
        alarm.currentTime = 0;
        alarm.play().catch(() => {});
      }
    };

    // Le timeout unique sonne à l'heure même quand le navigateur ralentit
    // l'intervalle d'un onglet caché ; l'intervalle ne sert qu'à l'affichage.
    const timeout = window.setTimeout(sync, Math.max(0, endsAt - Date.now()));
    const interval = window.setInterval(sync, 250);
    document.addEventListener("visibilitychange", sync);

    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [endsAt]);

  const pause = useCallback(() => {
    stopAlarm();
    setTimer((current) =>
      current.endsAt === null
        ? current
        : {
            ...current,
            remainingMs: Math.max(0, current.endsAt - Date.now()),
            endsAt: null,
          },
    );
  }, [stopAlarm]);

  const toggle = useCallback(() => {
    stopAlarm();
    setTimer((current) => {
      if (current.endsAt !== null) {
        return {
          ...current,
          remainingMs: Math.max(0, current.endsAt - Date.now()),
          endsAt: null,
        };
      }
      const remainingMs = current.remainingMs || current.duration * 1000;
      return { ...current, remainingMs, endsAt: Date.now() + remainingMs };
    });
  }, [stopAlarm]);

  const reset = useCallback(() => {
    stopAlarm();
    setTimer((current) => ({
      ...current,
      remainingMs: current.duration * 1000,
      endsAt: null,
    }));
  }, [stopAlarm]);

  const setDuration = useCallback(
    (seconds: number) => {
      stopAlarm();
      setTimer({
        duration: seconds,
        remainingMs: seconds * 1000,
        endsAt: null,
      });
    },
    [stopAlarm],
  );

  const value = useMemo(
    () => ({
      duration: timer.duration,
      remaining: Math.ceil(timer.remainingMs / 1000),
      running: timer.endsAt !== null,
      toggle,
      pause,
      reset,
      setDuration,
    }),
    [timer, toggle, pause, reset, setDuration],
  );

  return (
    <FocusTimerContext.Provider value={value}>
      {children}
      <audio
        ref={alarmRef}
        src="/sounds/alarm.wav"
        preload="auto"
        className="hidden"
        aria-hidden="true"
      />
    </FocusTimerContext.Provider>
  );
}

function useFocusTimer() {
  const value = useContext(FocusTimerContext);
  if (!value) {
    throw new Error("useFocusTimer doit être utilisé dans FocusTimerProvider.");
  }
  return value;
}

function formatFocusClock(total: number) {
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function clampFocusSeconds(minutes: number, seconds: number) {
  const safeMinutes = Math.min(
    MAX_FOCUS_MINUTES,
    Math.max(0, Number.isFinite(minutes) ? Math.floor(minutes) : 0),
  );
  const safeSeconds = Math.min(
    59,
    Math.max(0, Number.isFinite(seconds) ? Math.floor(seconds) : 0),
  );
  return safeMinutes * 60 + safeSeconds;
}

export function FocusTimer() {
  const { duration, remaining, running, toggle, pause, reset, setDuration } =
    useFocusTimer();
  const [editing, setEditing] = useState(false);
  const [minutesInput, setMinutesInput] = useState("25");
  const [secondsInput, setSecondsInput] = useState("00");

  function openEditor() {
    pause();
    setMinutesInput(String(Math.floor(duration / 60)));
    setSecondsInput(String(duration % 60).padStart(2, "0"));
    setEditing(true);
  }

  function applyDuration(seconds: number) {
    if (seconds <= 0) {
      return;
    }
    setDuration(seconds);
    setEditing(false);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    applyDuration(
      clampFocusSeconds(
        Number.parseInt(minutesInput || "0", 10),
        Number.parseInt(secondsInput || "0", 10),
      ),
    );
  }

  return (
    <div className="flex shrink-0 items-center justify-between gap-2 border-t planner-line px-3 py-2.5">
      <div className="relative flex min-w-0 items-center gap-1.5">
        {editing && (
          <>
            <button
              type="button"
              aria-label="Fermer le réglage du timer"
              tabIndex={-1}
              onClick={() => setEditing(false)}
              className="fixed inset-0 z-40 cursor-default"
            />
            <form
              onSubmit={handleSubmit}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setEditing(false);
                }
              }}
              className="absolute bottom-full left-0 z-50 mb-2 w-60 rounded-xl border bg-popover p-3 text-popover-foreground shadow-lg"
            >
              <p className="text-[11px] font-semibold">Durée du focus</p>
              <div className="mt-2 flex items-end gap-1.5">
                <label className="flex-1">
                  <span className="text-[10px] font-medium text-muted-foreground">
                    Minutes
                  </span>
                  <Input
                    autoFocus
                    inputMode="numeric"
                    value={minutesInput}
                    onChange={(event) =>
                      setMinutesInput(
                        event.target.value.replace(/\D/g, "").slice(0, 3),
                      )
                    }
                    className="mt-1 h-8 px-2 text-center text-[13px] tabular-nums"
                  />
                </label>
                <span className="pb-1.5 text-[13px] text-muted-foreground">
                  :
                </span>
                <label className="w-16">
                  <span className="text-[10px] font-medium text-muted-foreground">
                    Secondes
                  </span>
                  <Input
                    inputMode="numeric"
                    value={secondsInput}
                    onChange={(event) =>
                      setSecondsInput(
                        event.target.value.replace(/\D/g, "").slice(0, 2),
                      )
                    }
                    className="mt-1 h-8 px-2 text-center text-[13px] tabular-nums"
                  />
                </label>
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                {FOCUS_PRESETS.map((minutes) => (
                  <button
                    key={minutes}
                    type="button"
                    onClick={() => applyDuration(minutes * 60)}
                    className={cn(
                      "rounded-md border border-border/70 px-2 py-1 text-[11px] font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      duration === minutes * 60 &&
                        "border-primary/40 bg-primary/10 text-primary",
                    )}
                  >
                    {minutes} min
                  </button>
                ))}
              </div>
              <div className="mt-2.5 flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="rounded-md px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-foreground px-2.5 py-1 text-[11px] font-semibold text-background transition-colors hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Valider
                </button>
              </div>
            </form>
          </>
        )}
        <button
          type="button"
          onClick={reset}
          aria-label="Réinitialiser le timer"
          title="Réinitialiser"
          className="grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <RotateCcw className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={openEditor}
          aria-label="Modifier la durée du timer"
          title="Modifier la durée"
          className="flex min-w-0 flex-col items-start rounded-md px-1 py-0.5 text-left leading-tight transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            Focus
          </span>
          <span className="text-[13px] font-semibold tabular-nums">
            {formatFocusClock(remaining)}
          </span>
        </button>
      </div>
      <button
        type="button"
        onClick={toggle}
        aria-label={running ? "Mettre le timer en pause" : "Démarrer le timer"}
        title={running ? "Pause" : "Démarrer"}
        className="grid size-9 shrink-0 place-items-center rounded-full bg-foreground text-background shadow-sm transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        {running ? (
          <Pause className="size-3.5 fill-current" />
        ) : (
          <Play className="size-3.5 fill-current" />
        )}
      </button>
    </div>
  );
}
