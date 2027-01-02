# Site Map generation

The generated snapshot is `app/shared/site-map/current.json`. The rail, mobile menu, shortcuts, hubs and destination search consume its public entries.

## Private launch planning

The private Master is the single source for launch membership. Schema 2.0.0 replaces the previous planning flag with a required `launch_scope` of `confirmed`, `optional`, `pending` or `future` on each active record. For a canceled destination use `canceled: true`, keep its ID, omit its launch class and clear all active metadata. Restore it only after an explicit decision and a fresh classification. An existing path on a canceled record is reserved and must have no matching route.

Launch includes confirmed records in source order. Every ancestor must be confirmed. Valid related links outside the selection stay in Master only. Canceled records cannot be referenced by active records. Current follows implemented routes irrespective of launch class. Changing a planning class alone must leave all portable entries and the route fingerprint intact.

For a post-conversion, pre-launch refresh, `npm run sitemap:refresh` generates Launch YAML, Launch and Master Markdown alongside private Current Markdown. The launch milestone in the filename is independent of the schema version. Use a dedicated private directory. The refresh checks generated markers before replacing any file. Review and sync those four private outputs with the authorized inventory in a coordinated write after checking the source revision. Normal builds do not maintain Launch. Keep older schemas, contracts and frozen maps at their original revisions.

## Local commands

- Set SHK_MASTER_SITE_MAP to the absolute path of the current private Master outside the repository. Place the issued SHK_SITE_MAP_SCHEMA_v2.0.0.json alongside it. The generator verifies the supported schema revision.
- Run npm run sitemap:refresh to generate from the configured Master. An inaccessible or invalid configured source fails preparation.
- Run npm run sitemap:check to prepare in the selected mode. With a configured Master, it verifies and refreshes the outputs. With the variable unset, it validates the committed snapshot against the actual React Router route export. Portable mode cannot establish freshness against Drive.
- npm run dev and npm run build run the same preparation first. Restart or rebuild after Master edits.
- The private Current reading view defaults to a dedicated directory under your user profile. On Windows it uses an owner-only ACL with SYSTEM and administrator access. On POSIX it uses modes 0700 and 0600. To set SHK_CURRENT_SITE_MAP, choose an absolute path in an existing private directory outside the checkout. The generator verifies the directory, any existing view, and the temporary file before writing. Redirected paths and destinations with unverified local permissions are rejected. Drive sharing settings alone do not establish local privacy. Existing views must bear the generation marker, and replacement happens only when bytes change.
- Run npm run sitemap:test to exercise projection and validation with synthetic data.

The checked-in snapshot includes public destination labels and the structure needed to organize them. Future route shapes that require family or dynamic URL resolution should extend the evidence contract before publishing such destinations. The snapshot does not control routing, authorization or indexing.

## Destination search

Set `searchable: true` to include an eligible destination in internal search. The default is false. Optional `aliases` and `keywords` are lists of unique, public, short phrases. Omitted lists default to empty. Menu visibility and external indexing are independent. The portable snapshot strips terms from excluded destinations. Review placeholder eligibility before public release.

## Source-side deployment preflight

1. Verify the exact latest approved Drive Master and schema and explicitly run npm run sitemap:refresh.
2. Compare the snapshot source digest with the Master SHA-256. Run npm run sitemap:check and review the route fingerprint, public labels, links, hierarchy and visibility.
3. Run the synthetic tests, typecheck, lint and production build. Compare the public and Worker output boundary and check that private source, reading view and test data stay outside both.
4. Review and commit the refreshed snapshot with its matching source revision. Use that exact approved revision for any separately authorized deployment. A portable build validates the supplied snapshot and cannot verify the latest Drive bytes.

This complete fresh-source preflight is required before the first protected staging deployment, any change to the Master, routes or navigation visibility, and every separately authorized public deployment. Public deployment is not authorized by the staging configuration.

## Protected staging

For production and the temporary rehearsal, see [Release builds](release-builds.md). Each environment has its own build checks.

Once the owner has verified Cloudflare Access protection for **all traffic** to the dedicated `shk-react-staging` Worker and approved its first real deployment, routine authorized pushes to `staging` can use portable CI. Do not provide the Master, private reading view, schema, private file paths or Drive credentials to CI. The committed, reviewed public-safe snapshot is the only Site Map input. A normal portable build verifies route consistency but does not assert Drive freshness.

The Workers Builds configuration is for the staging Worker only: root `website`, branch `staging`, preview builds off, `NODE_VERSION=24.22.3`, `SKIP_DEPENDENCY_INSTALL=1`, `SHK_DEPLOY_TARGET=staging`. The build command is:

```sh
npm ci && npm run staging:preflight && npm run sitemap:test && npm run typecheck && npm run lint && npm run build && npm run staging:guard
```

On each push to `staging`, GitHub Actions runs the complete synthetic suite on Ubuntu, including both applicable private filesystem tests. Local runs also include the filesystem tests for the current platform. Workers Builds runs the portable checks because the hosted temporary directories fail the private-output ancestry checks. Neither provider receives private source files.

Both staging guards query the public GitHub Actions API for the matching repository, workflow, push, branch and exact commit. The build must have a successful Linux job and test step. The deploy guard requires the same successful run and attempt recorded alongside the artifact digest. After comparing the artifact, it checks that the approved commit is still the tip of `staging`. Missing results, API errors and timeouts block deployment. If GitHub is delayed, verify its result before retrying the Cloudflare build.

The deploy command rechecks the exact validated artifact before invoking the pinned CLI without auto-provisioning or a second build:

```sh
npm run staging:verify && npm exec -- cf deploy --prebuilt --no-provision
```

The guard requires the actual CI branch and checkout commit, the pinned Node/npm versions, fresh output, exact dedicated Worker/domain configuration, disabled alternate URLs and previews, and an allowlisted static/browser and Worker bundle boundary. It records the output digest and checks it again immediately before deploy. An unexpected artifact family fails closed; review it before updating the allowlist. Access itself is configured and verified by the owner in Cloudflare; passing local checks is not proof of hosted protection. To inspect a local staging build, set `SHK_DEPLOY_TARGET=staging`, run `npm run build`, then `npm run staging:local` on `staging` or the local `dev-vX.Y.Z` Website checkout. This local check never creates a CI deployment attestation. Unset the target for normal local development.
