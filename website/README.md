# SHK website development

Use Node 24.22.0 or newer within the 24.x line and npm 11.x. WP5 used Node 24.22.3 and npm 11.19.1. From the repository root:

```sh
cd website
npm ci
npm run dev
```

The development server prints a loopback URL. Stop it with Ctrl+C. Run these checks from `website/`:

```sh
npm run typecheck
npm run lint
npm run build
npm run preview
```

The preview command serves the existing build through the local Cloudflare Vite runtime. Visit the loopback URL it prints. Under `.cloudflare/output/v1/workers/default/`, `assets/` contains the eight prerendered HTML documents and browser assets, `bundle/` contains the Worker artifact, and `worker.config.json` records the runtime configuration. These generated outputs are ignored by Git. The Worker configuration uses static assets ahead of the Worker, with SSR available and no SPA fallback. The prerendered client output provides a starting point for separate static-host portability verification.

The root link leads to Home. The primary navigation lists Daily, Bible, Tools, Games, Literature, Testimony and About. Testimony leads to `/testimony-wall`. Paths are initial implementation conventions. Daily includes a temporary toggle for checking hydration. These routes are placeholders and carry a robots noindex directive.

## Toolchain selection

Direct dependency versions are pinned in `package.json`, with transitive versions and integrity hashes in `package-lock.json`. React Router and its development package share version 8.5.4 and require Node 22.22+ and React 19.2.7+. The Cloudflare plugin and React Router both accept Vite 8. Vite 8 requires Node 20.19+ on Node 20 or Node 22.12+, and the Cloudflare configuration package supports Node 24.22.0+ on the 24.x line. The verified Node 24 runtime meets all of these requirements. TypeScript 6.0.3 fits the published React Router and typescript-eslint peer ranges.

- [Cloudflare React Router Framework integration](https://developers.cloudflare.com/workers/framework-guides/web-apps/react-router/)
- [Cloudflare Vite plugin v2 configuration](https://developers.cloudflare.com/workers/vite-plugin/v2-beta/)
- [Cloudflare Vite static assets](https://developers.cloudflare.com/workers/vite-plugin/reference/static-assets/)
- [React Router prerendering](https://reactrouter.com/how-to/pre-rendering)
- [Vite Node requirements](https://vite.dev/guide/)
- [npm React Router development package](https://www.npmjs.com/package/@react-router/dev/v/8.5.4)
