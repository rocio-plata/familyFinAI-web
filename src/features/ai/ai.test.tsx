import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test } from "vitest";
import { texts } from "../../shared/i18n/es";
import { failure, fakeApi, type Reply, signedIn } from "../../test-api";
import { renderApp } from "../../test-render";
import { createSession } from "../auth/session";

const t = texts.ai;
const ok = (body: unknown): Reply => ({ status: 200, body });
const many = (reply: Reply) => Array.from({ length: 5 }, () => reply);
const usagePath = "/api/families/f1/ai-usage";
const listPath = "/api/families/f1/suggestions";
const textPath = `${listPath}/text`;
const usage = (remaining: number) => ({
  limit: 30,
  used: 30 - remaining,
  remaining,
  resetsAt: "2026-12-31T03:00:00Z",
});
const suggestion = (id: string, more: object = {}) => ({
  id,
  source: "TEXT",
  type: "EXPENSE",
  amount: { amount: 18500, currency: "CLP" },
  categoryId: null,
  tagId: null,
  occurredOn: new Date().toISOString(),
  title: "Farmacia",
  rawInput: "gasté 18500 en farmacia",
  confidence: 0.5,
  expiresAt: new Date(Date.now() + 5 * 3_600_000).toISOString(),
  transfer: null,
  ...more,
});

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});

async function open(routes: Record<string, Reply[]> = {}) {
  const api = fakeApi({
    "/api/auth/web/refresh": [signedIn],
    "/api/me/families": [
      ok([{ familyId: "f1", name: "Personal", role: "MEMBER", defaultCurrency: "CLP" }]),
    ],
    [usagePath]: many(ok(usage(27))),
    [listPath]: many(ok([])),
    ...routes,
  });
  const session = createSession(api);
  await session.start();
  renderApp(session, "/ia");
  return api;
}

const field = () => screen.findByRole("textbox", { name: t.text });
const suggest = () => screen.getByRole("button", { name: t.suggest });

describe("IA: texto", () => {
  test("CA-01 muestra la cuota y solo envía de 1 a 500 caracteres", async () => {
    await open();
    await screen.findByText(t.usage(27, 30), { exact: false });
    expect(suggest().hasAttribute("disabled")).toBe(true);
    await userEvent.type(await field(), "   ");
    expect(suggest().hasAttribute("disabled")).toBe(true);
    fireEvent.change(await field(), { target: { value: "a".repeat(501) } });
    expect(suggest().hasAttribute("disabled")).toBe(true);
    screen.getByText(t.tooLong);
    fireEvent.change(await field(), { target: { value: "a".repeat(500) } });
    expect(suggest().hasAttribute("disabled")).toBe(false);
  });

  test("CA-01 sin cuota se explica y se puede registrar a mano", async () => {
    await open({ [usagePath]: many(ok(usage(0))) });
    await screen.findByText(t.noQuota, { exact: false });
    await userEvent.type(await field(), "algo");
    expect(suggest().hasAttribute("disabled")).toBe(true);
    screen.getByRole("button", { name: texts.movements.form.create });
  });

  test("al sugerir se vacía el texto y la sugerencia queda en pendientes", async () => {
    const api = await open({
      [listPath]: [ok([]), ok([suggestion("s1")])],
      [textPath]: [{ status: 201, body: suggestion("s1") }],
    });
    await userEvent.type(await field(), " gasté 18500 en farmacia ");
    await userEvent.click(suggest());
    await screen.findByText(t.suggested);
    await screen.findByRole("listitem", { name: "gasté 18500 en farmacia" });
    expect(((await field()) as HTMLTextAreaElement).value).toBe("");
    expect(api.calls.find(({ path }) => path === textPath)?.body).toEqual({
      rawText: "gasté 18500 en farmacia",
    });
  });

  test("un texto que no se entiende se conserva y se puede reintentar", async () => {
    await open({
      [textPath]: [
        failure(422, "AI_ASSISTANCE.UNPARSEABLE_TEXT"),
        "network",
        { status: 201, body: suggestion("s1") },
      ],
    });
    await userEvent.type(await field(), "hola");
    await userEvent.click(suggest());
    await screen.findByText(t.unparseable);
    expect(((await field()) as HTMLTextAreaElement).value).toBe("hola");
    await userEvent.click(suggest());
    await screen.findByText(texts.auth.errors.offline);
    await userEvent.click(screen.getByRole("button", { name: texts.auth.retry }));
    await screen.findByText(t.suggested);
  });
});

describe("IA: pendientes", () => {
  test("CA-05 lista las de texto, boleta y transferencia con lo que les queda", async () => {
    await open({
      [listPath]: many(
        ok([
          suggestion("s1"),
          suggestion("s2", { source: "RECEIPT", rawInput: undefined, merchantName: "Feria" }),
          suggestion("s3", { transfer: { direction: "OUT", counterpartFamilyId: null } }),
          suggestion("old", { expiresAt: new Date(Date.now() - 1000).toISOString() }),
        ]),
      ),
    });
    const list = await screen.findByRole("list", { name: t.pending });
    const names = within(list)
      .getAllByRole("listitem")
      .map((item) => item.getAttribute("aria-label"));
    expect(names).toEqual(
      expect.arrayContaining([
        "gasté 18500 en farmacia",
        t.receipt("Feria"),
        t.transferTo(t.otherFamily),
      ]),
    );
    expect(names).toHaveLength(3);
    expect(list.textContent).toContain(t.expires("5 h"));
  });

  test("CA-04 descartar pide confirmación y la quita", async () => {
    await open({
      [listPath]: [ok([suggestion("s1")]), ok([])],
      [`${listPath}/s1`]: [{ status: 204 }],
    });
    await userEvent.click(
      await screen.findByRole("button", { name: t.discardOf("gasté 18500 en farmacia") }),
    );
    await userEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: t.discard }),
    );
    await screen.findByText(t.none);
  });

  test("una que ya no está se avisa y sale de la lista", async () => {
    await open({
      [listPath]: [ok([suggestion("s1")]), ok([])],
      [`${listPath}/s1`]: [failure(409, "AI_ASSISTANCE.SUGGESTION_NOT_PENDING")],
    });
    await userEvent.click(
      await screen.findByRole("button", { name: t.discardOf("gasté 18500 en farmacia") }),
    );
    await userEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: t.discard }),
    );
    await screen.findByText(t.gone);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await screen.findByText(t.none);
  });
});
