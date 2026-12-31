import { reviewGames } from "./reviewGames.ts";
import staged from "../../staging-assets/games/trivia-extra.v1.json" with { type: "json" };
import snapshot from "../../staging-assets/scripture/curated/trivia.v1.json" with { type: "json" };
import type { Question } from "./triviaRound";

type TriviaPreview = { baseSha256: string; questions: Question[] };

export function questionsWithPreview(preview?: TriviaPreview): Question[] {
  const base = snapshot.ai as Question[];
  if (!preview) return base;
  if (!["staging", "production"].includes(snapshot.metadata.deploymentTarget) ||
      preview.baseSha256 !== snapshot.metadata.sources.trivia.sha256) {
    throw Error("Regenerate local Trivia for the current release bank");
  }
  return [...base, ...preview.questions];
}

async function localQuestions() {
  const files = import.meta.glob<TriviaPreview>("../../local-preview/trivia-extra.v1.json", { import: "default" });
  return Object.values(files)[0]?.();
}

const local = import.meta.env?.DEV ? await localQuestions() : undefined;
export const aiQuestions = questionsWithPreview(local ?? (reviewGames ? staged as TriviaPreview : undefined));
