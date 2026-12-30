import { DeferredDestination, DestinationPlaceholder } from "../shared/destination-placeholder";

export default function FreeBibles() {
  return <DeferredDestination id="free-bibles" to="/bible"><DestinationPlaceholder heading="Free Bibles" /></DeferredDestination>;
}
