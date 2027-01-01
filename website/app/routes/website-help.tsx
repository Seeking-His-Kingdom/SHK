import { Link } from "react-router";
import { ContextualLink } from "../shared/ContextualLink";
import { PageHeading } from "../shared/PageHeading";
import { destinations } from "../shared/navigation";
import { currentSiteMap } from "../shared/site-map/current";
import { requireDestinationUrl } from "../shared/site-map/projection";

declare const __SHK_CONTENT__: boolean;

const readerAvailable = import.meta.env.DEV || __SHK_CONTENT__;
const readerPath = requireDestinationUrl(currentSiteMap, "immersive-bible");
const feedbackPath = requireDestinationUrl(currentSiteMap, "contact-feedback");

export default function WebsiteHelp() {
  return (
    <article className="content-page" data-content-width="narrow">
      <title>Website Help | Seeking His Kingdom</title>
      <PageHeading>Website Help</PageHeading>
      <div className="content-page__panel">
        <h2>Find a page</h2>
        <p>
          Open <strong>Menu</strong> to browse the site, or use <strong>Search</strong> in the header to find a page by name.
          The <Link to={destinations.daily.path}>Daily</Link>, <Link to={destinations.tools.path}>Tools</Link>,{" "}
          <Link to={destinations.bible.path}>Bible</Link>, and <Link to={destinations.games.path}>Games</Link> shortcuts take you to those parts of the site.
        </p>

        <section aria-labelledby="website-help-scripture">
          <h2 id="website-help-scripture">Read and find Scripture</h2>
          <p>Visit <Link to={destinations.daily.path}>Daily</Link> for today’s Scripture and Bible in a Year readings. Use the arrows to move one day at a time, or open the calendar to choose an earlier date or return to today.</p>
          {readerAvailable && <>
            <p>
              In <Link to={readerPath}>Immersive Bible</Link>, select the chapter name to choose a book and chapter.
              Select the translation abbreviation to switch editions.
            </p>
            <ul>
              <li><strong>Change reading modes.</strong> Select the four squares beside Search to open <strong>Modes and tools</strong>.
                Choose Split View, Words of Jesus, SHK’s Favorite Verses or Daily Devotional. Choose Single View to return to ordinary reading.</li>
              <li><strong>Find a passage.</strong> Open the reader’s search and choose <strong>Reference</strong>. Try John 3:16 or Jn 3:16.</li>
              <li><strong>Find specific wording.</strong> Choose <strong>Word or phrase (KJV)</strong> to look up wording in the King James Version.</li>
              <li><strong>Copy or share a passage.</strong> Select the verses you want, then choose <strong>Copy</strong> or <strong>Share</strong> below the selection.</li>
            </ul>
          </>}
        </section>

        <section aria-labelledby="website-help-games">
          <h2 id="website-help-games">Get help in a game</h2>
          <p>
            Pick a game from <Link to={destinations.games.path}>Games</Link> and look for the <strong>Help</strong> or <strong>Instructions</strong> button
            near the game title. Some children’s games also have a <strong>For parents</strong> button.
          </p>
        </section>

        <section aria-labelledby="website-help-storage">
          <h2 id="website-help-storage">Keep your progress</h2>
          <p>
            Some settings and progress are saved in the browser you’re using. They can be lost if you clear this site’s browser data.
            {readerAvailable && <> To back up or move Greek or Hebrew vocabulary progress, open <strong>Options</strong> in that course and choose <strong>Export progress</strong>. Use <strong>Import progress</strong> to restore the file.</>}
          </p>
        </section>

        <section aria-labelledby="website-help-feedback">
          <h2 id="website-help-feedback">Report a problem</h2>
          <p>
            If a page or tool gets stuck, try reloading the page. If it keeps happening, send a report through{" "}
            <ContextualLink to={feedbackPath}>Contact &amp; Feedback</ContextualLink>. Include the page or game, what you did,
            what happened, and which browser and device you used.
          </p>
        </section>
      </div>
    </article>
  );
}
