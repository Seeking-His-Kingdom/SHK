import { createRequestHandler } from "react-router";

const handleRequest = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);

export default {
  fetch(request: Request) {
    // The production asset router has already checked all prerendered pages
    // and files. Avoid rendering the whole site for a missing resource.
    // Keep React Router's data protocol and the build-time navigation intact.
    if (
      import.meta.env.PROD &&
      (request.method === "GET" || request.method === "HEAD") &&
      request.headers.get("X-React-Router-Prerender") !== "yes" &&
      request.headers.get("Sec-Fetch-Mode") !== "navigate"
    ) {
      const path = new URL(request.url).pathname;
      if (!path.endsWith(".data") && path !== "/__manifest") {
        return new Response(null, {
          status: 404,
          headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" },
        });
      }
    }
    return handleRequest(request);
  },
};
