import type { Question } from "./triviaRound";

// Fixed rules over the local KJV text. No authored facts, paraphrases or AI bank dependency.
// Keep each answer unique within its rule group. Use the other sources for distractors.
const selections = [
  {"id":"template-01","source":"Genesis 1:1","quote":"In the beginning God created the heaven and the earth.","blank":"heaven"},
  {"id":"template-02","source":"Psalm 23:1","quote":"The LORD is my shepherd; I shall not want.","blank":"shepherd"},
  {"id":"template-03","source":"John 1:1","quote":"In the beginning was the Word, and the Word was with God, and the Word was God.","blank":null},
  {"id":"template-04","source":"Philippians 4:13","quote":"I can do all things through Christ which strengtheneth me.","blank":"Christ"},
  {"id":"template-05","source":"1 Thessalonians 5:17","quote":"Pray without ceasing.","blank":null},
  {"id":"template-06","source":"1 John 4:19","quote":"We love him, because he first loved us.","blank":null},
  {"id":"template-07","source":"1 Corinthians 16:14","quote":"Let all your things be done with charity.","blank":"charity"},
  {"id":"template-08","source":"Hebrews 13:8","quote":"Jesus Christ the same yesterday, and to day, and for ever.","blank":null},
  {"id":"template-09","source":"James 1:22","quote":"But be ye doers of the word, and not hearers only, deceiving your own selves.","blank":null},
  {"id":"template-10","source":"Proverbs 3:5","quote":"Trust in the LORD with all thine heart; and lean not unto thine own understanding.","blank":"heart"},
];
function answer(row: typeof selections[number]) {
  return row.blank ?? row.source.replace(/ \d+:\d+$/, "");
}

export const templateQuestions: Question[] = selections.map(row => {
  const { id, source, quote, blank } = row;
  const label = answer(row);
  const group = selections.filter(other => !!other.blank === !!blank).map(answer);
  // Rotate through the group so each word or book appears equally often.
  const offset = group.indexOf(label);
  const choices = [...group, ...group].slice(offset, offset + 4)
    .map(value => ({ id: value, label: value }));
  return {
    id, source, edition: "KJV", origin: "Template", review: "pending", choices,
    format: "Multiple choice",
    prompt: blank ? "Which word is missing? “" + quote.replace(blank, "____") + "”" :
      "Which book contains these words? “" + quote + "”",
    answers: [label],
    explanation: "“" + quote + "”",
  };
});
