import { useId } from "react";
import { Link } from "react-router";
import { NavigationIcon } from "./NavigationIcon";
import { destinationIcon, destinations } from "./navigation";
import type { NavigationNode } from "./site-map/projection";

type TreeState = {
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
  const icon = destinationIcon(node);
  const label = node.url === destinations.testimony.path ? destinations.testimony.label : node.name;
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
      className={node.url ? "site-map__expander" : "site-map__item site-map__group"}
      hidden={Boolean(node.url) && !state.expanded}
      aria-label={(open ? "Collapse " : "Expand ") + label}
      aria-expanded={open}
      aria-controls={branchId}
      onClick={() => state.toggleBranch(node.id, !open, depth)}
    >
      {!node.url && title}
      <span className="site-map__chevron"><NavigationIcon name="chevron" /></span>
    </button>
  );

  return (
    <li>
      <div className="site-map__row" data-depth={Math.min(depth, 4)} data-ancestor={ancestor || undefined}>
        {node.url && (
          <Link className="site-map__item" to={node.url} aria-current={current ? "page" : undefined}>
            {title}
          </Link>
        )}
        {expander}
      </div>
      {hasChildren && (
        <div id={branchId} hidden={!open}>
          {open && <SiteMapNodes nodes={node.children} state={state} depth={depth + 1} />}
        </div>
      )}
    </li>
  );
}
