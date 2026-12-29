import { useEffect, useRef, type ReactNode } from "react";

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
    event.preventDefault();
    onClose();
  }}>
    {children}
  </dialog>;
}
