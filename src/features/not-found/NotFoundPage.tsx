// src/features/not-found/NotFoundPage.tsx
import { Link } from "react-router";
import { texts } from "../../shared/i18n/es";

export function NotFoundPage() {
  return (
    <>
      <h1>{texts.notFound.title}</h1>
      <p>{texts.notFound.description}</p>
      <Link to="/">{texts.notFound.back}</Link>
    </>
  );
}
