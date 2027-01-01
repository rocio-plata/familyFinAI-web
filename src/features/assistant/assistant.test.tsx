import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { texts } from "../../shared/i18n/es";
import { failure, fakeApi, type Reply, signedIn } from "../../test-api";
import { renderApp } from "../../test-render";
import { createSession } from "../auth/session";

// «IA» se visita de paso: sus destacados tienen sus propias pruebas
vi.mock("../ai/MonthHighlights", () => ({ MonthHighlights: () => null }));
vi.mock("../proposals/Proposals", () => ({ Proposals: () => null }));

const t = texts.assistant;
const ok = (body: unknown): Reply => ({ status: 200, body });
const usage = (remaining: number) => ({ limit: 30, remaining, resetsAt: "2030-01-01T03:00:00Z" });
const askPath = "/api/families/f1/assistant/questions";
const usagePath = "/api/families/f1/ai-usage";
const answer: Reply = ok({
  answer: "Este mes llevan $412.300 en gastos.",
  facts: [
    {
      label: "Supermercado",
      amount: { amount: 90000, currency: "CLP" },
      limit: { amount: 100000, currency: "CLP" },
      percentage: 90,
    },
  ],
  usage: usage(19),
});

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});

async function open(replies: Reply[] = [], usages: Reply[] = [ok(usage(20))]) {
  const api = fakeApi({
    "/api/auth/web/refresh": [signedIn],
    "/api/me/families": [
      ok([{ familyId: "f1", name: "Personal", role: "MEMBER", defaultCurrency: "CLP" }]),
    ],
    [usagePath]: [...usages, ok(usage(19)), ok(usage(19)), ok(usage(19))],
    [askPath]: replies,
    "/api/families/f1/payment-methods?includeDeprecated=true": [ok([]), ok([])],
    "/api/families/f1/suggestions": [ok([]), ok([])],
  });
  const session = createSession({ fetch: api.fetch });
  await session.start();
  renderApp(session, "/ia/asistente");
  await screen.findByRole("heading", { name: t.title });
  return api;
}

const input = async () => (await screen.findByLabelText(t.question)) as HTMLTextAreaElement;
const send = () => screen.getByRole("button", { name: t.send });
const asked = (api: Awaited<ReturnType<typeof open>>) =>
  api.calls.filter(({ path }) => path === askPath);
const disabled = (element: HTMLElement) => element.hasAttribute("disabled");

describe("Asistente", () => {
  test("CA-05 vacío explica, avisa y un ejemplo se escribe sin enviarse", async () => {
    const api = await open();
    screen.getByText(t.intro);
    screen.getByText(t.privacy);
    await userEvent.click(screen.getByRole("button", { name: t.examples[0] }));
    expect((await input()).value).toBe(t.examples[0]);
    expect(asked(api)).toEqual([]);
  });

  test("CA-06 pregunta una vez y muestra la respuesta con sus cifras", async () => {
    const api = await open([answer]);
    await userEvent.type(await input(), "  ¿Cuánto gastamos?  ");
    await userEvent.dblClick(send());
    await screen.findByText("Este mes llevan $412.300 en gastos.");
    screen.getByText("¿Cuánto gastamos?");
    screen.getByText("Supermercado");
    screen.getByText("$90.000");
    screen.getByText(t.ofLimit("$100.000"), { exact: false });
    expect(asked(api)).toHaveLength(1);
    expect(asked(api)[0]?.body).toMatchObject({
      question: "¿Cuánto gastamos?",
      today: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    });
    expect((await input()).value).toBe("");
    await screen.findByText(t.usage(19, 30), { exact: false });
  });

  test("Enter envía y Mayús+Enter salta de línea", async () => {
    const api = await open([answer]);
    await userEvent.type(await input(), "uno{Shift>}{Enter}{/Shift}dos");
    expect(asked(api)).toEqual([]);
    await userEvent.type(await input(), "{Enter}");
    await screen.findByText("Este mes llevan $412.300 en gastos.");
    expect(asked(api)[0]?.body).toMatchObject({ question: "uno\ndos" });
  });

  test("vacía o de más de 500 no se envía", async () => {
    await open();
    expect(disabled(send())).toBe(true);
    await userEvent.click(await input());
    await userEvent.paste("a".repeat(501));
    expect(disabled(send())).toBe(true);
    screen.getByText(t.tooLong);
  });

  test("CA-08 sin cuota no se puede enviar", async () => {
    await open([], [ok(usage(0))]);
    await userEvent.type(await input(), "hola");
    await screen.findByText(t.noQuota, { exact: false });
    expect(disabled(send())).toBe(true);
  });

  test("CA-09 con el servicio caído la pregunta vuelve al campo y se reintenta", async () => {
    await open([failure(503, "AI_ASSISTANCE.PROVIDER_UNAVAILABLE"), answer]);
    await userEvent.type(await input(), "hola{Enter}");
    await screen.findByRole("alert");
    expect((await input()).value).toBe("hola");
    await userEvent.click(screen.getByRole("button", { name: texts.auth.retry }));
    await screen.findByText("Este mes llevan $412.300 en gastos.");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  test("CA-08 si la cuota se agota al enviar, se vuelve a leer", async () => {
    await open([failure(429, "AI_ASSISTANCE.USAGE_LIMIT_EXCEEDED")], [ok(usage(1)), ok(usage(0))]);
    await userEvent.type(await input(), "hola{Enter}");
    await screen.findByText(t.noQuota, { exact: false });
    await waitFor(async () => expect((await input()).value).toBe("hola"));
  });

  const reply = "Este mes llevan $412.300 en gastos.";

  test("CA-07 la siguiente pregunta lleva los turnos anteriores", async () => {
    const api = await open([answer, answer]);
    await userEvent.type(await input(), "¿Cuánto gastamos?{Enter}");
    await screen.findByText(reply);
    await userEvent.type(await input(), "¿Y el mes pasado?{Enter}");
    await waitFor(() => expect(screen.getAllByText(reply)).toHaveLength(2));
    expect(asked(api)[0]?.body).not.toHaveProperty("history");
    expect(asked(api)[1]?.body).toMatchObject({
      history: [
        { role: "USER", content: "¿Cuánto gastamos?" },
        { role: "ASSISTANT", content: reply },
      ],
    });
  });

  test("CA-10 sigue al ir a otra sección y volver", async () => {
    await open([answer], [ok(usage(20)), ok(usage(19))]);
    await userEvent.type(await input(), "hola{Enter}");
    await screen.findByText(reply);
    await userEvent.click(screen.getByRole("link", { name: texts.sections.paymentMethods }));
    await screen.findByRole("heading", { name: texts.sections.paymentMethods });
    await userEvent.click(screen.getByRole("link", { name: texts.sections.ai }));
    await userEvent.click(await screen.findByRole("link", { name: t.open }));
    screen.getByText(reply);
    screen.getByText("hola");
  });

  test("«Nueva conversación» empieza de cero y sin contexto", async () => {
    const api = await open([answer, answer]);
    expect(screen.queryByRole("button", { name: t.restart })).toBeNull();
    await userEvent.type(await input(), "hola{Enter}");
    await screen.findByText(reply);
    await userEvent.click(screen.getByRole("button", { name: t.restart }));
    expect(screen.queryByText(reply)).toBeNull();
    screen.getByText(t.intro);
    await userEvent.type(await input(), "otra{Enter}");
    await screen.findByText(reply);
    expect(asked(api)[1]?.body).not.toHaveProperty("history");
  });
});
