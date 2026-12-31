"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Download } from "lucide-react";
import clsx from "clsx";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

// Petit stockage externe pour l'événement natif d'installation du navigateur.
let promptEvent: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();
let attached = false;

function emit() {
  for (const listener of listeners) listener();
}

function onBeforeInstallPrompt(e: Event) {
  e.preventDefault();
  promptEvent = e as BeforeInstallPromptEvent;
  emit();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  if (!attached && typeof window !== "undefined") {
    attached = true;
    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", () => {
      promptEvent = null;
      emit();
    });
  }
  return () => {
    listeners.delete(cb);
  };
}

const noopSubscribe = () => () => {};

function isStandalone() {
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
}

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    const hadController = Boolean(navigator.serviceWorker.controller);
    let reloading = false;
    const onControllerChange = () => {
      // Une nouvelle version du service worker a pris la main : on recharge pour servir la nouvelle app.
      if (!hadController || reloading) return;
      reloading = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
    navigator.serviceWorker
      .register("/sw.js", { updateViaCache: "none" })
      .then((reg) => reg.update())
      .catch(() => undefined);
    return () => navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
  }, []);
  return null;
}

export function InstallButton({ variant = "footer" }: { variant?: "footer" | "menu" }) {
  const prompt = useSyncExternalStore(
    subscribe,
    () => promptEvent,
    () => null,
  );
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const [accepted, setAccepted] = useState(false);
  const [iosTip, setIosTip] = useState(false);

  if (!mounted || accepted || isStandalone()) return null;

  const isIos =
    /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent);

  if (!prompt && !isIos) return null;

  async function install() {
    if (prompt) {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === "accepted") setAccepted(true);
      promptEvent = null;
      emit();
      return;
    }
    setIosTip((v) => !v);
  }

  return (
    <>
      <button
        type="button"
        onClick={install}
        className={clsx(
          "focus-ring inline-flex items-center gap-1.5 rounded-full border border-ink font-semibold transition-colors hover:bg-ink hover:text-paper",
          variant === "menu" ? "w-full justify-center px-3 py-2 text-sm" : "px-3 py-1.5 text-xs",
        )}
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        Installer l&apos;application
      </button>
      {iosTip && (
        <p className="mt-2 max-w-xs text-xs text-ink-soft">
          Sur iPhone : touche le bouton Partager, puis « Sur l&apos;écran d&apos;accueil ».
        </p>
      )}
    </>
  );
}
