import { NavigationIcon } from "../shared/NavigationIcon";
import { GlassArt, Motif, Piece, drawingFor } from "./GlassArt";
import { colors } from "./glass";
import { pictures } from "./glassScenes";
import { puzzlePicture } from "./glassPuzzle";
import "./glass-covers.css";

export function WindowCover() {
  return <span className="light-cover" aria-hidden="true">
    <GlassArt picture={pictures[0]!} partial />
    <span className="light-cover-paints">
      {[2,0,6,5,4,3].map(i => <span key={i} style={{ background: colors[i]!.bright }}>
        <svg viewBox="0 0 24 24" fill="currentColor"><Motif index={i} /></svg>
      </span>)}
    </span>
  </span>;
}

export function PiecesCover() {
  const boat = puzzlePicture(pictures.find(p => p.detail === "boat")!);
  const sail = boat.panes.findIndex(p => p.name === "Large sail");
  const placed = boat.panes.map((_, i) => i).filter(i => i !== sail);
  return <span className="pieces-cover" aria-hidden="true">
    <GlassArt picture={boat} drawing={drawingFor(boat, placed)} puzzle />
    <Piece picture={boat} index={sail} view="35 55 143 180" />
    <NavigationIcon name="arrow-right" />
  </span>;
}
