import { PageHeading } from "../shared/PageHeading";
import { ContextualLink } from "../shared/ContextualLink";
import { Link } from "react-router";
import { contactEmail } from "../shared/navigation";
import { currentSiteMap } from "../shared/site-map/current";
import { requireDestinationUrl } from "../shared/site-map/projection";

export default function Team() {
  return (
    <article className="content-page" data-content-width="narrow">
      <title>Team | Seeking His Kingdom</title>
      <PageHeading>Team</PageHeading>
      <div className="content-page__panel">
        <p>Team members keep their identities private.</p>
        <p>
          To contact the team, email{" "}
          <a href={"mailto:" + contactEmail}>{contactEmail}</a>.
        </p>
        <ul>
          <li><ContextualLink to={requireDestinationUrl(currentSiteMap, "contact-feedback")}>Contact &amp; Feedback</ContextualLink></li>
          <li><Link to={requireDestinationUrl(currentSiteMap, "involvement")}>Get Involved</Link></li>
        </ul>
      </div>
    </article>
  );
}
