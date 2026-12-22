import { useSyncExternalStore } from "react";

interface InstallEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }
let event: InstallEvent | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); event = e as InstallEvent; emit(); });
addEventListener("appinstalled", () => { event = null; emit(); });

export const installed = () => matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
export const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

export function useInstall() {
  const e = useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, () => event);
  return e && (async () => { await e.prompt(); await e.userChoice; event = null; emit(); });
}
