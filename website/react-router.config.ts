import process from "node:process";
import type { Config } from "@react-router/dev/config";
import { gamePaths } from "./app/games/previews.ts";

export default {
  ssr: true,
  prerender: ["staging", "production"].includes(process.env.SHK_DEPLOY_TARGET ?? "") ?
    ({getStaticPaths})=>[...new Set([...getStaticPaths(), ...gamePaths()])] : true,
  routeDiscovery: { mode: "initial" },
} satisfies Config;
