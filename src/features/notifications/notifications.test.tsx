import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test } from "vitest";
import { texts } from "../../shared/i18n/es";
import { failure, fakeApi, type Reply, signedIn } from "../../test-api";
import { renderApp } from "../../test-render";
import { createSession } from "../auth/session";
import { type AppNotification, moment, shown, stateOf } from "./rules";

const t = texts.notifications;
const casa = { familyId: "f1", name: "Casa", role: "OWNER", defaultCurrency: "CLP" };
const nueva = { familyId: "f2", name: "Playa", role: "MEMBER", defaultCurrency: "CLP" };
const ok = (body: unknown): Reply => ({ status: 200, body });
const done: Reply = { status: 204 };
const later = "2099-01-10T12:00:00.000Z";
const LIST = "/api/me/notifications?limit=20&offset=0";

const received = (status = "PENDING", expiresAt = later): AppNotification => ({
  id: "r1",
  type: "INVITATION_RECEIVED",
  createdAt: "2026-12-29T12:00:00.000Z",
  isRead: status !== "PENDING",
  family: { id: "f2", name: "Playa" },
  actor: { displayName: "Beto" },
  invitation: { id: "r1", role: "MEMBER", status, expiresAt },
});
const answer = (id: string, type: string, createdAt: string, isRead = false) =>
  ({
    id,
    type,
    createdAt,
    isRead,
    family: { id: "f1", name: "Casa" },
    actor: { displayName: "Ana" },
  }) as AppNotification;
const page = (...items: AppNotification[]) =>
  ok({ items, total: items.length, limit: 20, offset: 0 });

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});

async function open(path: string, routes: Record<string, Reply[]> = {}) {
  const api = fakeApi({
    "/api/auth/web/refresh": [signedIn],
    "/api/me/families": [ok([casa])],
    [LIST]: [page()],
    ...routes,
  });
  const session = createSession(api);
  await session.start();
  return { api, router: renderApp(session, path) };
}

const click = async (name: string) => userEvent.click(await screen.findByRole("button", { name }));
const calls = (api: ReturnType<typeof fakeApi>, path: string) =>
  api.calls.filter((call) => call.path === path);
const rows = async () =>
  within(await screen.findByRole("list", { name: t.title })).getAllByRole("listitem");

describe("reglas", () => {
  test("ordena de la más reciente a la más antigua y omite tipos desconocidos", () => {
    const old = answer("a", "INVITATION_ACCEPTED", "2026-12-01T00:00:00Z");
    const recent = answer("b", "INVITATION_DECLINED", "2026-12-20T00:00:00Z");
    const unknown = answer("c", "OTRA_COSA", "2026-12-30T00:00:00Z");
    expect(shown([old, unknown, recent])).toEqual([recent, old]);
  });

  test("una pendiente cuyo plazo pasó está vencida", () => {
    const now = Date.parse("2026-12-30T00:00:00Z");
    const state = (status: string, expiresAt: string) =>
      stateOf({ id: "x", role: "MEMBER", status, expiresAt }, now);
    expect(state("PENDING", later)).toBe("PENDING");
    expect(state("PENDING", "2026-12-29T00:00:00Z")).toBe("EXPIRED");
    expect(state("REVOKED", later)).toBe("REVOKED");
  });
});

describe("notificaciones", () => {
  test("CA-01 la campana las abre; vacías, lo dice", async () => {
    const { router } = await open("/medios-de-pago");
    await userEvent.click(await screen.findByRole("link", { name: texts.header.notifications }));
    await screen.findByRole("heading", { level: 1, name: t.title });
    await screen.findByText(t.none);
    expect(router.state.location.pathname).toBe("/notificaciones");
  });

  test("CA-01 la dirección antigua lleva a la nueva y sin familias también se abre", async () => {
    const { router } = await open("/invitaciones", { "/api/me/families": [ok([])] });
    await screen.findByText(t.none);
    expect(router.state.location.pathname).toBe("/notificaciones");
  });

  test("CA-02 y CA-04 muestra las respuestas en orden y marca las no leídas", async () => {
    await open("/notificaciones", {
      [LIST]: [
        page(
          answer("a", "INVITATION_ACCEPTED", "2026-12-01T12:00:00Z", true),
          answer("b", "INVITATION_DECLINED", "2026-12-20T12:00:00Z"),
        ),
      ],
    });
    const [first, second] = await rows();
    expect(first?.textContent).toContain(t.declined("Ana", "Casa"));
    expect(first?.textContent).toContain(t.unread);
    expect(second?.textContent).toContain(t.accepted("Ana", "Casa"));
    expect(second?.textContent).not.toContain(t.unread);
    expect(screen.queryByRole("button", { name: texts.invitations.accept })).toBeNull();
  });

  test.each([
    ["ACCEPTED", t.states.ACCEPTED],
    ["DECLINED", t.states.DECLINED],
    ["REVOKED", t.states.REVOKED],
    ["EXPIRED", t.states.EXPIRED],
  ])("CA-03 una invitación %s no ofrece acciones", async (status, label) => {
    await open("/notificaciones", { [LIST]: [page(received(status))] });
    const [row] = await rows();
    expect(row?.textContent).toContain(label);
    expect(within(row as HTMLElement).queryByRole("button")).toBeNull();
  });

  test("CA-03 al aceptar queda respondida y se ofrece cambiar de familia", async () => {
    const { api } = await open("/notificaciones", {
      "/api/me/families": [ok([casa]), ok([casa, nueva])],
      [LIST]: [page(received()), page(received("ACCEPTED"))],
      "/api/invitations/r1/accept": [done],
    });
    await screen.findByText(t.invites("Beto", "Playa", texts.header.roles.MEMBER));
    await click(texts.invitations.acceptOf("Playa"));
    await screen.findByText(texts.invitations.accepted("Playa"));
    await screen.findByText(t.states.ACCEPTED);
    expect(calls(api, "/api/invitations/r1/accept")).toHaveLength(1);
    await click(texts.invitations.switchTo);
    within(screen.getByRole("banner")).getByRole("button", {
      name: new RegExp(`${texts.header.activeFamily}\\s*Playa`),
    });
  });

  test("CA-03 rechaza con confirmación", async () => {
    const { api } = await open("/notificaciones", {
      [LIST]: [page(received()), page(received("DECLINED"))],
      "/api/invitations/r1/decline": [done],
    });
    await click(texts.invitations.declineOf("Playa"));
    const dialog = within(screen.getByRole("dialog"));
    dialog.getByText(texts.invitations.declineMessage("Playa"));
    await userEvent.click(dialog.getByRole("button", { name: texts.invitations.decline }));
    await screen.findByText(t.states.DECLINED);
    expect(calls(api, "/api/invitations/r1/decline")).toHaveLength(1);
  });

  test("CA-03 si ya no está vigente lo dice y actualiza", async () => {
    await open("/notificaciones", {
      [LIST]: [page(received()), page(received("REVOKED"))],
      "/api/invitations/r1/accept": [failure(400, "FAMILY_ACCESS.INVITATION_NOT_PENDING")],
    });
    await click(texts.invitations.acceptOf("Playa"));
    await screen.findByText(texts.invitations.gone);
    await screen.findByText(t.states.REVOKED);
  });

  test("si no se pueden cargar, ofrece reintentar", async () => {
    await open("/notificaciones", { [LIST]: ["network", page()] });
    await click(texts.auth.retry);
    await screen.findByText(t.none);
  });

  test("sin familias, el aviso lleva aquí", async () => {
    await open("/", { "/api/me/families": [ok([])] });
    await userEvent.click(await screen.findByRole("link", { name: texts.invitations.see }));
    await waitFor(() => screen.getByRole("heading", { level: 1, name: t.title }));
  });
});

describe("lectura, contador y más", () => {
  const COUNT = "/api/me/notifications/unread-count";
  const READ_ALL = "/api/me/notifications/read-all";
  const count = (value: number) => ok({ count: value });
  const accepted = (id: string, day: string, isRead = false) =>
    answer(id, "INVITATION_ACCEPTED", `2026-12-${day}T12:00:00Z`, isRead);
  const bell = (name: string) => screen.findByRole("link", { name });
  const unreadMarks = () => screen.queryAllByText(t.unread);
  const returnToTab = () => document.dispatchEvent(new Event("visibilitychange"));

  test("CA-05 pulsar una respuesta la marca leída y baja el número", async () => {
    const { api } = await open("/notificaciones", {
      [LIST]: [page(accepted("a", "20"))],
      [COUNT]: [count(1), count(1), count(0)],
      "/api/me/notifications/a/read": [done],
    });
    await bell(texts.header.unread(1));
    await click(
      `${t.accepted("Ana", "Casa")} ${t.unread} ${moment("2026-12-20T12:00:00Z")} ${t.markRead}`,
    );
    await bell(texts.header.notifications);
    expect(unreadMarks()).toHaveLength(0);
    expect(calls(api, "/api/me/notifications/a/read")).toHaveLength(1);
  });

  test("si no se puede marcar, sigue sin leer y se dice", async () => {
    await open("/notificaciones", {
      [LIST]: [page(accepted("a", "20"))],
      "/api/me/notifications/a/read": ["network"],
    });
    await userEvent.click(
      (await screen.findByText(t.markRead)).closest("button") as HTMLButtonElement,
    );
    await screen.findByText(t.readError);
    expect(unreadMarks()).toHaveLength(1);
  });

  test("CA-05 «Marcar todas» lee las respuestas y deja las invitaciones pendientes", async () => {
    const { api } = await open("/notificaciones", {
      [LIST]: [page(received(), accepted("a", "20"), accepted("b", "19"))],
      [READ_ALL]: [done],
    });
    await click(t.markAll);
    await waitFor(() => expect(unreadMarks()).toHaveLength(1));
    expect(screen.queryByRole("button", { name: t.markAll })).toBeNull();
    expect(calls(api, READ_ALL)).toHaveLength(1);
  });

  test("CA-07 «Cargar más» añade las siguientes sin repetir", async () => {
    const next = "/api/me/notifications?limit=20&offset=2";
    await open("/notificaciones", {
      [LIST]: [ok({ items: [accepted("a", "20", true), accepted("b", "19", true)], total: 3 })],
      [next]: [
        "network",
        ok({ items: [accepted("b", "19", true), accepted("c", "18", true)], total: 3 }),
      ],
    });
    await click(t.more);
    await screen.findByText(texts.auth.errors.offline);
    await click(t.more);
    await waitFor(async () => expect(await rows()).toHaveLength(3));
    expect(screen.queryByRole("button", { name: t.more })).toBeNull();
  });

  test("CA-08 al volver muestra lo nuevo y lo leído en otro sitio, sin perder lo cargado", async () => {
    await open("/notificaciones", {
      [LIST]: [page(accepted("a", "20")), page(accepted("n", "25"), accepted("a", "20", true))],
      [COUNT]: [count(1), count(1), count(1)],
    });
    expect(await rows()).toHaveLength(1);
    returnToTab();
    await waitFor(async () => expect(await rows()).toHaveLength(2));
    expect(unreadMarks()).toHaveLength(1);
  });
});
