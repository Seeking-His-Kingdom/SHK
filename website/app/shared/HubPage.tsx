import type { ReactElement } from "react";
import { PageHeading } from "./PageHeading";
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

type HubItem = Pick<NavigationNode, "id" | "name" | "url"> & {
  inactive?: true;
  artwork?: ReactElement;
};

type HubGroup = {
  id: string;
  heading?: string;
  items: readonly HubItem[];
};

export function HubPage({ heading, description, groups }: { heading: string; description?: string; groups: readonly HubGroup[] }) {
  const games = groups.some(({ id }) => id === "games" || id.endsWith("-games"));
  return (
    <div className={games ? "hub games-hub" : "hub"} data-content-width="standard">
      <title>{heading + " | Seeking His Kingdom"}</title>
      <PageHeading>{heading}</PageHeading>
      {description && (
        <>
          <p>{description}</p>
          <hr className="hub__intro-divider" />
        </>
      )}
      {groups.map(({ id, heading, items }) => {
        const cards = items.flatMap((node) => {
          if (!node.url && !node.inactive) return [];
          const label = (
            <>
              {node.artwork ? (
                <span className="hub__artwork" aria-hidden="true">{node.artwork}</span>
              ) : (
                <NavigationIcon name={destinationIcon(node)} />
              )}
              <span>{node.name}</span>
            </>
          );
          return [
            <li key={node.id}>
              {node.url && !node.inactive ? (
                <Link to={node.url}>
                  {label}
                  <NavigationIcon name="arrow-right" />
                </Link>
              ) : (
                <span className="hub__inactive-card">{label}</span>
              )}
            </li>,
          ];
        });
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
