import { DeferredDestination, DestinationPlaceholder } from "../shared/destination-placeholder";

export default function Account() {
  return <DeferredDestination id="account" to="/"><DestinationPlaceholder heading="Account" /></DeferredDestination>;
}
