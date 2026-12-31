import { describe, expect, test } from "vitest";
import { pendingOf, reviewValues, type Suggestion, timeLeft } from "./rules";

const now = new Date("2026-12-30T12:00:00Z");
const at = (expiresAt: string) => ({ id: expiresAt, expiresAt }) as Suggestion;

describe("pendientes", () => {
  test("RF-04 las vencidas no se ven y la más reciente va primero", () => {
    const list = [
      at("2026-12-30T13:00:00Z"),
      at("2026-12-30T11:59:00Z"),
      at("2026-12-31T09:00:00Z"),
    ];
    expect(pendingOf(list, now).map(({ id }) => id)).toEqual([
      "2026-12-31T09:00:00Z",
      "2026-12-30T13:00:00Z",
    ]);
  });

  test("RF-04 cuánto queda, en horas o en minutos", () => {
    expect(timeLeft("2026-12-31T11:30:00Z", now)).toBe("23 h");
    expect(timeLeft("2026-12-30T12:05:30Z", now)).toBe("6 min");
  });
});

describe("valores de la revisión", () => {
  const base = {
    type: "EXPENSE",
    amount: { amount: 1500, currency: "CLP" },
    categoryId: null,
    tagId: null,
    title: null,
    occurredOn: new Date(2027, 0, 5, 12).toISOString(),
  } as Suggestion;

  test("RF-02 lo no reconocido queda vacío y una fecha futura es hoy", () => {
    expect(reviewValues(base, "CLP", new Date(2026, 11, 30))).toEqual({
      type: "EXPENSE",
      amount: "1500",
      concept: "",
      categoryId: "",
      tagId: "",
      methodId: "",
      date: "2026-12-30",
      note: "",
    });
  });

  test("RF-02 en otra moneda el monto queda vacío", () => {
    expect(reviewValues(base, "USD").amount).toBe("");
  });
});
