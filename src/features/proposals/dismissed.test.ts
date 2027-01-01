// Casos portados de ProposalDismissalsRepositoryImplTest de la app.
import { beforeEach, describe, expect, it } from "vitest";
import { dismiss, forgetDismissed, notDismissed } from "./dismissed";

const key = "recurring|netflix|subs|2026-12";
const other = "recurring|netflix|subs|2027-01";
const day = "2026-12-13";

const shown = async (userId = "u-1", familyId = "f-1", today = day) =>
  (await notDismissed([{ key }, { key: other }], userId, familyId, today)).map((one) => one.key);

describe("descartes", () => {
  beforeEach(() => localStorage.clear());

  it("oculta esa propuesta y no la de otro mes", async () => {
    await dismiss("u-1", "f-1", key, day);

    expect(await shown()).toEqual([other]);
  });

  it("es de una persona y una familia", async () => {
    await dismiss("u-1", "f-1", key, day);

    expect(await shown("u-2")).toEqual([key, other]);
    expect(await shown("u-1", "f-2")).toEqual([key, other]);
  });

  it("caduca a los 183 días", async () => {
    await dismiss("u-1", "f-1", key, day);

    expect(await shown("u-1", "f-1", "2027-06-14")).toEqual([other]);
    expect(await shown("u-1", "f-1", "2027-06-15")).toEqual([key, other]);
  });

  it("no guarda el texto de la clave y borra lo caducado al escribir", async () => {
    await dismiss("u-1", "f-1", key, day);
    const first = localStorage.getItem("familyfin-dismissed-proposals");
    expect(first).not.toContain("netflix");

    await dismiss("u-1", "f-1", other, "2027-07-01");

    const stored = JSON.parse(localStorage.getItem("familyfin-dismissed-proposals") ?? "");
    expect(Object.keys(stored["u-1:f-1"])).toHaveLength(1);
  });

  it("se borra todo al salir e ignora lo ilegible", async () => {
    await dismiss("u-1", "f-1", key, day);
    forgetDismissed();
    expect(await shown()).toEqual([key, other]);

    localStorage.setItem("familyfin-dismissed-proposals", "{mal");
    expect(await shown()).toEqual([key, other]);
  });
});
