import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { makePlayer, type Clip, type Cue } from "./kidsAudio";
import pop from "./sounds/pop.wav?inline";
import retry from "./sounds/retry.wav?inline";
import paint from "./sounds/paint.wav?inline";
import round from "./sounds/round.wav?inline";
import finish from "./sounds/finish.wav?inline";

const preference = "shk.children.sound";
// Keep the short clips with this lazy preview so a first tap never waits on
// another network request. Decode each only on first use with sound enabled.
const clips = { pop, retry, paint, round, finish };

type Mode = "off" | "on" | "unavailable";
type Sounds = {
  mode: Mode;
  toggle: () => void;
  play: (cue: Cue, then?: Clip) => void;
  stop: () => void;
};
const SoundContext = createContext<Sounds | null>(null);

export function useKidsSound() {
  const sound = useContext(SoundContext);
  if (!sound) throw new Error("Children’s sound controls require KidsSounds");
  return sound;
}

export function KidsSounds({ page, children }: { page: string; children: ReactNode }) {
  const [mode, setMode] = useState<Mode>("off");
  const player = useRef<ReturnType<typeof makePlayer> | null>(null);
  const stop = useCallback(() => player.current?.stop(), []);
  const close = useCallback(() => {
    player.current?.close();
    player.current = null;
  }, []);

  // Read only this device's opt-in. A denied storage request still allows
  // the preference to work while exploring this collection.
  useEffect(() => {
    try {
      if (localStorage.getItem(preference) === "on") setMode("on");
    } catch { /* Session only. */ }
    const quiet = () => { if (document.hidden) stop(); };
    document.addEventListener("visibilitychange", quiet);
    return () => {
      document.removeEventListener("visibilitychange", quiet);
      close();
    };
  }, [close, stop]);

  useLayoutEffect(() => () => stop(), [page, stop]);

  const unlock = useCallback(() => {
    try {
      if (!player.current) {
        const context = new AudioContext();
        const engine = makePlayer(context, async clip => {
          const data = clips[clip];
          const bytes = Uint8Array.from(atob(data.slice(data.indexOf(",") + 1)), c => c.charCodeAt(0));
          return context.decodeAudioData(bytes.buffer);
        }, () => {
          if (player.current === engine) {
            close();
            setMode("unavailable");
          }
        });
        player.current = engine;
      }
      player.current.unlock();
    } catch {
      close();
      setMode("unavailable");
    }
  }, [close]);

  // Browsers can require an interaction even when sound was enabled earlier.
  // Capture the collection link so Joyful Noise can play its first example.
  useEffect(() => {
    if (mode !== "on") return;
    document.addEventListener("click", unlock, true);
    document.addEventListener("pointerup", unlock, true);
    document.addEventListener("keydown", unlock, true);
    return () => {
      document.removeEventListener("click", unlock, true);
      document.removeEventListener("pointerup", unlock, true);
      document.removeEventListener("keydown", unlock, true);
    };
  }, [mode, unlock]);

  const play = useCallback((cue: Cue, then?: Clip) => {
    if (!document.hidden) void player.current?.play(cue, then);
  }, []);

  function toggle() {
    const next = mode === "on" ? "off" : "on";
    setMode(next);
    try { localStorage.setItem(preference, next); } catch { /* Session only. */ }
    if (next === "off") close();
    else {
      unlock();
      play("pop");
    }
  }

  return <SoundContext.Provider value={{ mode, toggle, play, stop }}>{children}</SoundContext.Provider>;
}

export function SoundButton() {
  const { mode, toggle } = useKidsSound();
  const on = mode === "on";
  const text = mode === "unavailable" ? "Retry sound" : on ? "Sound on" : "Sound off";
  return <button type="button" className="kids-sound" aria-pressed={on}
    aria-label={mode === "unavailable" ? "Retry sound" : "Sound"} title={text} onClick={toggle}>
    <svg viewBox="0 0 28 28" aria-hidden="true" stroke="currentColor" strokeWidth="2.5"
      strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d="M3 10h5l6-6v20l-6-6H3Z" fill="currentColor" />
      <path d={on ? "M18 9q5 5 0 10m4-14q9 9 0 18" : "m19 11 6 6m0-6-6 6"} />
    </svg>
    <span>{text}</span>
  </button>;
}
