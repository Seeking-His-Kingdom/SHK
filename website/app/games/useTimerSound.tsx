import { GameTool } from "./GamePage";
import { SoundToggle } from "./SoundToggle";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { renderCue, scheduleWarnings, type TimerStyle } from "./timerAudio";
import "./timer-sound.css";

const preference = "shk.timer.sound";
type Mode = "off" | "on" | "unavailable";

export function useTimerSound(style: TimerStyle, seconds: number,
  deadline: number | null | undefined, expired: boolean) {
  const [mode, setMode] = useState<Mode>("off");
  const context = useRef<AudioContext | null>(null);
  const voice = useRef<AudioBufferSourceNode | null>(null);
  const previous = useRef(0);
  const stop = useCallback(() => {
    voice.current?.stop();
    voice.current = null;
  }, []);
  const close = useCallback(() => {
    stop();
    const audio = context.current;
    context.current = null;
    if (audio) void audio.close().catch(() => {});
  }, [stop]);
  const failed = useCallback(() => {
    close();
    setMode("unavailable");
  }, [close]);

  // Create or resume audio inside a user gesture, including on a later visit
  // with a saved preference. Never start a timer just to enable playback.
  function unlock() {
    try {
      const audio = context.current ??= new AudioContext();
      if (audio.state !== "running") void audio.resume().catch(() => {
        if (context.current === audio) failed();
      });
    } catch { failed(); }
  }

  useEffect(() => {
    function readPreference() {
      try {
        const enabled = localStorage.getItem(preference) === "on";
        if (!enabled) close();
        setMode(enabled ? "on" : "off");
      } catch { /* The control still works without storage. */ }
    }
    function sync(event: StorageEvent) {
      if (event.key === preference || event.key === null) readPreference();
    }
    readPreference();
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("storage", sync);
      close();
    };
  }, [close]);

  const play = useCallback((cue: Parameters<typeof renderCue>[0], gain = 1) => {
    const audio = context.current;
    if (document.hidden || !audio || audio.state !== "running") return;
    try {
      stop();
      const samples = renderCue(cue, audio.sampleRate, gain);
      const buffer = audio.createBuffer(1, samples.length, audio.sampleRate);
      buffer.copyToChannel(samples, 0);
      const source = audio.createBufferSource();
      source.buffer = buffer;
      source.connect(audio.destination);
      voice.current = source;
      source.start();
    } catch { failed(); }
  }, [failed, stop]);

  useLayoutEffect(() => {
    const lastDeadline = previous.current;
    previous.current = deadline || 0;
    if (mode !== "on") return;
    // Only the game can declare time up. An early finish, pause or handoff
    // can also remove the deadline. Don't replay an old result on tab return.
    if (expired && lastDeadline && Date.now() - lastDeadline < 1000) play("end");
    let cancel: (() => void) | undefined;
    function update() {
      cancel?.();
      if (document.hidden) stop();
      else if (deadline && !expired) cancel = scheduleWarnings(style, seconds, deadline, play);
    }
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      cancel?.();
      document.removeEventListener("visibilitychange", update);
      stop();
    };
  }, [mode, style, seconds, deadline, expired, play, stop]);

  const on = mode === "on";
  function toggle() {
    const next = on ? "off" : "on";
    setMode(next);
    if (on) close();
    else unlock();
    try { localStorage.setItem(preference, next); } catch { /* Session only. */ }
  }
  return {
    button: <GameTool><SoundToggle timer mode={mode} toggle={toggle} /></GameTool>,
    unlock: on ? unlock : undefined,
  };
}
