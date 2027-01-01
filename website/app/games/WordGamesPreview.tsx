import { useEffect, useRef } from "react";
import { usePreviewLocation } from "../shared/site-map/current";
import { gameCards, relatedCards } from "./GameArt";
import { HubPage } from "../shared/HubPage";
import { gamesFor, previews } from "./previews";
import { GamePage } from "./GamePage";
import { lazyGame } from "./lazyGame";

const WordSearch = lazyGame(() => import("./WordSearch").then(m => m.WordSearch));
const Hangman = lazyGame(() => import("./HangmanGame").then(m => m.Hangman));
const VerseUnscramble = lazyGame(() => import("./VerseUnscramble").then(m => m.VerseUnscramble));

const parent = { title: "Word Games", to: "/games/word" };
const games = gamesFor("word-games");

export default function WordGamesPreview() {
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
  if (!playing) return <HubPage heading={parent.title} groups={[{ id: "word-games", items: gameCards(games) }]} />;
  if (playing === previews.search) return <WordSearch key={key} />;
  if (playing === previews.verse) return <GamePage key={key} title={playing.name} parent={parent}
    help={<><p>Key Verses draws from SHK’s selections, including short passages. All Verses draws individual verses from the books in your chosen edition. Difficulty uses the word count in your chosen translation. Only puzzles with 3–35 words are included.</p><p>Try without hints, or reveal the book, chapter and verse in three steps. The finish screen shows how many hints you used. Repeated words are interchangeable. You’ll see the original punctuation when you finish.</p><p>Key Verse numbering adapts the <a href="https://github.com/nida-institute/versification">Copenhagen Alliance and Nida Institute maps</a> and <a href="https://www.STEPBible.org">STEP Bible</a> verse data for these editions. The adapted reference table is available under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</p></>}
    instructions={<p>Tap a word to place it. Tap it again to return it. Choose Reorder, select a word and use the arrows to move it. You can also drag a word and release it where the gold line appears. The puzzle checks your answer automatically. Choose Give Up to read the verse, then Next verse to continue.</p>}
    related={relatedCards("verse")}>
    <VerseUnscramble />
  </GamePage>;
  return <GamePage key={key} title="Hangman" parent={parent}
    help={<>
      <p>Random picks a word for you. For Browse or Custom, let one person set the answer privately, then pass the phone. Refreshing ends the round.</p>
      <p>People’s names adapted from <a href="https://doi.org/10.5281/zenodo.19539956">BibleData 1.0</a> by Brady Stephenson, with Dan Raby and Fernando Falci, under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. SHK selected the spellings. Matching names appear once.</p>
    </>}
    instructions={<p>Tap a letter or type it on your keyboard. A match reveals every copy of that letter. Spaces, numbers and punctuation are filled in. Solve the word or phrase before your sixth miss.</p>}
    related={relatedCards("hangman")}>
    <Hangman />
  </GamePage>;
}
