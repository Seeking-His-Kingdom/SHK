import { useEffect, useRef } from "react";
import { usePreviewLocation } from "../shared/site-map/current";
import { gameCards } from "./GameArt";
import { HubPage } from "../shared/HubPage";
import { previews } from "./previews";
import { GamePage } from "./GamePage";
import { PrivateDeal } from "./PrivateDeal";

import { Passphrase } from "./PassphraseGame";
import { TwentyQuestions } from "./TwentyQuestions";

const parent = { title: "Group Games", to: "/games/group" };
const { disciples: preview, questions, passphrase } = previews;
const title = preview.name;
const games = [preview, questions, passphrase];

export default function GroupGamesPreview() {
  const { key, search } = usePreviewLocation();
  const params = new URLSearchParams(search);
  const playing = games.find(game => game.id === params.get("preview"));
  const previous = useRef(playing);

  useEffect(() => {
    if (previous.current === playing) return;
    const from = previous.current;
    previous.current = playing;
    const target = playing ? ".game-page h1" : 'a[href="' + from?.url + '"]';
    document.querySelector<HTMLElement>("#main-content " + target)?.focus();
  }, [playing]);

  if (!playing) {
    return <HubPage heading={parent.title} groups={[{ id: "group-games", items: gameCards(games) }]} />;
  }

  if (playing === passphrase) return (
    <GamePage key={key} title={passphrase.name} parent={parent}
      help={<>
        <p>Skip as often as you like. You keep the phone and the time you have left. Opening Help covers your subject, but the clock keeps running.</p>
        <p>Names adapted from <a href="https://doi.org/10.5281/zenodo.19539956">BibleData 1.0</a> by Brady Stephenson, with Dan Raby and Fernando Falci, under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. SHK selected and shortened labels.</p>
      </>}
      instructions={<>
        <p>Split into two teams. Take turns giving clues for your team. Keep the phone facing you and describe the subject without saying it.</p>
        <p>When your team guesses it, tap Correct and pass the phone to the other team. In shared mode their time starts counting against them immediately, even during the handoff. In individual mode the new clock starts on reveal.</p>
        <p>When time runs out, the opposite team gets one point. Teams alternate starting each round. The first team to reach the target wins.</p>
      </>}
      related={[{title:questions.name,to:questions.url,playable:true}]}>
      <Passphrase />
    </GamePage>
  );

  if (playing === questions) return (
    <GamePage key={key} title={questions.name} parent={parent}
      help={<>
        <p>Only the answerer should see the subject. Keep the screen private until the counter appears. Leaving this page resets the game.</p>
        <p>The starter list uses names from SHK’s subject pilot. People adapted from <a href="https://doi.org/10.5281/zenodo.19539956">BibleData 1.0</a> by Brady Stephenson, with Dan Raby and Fernando Falci, under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. SHK selected and shortened labels.</p>
      </>}
      instructions={<>
        <p>Agree on categories and sit in order. In teams, number each side starting at 1. The answerer changes each round. Only the opposite team guesses. In one group, everyone else guesses together.</p>
        <p>Ask yes-or-no questions aloud. Every guess uses one question. Mark a correct guess immediately, or count a question to move on. You can also set the question number after playing aloud.</p>
        <p>The guessing side scores the number used. An unsolved round and a correct guess on question 20 both score 20. After everyone has answered once, the lower team total wins.</p>
      </>}
      related={[{ title, to: preview.url, playable: true }]}>
      <TwentyQuestions />
    </GamePage>
  );

  return (
    <GamePage
      key={key}
      title={title}
      parent={parent}
      help={<p>Keep the phone with the host between handoffs. Opening Help covers a private card or unsubmitted ballot. Return to the same seat to continue. Leaving this page or refreshing ends the game.</p>}
      instructions={<>
        <p>Choose a host who won’t play. Number the players clockwise from 1. Keep those numbers all game, even when someone is out.</p>
        <p>Peter and John are Disciples with night actions. Uncheck either role to replace it with an ordinary Disciple. Choose whether to announce eliminated roles. Start the deal and pass the phone in order. Each player reads their card privately and taps Hide and pass.</p>
        <p>After the last card, the host takes the phone and starts the guided round. Read the light boxes aloud and follow the private notes. Only active players vote.</p>
      </>}
      related={[{ title: questions.name, to: questions.url, playable: true }]}
    >
      <PrivateDeal />
    </GamePage>
  );
}
