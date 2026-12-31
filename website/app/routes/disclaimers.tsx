import { PageHeading } from "../shared/PageHeading";
import { ContextualLink } from "../shared/ContextualLink";
import { contactEmail } from "../shared/navigation";
import { currentSiteMap } from "../shared/site-map/current";
import { requireDestinationUrl } from "../shared/site-map/projection";

const sourcesPath = requireDestinationUrl(currentSiteMap, "sources-and-attributions");
const helpPath = requireDestinationUrl(currentSiteMap, "website-help");
const feedbackPath = requireDestinationUrl(currentSiteMap, "contact-feedback");
const involvementPath = requireDestinationUrl(currentSiteMap, "involvement");

export default function Disclaimers() {
  return (
    <article className="content-page" data-content-width="narrow">
      <title>Disclaimers &amp; Safety | Seeking His Kingdom</title>
      <PageHeading>Disclaimers &amp; Safety</PageHeading>
      <div className="content-page__panel">
        <section aria-labelledby="ai-disclaimer">
          <h2 id="ai-disclaimer">AI Disclaimer</h2>
          <h3>A Personal Statement</h3>
          <p>
            Thank you for visiting Seeking His Kingdom! My name is Hunter. I am a full-time PhD student and have built
            this project largely by myself in my free time.
          </p>
          <p>
            As much as I would love to personally develop and write every single part of this project, there are many
            things I do not know how to do or have the time to accomplish myself. Therefore, I have relied on AI to
            assist me throughout its development. However, I have been adamant about maintaining personal responsibility
            for the ideas, design, planning, decisions, and content of this project.
          </p>
          <p>
            I am a strong supporter of using AI as a tool for the advancement of the Kingdom of God, especially given
            the ways in which the enemy can use these same technologies to cause harm. I receive no monetary gain from
            this project and have instead invested a considerable amount of my own time and finances into it.
          </p>
          <p>
            I intend to continue using AI under careful personal oversight while welcoming and prioritizing meaningful
            human contributions.
          </p>

          <h3>How AI Has Been Used</h3>
          <p>
            In the interest of transparency, I want you to understand how AI has contributed to Seeking His Kingdom so
            that you can make your own informed judgments about its content and trustworthiness.
          </p>
          <ul>
            <li>
              <strong>Website development.</strong> AI has written the code and implemented the functionality of this
              website based on my detailed plans, designs, and instructions.
            </li>
            <li>
              <strong>Illustrations and visuals.</strong> Unless otherwise credited, illustrations and visual assets
              have been generated using AI, with varying degrees of personal planning, direction, and refinement.
            </li>
            <li>
              <strong>Written content.</strong> AI has assisted me in organizing, refining, and expressing my own
              ideas throughout the website. <ContextualLink to={helpPath}>Website Help</ContextualLink> and the{" "}
              <ContextualLink to="#privacy">Privacy Notice</ContextualLink> were written by AI and personally
              reviewed and accepted by me.
            </li>
          </ul>
          <p>My standard is to personally review and accept AI-generated content before making it available on this website.</p>
          <p>
            <strong>Trivia is currently the one exception to this standard.</strong> In addition to questions generated
            from templates I designed, Trivia contains AI-generated questions, answer choices, and explanations that
            I have not individually reviewed. Scripture references are provided so that you can verify the information
            for yourself. Please report any inaccuracies you encounter.
          </p>

          <h3>Scripture and Biblical Content</h3>
          <p>
            I believe that Scripture, along with any teaching, summarization, or interpretation of it, deserves the
            utmost care and reverence. I believe the responsibility of teaching and interpreting God’s Word belongs
            to people guided by the Holy Spirit.
          </p>
          <p>
            The Scripture text presented on this website has not been generated or translated by AI. It comes from
            the original datasets and editions identified in our{" "}
            <ContextualLink to={sourcesPath}>Sources and Attributions</ContextualLink>.
          </p>
          <p>
            I have relied on AI to develop scripts and other tools for processing, organizing, and managing biblical
            data. These processes are designed to preserve the integrity of the source material. However, errors are
            still possible.
          </p>
          <p>
            <strong>Please report any errors, concerns, or disagreements you encounter with any content on this website,
            especially anything involving Scripture.</strong> I want to ensure that any unintentional errors are
            identified and addressed.
          </p>
          <p>
            If you disagree with the use of AI or believe you can contribute to this project in a meaningful way,
            I would love to hear from you. I would be happy to discuss how your gifts, knowledge, and experience
            could contribute to Seeking His Kingdom.
          </p>
          <div className="disclaimer-actions">
            <ContextualLink className="contact-action" to={feedbackPath}>Contact &amp; Feedback</ContextualLink>
            <ContextualLink className="contact-action" to={involvementPath}>Get Involved</ContextualLink>
          </div>
        </section>
        <section aria-labelledby="privacy">
          <h2 id="privacy">Privacy Notice</h2>
          <p>
            We use <a href="https://www.cloudflare.com/web-analytics/">Cloudflare Web Analytics</a> to measure page visits
            and performance without tracking cookies. Your browser stores some settings and progress,
            such as your theme, reading position, or vocabulary progress, on your device. You can remove those by clearing this site’s browser data.
          </p>
          <p>
            <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare</a> hosts the site and may process request information,
            such as your IP address, to deliver and protect it.
          </p>
          <p>
            Feedback, alpha testing signup, and favorite verse submissions are handled through
            {" "}<a href="https://policies.google.com/privacy">Google Forms</a>. Providing your name and email is optional
            when submitting feedback. Alpha testing signup requires a preferred name and email address. Both forms may
            include optional questions about your faith or church background. Favorite verse submissions require only
            a Scripture reference.
          </p>
          <p>
            We use the information you choose to provide to respond to feedback, coordinate testing, understand the needs
            of our visitors, and review Scripture suggestions. For questions about your submission, email{" "}
            <a href={"mailto:" + contactEmail}>{contactEmail}</a>.
          </p>
        </section>
      </div>
    </article>
  );
}
