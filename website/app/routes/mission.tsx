import { Link } from "react-router";
import { destinationIcon, destinations } from "../shared/navigation";
import { NavigationIcon } from "../shared/NavigationIcon";
import { currentSiteMap } from "../shared/site-map/current";
import { requireDestinationUrl } from "../shared/site-map/projection";

const objectives = [
  {
    id: "find",
    label: "Find",
    description: "Provide guidance and direction when the Kingdom feels far.",
  },
  {
    id: "grow",
    label: "Grow",
    description: "Create resources to deepen your relationship with Jesus.",
  },
  {
    id: "build",
    label: "Build",
    description: "Show opportunities to serve the LORD and the body of Christ.",
  },
] as const;

const actsVerses = [
  {
    number: 37,
    text: "Now when they heard this, they were pricked in their heart, and said unto Peter and to the rest of the apostles, Men and brethren, what shall we do?",
    goals: ["Support"],
  },
  {
    number: 38,
    text: "Then Peter said unto them, Repent, and be baptized every one of you in the name of Jesus Christ for the remission of sins, and ye shall receive the gift of the Holy Ghost.",
    goals: ["Teach"],
  },
  {
    number: 39,
    text: "For the promise is unto you, and to your children, and to all that are afar off, even as many as the Lord our God shall call.",
    goals: ["Evangelism"],
  },
  {
    number: 40,
    text: "And with many other words did he testify and exhort, saying, Save yourselves from this untoward generation.",
    goals: ["TBD"],
  },
  {
    number: 41,
    text: "Then they that gladly received his word were baptized: and the same day there were added unto them about three thousand souls.",
    goals: ["Baptize","Church"],
  },
  {
    number: 42,
    text: "And they continued stedfastly in the apostles’ doctrine and fellowship, and in breaking of bread, and in prayers.",
    goals: ["Truth","Fellowship","Meals","Prayer"],
  },
  {
    number: 43,
    text: "And fear came upon every soul: and many wonders and signs were done by the apostles.",
    goals: ["Testimony"],
  },
  {
    number: 44,
    text: "And all that believed were together, and had all things common;",
    goals: ["Community"],
  },
  {
    number: 45,
    text: "And sold their possessions and goods, and parted them to all men, as every man had need.",
    goals: ["Giving","Service"],
  },
  {
    number: 46,
    text: "And they, continuing daily with one accord in the temple, and breaking bread from house to house, did eat their meat with gladness and singleness of heart,",
    goals: ["Unity","Meals 2.0","Gratitude"],
  },
  {
    number: 47,
    text: "Praising God, and having favour with all the people. And the Lord added to the church daily such as should be saved.",
    goals: ["Worship","Goodwill","Salvation"],
  },
];

export default function Mission() {
  return (
    <article className="content-page mission-page" data-content-width="standard">
      <title>Mission &amp; Vision | Seeking His Kingdom</title>
      <h1>Mission &amp; Vision</h1>

      <div className="mission-page__statements">
        <section aria-labelledby="our-mission">
          <h2 id="our-mission">Our Mission</h2>
          <p className="mission-page__mission-statement">
            Seeking His Kingdom exists to support each other in finding, growing in, and actively
            building the Kingdom of God.
          </p>
          <ul className="mission-page__objectives" role="list">
            {objectives.map(({ id, label, description }) => (
              <li key={id}>
                <Link
                  to={requireDestinationUrl(currentSiteMap, id)}
                  aria-labelledby={"mission-" + id}
                  aria-describedby={"mission-" + id + "-description"}
                >
                  <h3 className="mission-page__subheading" id={"mission-" + id}>
                    <NavigationIcon name={destinationIcon({ id })} />
                    <span>{label}</span>
                    <NavigationIcon name="arrow-right" />
                  </h3>
                  <p id={"mission-" + id + "-description"}>{description}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="our-vision">
          <h2 id="our-vision">Our Vision</h2>
          <h3 className="mission-page__subheading mission-page__passage" id="acts-passage">Acts 2:37–47 <small>KJV</small></h3>
          <ol className="mission-page__verses" start={37} role="list" aria-labelledby="acts-passage">
            {actsVerses.map(({ number, text, goals }) => (
              <li key={number}>
                <span className="mission-page__verse-number">{number}</span>
                <div>
                  <blockquote>{text}</blockquote>
                  {goals.length > 0 && (
                    <ul className="mission-page__goals">
                      {goals.map(goal => <li key={goal}>{goal}</li>)}
                    </ul>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <nav aria-label="About">
        <Link to={destinations.about.path}>Back to About</Link>
      </nav>
    </article>
  );
}
