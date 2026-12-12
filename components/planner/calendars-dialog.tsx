"use client";

import {
  CalendarDays,
  Globe2,
  Link2,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  Unlink,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import type { CalendarAccountRow, CalendarRow } from "@/lib/planner/types";
import type { IcsProvider, IcsSubscription } from "@/lib/planner/use-calendars";

import { ConfirmDialog } from "./confirm-dialog";

const PROVIDER_LABEL: Record<IcsProvider, string> = {
  google: "Google",
  apple: "Apple",
  other: "Autre",
};

const PROVIDER_DOT: Record<IcsProvider, string> = {
  google: "bg-sky-500",
  apple: "bg-slate-500",
  other: "bg-violet-500",
};

const ACCOUNT_STATUS_LABEL: Record<string, string> = {
  active: "Connecté",
  needs_reauth: "À reconnecter",
  error: "Erreur de synchro",
};

function formatLastSync(value: string | null) {
  if (!value) return "jamais synchronisé";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "jamais synchronisé";
  return `synchro ${date.toLocaleString("fr-FR", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  })}`;
}

export function CalendarsDialog({
  subscriptions,
  ready,
  accounts,
  calendars,
  isFetching,
  onAdd,
  onRemove,
  onToggle,
  onToggleServer,
  onRefresh,
  onConnectGoogle,
  onSyncGoogle,
  onDisconnectGoogle,
  onSetWriteTarget,
  onClose,
}: {
  subscriptions: IcsSubscription[];
  ready: boolean;
  accounts: CalendarAccountRow[];
  calendars: CalendarRow[];
  isFetching: boolean;
  onAdd: (input: { name: string; url: string; provider: IcsProvider }) => void;
  onRemove: (id: string) => void;
  onToggle: (id: string, visible: boolean) => void;
  onToggleServer: (id: string, visible: boolean) => void;
  onRefresh: () => void;
  onConnectGoogle: () => Promise<void>;
  onSyncGoogle: () => Promise<void>;
  onDisconnectGoogle: (accountId: string) => Promise<void>;
  onSetWriteTarget: (
    accountId: string,
    calendarId: string | null,
  ) => Promise<void>;
  onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [provider, setProvider] = useState<IcsProvider>("google");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [pendingDisconnect, setPendingDisconnect] =
    useState<CalendarAccountRow | null>(null);
  const [pendingRemove, setPendingRemove] = useState<IcsSubscription | null>(
    null,
  );

  const googleAccounts = accounts.filter(
    (account) => account.provider === "google",
  );

  async function run(key: string, action: () => Promise<void>) {
    if (busy) return;
    setBusy(key);
    try {
      await action();
    } finally {
      setBusy(null);
    }
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = url.trim();
    if (!trimmed) {
      setError("Colle le lien de ton calendrier.");
      return;
    }
    if (!/^(https?|webcal):\/\//i.test(trimmed)) {
      setError("Le lien doit commencer par https:// (ou webcal://).");
      return;
    }
    onAdd({ name, url: trimmed, provider });
    setName("");
    setUrl("");
    setError(null);
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center">
      <button
        type="button"
        aria-label="Fermer les calendriers"
        onClick={onClose}
        className="absolute inset-0 bg-background/70 backdrop-blur-sm"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Calendriers"
        className="ds-rise-sm relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl border border-border bg-background shadow-2xl sm:max-w-lg sm:rounded-2xl"
      >
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border/60 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary">
              <CalendarDays className="size-4" />
            </span>
            <div>
              <p className="text-sm font-semibold">Calendriers</p>
              <p className="text-[11px] text-muted-foreground">
                Affiche Google et Apple dans ta timebox.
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

        <div className="planner-scroll flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 py-4">
          <section className="flex flex-col gap-2">
            <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              <CalendarDays className="size-3.5" />
              Google Calendar
            </h3>

            {googleAccounts.map((account) => (
              <div
                key={account.id}
                className="flex items-center gap-2 rounded-lg border border-border/70 bg-card px-2.5 py-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium">
                    {account.external_account}
                  </p>
                  <p
                    className={cn(
                      "truncate text-[11px]",
                      account.status === "active"
                        ? "text-muted-foreground"
                        : "text-destructive",
                    )}
                  >
                    {ACCOUNT_STATUS_LABEL[account.status] ?? account.status} ·{" "}
                    {formatLastSync(account.last_synced_at)}
                  </p>
                </div>

                {account.status !== "active" && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busy !== null}
                    onClick={() => run("connect", onConnectGoogle)}
                  >
                    Reconnecter
                  </Button>
                )}

                <button
                  type="button"
                  onClick={() => setPendingDisconnect(account)}
                  disabled={busy !== null}
                  aria-label={`Déconnecter ${account.external_account}`}
                  className="grid size-7 place-items-center rounded-md text-muted-foreground/70 transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                >
                  <Unlink className="size-3.5" />
                </button>
              </div>
            ))}

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                disabled={busy !== null}
                onClick={() => run("connect", onConnectGoogle)}
                className="flex items-center gap-1.5 w-full"
              >
                {busy === "connect" ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Plus className="size-3.5" />
                )}
                {googleAccounts.length > 0
                  ? "Ajouter un compte Google"
                  : "Connecter Google Calendar"}
              </Button>

              {googleAccounts.length > 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={busy !== null}
                  onClick={() => run("sync", onSyncGoogle)}
                  className="flex items-center gap-1.5 w-full"
                >
                  <RefreshCw
                    className={cn(
                      "size-3.5",
                      busy === "sync" && "animate-spin",
                    )}
                  />
                  Synchroniser
                </Button>
              )}
            </div>
          </section>

          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                <Link2 className="size-3.5" />
                Liens iCal (Google / Apple)
              </h3>
              <Button
                type="button"
                onClick={onRefresh}
                aria-label="Actualiser"
                variant={"ghost"}
              >
                <RefreshCw
                  className={cn("size-3.5", isFetching && "animate-spin")}
                />
              </Button>
            </div>

            {ready && subscriptions.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border/70 px-3 py-3 text-[12px] text-muted-foreground">
                Aucun calendrier connecté. Ajoute le lien iCal de Google ou le
                lien public de ton calendrier Apple ci-dessous.
              </p>
            ) : null}

            <div className="flex flex-col gap-1.5">
              {subscriptions.map((subscription) => (
                <div
                  key={subscription.id}
                  className="flex items-center gap-2 rounded-lg border border-border/70 bg-card px-2.5 py-2"
                >
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: subscription.color }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium">
                      {subscription.name}
                    </p>
                    <p className="flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                      <span
                        className={cn(
                          "size-1.5 rounded-full",
                          PROVIDER_DOT[subscription.provider],
                        )}
                      />
                      {PROVIDER_LABEL[subscription.provider]} ·{" "}
                      {subscription.visible ? "Affiché" : "Masqué"}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={subscription.visible}
                    aria-label={`Afficher ${subscription.name}`}
                    onClick={() =>
                      onToggle(subscription.id, !subscription.visible)
                    }
                    className={cn(
                      "relative h-5 w-9 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      subscription.visible ? "bg-primary" : "bg-muted",
                    )}
                  >
                    <span
                      className={cn(
                        "absolute top-0.5 size-4 rounded-full bg-white shadow transition-transform",
                        subscription.visible ? "left-4" : "left-0.5",
                      )}
                    />
                  </button>

                  <Button
                    type="button"
                    onClick={() => setPendingRemove(subscription)}
                    aria-label={`Supprimer ${subscription.name}`}
                    variant={"destructive"}
                    className="size-7"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              ))}
            </div>

            <form
              onSubmit={submit}
              className="flex flex-col gap-2 rounded-lg border border-border/70 bg-muted/30 p-2.5"
            >
              <div className="flex gap-2">
                <div className="flex flex-1 flex-col gap-1">
                  <label
                    htmlFor="calendar-name"
                    className="text-[11px] font-medium text-muted-foreground"
                  >
                    Nom
                  </label>
                  <Input
                    id="calendar-name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Perso, Travail…"
                    className="h-8 text-[13px]"
                  />
                </div>
                <div className="flex w-28 flex-col gap-1">
                  <label
                    htmlFor="calendar-provider"
                    className="text-[11px] font-medium text-muted-foreground"
                  >
                    Compte
                  </label>
                  <select
                    id="calendar-provider"
                    value={provider}
                    onChange={(event) =>
                      setProvider(event.target.value as IcsProvider)
                    }
                    className="flex h-8 w-full rounded-md border border-input bg-background px-2 text-[13px] shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    <option value="google">Google</option>
                    <option value="apple">Apple</option>
                    <option value="other">Autre</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="calendar-url"
                  className="text-[11px] font-medium text-muted-foreground"
                >
                  Lien iCal
                </label>
                <Input
                  id="calendar-url"
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                  placeholder="https://…/basic.ics"
                  className="h-8 text-[13px]"
                  inputMode="url"
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="text-[11px] font-medium text-destructive"
                >
                  {error}
                </p>
              )}

              <Button
                type="submit"
                size="sm"
                className="flex items-center gap-1.5 w-full"
              >
                <Plus className="size-3.5" />
                Connecter
              </Button>
            </form>
          </section>

          <section className="rounded-lg border border-border/70 bg-muted/20 px-3 py-3 text-[12px] text-muted-foreground">
            <p className="mb-2 flex items-center gap-1.5 font-medium text-foreground">
              <Globe2 className="size-3.5" />
              Où trouver le lien ?
            </p>
            <p className="mb-1.5">
              <span className="font-medium text-foreground">Google :</span>{" "}
              Paramètres du calendrier → « Adresse secrète au format iCal ».
            </p>
            <p>
              <span className="font-medium text-foreground">
                Apple (iCloud) :
              </span>{" "}
              Calendrier → Partager → Calendrier public, puis copie le lien
              webcal:// (nous le convertissons en https).
            </p>
          </section>

          {accounts.length > 0 || calendars.length > 0 ? (
            <section className="flex flex-col gap-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Synchronisés côté serveur
              </h3>
              {calendars.map((calendar) => (
                <div
                  key={calendar.id}
                  className="flex items-center gap-2 rounded-lg border border-border/70 bg-card px-2.5 py-2"
                >
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: calendar.color ?? "#94a3b8" }}
                  />
                  <span className="min-w-0 flex-1 truncate text-[13px]">
                    {calendar.name}
                  </span>
                  <button
                    type="button"
                    disabled={busy !== null}
                    aria-pressed={calendar.write_back}
                    title="Écrire mes tâches planifiées dans ce calendrier"
                    onClick={() =>
                      run(`write:${calendar.id}`, () =>
                        onSetWriteTarget(
                          calendar.account_id,
                          calendar.write_back ? null : calendar.id,
                        ),
                      )
                    }
                    className={cn(
                      "shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
                      calendar.write_back
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border text-muted-foreground hover:bg-muted",
                    )}
                  >
                    {busy === `write:${calendar.id}` ? (
                      <Loader2 className="size-3 animate-spin" />
                    ) : calendar.write_back ? (
                      "Écriture activée"
                    ) : (
                      "Écrire ici"
                    )}
                  </button>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={calendar.visible}
                    aria-label={`Afficher ${calendar.name}`}
                    onClick={() =>
                      onToggleServer(calendar.id, !calendar.visible)
                    }
                    className={cn(
                      "relative h-5 w-9 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      calendar.visible ? "bg-primary" : "bg-muted",
                    )}
                  >
                    <span
                      className={cn(
                        "absolute top-0.5 size-4 rounded-full bg-white shadow transition-transform",
                        calendar.visible ? "left-4" : "left-0.5",
                      )}
                    />
                  </button>
                </div>
              ))}
            </section>
          ) : null}
        </div>
      </div>

      {pendingDisconnect && (
        <ConfirmDialog
          title="Déconnecter ce compte Google ?"
          description={`Le compte « ${pendingDisconnect.external_account} » et ses événements synchronisés seront retirés de dayslot. Les événements déjà créés dans Google par dayslot y restent.`}
          onConfirm={() => {
            const account = pendingDisconnect;
            setPendingDisconnect(null);
            void run("disconnect", () => onDisconnectGoogle(account.id));
          }}
          onCancel={() => setPendingDisconnect(null)}
        />
      )}

      {pendingRemove && (
        <ConfirmDialog
          title="Supprimer ce calendrier ?"
          description={`Le calendrier « ${pendingRemove.name} » ne sera plus synchronisé dans dayslot.`}
          onConfirm={() => {
            onRemove(pendingRemove.id);
            setPendingRemove(null);
          }}
          onCancel={() => setPendingRemove(null)}
        />
      )}
    </div>
  );
}
