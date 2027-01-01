import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { texts } from "../../shared/i18n/es";
import { failure, fakeApi, type Reply, signedIn } from "../../test-api";
import { renderApp } from "../../test-render";
import { createSession } from "../auth/session";
import { prepareImage } from "./prepareImage";

// jsdom no dibuja: la preparación real se prueba en el navegador
vi.mock("./prepareImage", () => ({ prepareImage: vi.fn() }));

// los destacados piden sus propios datos y tienen sus pruebas
vi.mock("./MonthHighlights", () => ({ MonthHighlights: () => null }));
vi.mock("../proposals/Proposals", () => ({ Proposals: () => null }));

const t = texts.ai;
const ok = (body: unknown): Reply => ({ status: 200, body });
const many = (reply: Reply) => Array.from({ length: 5 }, () => reply);
const listPath = "/api/families/f1/suggestions";
const receiptPath = `${listPath}/receipt`;
const created = {
  id: "r1",
  source: "RECEIPT",
  type: "EXPENSE",
  amount: { amount: 4200, currency: "CLP" },
  categoryId: null,
  tagId: null,
  occurredOn: new Date().toISOString(),
  title: "Feria",
  merchantName: "Feria",
  confidence: 0.5,
  expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
  transfer: null,
};
const photo = () => new File(["x"], "IMG_casa.png", { type: "image/png" });

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  vi.mocked(prepareImage)
    .mockReset()
    .mockResolvedValue(new Blob(["jpg"], { type: "image/jpeg" }));
  URL.createObjectURL = vi.fn(() => "blob:boleta");
  URL.revokeObjectURL = vi.fn();
});

async function open(routes: Record<string, Reply[]> = {}, remaining = 27) {
  const api = fakeApi({
    "/api/auth/web/refresh": [signedIn],
    "/api/me/families": [
      ok([{ familyId: "f1", name: "Personal", role: "MEMBER", defaultCurrency: "CLP" }]),
    ],
    "/api/families/f1/ai-usage": many(
      ok({ limit: 30, remaining, resetsAt: "2026-12-31T03:00:00Z" }),
    ),
    [listPath]: many(ok([])),
    "/api/families/f1/categories?includeDeprecated=true": many(ok([])),
    "/api/families/f1/payment-methods?includeDeprecated=true": many(ok([])),
    "/api/families/f1/me/default-payment-method": many(ok({ paymentMethodId: null })),
    ...routes,
  });
  const session = createSession(api);
  await session.start();
  renderApp(session, "/ia");
  await screen.findByText(t.usage(remaining, 30), { exact: false });
  return api;
}

const input = () => screen.getByLabelText(t.receiptForm.choose) as HTMLInputElement;
const preview = () => screen.findByRole("img", { name: t.receiptForm.preview });
const send = () => screen.getByRole("button", { name: t.receiptForm.send });

describe("IA: boleta", () => {
  test("CA-06 elegida, se ve sin enviarse y se puede quitar", async () => {
    const api = await open();
    await userEvent.upload(input(), photo());
    await preview();
    expect(api.calls.some(({ path }) => path === receiptPath)).toBe(false);
    await userEvent.click(screen.getByRole("button", { name: t.receiptForm.remove }));
    expect(screen.queryByRole("img", { name: t.receiptForm.preview })).toBeNull();
  });

  test("CA-06 también se puede arrastrar o pegar", async () => {
    await open();
    fireEvent.drop(screen.getByTestId("receipt-drop"), { dataTransfer: { files: [photo()] } });
    await preview();
    await userEvent.click(screen.getByRole("button", { name: t.receiptForm.remove }));
    fireEvent.paste(window, { clipboardData: { files: [photo()] } });
    await preview();
  });

  test("un archivo que no se puede abrir se avisa y no se envía", async () => {
    vi.mocked(prepareImage).mockRejectedValue(new Error("ilegible"));
    await open();
    await userEvent.upload(input(), photo());
    await screen.findByText(t.receiptForm.cannotOpen);
    expect(screen.queryByRole("button", { name: t.receiptForm.send })).toBeNull();
  });

  test("CA-07 se envía lo preparado, con nombre genérico, y abre la revisión", async () => {
    const api = await open({ [receiptPath]: [{ status: 201, body: created }] });
    await userEvent.upload(input(), photo());
    await preview();
    await userEvent.click(send());
    await screen.findByRole("dialog", { name: t.review.title });
    screen.getByText(t.review.merchant("Feria"));
    const sent = api.calls.find(({ path }) => path === receiptPath)?.body as FormData;
    expect((sent.get("file") as File).name).toBe("receipt.jpg");
  });

  test("una boleta ilegible se conserva y un fallo se reintenta", async () => {
    await open({
      [receiptPath]: [
        failure(422, "AI_ASSISTANCE.UNREADABLE_RECEIPT"),
        "network",
        { status: 201, body: created },
      ],
    });
    await userEvent.upload(input(), photo());
    await preview();
    await userEvent.click(send());
    await screen.findByText(t.receiptForm.unreadable);
    await preview();
    await userEvent.click(send());
    await screen.findByText(texts.auth.errors.offline);
    await userEvent.click(screen.getByRole("button", { name: texts.auth.retry }));
    await screen.findByRole("dialog", { name: t.review.title });
  });

  test("CA-08 la imagen se ve al revisar y se puede ampliar", async () => {
    await open({
      [receiptPath]: [{ status: 201, body: created }],
      [listPath]: many(ok([created])),
    });
    await userEvent.upload(input(), photo());
    await preview();
    await userEvent.click(send());
    const dialog = await screen.findByRole("dialog", { name: t.review.title });
    const zoom = within(dialog).getByRole("button", { name: t.receiptForm.zoom });
    expect(zoom.getAttribute("aria-pressed")).toBe("false");
    await userEvent.click(zoom);
    expect(zoom.getAttribute("aria-pressed")).toBe("true");
    await userEvent.click(within(dialog).getByRole("button", { name: t.review.close }));
    // retomada desde pendientes con la imagen aún cargada
    await userEvent.click(await screen.findByRole("link", { name: t.receipt("Feria") }));
    within(await screen.findByRole("dialog")).getByRole("button", { name: t.receiptForm.zoom });
  });

  test("CA-08 sin la imagen cargada, la revisión muestra solo el comercio", async () => {
    await open({ [listPath]: many(ok([created])) });
    await userEvent.click(await screen.findByRole("link", { name: t.receipt("Feria") }));
    const dialog = await screen.findByRole("dialog", { name: t.review.title });
    within(dialog).getByText(t.review.merchant("Feria"));
    expect(within(dialog).queryByRole("button", { name: t.receiptForm.zoom })).toBeNull();
  });

  test("sin cuota no se puede enviar", async () => {
    await open({}, 0);
    await userEvent.upload(input(), photo());
    await preview();
    await waitFor(() => expect(send().hasAttribute("disabled")).toBe(true));
  });
});
