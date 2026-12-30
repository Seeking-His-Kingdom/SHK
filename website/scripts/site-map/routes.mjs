import { stat } from "node:fs/promises";
import { fileURLToPath, URL } from "node:url";
import routeConfig from "../../app/routes.ts";
import { normalizePath } from "./model.mjs";

const appDirectory = new URL("../../app/", import.meta.url);

export async function actualRoutes() {
  const routes = new Set();
  async function visit(entries, parent = "/") {
    let indexSeen = false;
    for (const entry of entries) {
      if (typeof entry.file !== "string" || !/^[a-zA-Z0-9_][a-zA-Z0-9_/-]*\.tsx?$/u.test(entry.file) ||
          !(await stat(fileURLToPath(new URL(entry.file, appDirectory))).catch(() => null))?.isFile()) {
        throw new Error("React Router route file is missing or outside the supported app paths");
      }
      // One protected game family is listed through previews, never per drawing.
      if (parent === "/" && entry.path === "games/bible-in-color/*" &&
          entry.file === "routes/bible-in-color.tsx" && !entry.children && !entry.index) continue;
      if (entry.index) {
        if (indexSeen || entry.path !== undefined || entry.children?.length) {
          throw new Error("Invalid or duplicate React Router index route");
        }
        indexSeen = true;
        routes.add(parent);
        continue;
      }
      const path = entry.path === undefined ? parent : normalizePath(
        entry.path.startsWith("/") ? entry.path : (parent === "/" ? "" : parent) + "/" + entry.path,
      );
      if (entry.path?.startsWith("/") && parent !== "/" && !path.startsWith(parent + "/")) {
        throw new Error("An absolute nested route does not descend from its parent");
      }
      if (entry.path !== undefined) {
        if (routes.has(path)) throw new Error("Duplicate React Router path");
        routes.add(path);
      }
      if (entry.children) await visit(entry.children, path);
    }
  }
  await visit(routeConfig);
  return routes;
}
