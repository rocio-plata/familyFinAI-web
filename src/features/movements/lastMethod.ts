// El último medio de pago usado, por persona y familia. Solo identificadores; se borra al salir.
const KEY = "familyfin-last-payment-method";

function read(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null") ?? {};
  } catch {
    return {};
  }
}

export const lastMethod = (userId: string, familyId: string) => read()[`${userId}:${familyId}`];

export function rememberMethod(userId: string, familyId: string, methodId: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...read(), [`${userId}:${familyId}`]: methodId }));
  } catch {
    // sin almacenamiento no se propone ninguno
  }
}

export function forgetLastMethods() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // no había nada que borrar
  }
}
