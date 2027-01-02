import { useKidsSound } from "./KidsSounds";
import { useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { ChildrenGame, useChildrenSession, GuideHand, PictureBar, RoundEnd } from "./ChildrenGame";
import { pigment, RainbowSky, Stamp } from "./RainbowArt";
import { bands, changeOrder, colorBand, nearBand, newRainbow, overRainbow, placePaint, sky, type Rainbow, type RainbowMode } from "./rainbowRound";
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
  const random = round.mode === "Random Order";
  const nextId = round.order[round.filled];
  const target = nextId === undefined ? null : pigment(nextId);
  const placing = random && !done;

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
  }, [finished, random]);

  function apply(next: Rainbow) {
    setPreview(false);
    if (next === round) return;
    play(next.misses ? "retry" : next.filled === bands.length ? "finish" : "pop");
    setRound(next);
  }

  function choose(mode: RainbowMode) {
    if (done || mode === round.mode) return;
    cancel();
    setPreview(false);
    setRound(changeOrder(round, mode));
  }

  function position(x: number, y: number) {
    const box = scene.current!.getBoundingClientRect();
    return { x: (x - box.left) * sky.width / box.width, y: (y - box.top) * sky.height / box.height };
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
    const point = position(x, y);
    const over = random ? nearBand(round, point.x, point.y) : overRainbow(point.x, point.y);
    const rect = panel.current.getBoundingClientRect();
    setMove({ id: held.id, x: x - rect.left, y: y - rect.top, over });
    return { point, over };
  }

  function release(e: PointerEvent<HTMLButtonElement>) {
    const held = grab.current;
    if (!held || held.pointer !== e.pointerId) return;
    const drop = track(e);
    cancel();
    if (random) {
      if (drop) apply(placePaint(round, drop.point.x, drop.point.y));
      else hint();
    } else if (!held.moved || drop?.over) apply(colorBand(round, held.id));
  }

  function stop(e: PointerEvent<HTMLButtonElement>) {
    if (grab.current?.pointer === e.pointerId) cancel();
  }

  function hint() {
    setPreview(false);
    setRound(old => ({ ...old, hint: true }));
  }

  const heading = preview || !target ? "Rainbow" : "Find " + target.name.toLowerCase();
  const cue = done ? "You painted the rainbow!" : preview ? "Look at the rainbow!" :
    random ? round.hint ? "Tap the big picture on the rainbow" :
      round.misses ? "Try the glowing band" : "Tap the band or drag the paint" :
    round.hint ? "Tap the color by the hand" :
    round.misses ? "Try the matching picture" : "Tap a color or drag it to the rainbow";
  // Leave the final paint in place until the celebration finishes.
  const paints = random ? [nextId ?? round.order.at(-1)!] : round.paints;
  const ghost = move && pigment(move.id);
  useChildrenSession(round.filled > 0 || random || !!round.misses, () => {
    cancel();
    setRound(newRainbow());
    setPreview(true);
    setFinished(false);
  }, done ? "idle" : undefined);
  return <ChildrenGame title={previews.rainbow.name}
    help={<>
      <p><strong>In Order</strong> — Find the paint with the same picture as the glowing band. Tap it or drag it anywhere on the rainbow.</p>
      <p><strong>Random Order</strong> — Look at the paint and find its picture on the rainbow. Tap that band or drag the paint to it. Tap the paint for a clue.</p>
      <p>Tap the light bulb for a hint. Take as many tries as you like.</p>
    </>}
    parentReading="Genesis 9:12–17"
    parentNote={<>
      <p>After the flood, God gave Noah the rainbow as a sign of his promise to every living creature.</p>
      <p>In Order fills the rainbow from red on the outside to violet on the inside. Your child can match the pictures without knowing the color order. After two tries, a hand points to the matching paint.</p>
      <p>Random Order gives one color at a time. A close tap or drop counts. The right band lights up after a miss. You can switch modes without losing any colors.</p>
    </>}>
    <div className="promise-game kids-session" data-stage={done ? "complete" : preview ? "preview" : "paint"}
      data-random={random} ref={panel} onKeyDown={e => { if (e.key === "Escape") cancel(); }}>
      {!finished && <PictureBar hint={done ? undefined : hint}><h2>{heading}</h2></PictureBar>}
      <div className="promise-sky" ref={scene} data-over={!!move?.over} role={placing ? undefined : "img"}
        onClick={placing ? e => {
          if (e.detail === 0 || grab.current) return;
          const point = position(e.clientX, e.clientY);
          apply(placePaint(round, point.x, point.y));
        } : undefined}
        aria-label={placing ? undefined : preview || !target ? "A complete rainbow over Noah’s ark" :
          round.filled + " of " + bands.length + " bands painted. Match " + target.name.toLowerCase() + " " + target.motif + "."}>
        <RainbowSky round={round} preview={preview} hovering={move?.over}
          onBand={placing ? id => apply(colorBand(round, id)) : undefined} />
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
            {paints.map(id => {
              const color = pigment(id);
              const used = round.order.indexOf(id) < round.filled;
              const point = !random && round.hint && id === nextId && !move;
              return <button key={id} type="button" className="promise-paint"
                disabled={used} aria-label={color.name + " " + color.motif + (used ? ", used" : random ? ", drag to the rainbow or tap for a hint" : "")}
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
                  if (random) return hint();
                  apply(colorBand(round, id));
                  if (id === nextId) requestAnimationFrame(() => {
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
          <div className="kids-modes" role="group" aria-label="Rainbow mode">
            {(["In Order", "Random Order"] as const).map(mode =>
              <button type="button" key={mode} disabled={done} aria-pressed={round.mode === mode}
                onClick={() => choose(mode)}>{mode}</button>
            )}
          </div>
        </div>}
      {move && ghost && <span className="promise-ghost" aria-hidden="true"
        style={{ left: "clamp(9%, " + move.x + "px, 91%)", top: move.y, backgroundColor: ghost.fill, color: ghost.contrast }}>
        <Stamp id={move.id} />
      </span>}
    </div>
  </ChildrenGame>;
}
