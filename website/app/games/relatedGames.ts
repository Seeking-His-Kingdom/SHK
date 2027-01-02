import { previews } from "./previews.ts";

// In display order, picked by shared activity. Daily links keep the player
// in that hub when both games have a daily entry.
export const relatedGames = {
  dailyScriptle: [previews.dailyTrivia, previews.mentioned, previews.order],
  dailyTrivia: [previews.dailyScriptle, previews.order, previews.mentioned],
  scriptle: [previews.trivia, previews.mentioned, previews.order],
  trivia: [previews.scriptle, previews.order, previews.mentioned],
  order: [previews.timeline, previews.trivia, previews.scriptle],
  mentioned: [previews.distribution, previews.scriptle, previews.order],
  distribution: [previews.mentioned, previews.timeline, previews.scriptle],
  timeline: [previews.distribution, previews.order, previews.scriptle],
  disciples: [previews.imposter, previews.questions, previews.passphrase],
  imposter: [previews.disciples, previews.identity, previews.passphrase],
  questions: [previews.identity, previews.passphrase, previews.disciples],
  identity: [previews.questions, previews.passphrase, previews.charades],
  passphrase: [previews.charades, previews.drawing, previews.identity],
  charades: [previews.drawing, previews.passphrase, previews.identity],
  drawing: [previews.charades, previews.passphrase, previews.identity],
  hangman: [previews.search, previews.verse, previews.passphrase],
  verse: [previews.restore, previews.search, previews.hangman],
  restore: [previews.verse, previews.search, previews.trivia],
  search: [previews.hangman, previews.verse, previews.passphrase],
  color: [previews.light, previews.pieces],
} as const;
