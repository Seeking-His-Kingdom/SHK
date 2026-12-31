import { lazy, Suspense } from "react";
import { ConfirmedHub } from "./ConfirmedHub";
import { PageHeading } from "./PageHeading";
import type { StrongsLanguage } from "./scripture/preview";

declare const __SHK_CONTENT__: boolean;

const Catalog = (import.meta.env.DEV || __SHK_CONTENT__)
  ? lazy(() => import("./scripture/StrongsCatalog"))
  : null;

export function StrongsIndexRoute({ language }: { language: StrongsLanguage }) {
  if (!Catalog) return <ConfirmedHub id={language === "greek" ? "strongs-greek" : "strongs-hebrew"} />;
  const heading = (language === "greek" ? "Greek" : "Hebrew") + " Strong’s Index";
  return (
    <article className="content-page" data-content-width="narrow">
      <title>{heading + " | Seeking His Kingdom"}</title>
      <PageHeading share>{heading}</PageHeading>
      <Suspense fallback={<p role="status">Loading the index…</p>}>
        <Catalog language={language} />
      </Suspense>
    </article>
  );
}
