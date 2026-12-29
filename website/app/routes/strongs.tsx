import { Link } from "react-router";
import { NavigationIcon } from "../shared/NavigationIcon";
import { PageHeading } from "../shared/PageHeading";
import { currentSiteMap } from "../shared/site-map/current";
import { requireDestinationUrl } from "../shared/site-map/projection";

const indexes = [
  { id: "strongs-greek", label: "Greek Strong’s Index", lang: "grc", letter: "α" },
  { id: "strongs-hebrew", label: "Hebrew Strong’s Index", lang: "he", letter: "א" },
];

export default function Strongs() {
  return (
    <article className="content-page" data-content-width="narrow">
      <title>Strong’s Concordance | Seeking His Kingdom</title>
      <PageHeading>Strong’s Concordance</PageHeading>
      <div className="content-page__panel">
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
