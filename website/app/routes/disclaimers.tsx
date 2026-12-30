import { PageHeading } from "../shared/PageHeading";
import { ContextualLink } from "../shared/ContextualLink";
import { contactEmail } from "../shared/navigation";
import { currentSiteMap } from "../shared/site-map/current";
import { requireDestinationUrl } from "../shared/site-map/projection";

const sourcesPath = requireDestinationUrl(currentSiteMap, "sources-and-attributions");

export default function Disclaimers() {
  return (
    <article className="content-page" data-content-width="narrow">
      <title>Disclaimers &amp; Safety | Seeking His Kingdom</title>
      <PageHeading>Disclaimers &amp; Safety</PageHeading>
      <div className="content-page__panel">
        <section aria-labelledby="ai-disclaimer">
          <h2 id="ai-disclaimer">AI Disclaimer</h2>
          <p>Seeking His Kingdom uses AI to help build the website, write data-processing tools, and create some game content and artwork.</p>
          <p>
            Trivia combines questions generated from templates designed by the site owner with questions drafted by AI.
            AI also helped draft some children’s game material and create illustrations. Some AI-written material was reviewed
            and approved by the owner, and some playtest material still awaits individual review. The owner also writes and
            revises material with AI assistance and writes some content independently.
          </p>
          <p>
            Bible text comes from the credited editions. AI has helped write scripts that process data and has assisted with some
            editorial decisions. See <ContextualLink to={sourcesPath}>Sources and Attributions</ContextualLink> for edition and dataset credits.
          </p>
        </section>
        <section aria-labelledby="privacy">
          <h2 id="privacy">Privacy Notice</h2>
          <p>
            The website does not use tracking cookies or include analytics scripts. Your browser stores some settings and progress,
            such as your theme, reading position, or vocabulary progress, on your device. You can remove those by clearing this site’s browser data.
          </p>
          <p>
            <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare</a> hosts the site and may process request information,
            such as your IP address, to deliver and protect it.
          </p>
          <p>
            Feedback, alpha testing signup, and favorite verse submissions open in
            {" "}<a href="https://policies.google.com/privacy">Google Forms</a>. The feedback form asks for your name and email,
            and alpha signup asks for your email. We use what you choose to submit to respond to feedback, organize testing,
            or review verse suggestions. For questions about your submission, email <a href={"mailto:" + contactEmail}>{contactEmail}</a>.
          </p>
        </section>
      </div>
    </article>
  );
}
