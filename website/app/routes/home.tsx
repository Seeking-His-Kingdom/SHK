import { NavigationIcon } from "../shared/NavigationIcon";
import { Link } from "react-router";
import { destinations } from "../shared/navigation";

const paths = [
  {
    to: "/find",
    title: "Find",
    caption: "Explore who Jesus is.",
    icon: (
      <>
        <circle cx="12" cy="12" r="10" />
        <path d="m17 7-3 7-7 3 3-7Z" />
        <circle cx="12" cy="12" r=".7" fill="currentColor" />
      </>
    ),
  },
  {
    to: "/grow",
    title: "Grow",
    caption: "Deepen your faith.",
    icon: (
      <>
        <path d="M12 21v-6C12 8 6 8 2 8c0 6 4 9 10 8M12 15C11 5 16 3 22 3c0 7-3 10-10 10M7 21h10" />
      </>
    ),
  },
  {
    to: "/build",
    title: "Build",
    caption: "Put your faith into action.",
    icon: (
      <>
        <circle cx="12" cy="6.5" r="3" />
        <circle cx="4.5" cy="9" r="2.25" />
        <circle cx="19.5" cy="9" r="2.25" />
        <path d="M6.5 21v-3a5.5 5.5 0 0 1 11 0v3M1 19v-1.5a4 4 0 0 1 4-4M23 19v-1.5a4 4 0 0 0-4-4" />
      </>
    ),
  },
];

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
    title: "See what God has done today!",
    description: "Read and share testimonies of what God is doing, and be encouraged by others’ stories.",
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
        <p>
          Seeking His Kingdom exists to support each other in finding, growing in, and actively
          building the Kingdom of God using Scripture, tools, resources, and testimony.
        </p>
        <div className="home-paths">
          {paths.map(({ to, title, caption, icon }) => (
            <Link key={to} to={to}>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.65"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {icon}
              </svg>
              <strong>{title}</strong>
              <span>{caption}</span>
            </Link>
          ))}
        </div>
      </section>
      <div className="home-features">
        {features.map(({ to, icon, title, description }) => (
          <Link key={to} to={to}>
            <h2>
              <NavigationIcon name={icon} />
              <span>{title}</span>
              <NavigationIcon name="chevron" />
            </h2>
            <p>{description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
