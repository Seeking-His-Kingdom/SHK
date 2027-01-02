import { useGameRoute, withGameSession } from "./GameRoute";
import { gameCards, relatedCards } from "./GameArt";
import { HubPage } from "../shared/HubPage";
import { gamesFor, previews } from "./previews";
import { GamePage } from "./GamePage";
import { PrivateDeal } from "./PrivateDeal";
import { lazyGame } from "./lazyGame";

const Imposter = lazyGame(() => import("./Imposter").then(m => m.Imposter));
const WhoAmI = lazyGame(() => import("./WhoAmI").then(m => m.WhoAmI));
const SilentClues = lazyGame(() => import("./SilentClues").then(m => m.SilentClues));
const Passphrase = lazyGame(() => import("./PassphraseGame").then(m => m.Passphrase));
const TwentyQuestions = lazyGame(() => import("./TwentyQuestions").then(m => m.TwentyQuestions));

const parent = { title: "Group Games", to: "/games/group" };
const { disciples: preview, questions, passphrase } = previews;
const title = preview.name;
const games = gamesFor("group-games");

export default withGameSession(GroupGamesPreview);

function GroupGamesPreview() {
  const { key, playing, fallback } = useGameRoute(games);
  if (fallback) return fallback;
  if (!playing) {
    return <HubPage heading={parent.title} groups={[{ id: "group-games", items: gameCards(games) }]} />;
  }

  if (playing === previews.imposter) return <Imposter key={key} />;
  if (playing === previews.identity) return <WhoAmI key={key} />;
  if (playing === previews.charades) return <SilentClues key={key} activity="charades" />;
  if (playing === previews.drawing) return <SilentClues key={key} activity="drawing" />;

  if (playing === passphrase) return (
    <GamePage key={key} title={passphrase.name} parent={parent}
      help={<>
        <p><strong>Classic.</strong> Skip as often as you like. You keep the phone and the time you have left. Opening Help covers your subject, but the clock keeps running.</p>
        <p><strong>Reverse.</strong> Hide subject covers the same card until you show it again. In timed turns, the clock keeps running while the card is hidden or Help is open. Rotate guessers between turns.</p>
        <p>In Reverse, choose Finish game after any group turn or once both teams have played. The higher score wins. If you’re tied, you can finish with a tie or play another round.</p>
        <p>Names adapted from <a href="https://doi.org/10.5281/zenodo.19539956">BibleData 1.0</a> by Brady Stephenson, with Dan Raby and Fernando Falci, under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. SHK selected and shortened labels.</p>
      </>}
      instructions={<>
        <p>Give spoken clues without saying the subject. Share one phone.</p>
        <p><strong>Classic.</strong> Split into two teams. Keep the screen facing you and describe the subject for your team.</p>
        <p>When your team guesses it, tap Correct and pass the phone to the other team. With a <strong>Shared</strong> clock, the countdown continues during the handoff. With an <strong>Individual</strong> clock, each turn gets a fresh countdown when the clue-giver reveals the subject.</p>
        <p>When time runs out, the opposite team gets one point. Teams alternate starting each round. The first team to reach the target wins.</p>
        <p><strong>Reverse.</strong> The guesser holds the phone facing out for the whole turn. A clue-giver taps Show subject, then Correct for one point or Pass for no points. Hand the covered phone to the next guesser when the turn ends.</p>
        <p>Choose a number of cards or a time limit per turn. If you choose Time, the first reveal starts the clock. Guess as many cards as you can. When time runs out, the unfinished card earns no points.</p>
        <p>In Everyone, all players help and share a score. In Two teams, only the guesser’s teammates give clues. Each team gets one turn per round.</p>
      </>}
      related={relatedCards("passphrase")}>
      <Passphrase />
    </GamePage>
  );

  if (playing === questions) return (
    <GamePage key={key} title={questions.name} parent={parent}
      help={<>
        <p>Only the answerer should see the subject. Keep the screen private until the counter appears. Leaving this page resets the game.</p>
        <p>Names adapted from <a href="https://doi.org/10.5281/zenodo.19539956">BibleData 1.0</a> by Brady Stephenson, with Dan Raby and Fernando Falci, under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. SHK selected and shortened labels.</p>
      </>}
      instructions={<>
        <p>Agree on categories and sit in order. In teams, number each side starting at 1. The answerer changes each round. Only the opposite team guesses. In one group, everyone else guesses together.</p>
        <p>Ask yes-or-no questions aloud. Every guess uses one question. Mark a correct guess immediately, or count a question to move on. You can also set the question number after playing aloud.</p>
        <p>The guessing side scores the number used. An unsolved round and a correct guess on question 20 both score 20. After everyone has answered once, the lower team total wins.</p>
      </>}
      related={relatedCards("questions")}>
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
      related={relatedCards("disciples")}
    >
      <PrivateDeal />
    </GamePage>
  );
}
