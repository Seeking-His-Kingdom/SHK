import snapshot from "../../staging-assets/scripture/curated/trivia.v1.json" with { type: "json" };
import type { Question } from "./triviaRound";

export const templateQuestions = snapshot.templates as Question[];
