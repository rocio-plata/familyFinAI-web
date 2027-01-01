// Casos portados de ProposalsCalculatorTest y ConceptKeyTest de la app.
import { describe, expect, it } from "vitest";
import type { Budget } from "../budgets/rules";
import type { Category } from "../categories/rules";
import type { Movement, TransferLink } from "../movements/rules";
import { budgetPlan, conceptKey, missing, proposedLimit, recategorizations } from "./rules";

const today = "2026-12-12";

const category = (id: string): Category => ({
  id,
  type: "EXPENSE",
  name: `Cat ${id}`,
  status: "ACTIVE",
  displayOrder: 0,
  tags: [],
});
const categories = ["food", "subs", "other"].map(category);

let next = 0;
function movement(monthsAgo: number, day: number, over: Partial<Movement> = {}, at = today) {
  const [year, month] = at.split("-").map(Number) as [number, number];
  return {
    id: `m-${next++}`,
    type: "EXPENSE",
    amount: { amount: 9990, currency: "CLP" },
    categoryId: "subs",
    tagId: null,
    title: "Netflix",
    recordedBy: "u-1",
    occurredOn: new Date(year, month - 1 - monthsAgo, day, 12).toISOString(),
    createdAt: "2026-01-01T00:00:00.000Z",
    paymentMethodId: "p-card",
    ...over,
  } as Movement;
}

const clp = (amount: number) => ({ amount, currency: "CLP" });
const netflix = (monthsAgo: number, day = 5, over: Partial<Movement> = {}) =>
  movement(monthsAgo, day, over);
const three = (over: Partial<Movement> = {}, day = 5) =>
  [3, 2, 1].map((ago) => netflix(ago, day, over));

const monthsAgoOf = (one: Movement, at: string) => {
  const date = new Date(one.occurredOn);
  const [year, month] = at.split("-").map(Number) as [number, number];
  return year * 12 + month - 1 - (date.getFullYear() * 12 + date.getMonth());
};

function run(movements: Movement[], at = today, currency = "CLP") {
  const of = (ago: number) => movements.filter((one) => monthsAgoOf(one, at) === ago);
  return missing({
    today: at,
    current: of(0),
    previous: [of(1), of(2), of(3)],
    categories,
    currency,
  });
}
const keys = (movements: Movement[], at?: string) => run(movements, at).map(({ key }) => key);

describe("concepto", () => {
  it("ignora mayúsculas, tildes y espacios sobrantes", () => {
    expect(conceptKey("  Café   LA  Peña ")).toBe("cafe la pena");
    expect(conceptKey("Luz\t\nagua")).toBe("luz agua");
    expect(conceptKey("Uber")).not.toBe(conceptKey("Uber Trip"));
  });
});

describe("gasto que falta", () => {
  it("se propone con los datos del último", () => {
    const list = [
      netflix(3, 5, { amount: clp(9490) }),
      netflix(2),
      netflix(1, 4, { title: "  NETFLIX ", tagId: "t-1" }),
    ];

    expect(run(list, "2026-12-09")).toEqual([
      {
        kind: "expense",
        key: "recurring|netflix|subs|2026-12",
        title: "NETFLIX",
        categoryId: "subs",
        tagId: "t-1",
        methodId: "p-card",
        amount: 9990,
        usualDay: 5,
      },
    ]);
  });

  it("solo tras tres días de margen", () => {
    expect(run(three(), "2026-12-08")).toEqual([]);
    expect(run(three(), "2026-12-09")).toHaveLength(1);
  });

  it("hace falta en los tres meses", () => {
    expect(run([netflix(3), netflix(1)])).toEqual([]);
  });

  it("los montos no pueden variar más del 10 %", () => {
    const list = (a: number, b: number, c: number) =>
      [a, b, c].map((amount, index) => netflix(3 - index, 5, { amount: clp(amount) }));

    expect(run(list(10_000, 10_000, 11_500))).toEqual([]);
    expect(run(list(9000, 11_000, 10_000))).toHaveLength(1);
  });

  it("no si ya está este mes, en cualquier categoría o como transferencia", () => {
    const registered = netflix(0, 2, { categoryId: "other", title: "netflix" });
    expect(run([...three(), registered])).toEqual([]);
    const transfer = netflix(0, 2, { transfer: link() });
    expect(run([...three(), transfer])).toEqual([]);
  });

  it("ignora otra moneda, los ingresos y una categoría que no existe", () => {
    const usd = netflix(1, 5, { amount: { amount: 999, currency: "USD" } });
    expect(run([netflix(3), netflix(2), usd])).toEqual([]);
    expect(run(three({ type: "INCOME" }))).toEqual([]);
    expect(run(three({ categoryId: "gone" }))).toEqual([]);
  });

  it("el día habitual no pasa del último del mes", () => {
    // en febrero un gasto del 30 se espera el 28, y no llega a faltar ese mes
    const at = "2027-02-28";
    const list = [3, 2, 1].map((ago) => movement(ago, 30, {}, at));
    expect(run(list, at)).toEqual([]);
  });

  it("ordena por día habitual", () => {
    const list = [...three({ title: "Spotify" }, 6), ...three({ title: "Gimnasio" }, 2)];
    expect(run(list).map(({ title }) => title)).toEqual(["Gimnasio", "Spotify"]);
  });
});

function link(over: Partial<TransferLink> = {}): TransferLink {
  return {
    id: "tr",
    direction: "OUT",
    counterpartFamilyName: "Casa",
    counterpartFamilyId: "f-2",
    linked: true,
    canManage: true,
    ...over,
  };
}

function rent(
  monthsAgo: number,
  { day = 5, amount = 50_000, title = "Arriendo", ...over }: Rent = {},
) {
  return movement(monthsAgo, day, {
    amount: clp(amount),
    title,
    categoryId: "other",
    transfer: link({ id: `tr-${monthsAgo}`, ...over }),
  });
}
type Rent = Partial<TransferLink> & { day?: number; amount?: number; title?: string };
const rents = (over: Rent = {}) => [3, 2, 1].map((ago) => rent(ago, over));

describe("transferencia que falta", () => {
  it("se propone con los datos de la última", () => {
    const list = [rent(3), rent(2, { amount: 52_000 }), rent(1, { day: 4, title: " ARRIENDO " })];

    expect(run(list)).toEqual([
      {
        kind: "transfer",
        key: "transfer|arriendo|f-2|2026-12",
        title: "ARRIENDO",
        counterpartFamilyName: "Casa",
        transferId: "tr-1",
        amount: 50_000,
        usualDay: 5,
      },
    ]);
  });

  it("solo tras el margen, en los tres meses y con montos parecidos", () => {
    expect(run(rents(), "2026-12-08")).toEqual([]);
    expect(run([rent(3, { amount: 45_000 }), rent(2, { amount: 55_000 }), rent(1)])).toHaveLength(
      1,
    );
    expect(run([rent(3, { amount: 44_999 }), rent(2), rent(1)])).toEqual([]);
    expect(run([rent(3), rent(1)])).toEqual([]);
  });

  it("no en el destino, sin acceso a la otra familia o separada", () => {
    expect(run(rents({ direction: "IN" }))).toEqual([]);
    expect(run(rents({ counterpartFamilyId: null }))).toEqual([]);
    expect(run(rents({ linked: false }))).toEqual([]);
  });

  it("cada destino cuenta por separado", () => {
    expect(run([...rents(), rent(0, { day: 1 })])).toEqual([]);
    expect(run([...rents(), rent(0, { day: 1, counterpartFamilyId: "f-3" })])).toHaveLength(1);
    expect(run([rent(3), rent(2, { counterpartFamilyId: "f-3" }), rent(1)])).toEqual([]);
  });

  it("va después de los gastos", () => {
    const list = [...rents({ day: 2 }), ...three()];
    expect(keys(list)).toEqual(["recurring|netflix|subs|2026-12", "transfer|arriendo|f-2|2026-12"]);
  });
});

describe("presupuestos del mes", () => {
  const order = (id: string, displayOrder: number, over: Partial<Category> = {}) => ({
    ...category(id),
    displayOrder,
    ...over,
  });
  const list = [
    order("transport", 1),
    order("food", 0),
    order("old", 2, { status: "DEPRECATED" }),
    order("salary", 3, { type: "INCOME" }),
  ];
  const spent = (ago: number, amount: number, categoryId = "food", over = {}, at = today) =>
    movement(ago, 1, { amount: clp(amount), categoryId, title: "Compra", ...over }, at);

  function plan(
    movements: Movement[],
    { at = today, current, next }: { at?: string; current?: Budget[]; next?: Budget[] } = {
      current: [],
      next: [],
    },
  ) {
    const of = (ago: number) => movements.filter((one) => monthsAgoOf(one, at) === ago);
    return budgetPlan({
      today: at,
      previous: [of(1), of(2), of(3)],
      categories: list,
      currency: "CLP",
      budgets: { current, next },
    });
  }
  const twoMonths = [spent(2, 10_000), spent(1, 10_000)];
  const budgeted = [{} as Budget];

  it("propone para el mes vacío el promedio redondeado a dos cifras", () => {
    const movements = [
      spent(3, 300_000),
      spent(2, 310_000),
      spent(1, 345_000),
      spent(1, 50_000, "transport"),
    ];

    expect(plan(movements)).toEqual({
      kind: "budgets",
      key: "budgets|2026-12",
      month: "2026-12",
      items: [{ categoryId: "food", limit: 320_000 }],
    });
  });

  it("un mes sin gasto cuenta como cero y sigue el orden de las categorías", () => {
    const movements = [spent(3, 100_000, "transport"), spent(1, 50_000, "transport"), ...twoMonths];

    expect(plan(movements)?.items).toEqual([
      { categoryId: "food", limit: 6700 },
      { categoryId: "transport", limit: 50_000 },
    ]);
  });

  it("deja fuera las archivadas, los ingresos y otra moneda", () => {
    const usd = { amount: { amount: 10, currency: "USD" } };
    expect(
      plan([
        spent(2, 10_000, "old"),
        spent(1, 10_000, "old"),
        spent(2, 10_000, "salary", { type: "INCOME" }),
        spent(1, 10_000, "salary", { type: "INCOME" }),
        spent(2, 10_000, "food", usd),
        spent(1, 10_000, "food", usd),
      ]),
    ).toBeUndefined();
  });

  it("cuenta las transferencias", () => {
    const transfers = twoMonths.map((one) => ({ ...one, transfer: link() }));
    expect(plan(transfers)?.items).toHaveLength(1);
  });

  it("el mes siguiente solo en los últimos 7 días", () => {
    // diciembre tiene 31 días: el 23 faltan 8 y el 24, 7
    const options = (at: string) => ({ at, current: budgeted, next: [] });
    expect(plan(twoMonths, options("2026-12-23"))).toBeUndefined();
    expect(plan(twoMonths, options("2026-12-24"))).toMatchObject({
      month: "2027-01",
      key: "budgets|2027-01",
    });
  });

  it("no propone sin los presupuestos de ese mes o si ya tiene", () => {
    const at = "2026-12-30";
    expect(plan(twoMonths, { at, current: undefined, next: [] })).toBeUndefined();
    expect(plan(twoMonths, { at, current: budgeted, next: undefined })).toBeUndefined();
    expect(plan(twoMonths, { at, current: budgeted, next: budgeted })).toBeUndefined();
  });

  it("redondea hacia arriba", () => {
    expect(
      [955_000, 95_535, 135, 19, 300_000, 2_986_000].map((total) => proposedLimit(total)),
    ).toEqual([320_000, 32_000, 45, 7, 100_000, 1_000_000]);
  });
});

describe("ordenar categorías", () => {
  const tag = (id: string, status: "ACTIVE" | "DEPRECATED") => ({
    id,
    name: id,
    status,
    displayOrder: 0,
  });
  const list = [
    { ...category("transport"), tags: [tag("t-app", "ACTIVE"), tag("t-old", "DEPRECATED")] },
    category("food"),
    category("other"),
    { ...category("old"), status: "DEPRECATED" as const },
    { ...category("salary"), type: "INCOME" as const },
  ];
  const uber = (ago: number, categoryId: string, day = 1, over: Partial<Movement> = {}) =>
    movement(ago, day, { amount: clp(5000), title: "Uber", categoryId, ...over });
  const times = (count: number, categoryId: string, over: Partial<Movement> = {}, ago = 1) =>
    Array.from({ length: count }, (_, index) => uber(ago, categoryId, index + 1, over));

  function run(movements: Movement[]) {
    const of = (ago: number) => movements.filter((one) => monthsAgoOf(one, today) === ago);
    return recategorizations({
      today,
      current: of(0),
      previous: [of(1), of(2), of(3)],
      categories: list,
      currency: "CLP",
    });
  }

  it("propone mover los que están fuera de la habitual, del más reciente al más antiguo", () => {
    const habitual = [0, 1, 2, 3].flatMap((ago) => times(3, "transport", { tagId: "t-app" }, ago));
    const outside = [uber(2, "other"), uber(1, "other", 3), uber(0, "food")];

    expect(run([...habitual, ...outside])).toEqual([
      {
        kind: "recategorize",
        key: "recategorize|uber|EXPENSE|transport",
        title: "Uber",
        type: "EXPENSE",
        categoryId: "transport",
        tagId: "t-app",
        movements: [outside[2], outside[1], outside[0]],
      },
    ]);
  });

  it("hacen falta 4 movimientos y el 75 % en la habitual", () => {
    expect(run([...times(6, "transport"), ...times(4, "other", {}, 2)])).toEqual([]);
    expect(run([...times(3, "transport"), uber(2, "other")])).toHaveLength(1);
    expect(run([...times(2, "transport"), uber(2, "other")])).toEqual([]);
  });

  it("no propone hacia una categoría archivada ni mezcla gastos e ingresos", () => {
    expect(run([...times(4, "old"), uber(2, "other")])).toEqual([]);
    expect(run([...times(4, "transport"), uber(2, "salary", 1, { type: "INCOME" })])).toEqual([]);
  });

  it("no cuenta las transferencias ni otra moneda", () => {
    expect(run([...times(12, "transport"), uber(1, "food", 20, { transfer: link() })])).toEqual([]);
    const usd = { amount: { amount: 1, currency: "USD" } };
    expect(run([...times(12, "transport"), uber(1, "food", 20, usd)])).toEqual([]);
  });

  it("la etiqueta es la más usada y activa; en empate, la del más reciente", () => {
    const other = uber(2, "other");
    expect(run([...times(4, "transport", { tagId: "t-old" }), other])[0]?.tagId).toBeNull();
    const untagged = [...times(3, "transport"), uber(1, "transport", 9, { tagId: "t-app" })];
    expect(run([...untagged, other])[0]?.tagId).toBeNull();
    const tied = [
      uber(1, "transport", 20, { tagId: "t-app" }),
      uber(1, "transport", 2),
      uber(2, "transport", 1, { tagId: "t-app" }),
      uber(2, "transport", 3),
      uber(3, "other"),
    ];
    expect(run(tied)[0]?.tagId).toBe("t-app");
  });

  it("primero las que afectan a más movimientos", () => {
    const copec = (categoryId: string, day: number) => uber(1, categoryId, day, { title: "Copec" });
    const few = [...[1, 2, 3, 4].map((day) => copec("transport", day)), copec("other", 5)];
    const many = [...times(8, "transport"), uber(2, "other"), uber(3, "other")];
    expect(run([...few, ...many]).map(({ title }) => title)).toEqual(["Uber", "Copec"]);
  });
});
