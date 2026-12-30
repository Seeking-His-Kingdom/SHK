import { PageHeading } from "../shared/PageHeading";
import type { ComponentProps } from "react";
import { ContactEmailLink, FeedbackFormLink, FormLink, FormPrivacyNotice } from "../shared/ContactActions";
import { NavigationIcon } from "../shared/NavigationIcon";
import { CommunityGroups } from "../shared/PlatformLinks";
import { favoriteVersesName } from "../shared/site-map/current";

function PendingAction({ icon, label }: { icon: ComponentProps<typeof NavigationIcon>["name"]; label: string }) {
  return (
    <button className="contact-action" type="button" disabled>
      <NavigationIcon name={icon} />
      <span>{label}</span>
      <small>Coming soon</small>
    </button>
  );
}

export default function GetInvolved() {
  return (
    <article className="content-page involvement-page" data-content-width="narrow">
      <title>Get Involved | Seeking His Kingdom</title>
      <PageHeading share>Get Involved</PageHeading>
      <div className="content-page__panel">
        <section id="alpha-testing" aria-labelledby="alpha-testing-heading">
          <h2 id="alpha-testing-heading">Alpha testing</h2>
          <p>Help test Seeking His Kingdom before launch.</p>
          <FormPrivacyNotice />
          <FormLink href="https://forms.gle/wWBSX8rEqWMssWGH8" icon="page" label="Sign up for alpha testing" />
        </section>

        <CommunityGroups />

        <section aria-labelledby="involvement-work">
          <h2 id="involvement-work">Work with us</h2>
          <p>Have something you’d like to work on with us? Email the team about a one-time project or an ongoing role.</p>
          <ContactEmailLink />
        </section>

        <section aria-labelledby="involvement-feedback">
          <h2 id="involvement-feedback">Feedback &amp; suggestions</h2>
          <p>Use the feedback form to suggest a website improvement, new content, or an idea you’d like us to consider.</p>
          <FeedbackFormLink />
        </section>

        <section aria-labelledby="involvement-prayer">
          <h2 id="involvement-prayer">Prayer</h2>
          <p>Pray for the kingdom and the work that goes into SHK.</p>
          <PendingAction icon="hands" label="View prayer requests" />
        </section>

        <section id="favorite-verses" aria-labelledby="favorite-verses-heading">
          <h2 id="favorite-verses-heading">Favorite verses</h2>
          <p>Share a favorite Bible verse to help grow {favoriteVersesName}.</p>
          <FormLink href="https://forms.gle/kWpXGcFgkJXZjSnZ7" icon="bible" label="Share a favorite verse" />
        </section>
      </div>
    </article>
  );
}
