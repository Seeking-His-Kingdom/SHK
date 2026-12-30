import { Form, Link } from "react-router";
import { NavigationIcon } from "../shared/NavigationIcon";
import { PageHeading } from "../shared/PageHeading";
import { currentSiteMap } from "../shared/site-map/current";
import { requireDestinationUrl } from "../shared/site-map/projection";

declare const __SHK_STAGING__: boolean;

const searchPath = import.meta.env.DEV || __SHK_STAGING__ ? requireDestinationUrl(currentSiteMap, "strongs-search") : null;
const indexes = [
  { id: "strongs-greek", label: "Greek Strong’s Index", lang: "grc", letter: "α" },
  { id: "strongs-hebrew", label: "Hebrew Strong’s Index", lang: "he", letter: "א" },
];

export default function Strongs() {
  return (
    <article className="content-page" data-content-width="narrow">
      <title>Strong’s Concordance | Seeking His Kingdom</title>
      <PageHeading share>Strong’s Concordance</PageHeading>
      <div className="content-page__panel">
        {searchPath && <Form method="get" action={searchPath} className="strongs-catalog__filter strongs-hub__search"
          role="search" aria-label="Strong’s Concordance">
          <label>Search by Strong’s number, word, or meaning
            <input type="search" name="q" autoComplete="off" maxLength={160} placeholder="e.g. G3056 or H0430" />
          </label>
          <button type="submit">Search</button>
          <Link to={searchPath}>Advanced search</Link>
        </Form>}
        <ul className="strongs-index-links">
          {indexes.map(({ id, label, lang, letter }) => (
            <li key={id}>
              <Link to={requireDestinationUrl(currentSiteMap, id)}>
                <span className="strongs-index-links__letter" lang={lang} aria-hidden="true">{letter}</span>
                <span>{label}</span>
                <NavigationIcon name="arrow-right" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
