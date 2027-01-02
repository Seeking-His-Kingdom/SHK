import { useCallback, useEffect, useRef, useState } from "react";
import { SoundToggle } from "../games/SoundToggle";
import { renderAnswerCue, type AnswerCue, type AnswerFeedback } from "./answerAudio";

const preference = "shk.answers.sound";
type Mode = "off" | "on" | "unavailable";

export function useAnswerSound() {
  const [mode, setMode] = useState<Mode>("off");
  const context = useRef<AudioContext | null>(null);
  const voice = useRef<AudioBufferSourceNode | null>(null);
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

  useEffect(() => {
    function read() {
      try {
        const enabled = localStorage.getItem(preference) === "on";
        if (!enabled) close();
        setMode(enabled ? "on" : "off");
      } catch { /* The toggle still works for this session. */ }
    }
    function sync(event: StorageEvent) {
      if (event.key === preference || event.key === null) read();
    }
    function onVisibility() {
      if (document.hidden) stop();
    }
    read();
    window.addEventListener("storage", sync);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("storage", sync);
      document.removeEventListener("visibilitychange", onVisibility);
      close();
    };
  }, [close, stop]);

  // Only run from a deliberate interaction. Restoring a saved result is silent.
  const play = useCallback((cue: AnswerCue) => {
    if (document.hidden) return;
    function fail() {
      close();
      setMode("unavailable");
    }
    try {
      const audio = context.current ??= new AudioContext();
      if (audio.state !== "running") void audio.resume().catch(() => {
        if (context.current === audio) fail();
      });
      stop();
      const samples = renderAnswerCue(cue, audio.sampleRate);
      const buffer = audio.createBuffer(1, samples.length, audio.sampleRate);
      buffer.copyToChannel(samples, 0);
      const source = audio.createBufferSource();
      source.buffer = buffer;
      source.connect(audio.destination);
      voice.current = source;
      source.start();
    } catch { fail(); }
  }, [close, stop]);

  const feedback: AnswerFeedback = useCallback((correct, complete = false) => {
    if (mode === "on") play(!correct ? "incorrect" : complete ? "complete" : "correct");
  }, [mode, play]);

  function toggle() {
    const next = mode === "on" ? "off" : "on";
    setMode(next);
    if (next === "off") close();
    else play("correct");
    try { localStorage.setItem(preference, next); } catch { /* Session only. */ }
  }
  return { feedback, button: <SoundToggle answers mode={mode} toggle={toggle} /> };
}
