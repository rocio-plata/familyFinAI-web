import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { texts } from "../../shared/i18n/es";
import { fakeApi, type Reply, signedIn } from "../../test-api";
import { renderApp } from "../../test-render";
import { createSession } from "../auth/session";

vi.mock("../ai/MonthHighlights", () => ({ MonthHighlights: () => null }));

const t = texts.proposals;
const ok = (body: unknown): Reply => ({ status: 200, body });
const many = (reply: Reply) => Array.from({ length: 6 }, () => reply);

const part = (ago: number, over: Record<string, unknown> = {}) => ({
  id: `o${ago}`,
  type: "EXPENSE",
  amount: { amount: 50_000, currency: "CLP" },
  categoryId: "c1",
  title: "Arriendo",
  note: "Depto",
  recordedBy: "u1",
  paymentMethodId: "p1",
  occurredOn: new Date(2026, 11 - ago, 5, 12).toISOString(),
  createdAt: new Date(2026, 11 - ago, 5, 12).toISOString(),
  transfer: {
    id: `tr-${ago}`,
    direction: "OUT",
    counterpartFamilyName: "Casa",
    counterpartFamilyId: "f2",
    linked: true,
    canManage: true,
  },
  ...over,
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 12, 10));
  sessionStorage.clear();
  localStorage.clear();
});
afterEach(() => vi.useRealTimers());

async function open({ archived = false } = {}) {
  const status = archived ? "DEPRECATED" : "ACTIVE";
  const lists = (family: string, category: string, type: string, method: string) => ({
    [`/api/families/${family}/categories?includeDeprecated=true`]: many(
      ok([{ id: category, type, name: category, status, displayOrder: 0, tags: [] }]),
    ),
    [`/api/families/${family}/payment-methods?includeDeprecated=true`]: many(
      ok([
        { id: method, name: `Medio ${family}`, status },
        { id: "spare", name: "Efectivo", status: "ACTIVE" },
      ]),
    ),
  });
  const family = (familyId: string, name: string) => ({
    familyId,
    name,
    role: "OWNER",
    defaultCurrency: "CLP",
  });
  const api = fakeApi({
    "/api/auth/web/refresh": [signedIn],
    "/api/me/families": [ok([family("f1", "Personal"), family("f2", "Casa")])],
    "/api/families/f1/ai-usage": many(
      ok({ limit: 30, remaining: 20, resetsAt: "2026-12-13T00:00:00Z" }),
    ),
    "/api/families/f1/suggestions": many(ok([])),
    "/api/families/f1/budgets?period=2026-12": many(ok([{ id: "b1" }])),
    "/api/families/f1/budgets?period=2027-01": many(ok([])),
    ...lists("f1", "c1", "EXPENSE", "p1"),
    ...lists("f2", "c2", "INCOME", "p2"),
    "/api/families/f1/transfers/tr-1": [
      ok({
        id: "tr-1",
        own: part(1),
        counterpart: part(1, { type: "INCOME", categoryId: "c2", paymentMethodId: "p2" }),
      }),
    ],
  });
  const sent: Record<string, unknown>[] = [];
  const fetch = async (path: string, init?: RequestInit) => {
    if (path.startsWith("/api/families/f1/items?")) {
      const from = new Date(new URL(path, "http://x").searchParams.get("from") ?? "");
      const ago = (2026 - from.getFullYear()) * 12 + 11 - from.getMonth();
      const saved = sent.length > 0 ? [part(0)] : [];
      return new Response(JSON.stringify(ago === 0 ? saved : [part(ago)]));
    }
    if (path === "/api/families/f1/transfers") {
      sent.push(JSON.parse(String(init?.body)));
      return new Response("{}", { status: 201 });
    }
    return api.fetch(path, init);
  };
  const session = createSession({ fetch });
  await session.start();
  renderApp(session, "/ia");
  const section = within(await screen.findByRole("region", { name: t.title }));
  await userEvent.click(await section.findByRole("button", { name: t.registerOf("Arriendo") }));
  const dialog = within(await screen.findByRole("dialog"));
  return { sent, section, dialog };
}

describe("IA: transferencia que falta", () => {
  test("CA-03 registra las dos partes con los datos de la última y la fecha de hoy", async () => {
    const { sent, section, dialog } = await open();
    await dialog.findByRole("option", { name: "Medio f2" });

    await userEvent.click(dialog.getByRole("button", { name: texts.movements.transfer.save }));

    await section.findByText(t.none);
    expect(sent).toMatchObject([
      {
        direction: "OUT",
        counterpartFamilyId: "f2",
        amount: 50_000,
        title: "Arriendo",
        note: "Depto",
        own: { categoryId: "c1", paymentMethodId: "p1" },
        counterpart: { categoryId: "c2", paymentMethodId: "p2" },
      },
    ]);
    expect(new Date(String(sent[0]?.occurredOn)).getDate()).toBe(12);
    expect(screen.getByText(texts.movements.transfer.saved)).toBeTruthy();
  });

  test("lo archivado queda vacío en las dos familias", async () => {
    const { sent, dialog } = await open({ archived: true });
    await dialog.findByRole("group", { name: texts.movements.transfer.into("Casa") });

    await userEvent.click(dialog.getByRole("button", { name: texts.movements.transfer.save }));

    for (const name of ["Personal", "Casa"]) {
      expect(await dialog.findByText(texts.movements.transfer.categoryRequired(name))).toBeTruthy();
      expect(dialog.getByText(texts.movements.transfer.methodRequired(name))).toBeTruthy();
    }
    expect(sent).toEqual([]);
  });
});
