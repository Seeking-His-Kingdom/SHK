import { index, route, type RouteConfig } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("find", "routes/find.tsx"),
  route("grow", "routes/grow.tsx"),
  route("build", "routes/build.tsx"),
  route("daily", "routes/daily.tsx"),
  route("bible", "routes/bible.tsx"),
  route("tools", "routes/tools.tsx"),
  route("games", "routes/games.tsx"),
  route("literature", "routes/literature.tsx"),
  route("testimony-wall", "routes/testimony-wall.tsx"),
  route("about", "routes/about.tsx"),
  route("about/mission", "routes/mission.tsx"),
  route("about/beliefs", "routes/beliefs.tsx"),
  route("about/team", "routes/team.tsx"),
  route("about/legal", "routes/legal.tsx"),
  route("help/start-here", "routes/start-here.tsx"),
  route("about/involvement", "routes/involvement.tsx"),
] satisfies RouteConfig;
