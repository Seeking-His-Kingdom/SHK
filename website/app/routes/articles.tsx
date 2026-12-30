import { DeferredDestination, DestinationPlaceholder } from "../shared/destination-placeholder";

export default function ArticlesAndEssays() {
  return <DeferredDestination id="articles" to="/bible"><DestinationPlaceholder heading="Articles & Essays" /></DeferredDestination>;
}
