import { useEffect, useRef, useState, type PointerEvent } from "react";
import { verseDrop } from "./versePuzzle";

type Drag = {
  id: number;
  pointer: number;
  x: number;
  y: number;
  dragging: boolean;
  frame?: number;
};
type Preview = Pick<Drag, "id" | "x" | "y"> & { width: number; target: ReturnType<typeof verseDrop> };

// The page reserves space for the header and phone navigation. Full screen
// has its own scroll area, with the game controls already outside it.
function locate(tray: HTMLElement, drag: Drag, rtl: boolean, scroll = false) {
  const play = tray.closest<HTMLElement>(".game-page[data-expanded] .game-page__play");
  const viewport = play?.getBoundingClientRect();
  const scroller = play ?? document.documentElement;
  const style = getComputedStyle(scroller);
  const top = (viewport?.top ?? 0) + (parseFloat(style.scrollPaddingTop) || 0);
  const bottom = (viewport?.bottom ?? window.innerHeight) - (parseFloat(style.scrollPaddingBottom) || 0);
  const before = scroller.scrollTop;
  if (scroll) {
    const bounds = tray.getBoundingClientRect();
    const edge = Math.min(52, (bottom - top) / 4);
    if (drag.y < top + edge && bounds.top < top) scroller.scrollTop -= 9;
    else if (drag.y > bottom - edge && bounds.bottom > bottom) scroller.scrollTop += 9;
  }
  // Keep the first and last gaps reachable while a finger overlaps a toolbar.
  const y = Math.max(top, Math.min(bottom, drag.y));
  const tiles = Array.from(tray.children, tile => tile.getBoundingClientRect());
  const target = verseDrop(tray.getBoundingClientRect(), tiles, drag.x, y, rtl);
  return { target, scrolled: scroller.scrollTop !== before };
}

export function useVerseDrag(rtl: boolean, onDrop: (id: number, gap: number) => void) {
  const tray = useRef<HTMLDivElement>(null);
  const gesture = useRef<Drag | null>(null);
  const suppressClick = useRef(false);
  const [preview, setPreview] = useState<Preview>();

  function cancel(pointer?: number) {
    const drag = gesture.current;
    if (!drag || (pointer !== undefined && drag.pointer !== pointer)) return;
    if (drag.frame !== undefined) cancelAnimationFrame(drag.frame);
    gesture.current = null;
    setPreview(undefined);
  }

  useEffect(() => {
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") cancel();
    }
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("keydown", escape);
      cancel();
    };
  }, []);

  function paint() {
    const drag = gesture.current;
    const line = tray.current;
    if (!drag || !line) return;
    const { target, scrolled } = locate(line, drag, rtl, true);
    drag.frame = scrolled ? requestAnimationFrame(paint) : undefined;
    const bounds = line.parentElement!.getBoundingClientRect();
    setPreview({
      id: drag.id, x: drag.x - bounds.left, y: drag.y - bounds.top,
      width: bounds.width, target,
    });
  }

  function track(e: PointerEvent<HTMLButtonElement>) {
    const drag = gesture.current;
    if (!drag || drag.pointer !== e.pointerId) return;
    if (!drag.dragging && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
    drag.dragging = true;
    suppressClick.current = true;
    drag.x = e.clientX;
    drag.y = e.clientY;
    return drag;
  }

  function tileEvents(id: number, tap: () => void) {
    return {
      onPointerDown(e: PointerEvent<HTMLButtonElement>) {
        if (!e.isPrimary || e.button !== 0 || gesture.current) return;
        // A pre-existing text selection can start a native drag and cancel capture.
        if (e.pointerType === "mouse") {
          e.preventDefault();
          e.currentTarget.focus({ preventScroll: true });
        }
        suppressClick.current = false;
        e.currentTarget.setPointerCapture(e.pointerId);
        gesture.current = { id, pointer: e.pointerId, x: e.clientX, y: e.clientY, dragging: false };
      },
      onPointerMove(e: PointerEvent<HTMLButtonElement>) {
        const drag = track(e);
        if (drag && drag.frame === undefined) drag.frame = requestAnimationFrame(paint);
      },
      onPointerUp(e: PointerEvent<HTMLButtonElement>) {
        const drag = track(e);
        const target = drag && tray.current && locate(tray.current, drag, rtl).target;
        cancel(e.pointerId);
        if (drag && target) onDrop(drag.id, target.gap);
      },
      onPointerCancel: (e: PointerEvent) => cancel(e.pointerId),
      onLostPointerCapture: (e: PointerEvent) => cancel(e.pointerId),
      onClick(e: React.MouseEvent<HTMLButtonElement>) {
        // Keyboard and assistive activations do not start a pointer gesture.
        if (!e.detail || !suppressClick.current) tap();
      },
    };
  }
  return { tray, preview, tileEvents };
}
