import { DeferredDestination, DestinationPlaceholder } from "../shared/destination-placeholder";

export default function Groups() {
  return <DeferredDestination id="groups" to="/community"><DestinationPlaceholder heading="Groups" /></DeferredDestination>;
}
