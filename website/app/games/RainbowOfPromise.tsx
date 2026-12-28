import { useKidsSound } from "./KidsSounds";
import { useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { ChildrenGame, GuideHand, PictureBar, RoundEnd } from "./ChildrenGame";
import { pigment, RainbowSky, Stamp } from "./RainbowArt";
import { bands, colorBand, newRainbow, overRainbow, sky } from "./rainbowRound";
import { useCelebrationDelay } from "./usePictureRounds";
import { previews } from "./previews";
import "./rainbow.css";

export function RainbowCover() {
  return <span className="promise-cover" aria-hidden="true"><RainbowSky cover /></span>;
}

type Grab = { pointer: number; id: number; x: number; y: number; moved: boolean };
type Move = { id: number; x: number; y: number; over: boolean };

export function RainbowOfPromise() {
  const { play } = useKidsSound();
  const [round, setRound] = useState(() => newRainbow());
  const [preview, setPreview] = useState(true);
  const firstView = useRef(true);
  const [finished, setFinished] = useState(false);
  const [move, setMove] = useState<Move>();
  const panel = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const grab = useRef<Grab | null>(null);
  const done = round.filled === bands.length;
  const target = done ? null : pigment(round.filled);

  // Give the child a moment to see the full rainbow. A first tap, drag or
  // request for help can start play immediately.
  useCelebrationDelay(preview, () => setPreview(false));
  // Keep the last, now disabled, paint under the pointer until the clouds
  // have parted. A touch-generated click must not land on Replay or Back.
  useCelebrationDelay(done && !finished, () => setFinished(true));

  useLayoutEffect(() => {
    const el = panel.current;
    if (!el) return;
    if (!finished && document.activeElement === document.body) {
      el.querySelector<HTMLButtonElement>(".promise-paint:enabled")?.focus({ preventScroll: true });
    }
    if (!firstView.current) el.scrollIntoView({ block: "nearest", behavior: "instant" });
    firstView.current = false;
  }, [finished]);

  function paint(id: number) {
    setPreview(false);
    const next = colorBand(round, id);
    if (next === round) return;
    play(next.misses ? "retry" : next.filled === bands.length ? "finish" : "pop");
    setRound(next);
  }

  function cancel() {
    grab.current = null;
    setMove(undefined);
  }

  function track(e: PointerEvent<HTMLButtonElement>) {
    const held = grab.current;
    if (!held || held.pointer !== e.pointerId || !panel.current || !scene.current) return;
    const { clientX: x, clientY: y } = e;
    if (!held.moved && Math.hypot(x - held.x, y - held.y) < 6) return;
    held.moved = true;
    setPreview(false);
    const box = scene.current.getBoundingClientRect();
    const over = overRainbow((x - box.left) * sky.width / box.width, (y - box.top) * sky.height / box.height);
    const rect = panel.current.getBoundingClientRect();
    setMove({ id: held.id, x: x - rect.left, y: y - rect.top, over });
    return over;
  }

  function release(e: PointerEvent<HTMLButtonElement>) {
    const held = grab.current;
    if (!held || held.pointer !== e.pointerId) return;
    const over = track(e);
    cancel();
    if (!held.moved || over) paint(held.id);
  }

  function stop(e: PointerEvent<HTMLButtonElement>) {
    if (grab.current?.pointer === e.pointerId) cancel();
  }

  function hint() {
    setPreview(false);
    setRound(old => ({ ...old, hint: true }));
  }

  const heading = preview || !target ? "Rainbow" : "Find " + target.name.toLowerCase();
  const cue = done ? "You painted the rainbow!" : preview ? "Look at the rainbow!" : round.hint ? "Tap the color by the hand" :
    round.misses ? "Try the matching picture" : "Tap a color or drag it to the rainbow";
  const ghost = move && pigment(move.id);
  return <ChildrenGame title={previews.rainbow.name}
    help={<>
      <p>Look at the whole rainbow. When it fades, find the color with the same picture as the glowing band.</p>
      <p>Tap that color or drag it anywhere on the rainbow. The next band will light up.</p>
      <p>Tap the light bulb for a hint. Take as many tries as you like.</p>
    </>}
    parentReading="Genesis 9:12–17"
    parentNote={<>
      <p>After the flood, God gave Noah the rainbow as a sign of his promise to every living creature.</p>
      <p>The rainbow fills from red on the outside to violet on the inside. Your child can match the pictures without knowing the color order. After two tries, a hand points to the matching paint.</p>
    </>}>
    <div className="promise-game kids-session" data-stage={done ? "complete" : preview ? "preview" : "paint"}
      ref={panel} onKeyDown={e => { if (e.key === "Escape") cancel(); }}>
      {!finished && <PictureBar hint={done ? undefined : hint}><h2>{heading}</h2></PictureBar>}
      <div className="promise-sky" ref={scene} data-over={!!move?.over} role="img"
        aria-label={preview || !target ? "A complete rainbow over Noah’s ark" :
          round.filled + " bands painted. Match " + target.name.toLowerCase() + " " + target.motif + "."}>
        <RainbowSky filled={round.filled} preview={preview} />
      </div>
      {finished ? <RoundEnd message="You did it!" replay={() => {
        setRound(newRainbow(round));
        setPreview(true);
        setFinished(false);
      }} /> :
        <div className="promise-tools">
          <div className="kids-caption" aria-live="polite" aria-atomic="true">
            {!preview && target && <span className="promise-voice">{heading} {target.motif}. </span>}
            {cue}
          </div>
          <div className="promise-paints" role="group" aria-label="Paint colors">
            {round.paints.map(id => {
              const color = pigment(id);
              const used = id < round.filled;
              const point = round.hint && id === round.filled && !move;
              return <button key={id} type="button" className="promise-paint"
                disabled={used} aria-label={color.name + " " + color.motif + (used ? ", used" : "")}
                data-hint={point} style={{ backgroundColor: color.fill, color: color.contrast }}
                onPointerDown={e => {
                  if (!e.isPrimary || e.button !== 0 || grab.current) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  grab.current = { pointer: e.pointerId, id, x: e.clientX, y: e.clientY, moved: false };
                }}
                onPointerMove={track} onPointerUp={release} onPointerCancel={stop} onLostPointerCapture={stop}
                onClick={e => {
                  // Touch and mouse are handled on release. Keep keyboard activation separate.
                  if (grab.current || e.detail !== 0) return;
                  paint(id);
                  if (id === round.filled) requestAnimationFrame(() => {
                    panel.current?.querySelector<HTMLButtonElement>(".promise-paint:enabled")?.focus({ preventScroll: true });
                  });
                }}>
                <Stamp id={id} />
                {used && <span className="promise-check" aria-hidden="true">✓</span>}
                {!move && id === round.lastMiss && <span key={round.misses} className="promise-again" aria-hidden="true">↺</span>}
                {point && <GuideHand />}
              </button>;
            })}
          </div>
        </div>}
      {move && ghost && <span className="promise-ghost" aria-hidden="true"
        style={{ left: "clamp(9%, " + move.x + "px, 91%)", top: move.y, backgroundColor: ghost.fill, color: ghost.contrast }}>
        <Stamp id={move.id} />
      </span>}
    </div>
  </ChildrenGame>;
}
