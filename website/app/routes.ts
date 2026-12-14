import { index, route, type RouteConfig } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("daily", "routes/daily.tsx"),
  route("bible", "routes/bible.tsx"),
  route("tools", "routes/tools.tsx"),
  route("games", "routes/games.tsx"),
  route("literature", "routes/literature.tsx"),
  route("testimony-wall", "routes/testimony-wall.tsx"),
  route("about", "routes/about.tsx"),
] satisfies RouteConfig;
