import { PageHeading } from "./PageHeading";
import { useRef, type ComponentProps, type ReactNode } from "react";
import { Link } from "react-router";
import { Feedback } from "./Feedback";
import { NavigationIcon } from "./NavigationIcon";
import "./directory.css";

type DirectoryEntry = {
  id: string;
  label: string;
  icon?: ReactNode;
  description?: string;
  metadata?: string;
} & (
  | { href: `/${string}`; newTabLabel?: never }
  | { href: `https://${string}`; newTabLabel: string }
);

type DirectoryFilterProps = {
  label: string;
  clearLabel: string;
  value: string;
  onChange: (value: string) => void;
};

export function DirectoryFilter({ label, clearLabel, value, onChange }: DirectoryFilterProps) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="directory__filter">
      <label>
        {label}
        <input ref={input} type="search" value={value} onChange={event => onChange(event.target.value)} />
      </label>
      <button type="button" onClick={() => {
        onChange("");
        input.current?.focus();
      }}>{clearLabel}</button>
    </div>
  );
}

type DirectoryProps = {
  heading: string;
  width?: "standard" | "wide";
  controls?: ReactNode;
  groups: readonly {
    id: string;
    heading?: string;
    items: readonly DirectoryEntry[];
  }[];
  feedback?: ComponentProps<typeof Feedback>["state"];
};

function Entry({ item }: { item: DirectoryEntry }) {
  const content = (
    <>
      {item.icon && <span className="directory__icon" aria-hidden="true">{item.icon}</span>}
      <span className="directory__entry">
        <span className="directory__copy">
          <strong>{item.label}</strong>
          {item.description && <span>{item.description}</span>}
          {item.newTabLabel && <small>{item.newTabLabel}</small>}
        </span>
        {item.metadata && <small className="directory__metadata">{item.metadata}</small>}
      </span>
      <NavigationIcon name="arrow-right" />
    </>
  );

  return item.newTabLabel !== undefined
    ? <a href={item.href} target="_blank" rel="noopener noreferrer">{content}</a>
    : <Link to={item.href}>{content}</Link>;
}

// Callers own filtering, URLs and wording. Omit empty groups after filtering.
export function DirectoryPage({ heading, width = "standard", controls, groups, feedback }: DirectoryProps) {
  return (
    <div className="directory" data-content-width={width}>
      <title>{heading + " | Seeking His Kingdom"}</title>
      <PageHeading>{heading}</PageHeading>
      <div className="directory__layout">
        {controls && <div className="directory__controls">{controls}</div>}
        <div className="directory__results">
          {feedback && <Feedback state={feedback} />}
          {(!feedback || feedback.kind === "ready") && groups.map(({ id, heading, items }) =>
            items.length > 0 && (
              <div className="directory__group" key={id}>
                {heading && <h2>{heading}</h2>}
                <ul>
                  {items.map(item => <li key={item.id}><Entry item={item} /></li>)}
                </ul>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
