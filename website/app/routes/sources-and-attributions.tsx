import { PageHeading } from "../shared/PageHeading";
import { Link } from "react-router";
import attributions from "../data/scripture-attributions.v1.json";
import bibleInAYear from "../data/bible-in-a-year.v1.json";
import greek from "../../staging-assets/strongs-greek.json";
import hebrew from "../../staging-assets/strongs-hebrew.json";
import { currentSiteMap, parallelGospelsName } from "../shared/site-map/current";
import { requireDestinationUrl } from "../shared/site-map/projection";

export default function SourcesAndAttributions() {
  return (
    <article className="content-page" data-content-width="narrow">
      <title>Sources and Attributions | Seeking His Kingdom</title>
      <PageHeading>Sources and Attributions</PageHeading>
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
          <section id="bible-in-a-year" aria-labelledby="bible-in-a-year-title">
            <h3 id="bible-in-a-year-title">Bible in a Year</h3>
            <p>The Daily Devotional follows the <a href={bibleInAYear.source}>traditional reading plan from OpenBibleData</a> ({bibleInAYear.license}).
              {" "}We adjust a few verse ranges to match KJV numbering and leave out Psalms and Proverbs. Daily Psalm and Daily Proverb follow their own schedules.</p>
          </section>
          <section id="gospel-parallels" aria-labelledby="gospel-parallels-title">
            <h3 id="gospel-parallels-title">{parallelGospelsName}</h3>
            <p>The Gospel episode titles, order, and passage ranges come from Jason Sutter’s Synoptic Diff reference table under the MIT license.</p>
            <ul>
              <li><a href="https://github.com/jasonsutter87/synoptic-diff/blob/27d41ec72f3f36c44051480ee970ae9cb6157470/data/harmony.json">Gospel episode reference table</a></li>
              <li><a href="https://github.com/jasonsutter87/synoptic-diff/blob/27d41ec72f3f36c44051480ee970ae9cb6157470/NOTICE.md">Source and license notice</a></li>
            </ul>
          </section>
          <section id="strongs-greek" aria-labelledby="strongs-greek-title">
            <h3 id="strongs-greek-title">Greek Strong’s Dictionary</h3>
            <p>Greek definitions prepared by {greek.source.author} and distributed through MorphGNT.</p>
            <p>Greek dictionary part-of-speech labels adapted from the Translators Brief lexicon of Extended Strong’s for Greek by <a href={greek.source.partsOfSpeech.creditUrl}>{greek.source.partsOfSpeech.credit}</a>.</p>
            <p>The first 1,000 Greek vocabulary entries use learner meanings adapted from Strong’s Greek Dictionary
              and <a href={greek.source.partsOfSpeech.url}>STEP Bible’s TBESG</a> by Tyndale House, Cambridge
              {" "}(<a href={greek.source.partsOfSpeech.licenseUrl}>CC BY 4.0</a>). We used AI to simplify the English,
              distinguish word forms, select KJV examples and screen competing answers. The Scripture text is unchanged.</p>
            <p>Greek word tags come from Ulrik Sandborg-Petersen’s <a href="https://ebible.org/grc-tisch/copyright.htm">Tischendorf edition</a>, the <a href="https://ebible.org/grcmt/copyright.htm">Robinson–Pierpont edition</a>, and the <a href="https://ebible.org/grctr/copyright.htm">Textus Receptus</a>. Each edition retains its own word positions.</p>
            <ul>
              <li><a href={greek.source.partsOfSpeech.url}>Part-of-speech source</a></li>
              <li><a href={greek.source.partsOfSpeech.licenseUrl}>Part-of-speech license (CC BY 4.0)</a></li>
            </ul>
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
