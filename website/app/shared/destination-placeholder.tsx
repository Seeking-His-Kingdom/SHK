import { PageHeading } from "./PageHeading";

export function DestinationPlaceholder({ heading }: { heading: string }) {
  return (
    <section>
      <title>{heading + " | Seeking His Kingdom"}</title>
      <PageHeading>{heading}</PageHeading>
      <p>This destination is a placeholder.</p>
    </section>
  );
}
