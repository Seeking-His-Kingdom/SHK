import { SoundToggle } from "./SoundToggle";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { makePlayer, type Clip, type Cue } from "./kidsAudio";
import pop from "./sounds/pop.wav?inline";
import retry from "./sounds/retry.wav?inline";
import paint from "./sounds/paint.wav?inline";

const preference = "shk.children.sound";
// Short feedback is available on the first tap. Only sound users need the
// larger celebrations. If offline, keep feedback working with the local pop.
const clips = { pop, retry, paint };
function celebrations() {
  return import("./celebrationClips").catch(() => ({ round: pop, finish: pop }));
}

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
        const longer = celebrations();
        const engine = makePlayer(context, async clip => {
          const data = clip === "round" || clip === "finish" ? (await longer)[clip] : clips[clip];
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
    document.addEventListener("pointerdown", unlock, true);
    document.addEventListener("pointerup", unlock, true);
    document.addEventListener("keydown", unlock, true);
    return () => {
      document.removeEventListener("click", unlock, true);
      document.removeEventListener("pointerdown", unlock, true);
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
  return <SoundToggle mode={mode} toggle={toggle} />;
}
