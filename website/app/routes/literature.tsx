import { DeferredDestination } from "../shared/destination-placeholder";
import { SiteMapHub } from "../shared/HubPage";

export default function Literature() {
  return <DeferredDestination id="literature" to="/bible"><SiteMapHub id="literature" /></DeferredDestination>;
}
