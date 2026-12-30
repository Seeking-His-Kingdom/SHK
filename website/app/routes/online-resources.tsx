import { DeferredDestination, DestinationPlaceholder } from "../shared/destination-placeholder";

export default function OnlineResources() {
  return <DeferredDestination id="online-resources" to="/bible"><DestinationPlaceholder heading="Online Resources" /></DeferredDestination>;
}
