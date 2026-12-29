import indexPin from "../../../staging-assets/interlinear.json";
import { resolveTranslationSwitch, type VerifiedPassageAlignment } from "./lookup";
import type { PassageCatalog } from "./PassageBookOptions";
import { readPinnedJson } from "./preview";

type ReferenceRule = {
  revision: string;
  moves: Record<string, string>;
  differences: Record<string, string>;
  sameAddress: boolean;
};
type ReferenceMap = {
  format: number;
  kjvRevision: string;
  editionRules: Record<string, ReferenceRule | undefined>;
};

let referenceMap: Promise<ReferenceMap> | undefined;
async function getRule(edition: PassageCatalog, kjv: PassageCatalog) {
  referenceMap ??= readPinnedJson(indexPin.referenceMap.path, indexPin.referenceMap.sha256)
    .then(value => value as ReferenceMap)
    .catch((error: unknown) => { referenceMap = undefined; throw error; });
  const map = await referenceMap;
  const rule = map?.editionRules?.[edition.lookup.edition];
  return map?.format === 1 && map.kjvRevision === kjv.lookup.revision && rule?.revision === edition.lookup.revision
    ? rule : null;
}

function alignment(
  source: PassageCatalog, target: PassageCatalog, original: string, destination: string | null,
): VerifiedPassageAlignment {
  const identity = {
    source: { edition: source.lookup.edition, revision: source.lookup.revision,
      request: { kind: "verse", reference: original } as const },
    target: { edition: target.lookup.edition, revision: target.lookup.revision },
  };
  return destination
    ? { ...identity, kind: "equivalent", request: { kind: "verse", reference: destination } }
    : { ...identity, kind: "different" };
}

export async function resolveKjvAnchor(source: PassageCatalog, kjv: PassageCatalog, original: string) {
  if (source.lookup.edition === "kjv") return { reference: original, correspondence: "original" as const };
  const unverified = { reference: original, correspondence: "unverified" as const };
  const rule = await getRule(source, kjv).catch(() => null);
  if (!rule) return unverified;
  const related = rule.differences[original];
  const destination = rule.moves[original] ?? (rule.sameAddress ? original : null);
  if (!related && !destination) return unverified;
  const evidence = alignment(source, kjv, original, related ? null : destination);
  const result = await resolveTranslationSwitch(source.lookup, kjv.lookup, evidence.source.request, evidence);
  if (result.ok && result.value.kind === "equivalent" && result.value.request.kind === "verse") {
    return { reference: result.value.request.reference, correspondence: "mapped" as const };
  }
  return related ? { reference: original, correspondence: "different" as const, related } : unverified;
}

export async function resolveFromKjv(kjv: PassageCatalog, target: PassageCatalog, original: string) {
  if (target.lookup.edition === "kjv") return original;
  const rule = await getRule(target, kjv).catch(() => null);
  if (!rule) return null;
  const moves = Object.entries(rule.moves).filter(([, anchor]) => anchor === original);
  const destination = moves.length === 1 ? moves[0]![0] : rule.sameAddress && !moves.length ? original : null;
  if (!destination || rule.differences[destination]) return null;
  const evidence = alignment(kjv, target, original, destination);
  const result = await resolveTranslationSwitch(kjv.lookup, target.lookup, evidence.source.request, evidence);
  return result.ok && result.value.kind === "equivalent" && result.value.request.kind === "verse"
    ? result.value.request.reference : null;
}
