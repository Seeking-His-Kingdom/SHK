import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { NavigationIcon } from "../shared/NavigationIcon";
import { SeeScripture } from "../shared/SeeScripture";
import { ChildrenGame, useChildrenSession, PictureBar, RoundEnd } from "./ChildrenGame";
import { useKidsSound } from "./KidsSounds";
import { celebration } from "./kidsAudio";
import { Destination, MailIcon } from "./MailArt";
import { deliver, dropSlot, firstLetter, replayLetters, routes, type Letter } from "./mailRound";
import { previews } from "./previews";
import "./letters.css";

type Drag = { x: number; y: number; over?: Letter };

export function LettersOnTheMove() {
  const [board, setBoard] = useState(firstLetter);
  const [hideTitles, setHideTitles] = useState(false);
  const [drag, setDrag] = useState<Drag>();
  const { play } = useKidsSound();
  const panel = useRef<HTMLDivElement>(null);
  const slots = useRef<HTMLDivElement>(null);
  const grab = useRef<{ id: number; x: number; y: number } | null>(null);
  const moveFocus = useRef(false);
  const { letter, choices, delivered, missed, hint } = board;
  const current = routes[letter];
  const latest = delivered.at(-1);
  const finished = delivered.length === choices.length;
  const number = delivered.length + 1;
  const title = hideTitles ? "Mystery letter" : current.book;

  // A short phone may show only the first few cities. Scroll while the
  // envelope is held at an edge and update the target under a still pointer.
  useEffect(() => {
    if (!drag || !slots.current) return;
    const list = slots.current;
    const { x, y } = drag;
    // Expanded play scrolls inside the fixed toolbar, independently of the page.
    const play = list.closest<HTMLElement>(".game-page[data-expanded] .game-page__play");
    const scroller = play ?? document.scrollingElement ?? document.documentElement;
    const bounds = play?.getBoundingClientRect();
    const style = getComputedStyle(scroller);
    const bottom = (bounds?.bottom ?? window.innerHeight) - (parseFloat(style.scrollPaddingBottom) || 0);
    const top = (bounds?.top ?? 0) + (parseFloat(style.scrollPaddingTop) || 0);
    if (y > top + 36 && y < bottom - 36) return;
    let frame = 0;
    function scroll() {
      const rect = list.getBoundingClientRect();
      const step = y >= bottom - 36 ? Math.min(7, rect.bottom - bottom) : -Math.min(7, top - rect.top);
      if (y >= bottom - 36 ? step <= 0 : step >= 0) return;
      const before = scroller.scrollTop;
      scroller.scrollBy({ top: step, behavior: "instant" });
      if (scroller.scrollTop === before) return;
      const rects = Array.from(list.children, el => el.getBoundingClientRect());
      const over = choices[dropSlot(x, y, rects)];
      setDrag(prev => prev && prev.over !== over ? { ...prev, over } : prev);
      frame = requestAnimationFrame(scroll);
    }
    frame = requestAnimationFrame(scroll);
    return () => cancelAnimationFrame(frame);
  }, [drag, choices]);

  useLayoutEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    if (!finished) panel.current?.querySelector<HTMLElement>(".mail-envelope")?.focus({ preventScroll: true });
    panel.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [number, finished]);

  function clearDrag() {
    grab.current = null;
    setDrag(undefined);
  }

  function send(id: Letter) {
    clearDrag();
    const next = deliver(board, id);
    if (next === board) return;
    const correct = next.delivered.length > delivered.length;
    moveFocus.current = correct;
    play(correct ? celebration(next.delivered.length === choices.length) : "retry");
    setBoard(next);
  }

  function readHint() {
    setBoard({ ...board, hint: !hint, missed: undefined });
  }

  function start(e: PointerEvent<HTMLButtonElement>) {
    if (e.button !== 0 || !e.isPrimary || grab.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    grab.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  }

  function track(e: PointerEvent<HTMLButtonElement>) {
    const origin = grab.current;
    if (!origin || origin.id !== e.pointerId || !slots.current) return;
    const x = e.clientX, y = e.clientY;
    if (Math.hypot(x - origin.x, y - origin.y) < 7) {
      setDrag(undefined);
      return;
    }
    const rects = Array.from(slots.current.children, el => el.getBoundingClientRect());
    const move = { x, y, over: choices[dropSlot(x, y, rects)] };
    setDrag(move);
    return move;
  }

  function release(e: PointerEvent<HTMLButtonElement>) {
    if (grab.current?.id !== e.pointerId) return;
    const move = track(e);
    clearDrag();
    if (move?.over) send(move.over);
    else if (!move) readHint();
  }

  function replay() {
    moveFocus.current = true;
    setBoard(replayLetters());
  }

  useChildrenSession(!!delivered.length || !!missed, () => {
    clearDrag();
    setBoard(firstLetter());
  }, finished ? "idle" : undefined);
  return <ChildrenGame title={previews.mail.name}
    help={<>
      <p>Read the delivery note. Pick the city whose story matches the clue.</p>
      <p>Tap the city or drag the envelope there. Tap Hint or the envelope for help with the name. You can try again as often as you like.</p>
      <p>Deliver one letter to each of the six cities. The next letter appears after each delivery. You can still read the last letter and its story. At the end, tap any city to see its story and Bible verses. Play Again shuffles the board.</p>
    </>}
    parentNote={<>
      <p>Children match New Testament letters to six cities using clues about the people who received them. Each delivery includes Bible references to read together.</p>
      <label className="kids-parent-option">
        <input type="checkbox" checked={hideTitles} onChange={event => setHideTitles(event.target.checked)}/>
        Hide book titles until delivery
      </label>
      <p>For a reading challenge, let your child use the clue alone. Hint still gives help with the city name.</p>
    </>}>
    {finished ? <div className="mail-recap kids-session" ref={panel}>
      <RoundEnd message="All six letters delivered!" replay={replay}>
        <DeliveryRecap delivered={delivered} />
      </RoundEnd>
    </div> : <div className="mail-board kids-session" ref={panel}>
      <div className="mail-task">
        <PictureBar hint={readHint}>
          <strong className="mail-progress">Letter {number} of {choices.length}</strong>
        </PictureBar>
        <button className="mail-envelope" type="button"
          aria-label={title + " envelope. Tap for a hint or drag to a city."}
          aria-pressed={hint} onPointerDown={start} onPointerMove={track} onPointerUp={release}
          onLostPointerCapture={clearDrag} onPointerCancel={clearDrag}
          onClick={e => { if (e.detail === 0) readHint(); }}>
          <MailIcon/><span>{title}</span>
        </button>
        <h2 className="mail-note">{current.note}</h2>
        <div className="mail-prompt" role="status" aria-atomic="true">
          {hint ? (missed ? "Try again! " : "") + current.hint :
            missed ? "Try another city!" : "Tap a city or drag the letter."}
        </div>
        {latest && <PreviousDelivery key={latest} letter={latest} />}
      </div>
      <div className="mail-slots" ref={slots} role="group" aria-label="Delivery destinations">
        {choices.map(id => {
          const city = routes[id];
          const arrived = delivered.includes(id);
          return <button type="button" key={id} disabled={arrived}
            aria-label={arrived ? city.city + ", delivered. " + city.label : undefined}
            data-drop={!arrived && drag?.over === id} data-arrived={arrived} data-retry={missed === id}
            className="mail-slot" onClick={() => send(id)}>
            <span className="mail-window">
              <Destination letter={id}/>
              {latest === id && <MailIcon/>}
            </span>
            <span className="mail-caption">
              <strong>{city.city}</strong>
              <span>{city.label}</span>
            </span>
            <span aria-hidden="true" className="mail-mark">{arrived ? "✓" : missed === id ? "↺" : ""}</span>
          </button>;
        })}
      </div>
      {drag && <span aria-hidden="true" className="mail-flying" style={{ left: drag.x, top: drag.y }}><MailIcon/></span>}
    </div>}
  </ChildrenGame>;
}

function DeliveryRecap({ delivered }: { delivered: Letter[] }) {
  const [selected, setSelected] = useState<Letter>();
  const dialog = useRef<HTMLDialogElement>(null);
  const city = selected && routes[selected];

  useLayoutEffect(() => {
    if (selected) dialog.current?.showModal();
  }, [selected]);

  return <>
    <p>Tap a city to read about its letter.</p>
    <div className="mail-churches">
      {delivered.map(id => {
        const { city, book } = routes[id];
        return <button key={id} type="button" aria-haspopup="dialog" onClick={() => setSelected(id)}>
          <Destination letter={id} />
          <span><strong>{city}</strong>{book}</span>
          <NavigationIcon name="bible" />
        </button>;
      })}
    </div>
    {city && <dialog ref={dialog} className="mail-result" aria-label={city.city} onClose={() => setSelected(undefined)}>
      <header>
        <h3>{city.city}</h3>
        <button type="button" onClick={() => dialog.current?.close()}>Close</button>
      </header>
      <p><strong>{city.recipient}</strong> {city.detail}</p>
      <div className="mail-readings">
        <SeeScripture source={city.address} edition="BBE" label="The letter" />
        <SeeScripture source={city.source} edition="BBE" label="The story" />
      </div>
    </dialog>}
  </>;
}

function PreviousDelivery({ letter }: { letter: Letter }) {
  const { city, recipient, detail, address, source } = routes[letter];
  return <div className="mail-previous">
    <details>
      <summary>✓ Delivered to {city}</summary>
      <p><strong>{recipient}</strong> {detail}</p>
    </details>
    <div className="mail-references">
      <SeeScripture source={address} edition="BBE" variant="compact" label="The letter">{address}</SeeScripture>
      <SeeScripture source={source} edition="BBE" variant="compact" label="The story">{source}</SeeScripture>
    </div>
  </div>;
}
