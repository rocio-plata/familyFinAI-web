import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test } from "vitest";
import { texts } from "../../shared/i18n/es";
import { failure, fakeApi, type Reply, signedIn } from "../../test-api";
import { renderApp } from "../../test-render";
import { createSession } from "../auth/session";
import { inInvitationOrder, inviteeError } from "./rules";

const t = texts.invitations;
const casa = { familyId: "f1", name: "Casa", role: "OWNER", defaultCurrency: "CLP" };
const nueva = { familyId: "f2", name: "Playa", role: "MEMBER", defaultCurrency: "CLP" };
const me = { userId: "u1", role: "OWNER", displayName: "Ana", email: "ana@example.com" };
const ok = (body: unknown): Reply => ({ status: 200, body });
const done: Reply = { status: 204 };
const later = "2099-01-10T12:00:00.000Z";
const past = "2020-01-10T12:00:00.000Z";
const sent = (id: string, invitedEmail: string, expiresAt = later) => ({
  id,
  invitedEmail,
  role: "MEMBER",
  status: "PENDING",
  expiresAt,
});
const received = {
  id: "r1",
  familyId: "f2",
  familyName: "Playa",
  invitedBy: { userId: "u9", displayName: "Beto" },
  role: "MEMBER",
  status: "PENDING",
  expiresAt: later,
};
const SENT = "/api/families/f1/invitations";
const MINE = "/api/me/invitations";

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});

async function open(path: string, routes: Record<string, Reply[]> = {}) {
  const api = fakeApi({
    "/api/auth/web/refresh": [signedIn],
    "/api/me/families": [ok([casa])],
    "/api/families/f1/members": [ok([me])],
    "/api/families/f1/settings": [ok({ currencyLocked: false, currencyLockReasons: [] })],
    "/api/families/f1/me/default-payment-method": [ok({ paymentMethodId: null })],
    "/api/families/f1/payment-methods?includeDeprecated=true": [ok([])],
    [SENT]: [ok([])],
    [MINE]: [ok([])],
    ...routes,
  });
  const session = createSession(api);
  await session.start();
  return { api, router: renderApp(session, path) };
}

const dialog = () => within(screen.getByRole("dialog"));
const click = async (name: string) => userEvent.click(await screen.findByRole("button", { name }));
const confirm = (name: string) => userEvent.click(dialog().getByRole("button", { name }));
const bodies = (api: ReturnType<typeof fakeApi>, path: string) =>
  api.calls.filter((call) => call.path === path && call.body).map((call) => call.body);
const calls = (api: ReturnType<typeof fakeApi>, path: string) =>
  api.calls.filter((call) => call.path === path);
const invite = async (email: string) => {
  await click(t.invite);
  await userEvent.type(dialog().getByRole("textbox", { name: texts.auth.email }), email);
  await confirm(t.inviteSubmit);
};

describe("reglas de invitaciones", () => {
  const now = Date.parse("2026-12-30T00:00:00Z");

  test("primero las vigentes por vencimiento y al final las vencidas", () => {
    const soon = sent("a", "a@x.com", "2026-12-31T00:00:00Z");
    const far = sent("b", "b@x.com", "2027-01-05T00:00:00Z");
    const gone = sent("c", "c@x.com", "2026-12-01T00:00:00Z");
    expect(inInvitationOrder([gone, far, soon], now)).toEqual([soon, far, gone]);
  });

  test("no se invita a un miembro ni a quien ya tiene una vigente", () => {
    const pending = [sent("a", "Beto@x.com"), sent("b", "old@x.com", past)];
    expect(inviteeError("", [me], pending, now)).toBe(texts.auth.errors.emailRequired);
    expect(inviteeError("nada", [me], pending, now)).toBe(texts.auth.errors.emailInvalid);
    expect(inviteeError(` ${"a".repeat(250)}@x.com`, [me], pending, now)).toBe(
      texts.auth.errors.emailInvalid,
    );
    expect(inviteeError("ANA@example.com", [me], pending, now)).toBe(t.alreadyMember);
    expect(inviteeError("beto@x.com", [me], pending, now)).toBe(t.alreadyInvited);
    expect(inviteeError("old@x.com", [me], pending, now)).toBeUndefined();
  });
});

describe("invitaciones enviadas", () => {
  test("CA-09 invita como Integrante y avisa de que no se envía correo", async () => {
    const { api } = await open("/familia", {
      [SENT]: [ok([]), { status: 201, body: {} }, ok([sent("s1", "beto@example.com")])],
    });
    await click(t.invite);
    dialog().getByText(t.noEmail);
    await userEvent.type(
      dialog().getByRole("textbox", { name: texts.auth.email }),
      " beto@example.com ",
    );
    await confirm(t.inviteSubmit);
    await screen.findByText(t.invited("beto@example.com"));
    expect(bodies(api, SENT)).toEqual([{ email: "beto@example.com", role: "MEMBER" }]);
    await screen.findByRole("button", { name: t.revokeOf("beto@example.com") });
  });

  test("CA-09 el error del backend queda junto al campo y se conserva lo escrito", async () => {
    await open("/familia", {
      [SENT]: [ok([]), failure(409, "FAMILY_ACCESS.ALREADY_MEMBER")],
    });
    await invite("beto@example.com");
    await dialog().findByText(t.alreadyMember);
    expect(dialog().getByRole<HTMLInputElement>("textbox").value).toBe("beto@example.com");
  });

  test("si no hubo respuesta y el reintento dice que ya existe, cuenta como creada", async () => {
    await open("/familia", {
      [SENT]: [
        ok([]),
        "network",
        failure(409, "FAMILY_ACCESS.INVITATION_ALREADY_PENDING"),
        ok([sent("s1", "beto@example.com")]),
      ],
    });
    await invite("beto@example.com");
    await dialog().findByText(texts.auth.errors.offline);
    await confirm(t.inviteSubmit);
    await screen.findByText(t.invited("beto@example.com"));
  });

  test("CA-10 revoca una vigente con confirmación", async () => {
    const { api } = await open("/familia", {
      [SENT]: [ok([sent("s1", "beto@example.com")]), ok([])],
      "/api/invitations/s1": [done],
    });
    await click(t.revokeOf("beto@example.com"));
    await confirm(t.revoke);
    await screen.findByText(t.noneSent);
    expect(calls(api, "/api/invitations/s1")).toHaveLength(1);
  });

  test("CA-10 una vencida se puede quitar o volver a enviar", async () => {
    const old = sent("s1", "beto@example.com", past);
    const { api } = await open("/familia", {
      [SENT]: [ok([old]), { status: 201, body: {} }, ok([sent("s2", "beto@example.com")])],
      "/api/invitations/s1": [done],
    });
    await screen.findByText(t.expired);
    screen.getByRole("button", { name: t.removeOf("beto@example.com") });
    await click(t.againOf("beto@example.com"));
    await screen.findByText(t.invited("beto@example.com"));
    expect(bodies(api, SENT)).toEqual([{ email: "beto@example.com", role: "MEMBER" }]);
    await waitFor(() => expect(calls(api, "/api/invitations/s1")).toHaveLength(1));
    await waitFor(() => expect(screen.queryByText(t.expired)).toBeNull());
  });

  test("un Integrante no ve las enviadas", async () => {
    const { api } = await open("/familia", {
      "/api/me/families": [ok([{ ...casa, role: "MEMBER" }])],
      "/api/families/f1/members": [ok([{ ...me, role: "MEMBER" }])],
    });
    await screen.findByRole("list", { name: texts.family.membersTitle });
    expect(screen.queryByRole("button", { name: t.invite })).toBeNull();
    expect(calls(api, SENT)).toHaveLength(0);
  });
});

describe("invitaciones recibidas", () => {
  test("CA-11 la campana las abre y al aceptar se ofrece cambiar de familia", async () => {
    const { api, router } = await open("/medios-de-pago", {
      "/api/me/families": [ok([casa]), ok([casa, nueva])],
      [MINE]: [ok([received]), ok([])],
      "/api/invitations/r1/accept": [done],
    });
    await userEvent.click(await screen.findByRole("link", { name: texts.header.notifications }));
    await screen.findByRole("heading", { level: 1, name: t.title });
    expect(router.state.location.pathname).toBe("/invitaciones");
    await screen.findByText(t.from("Beto", texts.header.roles.MEMBER));
    await click(t.acceptOf("Playa"));
    await screen.findByText(t.accepted("Playa"));
    expect(calls(api, "/api/invitations/r1/accept")).toHaveLength(1);
    await click(t.switchTo);
    within(screen.getByRole("banner")).getByRole("button", {
      name: new RegExp(`${texts.header.activeFamily}\\s*Playa`),
    });
  });

  test("CA-11 rechaza con confirmación", async () => {
    const { api } = await open("/invitaciones", {
      [MINE]: [ok([received]), ok([])],
      "/api/invitations/r1/decline": [done],
    });
    await click(t.declineOf("Playa"));
    dialog().getByText(t.declineMessage("Playa"));
    await confirm(t.decline);
    await screen.findByText(t.none);
    expect(calls(api, "/api/invitations/r1/decline")).toHaveLength(1);
  });

  test("si ya no está vigente lo dice y actualiza", async () => {
    await open("/invitaciones", {
      [MINE]: [ok([received]), ok([])],
      "/api/invitations/r1/accept": [failure(400, "FAMILY_ACCESS.INVITATION_EXPIRED")],
    });
    await click(t.acceptOf("Playa"));
    await screen.findByText(t.gone);
    await screen.findByText(t.none);
  });

  test("CA-13 sin familias ofrece ver las invitaciones", async () => {
    await open("/", { "/api/me/families": [ok([])] });
    await userEvent.click(await screen.findByRole("link", { name: t.see }));
    await screen.findByRole("heading", { level: 1, name: t.title });
  });
});
