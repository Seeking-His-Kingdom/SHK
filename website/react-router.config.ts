import process from "node:process";
import type { Config } from "@react-router/dev/config";

export default {
  ssr: true,
  prerender: process.env.SHK_DEPLOY_TARGET==="staging" ?
    ({getStaticPaths})=>[...new Set([...getStaticPaths(),"/games/bible-in-color"])] : true,
  routeDiscovery: { mode: "initial" },
} satisfies Config;
