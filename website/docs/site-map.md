# Site Map generation

The generated snapshot is app/shared/site-map/current.json. The pure getSiteNavigation projection in app/shared/site-map/current.ts is available for a later navigation integration.

## Local commands

- Set SHK_MASTER_SITE_MAP to the absolute path of the current private Master outside the repository. Place the issued SHK_SITE_MAP_SCHEMA_v1.1.0.json alongside it. The generator verifies the supported schema revision.
- Run npm run sitemap:refresh to generate from the configured Master. An inaccessible or invalid configured source fails preparation.
- Run npm run sitemap:check to prepare in the selected mode. With a configured Master, it verifies and refreshes the outputs. With the variable unset, it validates the committed snapshot against the actual React Router route export. Portable mode cannot establish freshness against Drive.
- npm run dev and npm run build run the same preparation first. Restart or rebuild after Master edits.
- The private reading view defaults to a dedicated directory under your user profile. On Windows it uses an owner-only ACL with SYSTEM and administrator access. On POSIX it uses modes 0700 and 0600. To set SHK_CURRENT_SITE_MAP, choose an absolute path in an existing private directory outside the checkout. The generator verifies the directory, any existing view, and the temporary file before writing. Redirected paths and destinations with unverified local permissions are rejected. Drive sharing settings alone do not establish local privacy. Existing views must bear the generation marker, and replacement happens only when bytes change.
- Run npm run sitemap:test to exercise projection and validation with synthetic data.

The checked-in snapshot includes public destination labels and the structure needed to organize them. Future route shapes that require family or dynamic URL resolution should extend the evidence contract before publishing such destinations. The snapshot does not control routing, authorization or indexing.

## Deployment preflight

1. Verify the exact latest approved Drive Master and schema and explicitly run npm run sitemap:refresh.
2. Compare the snapshot source digest with the Master SHA-256. Run npm run sitemap:check and review the route fingerprint, public labels, links, hierarchy and visibility.
3. Run the synthetic tests, typecheck, lint and production build. Compare the public and Worker output boundary and check that private source, reading view and test data stay outside both.
4. Review and commit the refreshed snapshot with its matching source revision. Use that exact approved revision for any separately authorized deployment. A portable build validates the supplied snapshot and cannot verify the latest Drive bytes.
