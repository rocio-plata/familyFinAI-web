// Propuestas descartadas, por persona y familia: solo la huella de su clave y el día. Se borran al salir.
const KEY = "familyfin-dismissed-proposals";
const KEPT_DAYS = 183;

/** Huella → día «AAAA-MM-DD» en que se descartó. */
type Stored = Record<string, Record<string, string>>;

function read(): Stored {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null") ?? {};
  } catch {
    return {};
  }
}

const alive = (day: string, today: string) =>
  (Date.parse(today) - Date.parse(day)) / 86_400_000 <= KEPT_DAYS;

async function fingerprint(key: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function dismiss(userId: string, familyId: string, key: string, today: string) {
  const added = await fingerprint(key);
  const all = read();
  const owner = `${userId}:${familyId}`;
  const kept = Object.entries(all[owner] ?? {}).filter(([, day]) => alive(day, today));
  all[owner] = { ...Object.fromEntries(kept), [added]: today };
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // sin almacenamiento volverá a proponerse
  }
}

export async function notDismissed<T extends { key: string }>(
  proposals: T[],
  userId: string,
  familyId: string,
  today: string,
): Promise<T[]> {
  const stored = read()[`${userId}:${familyId}`] ?? {};
  const prints = await Promise.all(proposals.map(({ key }) => fingerprint(key)));
  return proposals.filter((_, index) => {
    const day = stored[prints[index] as string];
    return !day || !alive(day, today);
  });
}

export function forgetDismissed() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // nada que borrar
  }
}
