import { useId, type ReactElement, type ReactNode } from "react";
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
  return <HubPage heading={hub.name} share={false} groups={[{ id, items: hub.children }]} />;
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

export function HubPage({ heading, description, groups, share = true }: {
  heading: string;
  description?: string;
  groups: readonly HubGroup[];
  share?: boolean;
}) {
  const games = groups.some(({ id }) => id === "games" || id.endsWith("-games"));
  return (
    <div className={games ? "hub games-hub" : "hub"} data-content-width="standard">
      <title>{heading + " | Seeking His Kingdom"}</title>
      <PageHeading share={share}>{heading}</PageHeading>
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

// The adjacent title is the accessible name. Keep the illustration decorative.
export function HubPicture({ light, dark, children }: { light: string; dark: string; children: ReactNode }) {
  const id = useId();
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false" strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <radialGradient id={id} cx=".39" cy=".32" r=".8">
          <stop stopColor={light} />
          <stop offset="1" stopColor={dark} />
        </radialGradient>
      </defs>
      <path fill={"url(#" + id + ")"} d="M0 0h100v100H0z" />
      {children}
    </svg>
  );
}

export function Spark({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return <path transform={`translate(${x} ${y}) scale(${size})`} fill="#fff6bd" d="M0-7Q1-1 5 0 1 1 0 7-1 1-5 0-1-1 0-7Z" />;
}
