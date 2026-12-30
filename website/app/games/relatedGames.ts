import { previews } from "./previews.ts";

// In display order, picked by shared activity. Daily links keep the player
// in that hub when both games have a daily entry.
export const relatedGames = {
  dailyScriptle: [previews.dailyTrivia, previews.mentioned, previews.order],
  dailyTrivia: [previews.dailyScriptle, previews.order, previews.mentioned],
  scriptle: [previews.trivia, previews.mentioned, previews.order],
  trivia: [previews.scriptle, previews.order, previews.mentioned],
  order: [previews.trivia, previews.mentioned, previews.scriptle],
  mentioned: [previews.scriptle, previews.order, previews.trivia],
  disciples: [previews.questions, previews.passphrase],
  questions: [previews.passphrase, previews.disciples, previews.hangman],
  passphrase: [previews.questions, previews.hangman, previews.disciples],
  hangman: [previews.verse, previews.passphrase, previews.scriptle],
  verse: [previews.hangman, previews.order, previews.passphrase],
  color: [previews.light, previews.pieces],
} as const;
