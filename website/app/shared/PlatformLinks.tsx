import { SocialPlatformIcon } from "./NavigationIcon";
import { socialLinks, type SocialPlatformId } from "./navigation";

const communityGroups = ["discord", "facebook"] as const;

export function PlatformList({ platforms }: { platforms: readonly SocialPlatformId[] }) {
  return (
    <ul className="social-platforms" role="list">
      {platforms.map(name => {
        const { label, url } = socialLinks[name];
        const platformLabel = (
          <span className="social-platforms__label">
            <SocialPlatformIcon name={name} />
            <span>{label}</span>
          </span>
        );
        return (
          <li key={name}>
            {url ? (
              <a href={url} target="_blank" rel="noopener noreferrer" title="Opens in a new tab">
                {platformLabel}
                <span aria-hidden="true">↗</span>
              </a>
            ) : (
              <span className="social-platforms__unavailable">
                {platformLabel}
                <small>Unavailable</small>
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function CommunityGroups() {
  return (
    <section className="social-platform-section" aria-labelledby="community-platforms-heading">
      <h2 id="community-platforms-heading">Community groups</h2>
      <PlatformList platforms={communityGroups} />
    </section>
  );
}
