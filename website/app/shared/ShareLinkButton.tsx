import { useId, useState } from "react";
import { ModalCloseButton, ModalDialog } from "./ModalDialog";
import { NavigationIcon } from "./NavigationIcon";
import "./share-link-dialog.css";

export function ShareLinkButton({ path, title, compact = false, label = "Share" }: {
  path: string;
  title: string;
  compact?: boolean;
  label?: string;
}) {
  const buttonId = useId();
  const titleId = useId();
  const linkId = useId();
  const [link, setLink] = useState<string>();
  const [copyStatus, setCopyStatus] = useState("");

  async function share() {
    const url = new URL(path, window.location.origin).href;
    const data = { title, url };
    try {
      if (typeof navigator.share === "function" && (navigator.canShare?.(data) ?? true)) {
        await navigator.share(data);
        return;
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
    setCopyStatus("");
    setLink(url);
  }

  async function copyLink(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopyStatus("Link copied.");
    } catch {
      setCopyStatus("Select and copy the link above.");
    }
  }

  const close = () => setLink(undefined);
  return <>
    <button type="button" id={buttonId} className="share-link-button" data-compact={compact || undefined}
      aria-label={compact ? label : undefined} title={label} aria-haspopup="dialog" onClick={() => void share()}>
      <NavigationIcon name="share" />
      {!compact && <span>{label}</span>}
    </button>
    {link && <ModalDialog className="share-link-dialog" titleId={titleId} returnFocusId={buttonId} onClose={close}>
      <div className="modal-heading">
        <h2 id={titleId}>Share</h2>
        <ModalCloseButton label="Close share dialog" onClose={close} />
      </div>
      <p>{title}</p>
      <label htmlFor={linkId}>Link</label>
      <input id={linkId} type="url" readOnly value={link} onFocus={event => event.currentTarget.select()} />
      <div className="share-link-dialog__actions">
        <button type="button" onClick={() => void copyLink(link)}>Copy link</button>
      </div>
      <p role="status">{copyStatus}</p>
    </ModalDialog>}
  </>;
}
