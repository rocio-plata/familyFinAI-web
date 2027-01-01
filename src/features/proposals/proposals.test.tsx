import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { texts } from "../../shared/i18n/es";
import { fakeApi, type Reply, signedIn } from "../../test-api";
import { renderApp } from "../../test-render";
import { createSession } from "../auth/session";

vi.mock("../ai/MonthHighlights", () => ({ MonthHighlights: () => null }));

const t = texts.proposals;
const form = texts.movements.form;
const ok = (body: unknown): Reply => ({ status: 200, body });
const many = (reply: Reply) => Array.from({ length: 6 }, () => reply);

const netflix = (ago: number) => ({
  id: `n${ago}`,
  type: "EXPENSE",
  amount: { amount: 9990, currency: "CLP" },
  categoryId: "c1",
  title: "Netflix",
  recordedBy: "u1",
  paymentMethodId: "p1",
  occurredOn: new Date(2026, 11 - ago, 5, 12).toISOString(),
  createdAt: new Date(2026, 11 - ago, 5, 12).toISOString(),
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 12, 10));
  sessionStorage.clear();
  localStorage.clear();
});
afterEach(() => vi.useRealTimers());

type Options = { archived?: boolean; history?: number[]; failFirst?: boolean };

async function open({ archived, history = [1, 2, 3], failFirst }: Options = {}) {
  const status = archived ? "DEPRECATED" : "ACTIVE";
  const api = fakeApi({
    "/api/auth/web/refresh": [signedIn],
    "/api/me/families": [
      ok([{ familyId: "f1", name: "Personal", role: "OWNER", defaultCurrency: "CLP" }]),
    ],
    "/api/families/f1/ai-usage": many(
      ok({ limit: 30, remaining: 20, resetsAt: "2026-12-13T00:00:00Z" }),
    ),
    "/api/families/f1/suggestions": many(ok([])),
    "/api/families/f1/budgets?period=2026-12": many(ok([{ id: "b1" }])),
    "/api/families/f1/budgets?period=2027-01": many(ok([])),
    "/api/families/f1/categories?includeDeprecated=true": many(
      ok([{ id: "c1", type: "EXPENSE", name: "Ocio", status, displayOrder: 0, tags: [] }]),
    ),
    "/api/families/f1/payment-methods?includeDeprecated=true": many(
      ok([
        { id: "p1", name: "Tarjeta", status },
        { id: "p2", name: "Efectivo", status: "ACTIVE" },
      ]),
    ),
  });
  const saved: Record<string, unknown>[] = [];
  let fail = failFirst;
  const fetch = async (path: string, init?: RequestInit) => {
    if (path.startsWith("/api/families/f1/items?")) {
      const from = new Date(new URL(path, "http://x").searchParams.get("from") ?? "");
      const ago = (2026 - from.getFullYear()) * 12 + 11 - from.getMonth();
      if (fail && ago === 2) {
        fail = false;
        throw new TypeError("Failed to fetch");
      }
      const month = ago === 0 ? saved : history.includes(ago) ? [netflix(ago)] : [];
      return new Response(JSON.stringify(month));
    }
    if (path === "/api/families/f1/items") {
      const body = JSON.parse(String(init?.body));
      saved.push({
        ...netflix(0),
        ...body,
        amount: { amount: body.amount, currency: body.currency },
      });
      return new Response(JSON.stringify(saved.at(-1)), { status: 201 });
    }
    return api.fetch(path, init);
  };
  const session = createSession({ fetch });
  await session.start();
  renderApp(session, "/ia");
  return { saved };
}

const section = async () => within(await screen.findByRole("region", { name: t.title }));
const register = async () => {
  const view = await section();
  await userEvent.click(await view.findByRole("button", { name: t.registerOf("Netflix") }));
  return within(await screen.findByRole("dialog"));
};

describe("IA: propuestas", () => {
  test("CA-02 registra el gasto que falta con los datos del último y deja de proponerlo", async () => {
    const { saved } = await open();
    const dialog = await register();
    await dialog.findByRole("option", { name: "Tarjeta" });
    expect((dialog.getByLabelText(form.concept) as HTMLInputElement).value).toBe("Netflix");
    expect((dialog.getByLabelText(form.date) as HTMLInputElement).value).toBe("2026-12-12");

    await userEvent.click(dialog.getByRole("button", { name: texts.profile.save }));

    await (await section()).findByText(t.none);
    expect(saved).toMatchObject([{ categoryId: "c1", paymentMethodId: "p1", title: "Netflix" }]);
    expect(screen.getByText(texts.ai.saved)).toBeTruthy();
  });

  test("cerrar sin cambios no pregunta y la propuesta sigue", async () => {
    await open();
    const dialog = await register();
    await userEvent.click(dialog.getByRole("button", { name: texts.auth.cancel }));

    expect(screen.queryByRole("dialog")).toBeNull();
    await (await section()).findByRole("button", { name: t.registerOf("Netflix") });
  });

  test("lo archivado queda vacío, sin proponer otro medio de pago", async () => {
    const { saved } = await open({ archived: true });
    const dialog = await register();
    await dialog.findByRole("option", { name: "Efectivo" });
    await userEvent.click(dialog.getByRole("button", { name: texts.profile.save }));

    expect(await dialog.findByText(form.categoryRequired)).toBeTruthy();
    expect(dialog.getByText(form.methodRequired)).toBeTruthy();
    expect(saved).toEqual([]);
  });

  test("CA-07 descartar la quita y no vuelve", async () => {
    await open();
    const view = await section();
    await userEvent.click(await view.findByRole("button", { name: t.discardOf("Netflix") }));

    await view.findByText(t.none);
    expect(document.activeElement).toBe(view.getByRole("heading", { name: t.title }));
    expect(localStorage.getItem("familyfin-dismissed-proposals")).toContain("u1:f1");
  });

  test("CA-01 sin tres meses de historia no propone nada", async () => {
    await open({ history: [1, 2] });
    await (await section()).findByText(t.none);
  });

  test("si falla la carga se puede reintentar", async () => {
    await open({ failFirst: true });
    const view = await section();
    await userEvent.click(await view.findByRole("button", { name: texts.auth.retry }));
    await view.findByRole("button", { name: t.registerOf("Netflix") });
  });
});
