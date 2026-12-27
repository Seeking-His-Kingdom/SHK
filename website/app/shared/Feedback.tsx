import { PageHeading } from "./PageHeading";
import type { ReactNode } from "react";

// Vector adaptation of the woven crown in SHK lettermark concept B.
function Crown() {
  return (
    <svg className="feedback-crown" aria-hidden="true" viewBox="797 4 580 580">
      <g fill="none" strokeWidth="10" strokeLinecap="round">
        <path stroke="currentColor" d="
          M1087 60
          C1124 57 1146 100 1185 103 S1248 112 1261 160
          S1319 191 1324 241 S1298 307 1315 356
          S1278 422 1241 448 S1194 510 1137 506
          S1062 547 1009 512 S966 462 918 442
          S868 397 870 356 S829 299 861 247
          S849 202 900 164 S934 135 955 102
          S1036 91 1087 60 Z"/>
        <path stroke="var(--crown-highlight)" d="
          M1087 85
          C1131 87 1148 49 1190 85 S1212 126 1269 147
          S1291 207 1314 259 S1341 307 1307 346
          S1304 415 1250 432 S1207 463 1170 493
          S1100 520 1055 509 S1011 520 969 484
          S965 439 915 420 S872 389 853 341
          S869 283 850 236 S916 191 921 148
          S973 137 1004 99 S1045 93 1087 85 Z"/>
      </g>
      <path fill="currentColor" d="
        M1074 62 Q1084 49 1087 29 Q1091 51 1101 65 Z
        M1147 74 L1169 45 L1164 76 Z M1230 109 L1256 81 L1244 122 Z
        M1283 148 L1291 130 L1295 159 Z M1303 209 L1346 184 L1318 224 Z
        M1328 286 Q1344 294 1368 298 L1326 309 Z M1315 366 L1346 385 L1309 382 Z
        M1266 424 L1276 453 L1250 435 Z M1208 481 L1222 514 L1194 493 Z
        M1150 508 L1158 524 L1136 508 Z M1069 514 L1087 557 L1098 517 Z
        M984 500 L963 534 L968 486 Z M928 443 L911 466 L916 436 Z
        M863 367 L828 404 L876 389 Z M850 295 L806 310 L850 318 Z
        M852 212 L826 201 L853 232 Z M916 149 L872 124 L902 172 Z
        M965 88 L936 66 L948 103 Z M1008 82 L1018 55 L1022 85 Z
        M1025 89 L1017 113 L1044 87 Z M1082 86 L1090 103 L1092 83 Z
        M1142 83 L1124 105 L1154 91 Z M1200 112 L1211 127 L1215 112 Z
        M1274 183 L1256 193 L1289 202 Z M1314 254 L1298 265 L1318 270 Z
        M1311 337 L1297 330 L1306 352 Z M1250 437 L1225 428 L1236 447 Z
        M1148 504 L1145 484 L1133 506 Z M1018 507 L999 461 L998 500 Z
        M930 429 L937 402 L945 438 Z M863 349 L884 319 L864 330 Z
        M861 237 L877 220 L858 228 Z M951 119 L970 143 L970 110 Z"/>
    </svg>
  );
}

type FeedbackState =
  | { kind: "loading"; message: string; size: "page" | "section" }
  | { kind: "empty" | "unavailable" | "error"; message: string; action?: ReactNode }
  | { kind: "ready"; message?: string };

// Keep this mounted next to the affected content, outside any aria-busy region.
// The caller owns data, input, recovery actions and approved wording.
export function Feedback({ state }: { state: FeedbackState }) {
  return (
    <div className="feedback" data-state={state.kind}>
      {state.kind === "loading" && (
        <div className="feedback-loader" data-size={state.size}><Crown /></div>
      )}
      <div role="status" aria-atomic="true">{state.message}</div>
      {"action" in state && state.action}
    </div>
  );
}

type ActionProps = {
  label: string;
  busy: boolean;
  busyMessage: string;
  onAction: () => void;
};

export function FeedbackAction({ label, busy, busyMessage, onAction }: ActionProps) {
  return (
    <>
      <button type="button" className="feedback-action" aria-disabled={busy}
        onClick={() => { if (!busy) onAction(); }}>
        <span>{label}</span>
        {busy && <Crown />}
      </button>
      <span role="status" className="feedback-announcement">{busy && busyMessage}</span>
    </>
  );
}

export function UnavailablePage({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section>
      <title>{heading}</title>
      <PageHeading>{heading}</PageHeading>
      {children}
    </section>
  );
}
