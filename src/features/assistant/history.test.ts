// Casos de AssistantHistory de la app.
import { describe, expect, test } from "vitest";
import { recentTurns } from "./history";

const pair = (question: string, answer: string) => ({ question, answer });

describe("contexto de la conversación", () => {
  test("parejas en orden, recortadas; una pregunta sin respuesta no va", () => {
    expect(recentTurns([pair(" uno ", " dos "), { question: "pendiente" }])).toEqual([
      { role: "USER", content: "uno" },
      { role: "ASSISTANT", content: "dos" },
    ]);
  });

  test("como mucho 10 turnos, los más recientes", () => {
    const turns = recentTurns(Array.from({ length: 7 }, (_, i) => pair(`p${i}`, `r${i}`)));
    expect(turns).toHaveLength(10);
    expect(turns[0]?.content).toBe("p2");
    expect(turns.at(-1)?.content).toBe("r6");
  });

  test("como mucho 4.000 caracteres, sin partir parejas", () => {
    const big = pair("p", "r".repeat(1999));
    expect(recentTurns([pair("vieja", "x"), big, big])).toHaveLength(4);
    expect(recentTurns([pair("p", "r".repeat(4000))])).toEqual([]);
  });
});
