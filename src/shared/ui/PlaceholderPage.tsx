import { useContext } from "react";
import { texts } from "../i18n/es";
import { SubtitleContext } from "./SubtitleContext";

export function PlaceholderPage({ title }: { title: string }) {
  const subtitle = useContext(SubtitleContext);
  return (
    <>
      <h1>{title}</h1>
      {subtitle && <p>{subtitle}</p>}
      <p>{texts.placeholder}</p>
    </>
  );
}
