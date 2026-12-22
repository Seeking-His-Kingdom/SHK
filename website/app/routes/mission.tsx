import { Link } from "react-router";
import { destinationIcon, destinations } from "../shared/navigation";
import { NavigationIcon } from "../shared/NavigationIcon";
import { currentSiteMap } from "../shared/site-map/current";
import { requireDestinationUrl } from "../shared/site-map/projection";

const objectives = [
  { id: "find", label: "Find" },
  { id: "grow", label: "Grow" },
  { id: "build", label: "Build" },
] as const;

export default function Mission() {
  return (
    <article className="content-page mission-page" data-content-width="standard">
      <title>Mission &amp; Vision | Seeking His Kingdom</title>
      <h1>Mission &amp; Vision</h1>

      <div className="mission-page__statements">
        <section aria-labelledby="our-mission">
          <h2 id="our-mission">Our Mission</h2>
          <p>
            Seeking His Kingdom exists to support each other in finding, growing in, and actively
            building the Kingdom of God using Scripture, tools, resources, and testimony.
          </p>
        </section>
        <section aria-labelledby="our-vision">
          <h2 id="our-vision">Our Vision</h2>
          <p>Vision statement placeholder</p>
        </section>
      </div>

      <section className="hub__group mission-page__objectives" aria-labelledby="vision-objectives">
        <h2 id="vision-objectives">Find, Grow &amp; Build</h2>
        <ul>
          {objectives.map(({ id, label }) => (
            <li key={id}>
              <Link to={requireDestinationUrl(currentSiteMap, id)}>
                <NavigationIcon name={destinationIcon({ id })} />
                <span>{label}</span>
                <NavigationIcon name="arrow-right" />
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
