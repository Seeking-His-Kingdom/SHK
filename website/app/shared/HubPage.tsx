import { Link } from "react-router";
import { NavigationIcon } from "./NavigationIcon";
import { destinationIcon } from "./navigation";
import { getSiteNavigation } from "./site-map/current";
import type { NavigationNode } from "./site-map/projection";

const navigation = getSiteNavigation();

export function SiteMapHub({ id }: { id: string }) {
  const hub = navigation.find((node) => node.id === id);
  if (!hub) throw new Error(`Missing hub in current Site Map: ${id}`);
  return <HubPage heading={hub.name} groups={[{ id, items: hub.children }]} />;
}

type HubGroup = {
  id: string;
  heading?: string;
  items: readonly NavigationNode[];
};

export function HubPage({ heading, groups }: { heading: string; groups: readonly HubGroup[] }) {
  return (
    <div className="hub" data-content-width="standard">
      <title>{heading + " | Seeking His Kingdom"}</title>
      <h1>{heading}</h1>
      {groups.map(({ id, heading, items }) => {
        const cards = items.map((node) => node.url && (
          <li key={node.id}>
            <Link to={node.url}>
              <NavigationIcon name={destinationIcon(node)} />
              <span>{node.name}</span>
              <NavigationIcon name="chevron" />
            </Link>
          </li>
        )).filter(Boolean);
        if (!cards.length) return null;
        return (
          <div key={id} className="hub__group">
            {heading && <h2>{heading}</h2>}
            <ul>{cards}</ul>
          </div>
        );
      })}
    </div>
  );
}
