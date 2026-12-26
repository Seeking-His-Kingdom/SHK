import { Link } from "react-router";
import attributions from "../data/scripture-attributions.v1.json";
import { currentSiteMap } from "../shared/site-map/current";
import { requireDestinationUrl } from "../shared/site-map/projection";

export default function SourcesAndAttributions() {
  return (
    <article className="content-page" data-content-width="narrow">
      <title>Sources and Attributions | Seeking His Kingdom</title>
      <h1>Sources and Attributions</h1>
      <div className="content-page__panel">
        <p>Sources, credits, and rights notices for material used on Seeking His Kingdom.</p>
        <section aria-labelledby="bible-editions">
          <h2 id="bible-editions">Bible Translations</h2>
          {attributions.map(entry => (
            <section key={entry.id} id={entry.id} aria-labelledby={entry.id + "-title"}>
              <h3 id={entry.id + "-title"}>{entry.label}</h3>
              <p>{entry.edition && <>{entry.edition} · </>}{entry.bookCount} books</p>
              <p><strong>Credits.</strong> {entry.credits.join(", ")}.</p>
              {entry.notices.map(notice => <p key={notice}>{notice}</p>)}
              <ul>
                {entry.links.map(link => <li key={link.href}><a href={link.href}>{link.label}</a></li>)}
              </ul>
            </section>
          ))}
        </section>
        <p><Link to={requireDestinationUrl(currentSiteMap, "legal")}>Back to Legal &amp; Policies</Link></p>
      </div>
    </article>
  );
}
