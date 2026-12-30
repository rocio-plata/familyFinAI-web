import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test } from "vitest";
import { texts } from "../../shared/i18n/es";
import { failure, fakeApi, type Reply, signedIn } from "../../test-api";
import { renderApp } from "../../test-render";
import { createSession } from "../auth/session";
import { inMemberOrder } from "./rules";

const t = texts.family;
const casa = { familyId: "f1", name: "Casa", role: "OWNER", defaultCurrency: "CLP" };
const viaje = { familyId: "f2", name: "Viaje", role: "MEMBER", defaultCurrency: "CLP" };
const me = { userId: "u1", role: "OWNER", displayName: "Ana", email: "ana@example.com" };
const beto = { userId: "u2", role: "MEMBER", displayName: "Beto", email: "beto@example.com" };
const nameless = { userId: "u3", role: "OWNER", displayName: null };
const ok = (body: unknown): Reply => ({ status: 200, body });
const done: Reply = { status: 204 };
const members = "/api/families/f1/members";

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});

async function open(routes: Record<string, Reply[]>) {
  const api = fakeApi({
    "/api/auth/web/refresh": [signedIn],
    "/api/families/f1/invitations": [{ status: 200, body: [] }],
    "/api/families/f1/settings": [ok({ currencyLocked: false, currencyLockReasons: [] })],
    "/api/families/f1/me/default-payment-method": [ok({ paymentMethodId: null })],
    "/api/families/f1/payment-methods?includeDeprecated=true": [ok([])],
    ...routes,
  });
  const session = createSession(api);
  await session.start();
  renderApp(session, "/familia");
  return api;
}

const list = () => within(screen.getByRole("list", { name: t.membersTitle }));
const loaded = () => screen.findByRole("list", { name: t.membersTitle });
const dialog = () => within(screen.getByRole("dialog"));
const click = (name: string) => userEvent.click(screen.getByRole("button", { name }));
const confirm = (name: string) => userEvent.click(dialog().getByRole("button", { name }));
const sent = (api: ReturnType<typeof fakeApi>, path: string) =>
  api.calls.filter((call) => call.path === path);

test("primero yo, luego Propietarios e Integrantes, por nombre", () => {
  const zoe = { userId: "z", role: "OWNER", displayName: "Zoe" } as const;
  const abel = { userId: "a", role: "MEMBER", displayName: "Abel" } as const;
  const self = { userId: "u1", role: "MEMBER", displayName: "Yo" } as const;
  expect(inMemberOrder([abel, zoe, self], "u1")).toEqual([self, zoe, abel]);
});

describe("«Mi familia»", () => {
  test("CA-04 el Propietario ve nombres, roles, «Tú» y correos", async () => {
    await open({ "/api/me/families": [ok([casa])], [members]: [ok([beto, nameless, me])] });
    await loaded();
    const rows = list().getAllByRole("listitem");
    expect(rows.map((row) => row.querySelector("strong")?.textContent)).toEqual([
      "Ana",
      t.unnamed,
      "Beto",
    ]);
    expect(rows[0]?.textContent).toContain(t.you);
    list().getByText("beto@example.com");
    screen.getByText(t.summary("CLP", 3));
  });

  test("CA-04 el Integrante no ve correos ni acciones sobre otros", async () => {
    await open({
      "/api/me/families": [ok([{ ...casa, role: "MEMBER" }])],
      [members]: [
        ok([
          { ...me, role: "MEMBER" },
          { ...beto, role: "OWNER" },
        ]),
      ],
    });
    await loaded();
    expect(screen.queryByText("beto@example.com")).toBeNull();
    expect(screen.queryByRole("button", { name: t.changeRoleOf("Beto") })).toBeNull();
    expect(screen.queryByRole("button", { name: t.removeOf("Beto") })).toBeNull();
  });

  test("CA-05 cambia un rol con confirmación", async () => {
    const api = await open({
      "/api/me/families": [ok([casa]), ok([casa])],
      [members]: [ok([me, beto]), ok([me, { ...beto, role: "OWNER" }])],
      [`${members}/u2/role`]: [done],
    });
    await loaded();
    await click(t.changeRoleOf("Beto"));
    dialog().getByText(t.toOwner("Beto"));
    await confirm(t.changeRole);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(sent(api, `${members}/u2/role`)[0]?.body).toEqual({ newRole: "OWNER" });
    await waitFor(() => expect(list().getAllByText(texts.header.roles.OWNER)).toHaveLength(2));
  });

  test("CA-05 quita a un miembro con confirmación", async () => {
    const api = await open({
      "/api/me/families": [ok([casa]), ok([casa])],
      [members]: [ok([me, beto]), ok([me])],
      [`${members}/u2`]: [done],
    });
    await loaded();
    await click(t.removeOf("Beto"));
    dialog().getByText(t.removeMessage);
    await confirm(t.remove);
    await waitFor(() => expect(list().getAllByRole("listitem")).toHaveLength(1));
    expect(sent(api, `${members}/u2`)).toHaveLength(1);
  });

  test("CA-05 el único Propietario no puede dejar de serlo", async () => {
    await open({ "/api/me/families": [ok([casa, viaje])], [members]: [ok([me, beto])] });
    await loaded();
    await click(t.changeRoleOf("Ana"));
    dialog().getByText(t.lastOwner);
    expect(dialog().queryByRole("button", { name: t.changeRole })).toBeNull();
  });

  test("CA-06 sale de la familia y pasa a la favorita sin aviso de pérdida", async () => {
    const api = await open({
      "/api/me/families": [ok([casa, viaje]), ok([viaje])],
      [members]: [ok([me, nameless])],
      [`${members}/u1`]: [done],
      "/api/families/f2/members": [ok([{ ...me, role: "MEMBER" }])],
    });
    await loaded();
    await click(t.leave);
    await confirm(t.leaveConfirm);
    await screen.findByText(t.left("Casa"));
    expect(screen.queryByText(texts.header.familyGone, { exact: false })).toBeNull();
    expect(sent(api, `${members}/u1`)).toHaveLength(1);
  });

  test.each([
    ["su única familia", [casa], [me, nameless], t.onlyFamily],
    ["su único Propietario", [casa, viaje], [me, beto], t.onlyOwner],
  ])("CA-06 no puede salir si es %s", async (_, families, people, reason) => {
    await open({ "/api/me/families": [ok(families)], [members]: [ok(people)] });
    await loaded();
    screen.getByText(reason);
    expect(screen.getByRole<HTMLButtonElement>("button", { name: t.leave }).disabled).toBe(true);
  });

  test("CA-12 si el rol ya no alcanza, avisa y actualiza", async () => {
    await open({
      "/api/me/families": [ok([casa]), ok([{ ...casa, role: "MEMBER" }])],
      [members]: [ok([me, beto]), ok([{ ...me, role: "MEMBER" }, beto])],
      [`${members}/u2`]: [failure(403, "FAMILY.INSUFFICIENT_ROLE")],
    });
    await loaded();
    await click(t.removeOf("Beto"));
    await confirm(t.remove);
    await screen.findByText(t.noPermission);
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: t.removeOf("Beto") })).toBeNull(),
    );
  });

  test("CA-12 si ya no pertenece, avisa y cambia de familia", async () => {
    await open({
      "/api/me/families": [ok([casa, viaje]), ok([viaje])],
      [members]: [failure(403, "FAMILY.NOT_A_MEMBER")],
      "/api/families/f2/members": [ok([{ ...me, role: "MEMBER" }])],
    });
    await screen.findByText(texts.header.familyGone, { exact: false });
  });

  test("un fallo al guardar se dice en el diálogo y no cambia nada", async () => {
    await open({
      "/api/me/families": [ok([casa])],
      [members]: [ok([me, beto])],
      [`${members}/u2`]: ["network"],
    });
    await loaded();
    await click(t.removeOf("Beto"));
    await confirm(t.remove);
    await dialog().findByText(texts.auth.errors.offline);
    expect(list().getAllByRole("listitem")).toHaveLength(2);
  });
});
