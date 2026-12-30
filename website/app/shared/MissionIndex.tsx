import { HubPage } from "./HubPage";
import { missionObjectives } from "./mission";
import { currentSiteMap } from "./site-map/current";

const paths = {
  find: [
    { id: "explore", heading: "Explore the Christian faith", destinations: ["start-here", "beliefs"] },
    { id: "connect", heading: "Connect in person", destinations: ["find-church"] },
  ],
  grow: [
    { id: "read", heading: "Read Scripture", destinations: ["daily", "bible"] },
    { id: "study", heading: "Study and practice", destinations: ["tools", "biblical-languages", "games"] },
  ],
  build: [
    { id: "connect", heading: "Connect with others", destinations: ["find-church", "shk-social"] },
    { id: "contribute", heading: "Help shape SHK", destinations: ["involvement", "contact-feedback"] },
  ],
} as const;

export function MissionIndex({ id }: { id: keyof typeof paths }) {
  const objective = missionObjectives.find((item) => item.id === id);
  if (!objective) throw new Error(`Missing mission objective: ${id}`);

  const groups = paths[id].map(({ id: groupId, heading, destinations }) => ({
    id: groupId,
    heading,
    items: destinations.map((destinationId) => {
      const destination = currentSiteMap.find((item) => item.id === destinationId);
      if (!destination?.url) throw new Error(`Missing mission index link in current Site Map: ${destinationId}`);
      return destination;
    }),
  }));
  return <HubPage heading={objective.label} description={objective.description} groups={groups} />;
}
