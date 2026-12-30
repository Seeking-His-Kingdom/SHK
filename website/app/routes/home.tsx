import { NavigationIcon } from "../shared/NavigationIcon";
import { Link } from "react-router";
import { missionStatement } from "../shared/mission";
import { destinationIcon, destinations } from "../shared/navigation";

const paths = [
  {
    to: "/find",
    title: "Find",
    caption: "Explore who Jesus is.",
    id: "find",
  },
  {
    to: "/grow",
    title: "Grow",
    caption: "Deepen your faith.",
    id: "grow",
  },
  {
    to: "/build",
    title: "Build",
    caption: "Put your faith into action.",
    id: "build",
  },
] as const;

const features = [
  {
    to: destinations.daily.path,
    icon: destinations.daily.icon,
    title: "Don’t forget the daily journey!",
    description: "See today’s verse, prompts, and tools to keep seeking His Kingdom in the middle of your day.",
  },
  {
    to: destinations.testimony.path,
    icon: destinations.testimony.icon,
    title: destinations.testimony.path ? "See what God has done today!" : "Testimony Wall",
    description: destinations.testimony.path
      ? "Read and share testimonies of what God is doing, and be encouraged by others’ stories."
      : "Testimony sharing is planned for a later update.",
  },
  {
    to: "/about/involvement",
    icon: "people",
    title: "Want to join the Kingdom?",
    description: "Get connected through community, feedback, and socials, and help shape where SHK goes next.",
  },
] as const;

export default function Home() {
  return (
    <div className="home">
      <title>Home | Seeking His Kingdom</title>
      <section className="home-welcome">
        <h1>Welcome to the Kingdom</h1>
        <h2>SHK Mission Statement</h2>
        <p>{missionStatement}</p>
        <div className="home-paths">
          {paths.map(({ to, title, caption, id }) => (
            <Link key={to} to={to}>
              <NavigationIcon name={destinationIcon({ id })} />
              <strong>{title}</strong>
              <span>{caption}</span>
            </Link>
          ))}
        </div>
      </section>
      <div className="home-features">
        {features.map(({ to, icon, title, description }) => {
          const content = <>
            <h2>
              <NavigationIcon name={icon} />
              <span>{title}</span>
              {to && <NavigationIcon name="arrow-right" />}
            </h2>
            <p>{description}</p>
          </>;
          return to ? <Link key={icon} to={to}>{content}</Link>
            : <section key={icon} className="home-feature--inactive">{content}</section>;
        })}
      </div>
    </div>
  );
}
