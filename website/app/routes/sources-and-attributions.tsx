import { Link } from "react-router";
import attributions from "../data/scripture-attributions.v1.json";
import greek from "../../staging-assets/strongs-greek.json";
import hebrew from "../../staging-assets/strongs-hebrew.json";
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
        <section aria-labelledby="bible-study-sources">
          <h2 id="bible-study-sources">Bible Study Data</h2>
          <section id="strongs-greek" aria-labelledby="strongs-greek-title">
            <h3 id="strongs-greek-title">Greek Strong’s Dictionary</h3>
            <p>Greek definitions prepared by {greek.source.author} and distributed through MorphGNT.</p>
            <ul>
              <li><a href={greek.source.url}>Dictionary source</a></li>
              <li><a href={greek.source.licenseUrl}>CC0 1.0 public domain dedication</a></li>
            </ul>
          </section>
          <section id="strongs-hebrew" aria-labelledby="strongs-hebrew-title">
            <h3 id="strongs-hebrew-title">{hebrew.source.author}</h3>
            <h4>{hebrew.source.title}</h4>
            <p>{hebrew.source.changes}</p>
            <p>Dictionary part-of-speech labels from the same Open Scriptures Hebrew Lexicon, matched by Strong’s number.</p>
            <ul>
              <li><a href={hebrew.source.url}>Hebrew dictionary source</a></li>
              <li><a href={hebrew.source.licenseUrl}>{hebrew.source.license}</a></li>
            </ul>
          </section>
        </section>
        <p><Link to={requireDestinationUrl(currentSiteMap, "legal")}>Back to Legal &amp; Policies</Link></p>
      </div>
    </article>
  );
}
