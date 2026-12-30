import { PageHeading } from "../shared/PageHeading";
import { CommunityGroups, PlatformList } from "../shared/PlatformLinks";

const profiles = ["youtube", "instagram", "x", "tiktok"] as const;

export default function SHKSocialMedia() {
  return (
    <article className="content-page" data-content-width="narrow">
      <title>SHK Social Media | Seeking His Kingdom</title>
      <PageHeading share>SHK Social Media</PageHeading>
      <div className="content-page__panel">
        <CommunityGroups />
        <section className="social-platform-section" aria-labelledby="social-platforms-heading">
          <h2 id="social-platforms-heading">Social media</h2>
          <PlatformList platforms={profiles} />
        </section>
      </div>
    </article>
  );
}
