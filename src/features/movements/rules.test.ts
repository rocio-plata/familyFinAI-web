import { describe, expect, test } from "vitest";
import { evaluate, filterAmount, formatMoney, formatSigned, resolve } from "./money";
import {
  byDay,
  currentMonth,
  dayFromNow,
  type Movement,
  monthFromParam,
  monthRange,
  occurredOn,
  shiftMonth,
  totals,
} from "./rules";

const movement = (
  id: string,
  day: number,
  amount: number,
  type: Movement["type"] = "EXPENSE",
  createdHour = 10,
): Movement => ({
  id,
  type,
  amount: { amount, currency: "CLP" },
  categoryId: "c1",
  title: id,
  recordedBy: "u1",
  occurredOn: new Date(2026, 11, day, 12).toISOString(),
  createdAt: new Date(2026, 11, day, createdHour).toISOString(),
});

// los separadores de Intl son espacios duros
const plain = (text: string) => text.replace(/\s/g, "");

describe("montos en la unidad menor", () => {
  test("CLP sin decimales y USD con dos", () => {
    expect(plain(formatMoney(1500, "CLP"))).toBe("$1.500");
    expect(plain(formatMoney(150, "USD"))).toBe("US$1,50");
  });

  test("gasto con menos e ingreso con más", () => {
    expect(plain(formatSigned(1500, "CLP", "EXPENSE"))).toBe("-$1.500");
    expect(plain(formatSigned(1500, "CLP", "INCOME"))).toBe("+$1.500");
  });
});

describe("meses", () => {
  const today = new Date(2026, 11, 30);

  test("sin mes, con uno mal escrito o futuro se ve el actual", () => {
    for (const value of [null, "2026-13", "hola", "2027-01"]) {
      expect(monthFromParam(value, today)).toBe("2026-12");
    }
    expect(monthFromParam("2026-01", today)).toBe("2026-01");
    expect(currentMonth(today)).toBe("2026-12");
  });

  test("cambia de año", () => {
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
  });

  test("el rango es el mes entero en la hora del navegador", () => {
    const { from, to } = monthRange("2026-02");
    expect(new Date(from)).toEqual(new Date(2026, 1, 1));
    expect(new Date(to)).toEqual(new Date(2026, 1, 28, 23, 59, 59, 999));
  });
});

describe("lista y resumen", () => {
  const list = [
    movement("antiguo", 1, 100),
    movement("tarde", 5, 200, "EXPENSE", 15),
    movement("sueldo", 5, 5000, "INCOME", 9),
  ];

  test("por día, del más reciente al más antiguo y el último registrado primero", () => {
    const days = byDay(list);
    expect(days.map((day) => day.items.map(({ id }) => id))).toEqual([
      ["tarde", "sueldo"],
      ["antiguo"],
    ]);
    expect(days.map((day) => day.subtotal)).toEqual([4800, -100]);
  });

  test("balance, ingresos y gastos", () => {
    expect(totals(list)).toEqual({ income: 5000, expense: 300, balance: 4700 });
  });
});

describe("campo de monto, como en la app", () => {
  test.each([
    ["007", "CLP", "7"],
    ["1.500,5", "CLP", "15005"],
    ["12,345", "USD", "12,34"],
    ["+5", "CLP", "5"],
    ["5+-3", "CLP", "5-3"],
    ["1500+", "CLP", "1500+"],
  ])("de %s en %s queda %s", (raw, currency, filtered) => {
    expect(filterAmount(raw, currency)).toBe(filtered);
  });

  test("calcula en la unidad menor e ignora el operador final", () => {
    expect(evaluate("1500+2300-200", "CLP")).toBe(3600);
    expect(evaluate("1,5+2", "USD")).toBe(350);
    expect(evaluate("100-", "CLP")).toBe(100);
    expect(evaluate("", "CLP")).toBeUndefined();
    expect(evaluate("999999999999+1", "CLP")).toBe("tooLarge");
  });

  test("solo sustituye una expresión con resultado válido", () => {
    expect(resolve("1500+2300-200", "CLP")).toBe("3600");
    expect(resolve("1.5+2", "USD")).toBe("3.50");
    expect(resolve("5-9", "CLP")).toBeUndefined();
    expect(resolve("500", "CLP")).toBeUndefined();
  });
});

describe("fecha del movimiento", () => {
  const now = new Date(2026, 11, 30, 9, 30);

  test("hoy y ayer según el navegador", () => {
    expect(dayFromNow(0, now)).toBe("2026-12-30");
    expect(dayFromNow(-30, now)).toBe("2026-11-30");
  });

  test("hoy con la hora actual y otro día a mediodía", () => {
    expect(occurredOn("2026-12-30", now)).toBe(now.toISOString());
    expect(occurredOn("2026-12-29", now)).toBe(new Date(2026, 11, 29, 12).toISOString());
  });
});
