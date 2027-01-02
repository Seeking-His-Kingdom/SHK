import { useAnswerSound } from "../shared/useAnswerSound";
import { GameTool } from "./GamePage";

export function useGameFeedback() {
  const { feedback, button } = useAnswerSound();
  return { feedback, tool: <GameTool>{button}</GameTool> };
}
