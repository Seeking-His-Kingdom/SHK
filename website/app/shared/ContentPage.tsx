import { PageHeading } from "./PageHeading";
import type { ReactElement, ReactNode } from "react";

type ContentPageProps = {
  heading: string;
  intro?: ReactNode;
  sections?: readonly {
    /** Stable, page-unique fragment name. */
    id: string;
    heading: string;
    body: ReactNode;
  }[];
  jumpLabel?: string;
  related?: { heading: string; links: readonly { id: string; link: ReactElement }[] };
};

export function ContentPage({ heading, intro, sections = [], jumpLabel, related }: ContentPageProps) {
  return (
    <article className="content-page" data-content-width="narrow">
      <title>{heading + " | Seeking His Kingdom"}</title>
      <PageHeading>{heading}</PageHeading>
      {intro}
      {jumpLabel && sections.length > 1 && (
        <nav aria-label={jumpLabel}>
          <ul>
            {sections.map(({ id, heading }) => (
              <li key={id}><a href={`#${id}`}>{heading}</a></li>
            ))}
          </ul>
        </nav>
      )}
      {sections.map(({ id, heading, body }) => (
        <section key={id}>
          <h2 id={id} tabIndex={-1}>{heading}</h2>
          {body}
        </section>
      ))}
      {related && related.links.length > 0 && (
        <nav aria-label={related.heading}>
          <h2>{related.heading}</h2>
          <ul>
            {related.links.map(({ id, link }) => (
              <li key={id}>{link}</li>
            ))}
          </ul>
        </nav>
      )}
    </article>
  );
}
