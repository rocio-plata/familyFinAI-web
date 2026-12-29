// src/shared/ui/PlaceholderPage.tsx
import { texts } from "../i18n/es";

export function PlaceholderPage({ title }: { title: string }) {
  return (
    <>
      <h1>{title}</h1>
      <p>{texts.placeholder}</p>
    </>
  );
}
