// Regla portada de la app (AssistantHistory): los límites son los del backend.
const MAX_TURNS = 10;
const MAX_CHARACTERS = 4000;

type Turn = { role: "USER" | "ASSISTANT"; content: string };

/** Las parejas pregunta-respuesta más recientes que quepan enteras, en orden cronológico. */
export function recentTurns(pairs: { question: string; answer?: string }[]): Turn[] {
  const chosen: Turn[] = [];
  let characters = 0;
  for (const pair of [...pairs].reverse()) {
    if (pair.answer === undefined) continue;
    const question = pair.question.trim();
    const answer = pair.answer.trim();
    characters += question.length + answer.length;
    if (chosen.length + 2 > MAX_TURNS || characters > MAX_CHARACTERS) break;
    chosen.unshift({ role: "USER", content: question }, { role: "ASSISTANT", content: answer });
  }
  return chosen;
}
