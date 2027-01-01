import type { ReactNode } from "react";
import { NavigationIcon } from "../shared/NavigationIcon";
import { SeeScripture } from "../shared/SeeScripture";
import type { Picture } from "./glassScenes";
import { ParentReading, PictureBar } from "./ChildrenGame";
import { useKidsSound } from "./KidsSounds";
import "./light.css";

export function GlassReadings({ pictures }: { pictures: Picture[] }) {
  return <ul className="light-readings">{pictures.map(picture => <li key={picture.detail}>
    <strong>{picture.name}</strong>
    <ParentReading source={picture.reference} />
  </li>)}</ul>;
}

export function GlassBar({ children, back, hint, hintPressed, reading }: {
  children?: ReactNode; back?: () => void; hint?: () => void; hintPressed?: boolean; reading?: string;
}) {
  const pictures = back && <button type="button" className="light-back" onClick={back}
    title="Back to Pictures" aria-label="Back to Pictures">
    <NavigationIcon name="chevron" />
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="3" width="20" height="18" rx="3" />
      <circle cx="8" cy="9" r="2" fill="currentColor" stroke="none" />
      <path d="m3 18 5-5 3 3 5-7 6 8" strokeLinejoin="round" />
    </svg>
    <span>Pictures</span>
  </button>;
  const bible = reading && <SeeScripture source={reading} edition="BBE" variant="compact" className="light-reading">
    <NavigationIcon name="bible" />
  </SeeScripture>;
  return <PictureBar back={pictures} hint={hint} hintPressed={hintPressed} action={bible}>
    <h2 tabIndex={-1}>{children ?? "Choose a picture"}</h2>
  </PictureBar>;
}

export function GlassFinish({ message, reading, back, play, next, resume, children }: {
  message: string; reading: string; back: () => void; play: () => void; next?: boolean; resume?: () => void; children: ReactNode;
}) {
  const { stop } = useKidsSound();
  return <>
    <GlassBar back={back} reading={reading}>{message}</GlassBar>
    <div className="light-workspace light-finished">
      <div className="light-stage"><div className="light-window">{children}</div></div>
      <div className="light-actions">
        {resume && <button type="button" onClick={resume}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M3 21Q2 15 9 14L20 2Q24 1 22 5L11 17Q10 24 3 21Z" /></svg>
          Keep Coloring
        </button>}
        <button type="button" className="light-gold" onClick={() => { stop(); play(); }}>
          {next ? <>Next Picture <span aria-hidden="true">▶</span></> : <><span aria-hidden="true">↻</span> Play Again</>}
        </button>
      </div>
    </div>
  </>;
}
