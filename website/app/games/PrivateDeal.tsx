import { useGameSession } from "./useGameSession";
import { useEffect, useRef, useState } from "react";
import { CityCard } from "./CityCard";
import { ability, deal, maxSeats, minSeats, roleName, roster, type Role, type SpecialRole } from "./deal";
import { useCover } from "./useCover";
import { HostRound } from "./HostRound";
import "./sample.css";

function Setup({ start }: { start: (roles: readonly Role[], reveal: boolean) => void }) {
  const [reveal, setReveal] = useState(false);
  const [specials, setSpecials] = useState<SpecialRole[]>(["Peter", "John"]);
  const [players, setPlayers] = useState(minSeats);
  const { pharisees, disciples } = roster(players);
  return (
    <>
      <CityCard />
      <div className="deal__controls">
        <h2 id="players">Players excluding host</h2>
        <span>Number seats clockwise from 1. Keep the same numbers all game.</span>
        <div className="deal__stepper" role="group" aria-labelledby="players">
          <button type="button" aria-label="Remove player" disabled={players === minSeats}
            onClick={() => setPlayers(players - 1)}>−</button>
          <output aria-label="Players">{players}</output>
          <button type="button" aria-label="Add player" disabled={players === maxSeats}
            onClick={() => setPlayers(players + 1)}>+</button>
        </div>
        <div className="deal__counts" aria-live="polite" aria-atomic="true">
          <span>{disciples} Disciples total</span>
          <span>{pharisees} {pharisees === 1 ? "Pharisee" : "Pharisees"}</span>
        </div>
        <fieldset className="deal__specials">
          <legend>Special roles among the Disciples</legend>
          {(["Peter", "John"] as const).map(name => (
            <label key={name} className="round__check">
              <input type="checkbox" checked={specials.includes(name)}
                onChange={e => setSpecials(e.target.checked ? [...specials, name] : specials.filter(r => r !== name))} />
              {roleName(name)}
            </label>
          ))}
        </fieldset>
        <label className="round__check">
          <input type="checkbox" checked={reveal} onChange={e => setReveal(e.target.checked)} />
          Announce roles on elimination
        </label>
        <button className="deal__primary" type="button" onClick={() => start(deal(players, specials), reveal)}>
          Start deal
        </button>
      </div>
    </>
  );
}

function Handoff({ roles, reset, begin }: { roles: readonly Role[]; reset: () => void; begin: () => void }) {
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const [hostReady, setHostReady] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const role = roles[index];
  const host = index === roles.length;

  useEffect(() => {
    // Do not pull focus back from Help, navigation or another control.
    if (document.activeElement !== document.body && !panel.current?.contains(document.activeElement)) return;
    heading.current?.focus({ preventScroll: true });
    panel.current?.scrollIntoView({ block: "nearest" });
  }, [index, visible, hostReady]);

  useCover(panel, () => {
    setVisible(false);
    setHostReady(false);
  });

  function advance() {
    if (host && !hostReady) setHostReady(true);
    else if (!visible) setVisible(true);
    else {
      setVisible(false);
      if (!host) setIndex(index + 1);
    }
  }

  const action = host
    ? !hostReady ? "I’m the host" : visible ? "Hide role key" : "Show role key"
    : visible ? "Hide and pass" : "Reveal role";

  return (
    <div className="deal__handoff" ref={panel}>
      {!(host && visible) && <CityCard role={visible ? role : undefined} />}
      <div className="deal__controls">
        <span className="deal__label">{host ? "Host" : "Seat " + (index + 1) + " of " + roles.length}</span>
        <h2 ref={heading} tabIndex={-1}>
          {host ? hostReady ? visible ? "Private role key" : "Host controls" : "Return to host"
            : visible && role ? roleName(role) : "Pass to seat " + (index + 1)}
        </h2>
        {visible && role && <p>{ability(role, roles.length)}</p>}
        {visible && host && (
          <ol className="deal__key" aria-label="Seat assignments" tabIndex={0}>
            {roles.map((assigned, seat) => (
              <li key={seat}><span>Seat {seat + 1}</span> <strong>{roleName(assigned)}</strong></li>
            ))}
          </ol>
        )}
        {host && hostReady && !visible &&
          <button type="button" className="deal__primary" onClick={begin}>Start guided round</button>}
        <button className={host && hostReady && !visible ? undefined : "deal__primary"} key={action} type="button"
          onClick={(event) => { if (event.detail <= 1) advance(); }}>
          {action}
        </button>
        {host && hostReady && !visible && <button type="button" onClick={reset}>New deal</button>}
      </div>
    </div>
  );
}

export function PrivateDeal() {
  const [game, setGame] = useState<{ roles: readonly Role[]; reveal: boolean } | null>(null);
  const [playing, setPlaying] = useState(false);

  function reset() {
    setPlaying(false);
    setGame(null);
  }

  useGameSession(!!game, reset);

  return (
    <div className="deal">
      {!game ? <Setup start={(roles, reveal) => setGame({ roles, reveal })} />
        : playing ? <HostRound {...game} reset={reset} />
        : <Handoff roles={game.roles} reset={reset} begin={() => setPlaying(true)} />}
    </div>
  );
}
