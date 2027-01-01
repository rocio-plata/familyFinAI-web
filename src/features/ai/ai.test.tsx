import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { texts } from "../../shared/i18n/es";
import { failure, fakeApi, type Reply, signedIn } from "../../test-api";
import { renderApp } from "../../test-render";
import { createSession } from "../auth/session";

// los destacados piden sus propios datos y tienen sus pruebas
vi.mock("./MonthHighlights", () => ({ MonthHighlights: () => null }));
vi.mock("../proposals/Proposals", () => ({ Proposals: () => null }));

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

async function open(routes: Record<string, Reply[]> = {}, at = "/ia") {
  const api = fakeApi({
    "/api/auth/web/refresh": [signedIn],
    "/api/me/families": [
      ok([{ familyId: "f1", name: "Personal", role: "MEMBER", defaultCurrency: "CLP" }]),
    ],
    [usagePath]: many(ok(usage(27))),
    [listPath]: many(ok([])),
    "/api/families/f1/categories?includeDeprecated=true": many(
      ok([
        { id: "c1", type: "EXPENSE", name: "Salud", status: "ACTIVE", displayOrder: 0, tags: [] },
        {
          id: "c2",
          type: "EXPENSE",
          name: "Vieja",
          status: "DEPRECATED",
          displayOrder: 1,
          tags: [],
        },
      ]),
    ),
    "/api/families/f1/payment-methods?includeDeprecated=true": many(
      ok([{ id: "m1", name: "Efectivo", status: "ACTIVE" }]),
    ),
    "/api/families/f1/me/default-payment-method": many(ok({ paymentMethodId: "m1" })),
    ...routes,
  });
  const session = createSession(api);
  await session.start();
  const router = renderApp(session, at);
  return { ...api, router };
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

  test("CA-02 al sugerir se vacía el texto y se abre la revisión", async () => {
    const api = await open({
      [listPath]: [ok([]), ok([suggestion("s1")])],
      [textPath]: [{ status: 201, body: suggestion("s1") }],
    });
    await userEvent.type(await field(), " gasté 18500 en farmacia ");
    await userEvent.click(suggest());
    await screen.findByRole("dialog", { name: t.review.title });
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
    await screen.findByRole("dialog", { name: t.review.title });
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

describe("IA: revisión", () => {
  const confirmPath = `${listPath}/s1/confirm`;
  const one = suggestion("s1", { categoryId: "c1" });
  const review = async () => screen.findByRole("dialog", { name: t.review.title });
  const see = async () =>
    userEvent.click(await screen.findByRole("link", { name: "gasté 18500 en farmacia" }));
  const confirm = async () =>
    userEvent.click(within(await review()).getByRole("button", { name: t.review.confirm }));
  const method = (dialog: HTMLElement) =>
    (
      within(dialog).getByRole("combobox", {
        name: texts.movements.form.method,
      }) as HTMLSelectElement
    ).value;
  // categorías, medios y predeterminado ya cargados
  const ready = (dialog: HTMLElement) =>
    waitFor(() => {
      expect(method(dialog)).toBe("m1");
      within(dialog).getByRole("radio", { name: "Salud" });
    });
  const value = (dialog: HTMLElement, name: string) =>
    (within(dialog).getByRole("textbox", { name }) as HTMLInputElement).value;

  test("CA-02 se abre rellena, con la marca de IA, el texto y el aviso", async () => {
    await open({ [listPath]: many(ok([one])) });
    await see();
    const dialog = await review();
    within(dialog).getByText(t.review.badge);
    within(dialog).getByText("gasté 18500 en farmacia", { exact: false });
    within(dialog).getByText(t.review.unsure);
    expect(value(dialog, texts.movements.form.concept)).toBe("Farmacia");
    await waitFor(() => expect(method(dialog)).toBe("m1"));
  });

  test("CA-03 confirmar guarda lo que se ve, una vez, y se puede reintentar", async () => {
    const api = await open({
      [listPath]: [ok([one]), ok([])],
      [confirmPath]: ["network", { status: 201, body: {} }],
    });
    await see();
    const dialog = await review();
    await ready(dialog);
    const concept = within(dialog).getByRole("textbox", { name: texts.movements.form.concept });
    await userEvent.clear(concept);
    await userEvent.type(concept, "Remedios");
    await confirm();
    await screen.findByText(texts.auth.errors.offline);
    await confirm();
    await screen.findByText(t.saved);
    expect(screen.queryByRole("dialog")).toBeNull();
    const sent = api.calls.filter(({ path }) => path === confirmPath);
    expect(sent).toHaveLength(2);
    expect(sent[1]?.body).toMatchObject({
      amount: 18500,
      currency: "CLP",
      categoryId: "c1",
      tagId: null,
      paymentMethodId: "m1",
      title: "Remedios",
    });
  });

  test("CA-02 lo archivado y otra moneda quedan sin rellenar", async () => {
    await open({
      [listPath]: many(
        ok([suggestion("s1", { categoryId: "c2", amount: { amount: 5, currency: "USD" } })]),
      ),
    });
    await see();
    const dialog = await review();
    within(dialog).getByText(t.review.otherCurrency("USD"));
    await ready(dialog);
    await confirm();
    within(dialog).getByText(texts.movements.form.categoryRequired);
  });

  test("CA-04 cerrar la deja pendiente y el enlace la vuelve a abrir", async () => {
    const { router } = await open({ [listPath]: many(ok([one])) }, "/ia?sugerencia=s1");
    const dialog = await review();
    await userEvent.click(within(dialog).getByRole("button", { name: t.review.close }));
    await screen.findByRole("link", { name: "gasté 18500 en farmacia" });
    expect(router.state.location.search).toBe("");
  });

  test("CA-04 se puede descartar desde la revisión", async () => {
    await open({
      [listPath]: [ok([one]), ok([])],
      [`${listPath}/s1`]: [{ status: 204 }],
    });
    await see();
    await userEvent.click(within(await review()).getByRole("button", { name: t.review.discard }));
    await userEvent.click(
      within(screen.getByRole("dialog", { name: t.discardTitle })).getByRole("button", {
        name: t.discard,
      }),
    );
    await screen.findByText(t.none);
    // el aviso puede pintarse antes de que la dirección cambie y cierre el diálogo
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  test("un enlace a una que ya no existe, o ya resuelta al confirmar, se avisa", async () => {
    await open({ [listPath]: many(ok([])) }, "/ia?sugerencia=nada");
    await screen.findByText(t.gone);
  });

  test("al confirmar una ya resuelta se cierra con aviso", async () => {
    await open({
      [listPath]: [ok([one]), ok([])],
      [confirmPath]: [failure(409, "AI_ASSISTANCE.SUGGESTION_NOT_PENDING")],
    });
    await see();
    await ready(await review());
    await confirm();
    await screen.findByText(t.gone);
    // el aviso puede pintarse antes de que la dirección cambie y cierre el diálogo
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});
