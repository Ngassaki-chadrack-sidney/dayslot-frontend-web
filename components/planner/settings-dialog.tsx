"use client";

import { Settings, UserRound, X } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ProfileRow, UserSettingsRow } from "@/lib/planner/types";
import { cn } from "@/lib/utils";

type SettingsPatch = {
  full_name: string | null;
  timezone: string;
  locale: string;
};

type PreferencesPatch = {
  rollover_enabled: boolean;
  rollover_position: string;
  week_start: number;
  time_format: string;
};

export function SettingsDialog({
  email,
  profile,
  settings,
  onSave,
  onClose,
}: {
  email: string;
  profile: ProfileRow;
  settings: UserSettingsRow;
  onSave: (
    profilePatch: SettingsPatch,
    preferencesPatch: PreferencesPatch,
  ) => Promise<void>;
  onClose: () => void;
}) {
  const [fullName, setFullName] = useState(profile.full_name ?? "");
  const [timezone, setTimezone] = useState(profile.timezone || "Europe/Paris");
  const [locale, setLocale] = useState(profile.locale || "fr");
  const [rolloverEnabled, setRolloverEnabled] = useState(
    settings.rollover_enabled,
  );
  const [rolloverPosition, setRolloverPosition] = useState(
    settings.rollover_position || "top",
  );
  const [weekStart, setWeekStart] = useState(String(settings.week_start ?? 1));
  const [timeFormat, setTimeFormat] = useState(settings.time_format || "24h");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const trimmedTimezone = timezone.trim();
    try {
      Intl.DateTimeFormat("fr", { timeZone: trimmedTimezone });
    } catch {
      setError("Indique un fuseau horaire valide, par exemple Europe/Paris.");
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          full_name: fullName.trim() || null,
          timezone: trimmedTimezone,
          locale,
        },
        {
          rollover_enabled: rolloverEnabled,
          rollover_position: rolloverPosition,
          week_start: Number(weekStart),
          time_format: timeFormat,
        },
      );
      onClose();
    } catch {
      setError("Impossible d'enregistrer les paramètres. Réessaie.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center">
      <button
        type="button"
        aria-label="Fermer les paramètres"
        onClick={onClose}
        className="absolute inset-0 bg-background/70 backdrop-blur-sm"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Paramètres"
        className="ds-rise-sm relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl border border-border bg-background shadow-2xl sm:max-w-lg sm:rounded-2xl"
      >
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border/60 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary">
              <Settings className="size-4" />
            </span>
            <div>
              <p className="text-sm font-semibold">Paramètres</p>
              <p className="text-[11px] text-muted-foreground">
                Ton profil et tes préférences dayslot.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="grid size-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-4" />
          </button>
        </header>

        <form
          onSubmit={submit}
          className="flex min-h-0 flex-1 flex-col"
          id="settings-form"
        >
          <div className="planner-scroll flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 py-4">
            <section className="flex flex-col gap-3">
              <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                <UserRound className="size-3.5" />
                Profil
              </h3>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="settings-name"
                  className="text-[11px] font-medium text-muted-foreground"
                >
                  Nom complet
                </label>
                <Input
                  id="settings-name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Ton nom"
                  maxLength={80}
                  className="h-8 text-[13px]"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="settings-email"
                  className="text-[11px] font-medium text-muted-foreground"
                >
                  E-mail
                </label>
                <Input
                  id="settings-email"
                  value={email}
                  readOnly
                  disabled
                  className="h-8 text-[13px] disabled:opacity-70"
                />
                <p className="text-[10px] text-muted-foreground">
                  L&apos;e-mail de connexion ne se modifie pas ici.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="settings-timezone"
                    className="text-[11px] font-medium text-muted-foreground"
                  >
                    Fuseau horaire
                  </label>
                  <Input
                    id="settings-timezone"
                    value={timezone}
                    onChange={(event) => setTimezone(event.target.value)}
                    placeholder="Europe/Paris"
                    className="h-8 text-[13px]"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="settings-locale"
                    className="text-[11px] font-medium text-muted-foreground"
                  >
                    Langue
                  </label>
                  <select
                    id="settings-locale"
                    value={locale}
                    onChange={(event) => setLocale(event.target.value)}
                    className="flex h-8 w-full rounded-md border border-input bg-background px-2 text-[13px] shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    <option value="fr">Français</option>
                    <option value="en">English</option>
                  </select>
                </div>
              </div>
            </section>

            <section className="flex flex-col gap-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Préférences
              </h3>

              <div className="flex items-start justify-between gap-3 rounded-lg border border-border/70 bg-muted/20 p-3">
                <div className="min-w-0">
                  <p className="text-[13px] font-medium">
                    Rollover automatique
                  </p>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    Reporte les tâches non terminées sur aujourd&apos;hui.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={rolloverEnabled}
                  aria-label="Rollover automatique"
                  onClick={() => setRolloverEnabled((value) => !value)}
                  className={cn(
                    "relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    rolloverEnabled ? "bg-primary" : "bg-muted",
                  )}
                >
                  <span
                    className={cn(
                      "absolute top-0.5 size-4 rounded-full bg-white shadow transition-transform",
                      rolloverEnabled ? "left-4" : "left-0.5",
                    )}
                  />
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="settings-rollover-position"
                    className="text-[11px] font-medium text-muted-foreground"
                  >
                    Position du rollover
                  </label>
                  <select
                    id="settings-rollover-position"
                    value={rolloverPosition}
                    disabled={!rolloverEnabled}
                    onChange={(event) =>
                      setRolloverPosition(event.target.value)
                    }
                    className="flex h-8 w-full rounded-md border border-input bg-background px-2 text-[13px] shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-60"
                  >
                    <option value="top">En haut de la journée</option>
                    <option value="bottom">En bas de la journée</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="settings-week-start"
                    className="text-[11px] font-medium text-muted-foreground"
                  >
                    Début de semaine
                  </label>
                  <select
                    id="settings-week-start"
                    value={weekStart}
                    onChange={(event) => setWeekStart(event.target.value)}
                    className="flex h-8 w-full rounded-md border border-input bg-background px-2 text-[13px] shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    <option value="1">Lundi</option>
                    <option value="0">Dimanche</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="settings-time-format"
                    className="text-[11px] font-medium text-muted-foreground"
                  >
                    Format de l&apos;heure
                  </label>
                  <select
                    id="settings-time-format"
                    value={timeFormat}
                    onChange={(event) => setTimeFormat(event.target.value)}
                    className="flex h-8 w-full rounded-md border border-input bg-background px-2 text-[13px] shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    <option value="24h">24 heures</option>
                    <option value="12h">12 heures</option>
                  </select>
                </div>
              </div>
            </section>

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-[11px] font-medium text-destructive"
              >
                {error}
              </p>
            )}
          </div>

          <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-border/60 px-4 py-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={saving}
            >
              Annuler
            </Button>
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </footer>
        </form>
      </div>
    </div>
  );
}
