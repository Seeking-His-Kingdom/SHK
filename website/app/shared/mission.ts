export const missionStatement =
  "Seeking His Kingdom exists to support each other in finding, growing in, and actively building the Kingdom of God.";

export const missionObjectives = [
  {
    id: "find",
    label: "Find",
    description: "Provide guidance and direction when the Kingdom feels far.",
  },
  {
    id: "grow",
    label: "Grow",
    description: "Create resources to deepen your relationship with Jesus.",
  },
  {
    id: "build",
    label: "Build",
    description: "Show opportunities to serve the LORD and the body of Christ.",
  },
] as const;

export const missionPaths = {
  find: [
    { id: "explore", heading: "Explore the Christian faith", destinations: ["start-here", "beliefs"] },
    { id: "connect", heading: "Connect in person", destinations: ["find-church"] },
  ],
  grow: [
    { id: "read", heading: "Read Scripture", destinations: ["daily", "bible"] },
    { id: "study", heading: "Study and practice", destinations: ["tools", "biblical-languages", "games"] },
  ],
  build: [
    { id: "connect", heading: "Connect with others", destinations: ["find-church", "shk-social"] },
    { id: "contribute", heading: "Help shape SHK", destinations: ["involvement", "contact-feedback"] },
  ],
} as const;
