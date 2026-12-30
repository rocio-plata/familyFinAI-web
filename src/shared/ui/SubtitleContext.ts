import { createContext } from "react";

/** Texto que sigue al título de cada sección: el nombre de la familia activa. */
export const SubtitleContext = createContext<string | undefined>(undefined);
