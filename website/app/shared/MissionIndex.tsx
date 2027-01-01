import { HubPage } from "./HubPage";
import { missionObjectives, missionPaths as paths } from "./mission";
import { currentSiteMap } from "./site-map/current";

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
