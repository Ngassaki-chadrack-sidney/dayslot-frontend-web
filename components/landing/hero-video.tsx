"use client";

import { Pause, Play, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { HeroDemo } from "@/components/landing/hero-demo";
import { cn } from "@/lib/utils";

export type VideoSources = { mp4: string; webm?: string };

// Vidéo de démo complète (voix + contrôles dans la modale, muette ailleurs)
export const DEMO_VIDEO_SOURCES: VideoSources = {
  mp4: "https://res.cloudinary.com/dji6k1cvh/video/upload/v1796972944/dayslop_video_demo_vbcp4b.mp4",
};

/* ----------------------------------------------------------------------------
 * Boucle muette en lecture automatique dans la fenêtre de l'app
 * ------------------------------------------------------------------------- */

export function HeroVideo({
  sources,
  poster,
  label,
}: {
  sources: VideoSources;
  poster?: string;
  label: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false); // pause demandée par l'utilisateur
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (paused) {
      video.pause();
      return;
    }

    // React ne pose pas toujours l'attribut `muted` au rendu serveur,
    // et une vidéo avec son n'a pas le droit de démarrer seule.
    video.muted = true;
    const play = () => {
      video.play().catch(() => {});
    };
    play();

    // Si le navigateur refuse (ex. économie d'énergie sur iPhone),
    // on relance au premier geste, sans afficher de bouton.
    const events = ["pointerup", "touchend", "keydown"] as const;
    events.forEach((name) => window.addEventListener(name, play));
    return () =>
      events.forEach((name) => window.removeEventListener(name, play));
  }, [paused]);

  if (failed) return <HeroDemo />;

  return (
    <div className="group absolute inset-0 bg-muted">
      <video
        ref={videoRef}
        className="size-full object-cover object-top [&::-webkit-media-controls-start-playback-button]:hidden"
        poster={poster}
        aria-label={label}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
      >
        {sources.webm && <source src={sources.webm} type="video/webm" />}
        <source
          src={sources.mp4}
          type="video/mp4"
          onError={() => setFailed(true)}
        />
      </video>

      {/* Petit contrôle discret, pour l'accessibilité */}
      <button
        type="button"
        onClick={() => setPaused((value) => !value)}
        aria-label={
          paused ? "Reprendre l'aperçu vidéo" : "Mettre l'aperçu vidéo en pause"
        }
        className="absolute bottom-3 right-3 grid size-9 place-items-center rounded-full bg-background/85 text-foreground opacity-0 shadow-md ring-1 ring-border backdrop-blur transition-opacity group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary [@media(hover:none)]:opacity-100"
      >
        {paused ? (
          <Play className="size-4 fill-current" />
        ) : (
          <Pause className="size-4 fill-current" />
        )}
      </button>
    </div>
  );
}

/* ----------------------------------------------------------------------------
 * Bouton « Voir la démo » + modale avec la vidéo complète (son + contrôles)
 * ------------------------------------------------------------------------- */

export function DemoVideoButton({
  sources,
  poster,
  className,
}: {
  sources: VideoSources;
  poster?: string;
  className?: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const open = () => {
    dialogRef.current?.showModal();
    videoRef.current?.play().catch(() => {});
  };
  const close = () => dialogRef.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-haspopup="dialog"
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
          className,
        )}
      >
        <Play className="size-3 fill-current" />
        <span className="hidden sm:inline">Voir la démo</span>
        <span className="sr-only sm:hidden">Voir la démo en vidéo</span>
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Démo vidéo de dayslot"
        onClose={() => {
          const video = videoRef.current;
          if (video) {
            video.pause();
            video.currentTime = 0;
          }
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        className="m-auto w-[min(92vw,1100px)] max-w-none overflow-visible bg-transparent p-0 backdrop:bg-black/75 backdrop:backdrop-blur-sm"
      >
        <div className="relative">
          <button
            type="button"
            onClick={close}
            aria-label="Fermer la vidéo"
            className="absolute -top-12 right-0 grid size-10 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <X className="size-5" />
          </button>
          <video
            ref={videoRef}
            className="h-auto w-full rounded-xl bg-black shadow-2xl"
            poster={poster}
            controls
            playsInline
            preload="none"
          >
            {sources.webm && <source src={sources.webm} type="video/webm" />}
            <source src={sources.mp4} type="video/mp4" />
          </video>
        </div>
      </dialog>
    </>
  );
}
