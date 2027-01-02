import { useGameSession } from "./useGameSession";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { SeeScripture } from "../shared/SeeScripture";
import { GamePage } from "./GamePage";
import { relatedCards } from "./GameArt";
import { previews } from "./previews";
import { eligibleSubjects, type Subject } from "./gameSubjects";
import { SubjectCategories } from "./SubjectCategories";
import { useCover } from "./useCover";
import { useGameFeedback } from "./useGameFeedback";
import { changeRound, circleSizes, dealCircle, dealClassic, visibleCard, type Action, type Round } from "./identityRound";
import "./who-am-i.css";

function SubjectCard({ subject, label }: { subject: Subject; label: string }) {
  // Namesakes keep their distinguishing detail. A book needs its full title
  // so "Book of Ruth" and the person Ruth are different prompts in a mixed deck.
  const title = subject.category === "Bible books" ? subject.name : subject.playableSpelling;
  const detail = subject.name.slice(title.length).trim();
  const size = title.length > 18 ? "phrase" : title.length > 9 ? "long" : undefined;
  return <div className="identity-card">
    <span>{label}</span>
    <h2 tabIndex={-1} data-size={size}>{title}{detail && <small>{detail}</small>}</h2>
  </div>;
}

function DeviceChoice({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  const [expanded, setExpanded] = useState(false);
  return <div className="identity-devices">
    <label><input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} />
      Everyone has their own device
    </label>
    <button type="button" aria-label="How to play on separate devices" aria-expanded={expanded}
      aria-controls="identity-device-help" onClick={() => setExpanded(!expanded)}>?</button>
    <p id="identity-device-help" hidden={!expanded}>Sharing one phone? Leave this off and pass it between turns.
      Otherwise, everyone checks this box and picks the same categories on their own phone.
      Each phone draws one subject independently, so two players might get the same one.</p>
  </div>;
}

function Play({ round, act, restart, exit }: {
  round: Round; act: (action: Action) => void; restart: () => void; exit: () => void;
}) {
  const circle = round.mode === "circle" ? round : undefined;
  const sharedCircle = circle && !circle.ownDevice;
  const remaining = circle?.solved.filter(done => !done).length;
  if (circle?.stage === "finished") return <>
    <span className="identity-label">Around the Circle</span>
    <h2 tabIndex={-1}>{remaining ? "Round over" : circle.ownDevice ? "You got it!" : "Everyone guessed!"}</h2>
    {circle.ownDevice ? <>
      <strong>{circle.deck[0]!.name}</strong>
      {circle.deck[0]!.reference && <SeeScripture source={circle.deck[0]!.reference} variant="compact" />}
      <p>Keep answering questions until everyone finishes.</p>
    </> : <ol className="identity-results">{circle.deck.map((subject, i) => <li key={subject.id}>
      <small>Player {i + 1}</small>
      <span aria-label={circle.solved[i] ? "Guessed" : "Unguessed"}>{circle.solved[i] ? "✓" : "–"}</span>
      <strong>{subject.name}</strong>
      {subject.reference && <SeeScripture source={subject.reference} variant="compact" />}
    </li>)}</ol>}
    <button className="identity-primary" onClick={restart}>Play again</button>
    <button className="identity-link" onClick={exit}>Change settings</button>
  </>;

  if (circle?.stage === "confirm") return <>
    <h2 tabIndex={-1}>{circle.ownDevice ? "Stop guessing and reveal your subject?" : "End the round and reveal all subjects?"}</h2>
    {sharedCircle && <p>{remaining === 1 ? "One player is" : remaining + " players are"} still guessing.</p>}
    <button className="identity-primary" onClick={() => act("cancel")}>Keep playing</button>
    <button className="identity-link" onClick={() => act("reveal")}>{circle.ownDevice ? "Reveal my subject" : "Reveal all subjects"}</button>
  </>;

  const subject = visibleCard(round);
  if (!subject) return <>
    <span className="identity-label">{circle ? "Around the Circle" : "Classic"}</span>
    <h2 tabIndex={-1}>{sharedCircle ? "Player " + (circle.index + 1) + "’s turn" : "Face the screen toward the group"}</h2>
    {sharedCircle ? <ol className="identity-seats" aria-label="Players">{circle.solved.map((done, seat) =>
      <li key={seat} aria-current={seat === circle.index ? "step" : undefined}
        aria-label={"Player " + (seat + 1) + (done ? " guessed" : "")}>{seat + 1}{done && " ✓"}</li>
    )}</ol> : <div className="identity-emblem" aria-hidden="true">?</div>}
    <p>{circle?.ownDevice ? "Keep your own phone. Have someone else tap Show subject, then take turns aloud." :
      "Hold the phone facing out. Have someone else tap Show subject."}</p>
    <button className="identity-primary" onClick={() => act("show")}>Show subject</button>
    {circle ? <button className="identity-link" onClick={() => act("end")}>{circle.ownDevice ? "End my turn" : "End round"}</button> :
      <button className="identity-link" onClick={exit}>End game</button>}
  </>;

  return <>
    <SubjectCard subject={subject} label={sharedCircle ? "Player " + (circle.index + 1) + " · For the group" : "For the group"} />
    {!circle && subject.reference && <SeeScripture source={subject.reference} variant="compact" />}
    <div className="identity-actions">
      {circle ? <>
        {sharedCircle && remaining !== 1 && <button onClick={() => act("next")}>Next player</button>}
        <button className="identity-primary" onClick={() => act("got")}>Got it!</button>
      </> : <button className="identity-primary" onClick={() => act("next")}>Cover and pass</button>}
    </div>
    {circle?.ownDevice && <p>Go clockwise, one question each. Tap Got it! when this player guesses correctly.</p>}
    {sharedCircle && remaining === 1 && <p>Last player! Keep asking until you guess.</p>}
    <button className="identity-link" onClick={() => act("cover")}>Hide subject</button>
  </>;
}

export function WhoAmI() {
  const { feedback, tool } = useGameFeedback();
  const [around, setAround] = useState(false);
  const [ownDevice, setOwnDevice] = useState(false);
  const [allowed, setAllowed] = useState(["People"]);
  const [players, setPlayers] = useState(4);
  const [round, setRound] = useState<Round>();
  const panel = useRef<HTMLElement>(null);
  const subjects = useMemo(() => eligibleSubjects("twenty", allowed), [allowed]);
  const enough = subjects.length >= (around && !ownDevice ? players : 1);

  useGameSession(!!round, () => setRound(undefined), round?.stage === "finished" ? "idle" : undefined);

  function start() {
    if (!around) setRound(dealClassic(subjects));
    else if (ownDevice) setRound(dealCircle(subjects, "own", round?.deck[0]));
    else setRound(dealCircle(subjects, players));
  }
  function act(action: Action) {
    if (!round) return;
    const next = changeRound(round, action);
    if (action === "got" && next !== round) feedback(true, next.stage === "finished");
    setRound(next);
  }
  useCover(panel, () => {
    // The reference opens in a dialog outside the play panel but belongs to this turn.
    if (round?.mode === "classic" && document.querySelector("dialog.scripture-reading[open]")) return;
    if (round?.stage === "showing") act("cover");
  });
  useLayoutEffect(() => {
    if (!document.querySelector("dialog[open]")) panel.current?.querySelector("h2")?.focus();
  }, [round?.stage, round?.index]);

  return <GamePage title={previews.identity.name} parent={{ title: "Group Games", to: "/games/group" }}
    related={relatedCards("identity")}
    instructions={<>
      <p>Hold the phone facing the group so only they can see your subject. Have someone tap Show subject. Ask yes-or-no questions to figure out what’s on your card.</p>
      <p><strong>Classic.</strong> When your turn ends, tap Cover and pass. Hand the covered phone to the next player for a new subject. To cover the screen without changing subjects, tap Hide subject.</p>
      <p><strong>Around the Circle.</strong> Each player keeps one subject. Go clockwise, asking one question per turn. Tap Got it! when a player guesses correctly. They keep answering questions for everyone else.</p>
      <p><strong>One phone.</strong> Count off clockwise. After each question, tap Next player and pass the covered phone. The game skips players who already guessed.</p>
      <p><strong>Separate devices.</strong> Everyone opens Around the Circle, checks Everyone has their own device and chooses the same categories. Start a round on each phone. Keep your screen facing out and take turns aloud. Start another round together when everyone finishes.</p>
    </>}
    help={<>
      <p>In Classic, the deck reshuffles after you’ve seen every selected subject.</p>
      <p>In Around the Circle, you can agree to keep asking after a yes and move on after a no. The last player can keep asking until they guess.</p>
      <p>Separate phones draw independently, so subjects can repeat across devices. To give up, hide your subject and choose End my turn. On a shared phone, End round reveals everyone’s subjects after you confirm.</p>
      <p>Opening Help or switching away hides the subject without using a turn.</p>
      <p>Want the group to give you clues?<br />
        <Link to={previews.passphrase.url + "?mode=reverse"}>Reverse Passphrase</Link> uses spoken clues.<br />
        <Link to={previews.charades.url + "?mode=reverse"}>Reverse Bible Charades</Link> uses silent acting.<br />
        <Link to={previews.drawing.url + "?mode=reverse"}>Reverse Bible Drawing</Link> uses sketches.</p>
      <p>Subjects and readings come from Twenty Questions. Names adapted from <a href="https://doi.org/10.5281/zenodo.19539956">BibleData 1.0</a> by Brady Stephenson, with Dan Raby and Fernando Falci, under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p>
    </>}>
    <section ref={panel} className="identity-play">
      {around && tool}
      {round ? <Play round={round} act={act} restart={start} exit={() => setRound(undefined)} /> : <>
        <h2 className="identity-title" tabIndex={-1}><span className="identity-emblem" aria-hidden="true">?</span>Who am I?</h2>
        <fieldset className="identity-modes" aria-label="Game mode">
          <button aria-pressed={!around} onClick={() => setAround(false)}>Classic</button>
          <button aria-pressed={around} onClick={() => setAround(true)}>Around the Circle</button>
        </fieldset>
        <p>{!around ? "Ask yes-or-no questions until you guess. Pass the phone for a new subject." :
          ownDevice ? "Keep one subject on your phone. Take turns aloud, one question each." :
          "Ask one question, then pass the phone. You keep the same subject each turn."}</p>
        {around && <DeviceChoice checked={ownDevice} onChange={setOwnDevice} />}
        <SubjectCategories selected={allowed} onChange={setAllowed} />
        {around && !ownDevice && <fieldset className="identity-size"><legend>Players</legend>
          <button aria-label="Fewer players" disabled={players === circleSizes[0]} onClick={() => setPlayers(players - 1)}>−</button>
          <output aria-label="Number of players">{players}</output>
          <button aria-label="More players" disabled={players === circleSizes.at(-1)} onClick={() => setPlayers(players + 1)}>+</button>
        </fieldset>}
        <small role="status" className="identity-label">{enough ? subjects.length + " subjects" :
          !allowed.length ? "Choose at least one category." : "Choose more categories or fewer players."}</small>
        <button className="identity-primary" disabled={!enough} onClick={start}>{around ? "Start round" : "Start game"}</button>
      </>}
    </section>
  </GamePage>;
}
