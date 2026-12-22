import { useId } from "react";
import { Link } from "react-router";
import { NavigationIcon } from "./NavigationIcon";
import { destinationIcon, destinations } from "./navigation";
import type { NavigationNode } from "./site-map/projection";

type TreeState = {
  mobile?: boolean;
  expanded: boolean;
  trail: readonly string[];
  isOpen: (id: string, ancestor: boolean) => boolean;
  toggleBranch: (id: string, open: boolean, depth: number) => void;
};

export function SiteMapNodes({ nodes, state, depth = 0 }: {
  nodes: readonly NavigationNode[];
  state: TreeState;
  depth?: number;
}) {
  return (
    <ul className="site-map__nodes">
      {nodes.map((node) => <SiteMapNode key={node.id} node={node} state={state} depth={depth} />)}
    </ul>
  );
}

function SiteMapNode({ node, state, depth }: { node: NavigationNode; state: TreeState; depth: number }) {
  const branchId = useId();
  const hasChildren = node.children.length > 0;
  const current = state.trail.at(-1) === node.id;
  const ancestor = !current && state.trail.includes(node.id);
  const open = state.expanded && state.isOpen(node.id, ancestor);
  const mobileHub = state.mobile && hasChildren && node.url;
  const directLink = mobileHub ? undefined : node.url;
  const icon = destinationIcon(node);
  const label = node.id === destinations.testimony.id ? destinations.testimony.label : node.name;
  const title = (
    <>
      <span className="site-map__glyph">
        {icon === "home" ? <span className="cross-icon" aria-hidden="true" /> : <NavigationIcon name={icon} />}
      </span>
      <span className="site-map__label">{label}</span>
    </>
  );
  const expander = hasChildren && (
    <button
      type="button"
      className={directLink ? "site-map__expander" : "site-map__item site-map__group"}
      hidden={Boolean(directLink) && !state.expanded}
      aria-current={mobileHub && current && !open ? "page" : undefined}
      aria-label={(open ? "Collapse " : "Expand ") + label}
      aria-expanded={open}
      aria-controls={branchId}
      onClick={() => state.toggleBranch(node.id, !open, depth)}
    >
      {!directLink && title}
      <span className="site-map__chevron"><NavigationIcon name="chevron" /></span>
    </button>
  );

  return (
    <li>
      <div className="site-map__row" data-open={(hasChildren && open) || undefined} data-ancestor={ancestor || undefined}>
        {directLink && (
          <Link className="site-map__item" to={directLink} aria-current={current ? "page" : undefined}>
            {title}
          </Link>
        )}
        {expander}
      </div>
      {hasChildren && (
        <div className="site-map__branch" id={branchId} hidden={!open} data-level={Math.min(depth + 1, 4)}>
          {open && mobileHub && (
            <div className="site-map__row">
              <Link className="site-map__item" to={mobileHub} aria-current={current ? "page" : undefined}>
                <span className="site-map__label">{label}</span>
                <span className="site-map__glyph site-map__hub-arrow"><NavigationIcon name="arrow-right" /></span>
              </Link>
            </div>
          )}
          {open && <SiteMapNodes nodes={node.children} state={state} depth={depth + 1} />}
        </div>
      )}
    </li>
  );
}
