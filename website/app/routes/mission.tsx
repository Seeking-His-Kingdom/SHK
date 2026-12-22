import { Link } from "react-router";
import { destinations } from "../shared/navigation";
import { NavigationIcon } from "../shared/NavigationIcon";
import { currentSiteMap } from "../shared/site-map/current";
import { requireDestinationUrl } from "../shared/site-map/projection";

const objectives = [
  { id: "find", label: "Find", icon: "compass" },
  { id: "grow", label: "Grow", icon: "study" },
  { id: "build", label: "Build", icon: "hands" },
] as const;

export default function Mission() {
  return (
    <article className="content-page mission-page" data-content-width="standard">
      <title>Mission &amp; Vision | Seeking His Kingdom</title>
      <h1>Mission &amp; Vision</h1>

      <div className="mission-page__statements">
        <section aria-labelledby="our-mission">
          <h2 id="our-mission">Our Mission</h2>
          <p>Mission statement placeholder</p>
        </section>
        <section aria-labelledby="our-vision">
          <h2 id="our-vision">Our Vision</h2>
          <p>Vision statement placeholder</p>
        </section>
      </div>

      <section className="hub__group mission-page__objectives" aria-labelledby="vision-objectives">
        <h2 id="vision-objectives">Find, Grow &amp; Build</h2>
        <ul>
          {objectives.map(({ id, label, icon }) => (
            <li key={id}>
              <Link to={requireDestinationUrl(currentSiteMap, id)}>
                <NavigationIcon name={icon} />
                <span>{label}</span>
                <NavigationIcon name="chevron" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <nav aria-label="About">
        <Link to={destinations.about.path}>Back to About</Link>
      </nav>
    </article>
  );
}
