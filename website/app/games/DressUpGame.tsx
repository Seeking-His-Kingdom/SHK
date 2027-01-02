import { useState } from "react";
import { ChildrenGame, useChildrenSession } from "./ChildrenGame";
import { Doll, PieceIcon, Portrait, Village } from "./DressArt";
import { useKidsSound } from "./KidsSounds";
import { absent, palette, parts, randomOutfit, starter, wardrobe, type Child, type Outfit, type Part } from "./wardrobe";
import { previews } from "./previews";
import "./dress.css";

const labels = { tunic: "Tunic", coat: "Coat", sash: "Sash", hat: "Hat", shoes: "Shoes", extra: "Extra" };
const icons = {
  tunic: [1, 0], coat: [1, 1], sash: [1, 4], hat: [3, 3], shoes: [3, 8], extra: [1, 3],
} as const;

function TrickIcon({ reset = false }: { reset?: boolean }) {
  return <svg aria-hidden="true" viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="3.2">
    {reset ? <path d="M6 6v9h9M6 15a12 12 0 1 1 2 11" /> :
      <g transform="rotate(-12 18 18)" stroke="#553039">
        <rect x="4" y="4" width="28" height="28" rx="6" fill="#ffdf87" strokeWidth="2"/>
        <path d="M12 12h.1m12 0h.1M12 24h.1m12 0h.1M18 18h.1" strokeWidth="4"/>
      </g>}
  </svg>;
}

function description(child: Child, look: Outfit) {
  return child + " wearing " + parts.filter(p => !absent(p, look[p].style)).map(p =>
    palette[look[p].color]![0] + " " + wardrobe[p][look[p].style]).join(", ");
}

export function DressUp() {
  const { play } = useKidsSound();
  const [child, choose] = useState<Child>("Girl");
  const [initial] = useState(() => ({ Girl: starter("Girl"), Boy: starter("Boy") }));
  const [outfits, setOutfits] = useState(initial);
  const [part, select] = useState<Part>("tunic");
  const look = outfits[child];
  const piece = look[part];
  const empty = absent(part, piece.style);

  function change(next: Outfit, cue: "pop" | "paint" | "round") {
    setOutfits({ ...outfits, [child]: next });
    play(cue);
  }

  useChildrenSession(child !== "Girl" || part !== "tunic" || outfits !== initial, () => {
    choose("Girl");
    select("tunic");
    setOutfits(initial);
  }, outfits !== initial ? "live" : "idle");
  return <ChildrenGame title={previews.dress.name}
    help={<>
      <p>Tap a face to choose who to dress. Pick a kind of clothing, then tap a style and a color.</p>
      <p>The crossed circle takes an item off. Tap the die to try a surprise outfit or the arrow to start over.</p>
    </>}
    parentNote={<>
      <p>Explore colors and clothing inspired by Bible times. Ask your child what they would wear on a journey or carry to the market.</p>
      <p>There’s no score or timer. Both outfits stay while you switch between the children. Leaving the game clears them.</p>
    </>}>
    <div className="dress-room kids-session">
      <div className="dress-stage">
        <Village/>
        <Doll child={child} outfit={look}/>
        <div className="dress-faces" role="group" aria-label="Choose a character">
          {(["Girl", "Boy"] as const).map(who =>
            <button key={who} type="button" title={who} aria-label={who} aria-pressed={child === who}
              onClick={() => { choose(who); play("pop"); }}>
              <Portrait child={who}/>
            </button>)}
        </div>
        <div className="dress-actions">
          <button type="button" title="Random outfit" aria-label="Random outfit" onClick={() => change(randomOutfit(), "round")}>
            <TrickIcon/>
          </button>
          <button type="button" title="Reset outfit" aria-label="Reset outfit" onClick={() => change(starter(child), "pop")}>
            <TrickIcon reset/>
          </button>
        </div>
      </div>
      <div className="dress-drawer">
        <div className="dress-tabs" role="group" aria-label="Clothing">
          {parts.map(p => <button key={p} type="button" aria-pressed={part === p} onClick={() => select(p)}>
            <PieceIcon part={p} style={icons[p][0]} color={palette[icons[p][1]][1]}/>
            {labels[p]}
          </button>)}
        </div>
        <div className="dress-options" role="group" aria-label={labels[part] + " styles"}>
          {wardrobe[part].map((style, i) =>
            <button type="button" key={style} aria-pressed={piece.style === i} aria-label={style} title={style}
              onClick={() => change({ ...look, [part]: { ...piece, style: i } }, "pop")}>
              {absent(part, i) ? <svg viewBox="0 0 60 60" aria-hidden="true" stroke="#ad4742" strokeWidth="5" fill="none">
                <circle cx="30" cy="30" r="21"/><path d="M15 15 45 45"/>
              </svg> : <PieceIcon part={part} style={i} color={palette[piece.color]![1]}/>}
            </button>)}
        </div>
        <div className="dress-colors" role="group" aria-label={labels[part] + " colors"}>
          {palette.map(([name, color], i) => <button type="button" key={name} title={name} aria-label={name}
            aria-pressed={!empty && piece.color === i}
            onClick={() => change({ ...look, [part]: { style: empty ? 1 : piece.style, color: i } }, "paint")}>
            <span style={{ backgroundColor: color }} />
          </button>)}
        </div>
      </div>
      <span className="dress-status" role="status">{description(child, look)}</span>
    </div>
  </ChildrenGame>;
}
