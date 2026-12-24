import { HubPage } from "./HubPage";
import { missionObjectives } from "./mission";
import { currentSiteMap } from "./site-map/current";

const starterGroups = {
  find: { heading: "Get started", ids: ["start-here", "find-church"] },
  grow: { heading: "Read and study", ids: ["daily", "bible"] },
  build: { heading: "Serve and connect", ids: ["involvement", "find-church"] },
} as const;

export function MissionIndex({ id }: { id: keyof typeof starterGroups }) {
  const objective = missionObjectives.find((item) => item.id === id);
  if (!objective) throw new Error(`Missing mission objective: ${id}`);

  const { heading, ids } = starterGroups[id];
  const items = ids.map((destinationId) => {
    const destination = currentSiteMap.find((item) => item.id === destinationId);
    if (!destination?.url) throw new Error(`Missing mission index link in current Site Map: ${destinationId}`);
    return destination;
  });

  return <HubPage heading={objective.label} description={objective.description} groups={[{ id, heading, items }]} />;
}
