import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { NavigationIcon } from "./NavigationIcon";
import { destinationIcon, destinations } from "./navigation";
import { searchDestinations } from "./site-map/current";

export function DestinationSearch() {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function dismiss(event: Event) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("focusin", dismiss);
    document.addEventListener("click", dismiss);
    return () => {
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("click", dismiss);
    };
  }, [open]);

  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  return (
    <div ref={root} className="destination-search" onKeyDown={(event) => {
      if (open && event.key === "Escape" && !event.nativeEvent.isComposing) {
        event.preventDefault();
        close();
      }
    }}>
      <button className="site-header__link" type="button" ref={trigger} aria-expanded={open} aria-controls={open ? "search-panel" : undefined}
        onClick={() => setOpen(!open)}>
        <span className="site-header__glyph"><NavigationIcon name="search" /></span>
        <span className="site-header__label">Search</span>
      </button>
      {open && <SearchPanel close={close} />}
    </div>
  );
}

function SearchPanel({ close }: { close: () => void }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(-1);
  const panel = useRef<HTMLElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const results = searchDestinations(query);

  useEffect(() => {
    // Phone keyboards can shrink only the visual viewport.
    const viewport = window.visualViewport;
    if (!viewport) return;
    function resize() {
      panel.current?.style.setProperty("--search-height", viewport!.height + "px");
    }
    resize();
    viewport.addEventListener("resize", resize);
    return () => viewport.removeEventListener("resize", resize);
  }, []);

  useEffect(() => {
    const resultsList = list.current;
    if (!resultsList) return;
    if (active < 0) {
      resultsList.scrollTo(0, 0);
      return;
    }

    // Rotation and the on-screen keyboard can shrink the list without changing the selection.
    const observer = new ResizeObserver(() => {
      resultsList.children[active]?.scrollIntoView({ block: "nearest" });
    });
    observer.observe(resultsList);
    return () => observer.disconnect();
  }, [active, query]);

  return (
    <search id="search-panel" ref={panel}>
      <div className="search-field">
        <NavigationIcon name="search" />
        <input autoFocus type="text" role="combobox" enterKeyHint="search" autoComplete="off"
          aria-label="Search destinations" placeholder="Search destinations"
          aria-autocomplete="list" aria-controls="search-results" aria-expanded={results.length > 0}
          aria-activedescendant={active >= 0 ? "result-" + active : undefined}
          value={query} onChange={(event) => {
            setQuery(event.target.value);
            setActive(-1);
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing || !results.length) return;
            if (event.key === "Enter") {
              event.preventDefault();
              list.current?.querySelectorAll("a")[Math.max(active, 0)]?.click();
            } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              const last = results.length - 1;
              setActive(event.key === "ArrowDown" ? (active + 1) % results.length : active <= 0 ? last : active - 1);
            }
          }} />
        <button type="button" aria-label="Close search" onClick={close}><NavigationIcon name="close" /></button>
      </div>
      <div role="status" className={results.length ? "search-count" : "search-message"}>
        {results.length ? results.length + (results.length === 1 ? " result" : " results")
          : query.trim() ? "No destinations found. Try another name." : "Try Bible, Salvation or Games."}
      </div>
      <div id="search-results" role="listbox" aria-label="Destinations" ref={list} hidden={!results.length}>
        {results.map((result, index) => {
          const icon = destinationIcon(result);
          return (
            <Link key={result.id} id={"result-" + index} to={result.url} role="option"
              tabIndex={-1} aria-selected={index === active}
              onMouseDown={(event) => event.preventDefault()}
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                close();
                document.getElementById("main-content")?.focus({ preventScroll: true });
              }}>
              {icon === "home" ? <span className="cross-icon" aria-hidden="true" /> : <NavigationIcon name={icon} />}
              <span>{result.id === destinations.testimony.id ? destinations.testimony.label : result.name}</span>
              {result.parentName && <small>{result.parentName}</small>}
            </Link>
          );
        })}
      </div>
    </search>
  );
}
