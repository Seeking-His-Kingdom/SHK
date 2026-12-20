import { useEffect, useRef, type ComponentProps } from "react";
import { Link, useSearchParams } from "react-router";
import { DirectoryFilter, DirectoryPage } from "../../app/shared/DirectoryPage";
import { NavigationIcon } from "../../app/shared/NavigationIcon";
import { ContentPage } from "../../app/shared/ContentPage";
import { NotFoundPage } from "../../app/shared/NotFoundPage";

const groups = [
  { id: "trails", heading: "Trails", icon: "compass", names: ["Cedar Ridge", "Lake Loop", "Willow Creek"] },
  { id: "gardens", heading: "Gardens", icon: "sun", names: ["River Terrace", "Cedar Grove", "Meadow Walk"] },
  { id: "views", heading: "Lookouts", icon: "globe", names: ["North Peak", "Lake Overlook", "The Old Lookout at the Far End of the Valley"] },
] as const;

export function Example() {
  const [params, update] = useSearchParams();
  const simple = params.get("view") === "index";
  const query = params.get("q") ?? "";
  const state = params.get("state") ?? "results";
  const selection = params.get("item");
  const heading = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLDivElement>(null);
  const lastEntry = useRef<string | null>(null);
  const selected = groups.flatMap(group => [...group.names]).find(name => name === selection);

  useEffect(() => {
    if (selected) {
      lastEntry.current = selected;
      heading.current?.focus();
      window.scrollTo(0, 0);
    } else if (lastEntry.current) {
      const link = Array.from(document.links).find(
        entry => new URL(entry.href).searchParams.get("item") === lastEntry.current,
      );
      link?.focus();
      lastEntry.current = null;
    }
  }, [selected]);

  function change(values: Record<string, string>) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    update(next, { replace: true });
  }

  if (selection && !selected) return <NotFoundPage />;
  if (selected) {
    const list = new URLSearchParams(params);
    list.delete("item");
    return (
      <div ref={heading} tabIndex={-1} data-content-width="narrow">
        <ContentPage heading={selected} intro={<p>Sample entry for local review.</p>} />
        <Link replace to={{ search: list.toString() }}>Back to directory</Link>
      </div>
    );
  }

  const matches = groups.map(group => ({
    ...group,
    items: group.names.map((name, index) => {
        const next = new URLSearchParams(params);
        next.set("item", name);
        return {
          id: name, label: name, href: `/directory-review?${next}` as const,
          icon: simple ? undefined : <NavigationIcon name={group.icon} />,
          description: !simple && index === 0 ? "Sample entry with a short description." : undefined,
          metadata: simple ? undefined : `Sample ${index + 1}`,
        };
      }).filter(item => simple || item.label.toLowerCase().includes(query.trim().toLowerCase())),
  }));
  const count = matches.reduce((sum, group) => sum + group.items.length, 0);
  const total = count === 1 ? "1 result" : `${count} results`;
  const reset = (clear: boolean) => {
    change({ state: "", q: clear ? "" : query });
    search.current?.querySelector("input")?.focus();
  };
  const feedback: ComponentProps<typeof DirectoryPage>["feedback"] =
    state === "loading" ? { kind: "loading", size: "section", message: "Loading entries…" }
    : state === "unavailable" ? { kind: "unavailable", message: "Directory unavailable." }
    : state === "error" ? { kind: "error", message: "Could not load entries.", action: <button onClick={() => reset(false)}>Retry</button> }
    : state === "empty" || !count ? { kind: "empty", message: "No matching entries.", action: <button onClick={() => reset(true)}>Show all</button> }
    : { kind: "ready", message: total };

  return (
    <>
      <div className="review-tools">
        <strong>Local preview</strong>
        <Link aria-current={!simple ? "page" : undefined} to="/directory-review">Wide</Link>
        <Link aria-current={simple ? "page" : undefined} to="/directory-review?view=index">Index</Link>
        {!simple && <select aria-label="Preview state" value={state} onChange={e => change({ state: e.target.value })}>
          <option value="results">Results</option>
          <option value="loading">Loading</option>
          <option value="empty">Empty</option>
          <option value="error">Error</option>
          <option value="unavailable">Unavailable</option>
        </select>}
      </div>
      <DirectoryPage heading="Sample directory" width={simple ? "standard" : "wide"}
        controls={!simple && (
          <div ref={search}>
            <DirectoryFilter label="Filter by name" clearLabel="Clear" value={query}
              onChange={q => change({ q, state: "" })} />
            {feedback.kind === "ready" && <p aria-hidden="true">{total}</p>}
          </div>
        )}
        feedback={simple ? undefined : feedback}
        groups={matches}
      />
    </>
  );
}
