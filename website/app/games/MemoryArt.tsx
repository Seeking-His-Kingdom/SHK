import { CreatureArt } from "./CreationArt";
import "./memory.css";

export function Star() {
  return <svg viewBox="0 0 100 100" aria-hidden="true">
    <path fill="#e99631" d="M44 17Q50 4 56 17L66 36 87 40Q99 42 89 53L74 68 77 86Q78 96 67 91L50 82 33 91Q22 96 23 86L26 68 11 53Q1 42 13 40L34 36Z" />
    <path fill="#ffdb64" stroke="#fff2ad" strokeWidth="3" d="M44 12Q50 1 56 12L66 32 87 35Q98 37 89 47L73 62 77 82Q79 92 67 86L50 77 33 86Q21 92 23 82L27 62 11 47Q2 37 13 35L34 32Z" />
    <path fill="none" stroke="#945125" strokeWidth="4.5" strokeLinecap="round" d="M39 48v4m22-4v4m-17 6q6 7 12 0" />
    <path fill="none" stroke="#fff9d4" strokeLinecap="round" strokeWidth="4" d="M43 30l5-11" />
  </svg>;
}

export function MemoryCover() {
  return <span className="memory-cover" aria-hidden="true">
    <span className="memory-fan">
      <span className="memory-back"><Star /></span>
      <span className="memory-face"><CreatureArt animal="Lion" /></span>
      <span className="memory-face"><CreatureArt animal="Lion" /></span>
    </span>
    <span className="memory-glints">✦</span>
  </span>;
}
