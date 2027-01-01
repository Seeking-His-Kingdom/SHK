import { useEffect, useRef, type ReactNode } from "react";
import { NavigationIcon } from "./NavigationIcon";

export function ModalCloseButton({ label, onClose }: { label: string; onClose: () => void }) {
  return <button type="button" className="modal-close-button" aria-label={label} onClick={onClose}>
    <NavigationIcon name="close" />
  </button>;
}

export function ModalDialog({ titleId, returnFocusId, onClose, children, className }: {
  titleId: string;
  returnFocusId?: string;
  onClose: () => void;
  children: ReactNode;
  className: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    const trigger = (returnFocusId && document.getElementById(returnFocusId)) || document.activeElement;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true });
    };
  }, [returnFocusId]);

  return <dialog className={className} ref={ref} aria-labelledby={titleId} onCancel={event => {
    if (event.target !== event.currentTarget) return;
    event.preventDefault();
    onClose();
  }}>
    {children}
  </dialog>;
}
