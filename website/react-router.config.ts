import process from "node:process";
import type { Config } from "@react-router/dev/config";

export default {
  ssr: true,
  prerender: ["staging", "production"].includes(process.env.SHK_DEPLOY_TARGET ?? "") ?
    ({getStaticPaths})=>[...new Set([...getStaticPaths(),"/games/bible-in-color"])] : true,
  routeDiscovery: { mode: "initial" },
} satisfies Config;
