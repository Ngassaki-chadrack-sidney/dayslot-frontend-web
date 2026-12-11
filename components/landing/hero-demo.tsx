"use client";

import { CalendarCheck2, CheckCircle2, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, useReducedMotion } from "motion/react";
import * as m from "motion/react-m";

import { t } from "@/lib/motion";

type DemoTask = {
  id: number;
  title: string;
  meta: string;
};

type Point = { x: number; y: number };

type Geometry = {
  input: Point;
  button: Point;
  start: Point;
};

const DEMO_TASKS = [
  { title: "Appeler le dentiste", meta: "10 min" },
  { title: "Préparer la démo produit", meta: "45 min" },
  { title: "Répondre aux emails", meta: "15 min" },
  { title: "Séance de sport", meta: "30 min" },
  { title: "Relire la présentation", meta: "20 min" },
];

const pause = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

export function HeroDemo() {
  const reduce = useReducedMotion();
  const [tasks, setTasks] = useState<DemoTask[]>([]);
  const [draft, setDraft] = useState("");
  const [typing, setTyping] = useState(false);
  const [clicking, setClicking] = useState(false);
  const [cursor, setCursor] = useState<Point | null>(null);
  const [geometry, setGeometry] = useState<Geometry | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const measure = () => {
      const input = inputRef.current;
      const button = buttonRef.current;
      if (!input || !button) return;

      const stageRect = stage.getBoundingClientRect();
      const scale = stage.offsetWidth ? stageRect.width / stage.offsetWidth : 1;

      const center = (element: HTMLElement): Point => {
        const rect = element.getBoundingClientRect();
        return {
          x:
            (rect.left - stageRect.left) / scale +
            rect.width / scale / 2,
          y:
            (rect.top - stageRect.top) / scale +
            rect.height / scale / 2,
        };
      };

      setGeometry({
        input: center(input),
        button: center(button),
        start: {
          x: stage.offsetWidth * 0.18,
          y: stage.offsetHeight * 0.16,
        },
      });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  useEffect(() => {
    if (reduce || !geometry) return;

    let cancelled = false;

    const run = async () => {
      while (!cancelled) {
        setTasks([]);
        setDraft("");
        setTyping(false);
        setClicking(false);
        setCursor(geometry.start);
        await pause(900);
        if (cancelled) return;

        for (let index = 0; index < DEMO_TASKS.length; index++) {
          const task = DEMO_TASKS[index];
          setDraft("");
          setCursor(geometry.input);
          await pause(780);
          if (cancelled) return;

          setClicking(true);
          await pause(140);
          setClicking(false);
          setTyping(true);

          for (let char = 1; char <= task.title.length; char++) {
            if (cancelled) return;
            setDraft(task.title.slice(0, char));
            await pause(34 + (index % 3) * 8);
          }

          if (cancelled) return;
          setTyping(false);
          await pause(420);
          if (cancelled) return;

          setCursor(geometry.button);
          await pause(700);
          if (cancelled) return;

          setClicking(true);
          await pause(150);
          setClicking(false);

          setTasks((previous) => [
            ...previous,
            { id: index + 1, ...task },
          ]);
          setDraft("");
          await pause(1150);
        }

        await pause(2000);
      }
    };

    run();

    return () => {
      cancelled = true;
    };
  }, [geometry, reduce]);

  const visibleTasks: DemoTask[] = reduce
    ? DEMO_TASKS.map((task, index) => ({ id: index + 1, ...task }))
    : tasks;

  const remaining = visibleTasks.length;

  return (
    <div
      ref={stageRef}
      className="relative flex h-full flex-col overflow-hidden bg-gradient-to-b from-card to-background p-3 sm:p-5"
    >
      <div className="flex items-center justify-between pb-2 sm:pb-3">
        <div className="flex items-center gap-2">
          <span className="grid size-7 place-items-center rounded-lg bg-primary/10 text-primary sm:size-8">
            <CalendarCheck2 className="size-3.5 sm:size-4" />
          </span>
          <div className="flex flex-col leading-tight">
            <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              Aujourd&apos;hui
            </span>
            <span className="text-xs font-semibold tracking-tight sm:text-sm">
              Ma journée
            </span>
          </div>
        </div>
        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary sm:px-2.5 sm:py-1 sm:text-xs">
          {remaining === 0
            ? "Prête"
            : `${remaining} tâche${remaining > 1 ? "s" : ""}`}
        </span>
      </div>

      <ul className="flex min-h-0 flex-1 flex-col gap-1.5">
        <AnimatePresence initial={false}>
          {visibleTasks.length === 0 && (
            <m.li
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-border/70 text-center text-[11px] text-muted-foreground sm:text-xs"
            >
              Les tâches apparaissent ici…
            </m.li>
          )}

          {visibleTasks.map((task) => (
            <m.li
              key={task.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{
                opacity: 0,
                height: 0,
                transition: { ...t.fast, duration: 0.18 },
              }}
              transition={t.base}
              className="overflow-hidden"
            >
              <div className="flex items-center gap-2.5 rounded-xl border border-border/70 bg-background/70 px-2.5 py-2 sm:px-3 sm:py-2.5">
                <CheckCircle2 className="size-4 shrink-0 text-primary sm:size-5" />
                <span className="min-w-0 flex-1 truncate text-[11px] font-medium sm:text-sm">
                  {task.title}
                </span>
                <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:text-[11px]">
                  {task.meta}
                </span>
              </div>
            </m.li>
          ))}
        </AnimatePresence>
      </ul>

      <div className="mt-2 flex items-center gap-2 rounded-xl border border-dashed border-border px-2.5 py-1.5 sm:mt-3 sm:px-3">
        <div
          ref={inputRef}
          className={
            typing
              ? "flex h-7 min-w-0 flex-1 items-center text-[11px] text-foreground sm:h-8 sm:text-sm"
              : "flex h-7 min-w-0 flex-1 items-center text-[11px] text-muted-foreground sm:h-8 sm:text-sm"
          }
        >
          {draft ? (
            <span className="truncate">
              {draft}
              <span className="ml-0.5 inline-block h-3.5 w-px animate-pulse bg-primary align-middle" />
            </span>
          ) : (
            <span className="truncate">Ajouter une tâche…</span>
          )}
        </div>
        <div
          ref={buttonRef}
          className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground sm:size-8"
        >
          <Plus className="size-3.5 sm:size-4" />
        </div>
      </div>

      {!reduce && cursor && (
        <m.div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 z-20"
          initial={false}
          animate={{
            x: cursor.x,
            y: cursor.y,
            scale: clicking ? 0.82 : 1,
            opacity: 1,
          }}
          transition={{
            x: { duration: 0.65, ease: "easeInOut" },
            y: { duration: 0.65, ease: "easeInOut" },
            scale: { duration: 0.12, ease: "easeOut" },
            opacity: { duration: 0.2 },
          }}
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            className="-translate-x-0.5 -translate-y-0.5 drop-shadow-md"
          >
            <path
              d="M4 2.5 4 18.2l3.3-4.2 2.3 5.3 2.7-1.2-2.3-5.2H16L4 2.5Z"
              fill="#111827"
              stroke="#ffffff"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          </svg>
        </m.div>
      )}
    </div>
  );
}
