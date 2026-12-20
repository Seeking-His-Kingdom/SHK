import { HubPage } from "../shared/HubPage";
import { getSiteNavigation } from "../shared/site-map/current";

const about = getSiteNavigation().find((node) => node.id === "about");
if (!about) throw new Error("Missing About in the current Site Map");
const { name, children } = about;

export default function About() {
  return <HubPage heading={name} groups={[{ id: "about", items: children }]} />;
}
