import { PageHeading } from "./PageHeading";
import { Link, useNavigate } from "react-router";
import { NavigationIcon } from "./NavigationIcon";
import { currentSiteMap } from "./site-map/current";

// Only inspect the adjacent entry at activation. Unknown history (including
// browsers without the Navigation API) falls back to Home.
function hasPreviousPage() {
  const navigation = window.navigation;
  const index = navigation?.currentEntry?.index;
  if (index == null || index < 1) return false;

  const previous = navigation.entries()[index - 1]?.url;
  if (!previous) return false;
  const url = new URL(previous);
  const path = url.pathname.replace(/\/$/, "") || "/";
  return url.origin === window.location.origin &&
    path !== window.location.pathname &&
    currentSiteMap.some((entry) => entry.url === path);
}

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <section className="not-found" data-content-width="narrow">
      <title>Page not found</title>
      <div className="not-found__panel">
        <span className="not-found__code">404</span>
        <PageHeading>Lost, but not forgotten.</PageHeading>
        <p>It looks like you've wandered off the path.</p>
        <p>Let's get you back to Seeking His Kingdom.</p>
        <form className="not-found__actions" action="/" method="get" onSubmit={(event) => {
          event.preventDefault();
          if (hasPreviousPage()) window.history.back();
          else void navigate("/", { replace: true });
        }}>
          <Link to="/" replace><NavigationIcon name="home" />Return Home</Link>
          <button type="submit">Go Back</button>
        </form>
      </div>
    </section>
  );
}
