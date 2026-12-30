import { DeferredDestination, DestinationPlaceholder } from "../shared/destination-placeholder";

export default function BibleStudyGroups() {
  return <DeferredDestination id="study-groups" to="/community"><DestinationPlaceholder heading="Bible Study Groups" /></DeferredDestination>;
}
