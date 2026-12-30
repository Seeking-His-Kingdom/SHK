import { PageHeading } from "../shared/PageHeading";
import { ContextualLink } from "../shared/ContextualLink";
import { Link } from "react-router";
import { missionObjectives, missionStatement } from "../shared/mission";
import { destinations } from "../shared/navigation";
import { currentSiteMap } from "../shared/site-map/current";
import { requireDestinationUrl } from "../shared/site-map/projection";

export default function StartHere() {
  return (
    <article className="content-page" data-content-width="narrow">
      <title>Start Here | Seeking His Kingdom</title>
      <PageHeading>Start Here</PageHeading>
      <div className="content-page__panel">
        <h2>What is Seeking His Kingdom?</h2>
        <p>{missionStatement}</p>
        <p>Read more about our <Link to={requireDestinationUrl(currentSiteMap, "mission")}>Mission &amp; Vision</Link>.</p>

        <h3>Find, Grow, and Build</h3>
        <ul>
          {missionObjectives.map(({ id, label, description }) => (
            <li key={id}><strong>{label}.</strong> {description}</li>
          ))}
        </ul>

        {destinations.account.path && <section aria-labelledby="start-here-account">
          <h2 id="start-here-account">Create an Account</h2>
          <p>With an SHK account, you’ll be able to write your Life Testimony, share personal testimonies, and post prayer requests.</p>
          <p><Link to={destinations.account.path}>Go to Account</Link></p>
        </section>}

        <section aria-labelledby="start-here-next">
          <h2 id="start-here-next">Where to go next</h2>
          <ul>
            <li><Link to={destinations.daily.path}>Daily</Link> for daily Scripture readings.</li>
            <li>
              For Bible study, explore the <Link to={destinations.bible.path}>Bible</Link> hub, the{" "}
              <Link to={requireDestinationUrl(currentSiteMap, "immersive-bible")}>Immersive Bible</Link> reader, or{" "}
              <Link to={requireDestinationUrl(currentSiteMap, "biblical-languages")}>Biblical Languages</Link>.
            </li>
            <li>Explore the categories in <Link to={destinations.games.path}>Games</Link> or browse the <Link to={destinations.tools.path}>Tools</Link> hub.</li>
            {destinations.testimony.path && <li>For testimonies and prayer requests, visit the <Link to={destinations.testimony.path}>Testimony Wall</Link>.</li>}
            <li>Want to test the site or share a favorite verse? Visit <Link to={requireDestinationUrl(currentSiteMap, "involvement")}>Get Involved</Link>.</li>
            <li>Have a question or suggestion? <ContextualLink to={requireDestinationUrl(currentSiteMap, "contact-feedback")}>Contact &amp; Feedback</ContextualLink></li>
          </ul>
        </section>
      </div>
    </article>
  );
}
