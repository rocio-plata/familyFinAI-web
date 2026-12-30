// Solo identificadores, y en el almacenamiento propio de la pestaña.
const KEY = "familyfin-active-family";

export function readActiveFamily(userId: string): string | undefined {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    return saved?.userId === userId ? saved.familyId : undefined;
  } catch {
    // almacenamiento bloqueado o ilegible: se empieza en la favorita
    return undefined;
  }
}

export function saveActiveFamily(userId: string, familyId: string) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ userId, familyId }));
  } catch {
    // sin almacenamiento la elección dura hasta recargar
  }
}

export function forgetActiveFamily() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // no había nada que borrar
  }
}
