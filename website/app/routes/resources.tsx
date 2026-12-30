import { DeferredDestination } from "../shared/destination-placeholder";
import { ConfirmedHub } from "../shared/ConfirmedHub";

export default function Resources() {
  return <DeferredDestination id="resources" to="/bible"><ConfirmedHub id="resources" /></DeferredDestination>;
}
