import type { Session } from "../auth/session";
import type { Movement } from "../movements/rules";

/**
 * La categoría de la otra familia en la última transferencia igual, de los últimos 12 meses. Es solo
 * una propuesta: si no se puede leer, se elige a mano.
 */
export async function latestCounterpart(
  session: Pick<Session, "request">,
  familyId: string,
  direction: "OUT" | "IN",
  otherId: string,
) {
  const base = `/api/families/${familyId}`;
  const to = new Date();
  const from = new Date(to.getFullYear() - 1, to.getMonth(), to.getDate());
  const range = new URLSearchParams({ from: from.toISOString(), to: to.toISOString() });
  try {
    const items = (await session.request(`${base}/items?${range}`)) as Movement[];
    const [last] = items
      .filter(
        ({ transfer }) =>
          transfer?.direction === direction && transfer.counterpartFamilyId === otherId,
      )
      .sort((a, b) => Date.parse(b.occurredOn) - Date.parse(a.occurredOn));
    if (!last?.transfer) return undefined;
    const { counterpart } = (await session.request(`${base}/transfers/${last.transfer.id}`)) as {
      counterpart: Movement;
    };
    return { categoryId: counterpart.categoryId, tagId: counterpart.tagId };
  } catch {
    return undefined;
  }
}
