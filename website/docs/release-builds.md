# Release builds

The build target selects the Worker and its only allowed hostname. Without a target the build uses the local configuration. Production runs on `main`. Keep `legacy` for reference only.

| SHK_DEPLOY_TARGET | Source branch | Worker | Host | Reviewer tools |
| --- | --- | --- | --- | --- |
| staging | staging | shk-react-staging | staging.seekinghiskingdom.org | Yes, behind Access |
| rehearsal | react, pinned to one revision | shk-website-rehearsal | rehearsal.seekinghiskingdom.org | No, behind Access |
| production | main | shk-website-production | seekinghiskingdom.org | No |

## Permanent protected staging

Cloudflare follows `staging` for the protected preview and `main` for production. Development branches such as `dev-v0.3.2` and `dev-v0.4.0` can run Linux checks without changing either site. Keep Access, hostnames, commands and preview restrictions in place across releases.

Use one shared preview. Batch small fixes for a single review. Publish intermediate builds of a larger project only when requested. Give an urgent maintenance patch priority and keep the previous preview’s source commit so it can be restored.

1. Commit the candidate on its own Website branch. Record the full source commit and tree, the previous preview source, the active Worker versions and the reviewer roadmap in the release notes. Confirm the intended changes are committed. Local edits are excluded.
2. From `website`, run `node scripts/stage-preview.mjs <full-source-SHA>` to inspect the proposed switch. Verify the approved source and previous staging tip. Use a revision with the permanent staging configuration.
3. Once authorized, run `node scripts/stage-preview.mjs <full-source-SHA> --publish`. The only push target is `origin/staging`. A direct descendant advances normally. For diverging histories the helper creates a staging-only commit with the exact selected tree and the previous staging commit as its parent. An identical tree requires no push. Never force-push.
4. Verify the exact staging revision passed the Linux and Cloudflare checks. Match its tree to the source. Check anonymous Access redirects for Home, a nested page and an asset, then review the signed-in preview. If the build fails, check the active version before retrying. The branch tip alone does not identify what is live.
5. To resume a paused preview, repeat the same process with its saved source revision or a newer approved revision. Release only the reviewed development commit to `main` after owner approval. Never merge staging history into a development branch or production.

If simultaneous reviews become necessary, plan a separate Access-protected preview with its own deployment target. Keep the shared staging filter fixed.

### Verifying the branch connection

In the `shk-react-staging` Worker, Cloudflare calls the watched branch the **Production branch**. Set it to `staging` for this Worker only. The public `shk-website-production` Worker must still show `main`.

Saving the branch setting can leave the previous deployment active. Check the first authorized push after the switch in Deployment activity. Match the new branch and commit to GitHub, then verify the active version and Access redirects. Retrying a build from the previous branch would test the old revision. If the files are unchanged and Cloudflare reuses the active version, record that result alongside the successful build.

## Local review

Use the approved source in an isolated checkout. Run the [fresh Site Map procedure](site-map.md#source-side-deployment-preflight) outside CI before releasing. Check the committed snapshot against that result. Keep the private inputs out of the build environment. Use the pinned Node and npm versions, then run the following from `website` in PowerShell.

```powershell
npm ci
npm run sitemap:test
npm run typecheck
npm run lint
$env:SHK_DEPLOY_TARGET = "production"
npm run build
npm run production:local
npm run preview
```

Use a fresh output directory for each target. Match the local check to the target, for example `npm run rehearsal:local`. Clear the environment variable when returning to normal local development. Local checks cannot authorize a deployment or prove hosted access control.

## Cloudflare Workers Builds

Use separate Workers. Set the root to `website`, disable preview builds, and use only the branch in the table. Set `NODE_VERSION=24.22.3`, `SKIP_DEPENDENCY_INSTALL=1` and the exact target. Keep alternate URLs and previews disabled. Never give a staging or rehearsal build production credentials. Keep the [staging commands](site-map.md#protected-staging) unchanged.

For production, configure the following build and deploy commands at the approved transition. A passing update to main publishes automatically. Review and approve releases before updating main.

```sh
npm ci && npm run production:preflight && npm run sitemap:test && npm run typecheck && npm run lint && npm run build && npm run production:guard
```

```sh
npm run production:verify && npm exec -- cf deploy --prebuilt --no-provision
```

Preflight checks the branch, target, clean checkout, commit, tool versions and absence of previous output. The guard checks GitHub's Linux run for the same push, exact Worker settings, static assets, expected HTML, robots directives and private or reviewer markers. Verification repeats those checks, compares the artifact digest and Linux attempt, and checks the latest branch tip for staging and production immediately before deployment. Stop on failure. Do not deploy an older build manually.

## Target release checklist

- Freeze the approved Drive sources for Key Scripture, Daily Verse, Game Subjects and Trivia. Check their source dates, collect the approved records and leave editorial notes and private drafts in Drive.
- Use one global AI credit for illustrations and other visuals. Credit human and external sources individually where applicable. Preserve required licenses and attribution notices. Exclude visuals from the per-item AI tiers.
- Use the AI Disclaimer as the public summary. Keep the detailed review records, drafts and evidence private in Drive. For each target, record the target, build, UTC export time and release tag there. Once the public lineup is fixed, check the pages, game results and shipped data against the record. Verify that the disclaimer identifies active AI-written material accepted as supplied and any exceptions to personal review. Check its links and the game-specific notices.
- Before the final release candidate, run `node scripts/export-curated.mjs "<private Drive planning folder>" <target version> <build version> production <UTC ISO timestamp> <target tag>` from `website`. Use `staging` and omit the tag for an interim snapshot. This script is for an authorized local export. CI uses the committed snapshots and does not read Drive.
- Refresh Verse Unscramble’s reference list and derived indexes from the same Key Scripture master when the selections or edition revisions change. See the [Key Scripture export procedure](../scripts/key-scripture.md). The staging guard compares the two published reference sets.
- Check the public snapshot diff, export timestamp, build, target and intended tag. Verify Scripture IDs against the pinned reading edition. Review subject eligibility and Trivia approval states. The v0.3.0 exception covers exactly 200 base and 240 supplemental AI questions with unchanged review statuses, plus the ten templates. The release guard verifies both sets against the accepted content. Later targets require a new release review.
- Staging and production include the Reader, Tools, language courses, playable games and their approved assets. The local and staging reviewer controls remain excluded from production. Keep alternate Worker URLs disabled and retain the indexing safeguards until separately approved.
- Refresh the reviewer roadmap, commit the approved release inputs together, and run the guarded staging and production checks for that exact candidate. Verify the signed-in staging pages using the same snapshot.
- Obtain owner approval before advancing `main`. Verify its independent Linux check, match the live production deployment to the approved commit, and record the release tag, commit and snapshot pins. Later collection edits can be released through an explicit snapshot refresh.

## One-time rehearsal

1. After local review and an approved push, verify protected staging. Confirm the rehearsal hostname, Worker name and routing are unused. If setup requires changing existing protection or traffic, pause for review.
2. With hosting approval, create only the temporary Worker with an empty response and no public routes. Protect **all traffic** to that Worker using [Cloudflare Access](https://developers.cloudflare.com/workers/configuration/cloudflare-access/) with the same restricted audience as staging. Leave staging itself unchanged. Bind only the rehearsal hostname. Verify anonymous requests to Home, a nested page and an asset reach Access before uploading site content.
3. Set `SHK_REHEARSAL_COMMIT` to the full approved react revision. Use the commands above with every `production:` script prefix replaced by `rehearsal:` and `SHK_DEPLOY_TARGET=rehearsal`. Keep the pin in place. Verify the commit, artifact, deployed Worker version and access protection. Check the signed-in site, navigation, assets, custom 404 and absence of reviewer tools. Check the public site and staging remain unchanged.
4. After review, disconnect the temporary build trigger. Remove only the temporary hostname and confirm its routing is gone. Retire the temporary Worker and remove any remaining rehearsal-only Access application and credentials. Keep protection until there is no exposed route. Check the temporary hostname, staging and public site again.

## Initial switch (historical)

GitHub Pages previously served `main/docs`. The React tree omits that folder. Keep the `legacy` branch for local reference only. Retire Pages during the separately approved switch, allowing for a temporary interruption. Do not create another legacy deployment.

1. Record the current branch tips, Pages settings, DNS records and redirects. Verify the approved revision, fresh Site Map, production checks and recovery plan. Confirm the timing and traffic changes with the owner before making the switch.
2. Prepare the production Worker without exposing starter content. Coordinate removal of the Pages DNS dependencies and publishing configuration. Avoid dangling records. Recheck the Git revisions before advancing `main`. Stop on unexpected changes.
3. Fast-forward `main` to the exact approved commit after its GitHub Actions **Linux Site Map** check passes on the development branch. Never force-push. The first push can publish immediately. Require the separate successful Linux run for that same commit on `main` before deployment.
4. Verify the bare domain serves React over HTTPS without redirecting to www before enabling the reverse redirect. Check both hosts over HTTP and HTTPS, including cached redirects, paths and query strings. Verify assets, nested routes, search, the HTTP 404 response, indexing directives and the separation of public and reviewer features.

If the switch fails, stop the rollout and restore the last verified React production version when available. On the first launch there may be no earlier version. In that case, stop the faulty publication, keep staging protected and report the interruption. Do not republish the legacy site or rewrite `main`.

For later releases, verify the Linux run for the approved development commit and confirm its tree matches the reviewed staging build. Keep the independent `main` verification and deploy only owner-approved releases.
