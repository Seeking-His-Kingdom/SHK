// Review at step closure, every phase close and every target change.
// Only reviewer-safe copy belongs here. Candidate letters are local to their parent.
export const updated = "Dec 20, 2026";

export interface Candidate {
  letter: string;
  title: string;
  outcome?: string;
  steps?: Candidate[];
}

export interface Work {
  id: string;
  title: string;
  state: "Complete" | "Awaiting closure" | "In progress" | "Current" | "Planned";
  from?: string;
  children?: Work[];
  history?: Candidate[];
  revisions?: string[];
}

interface Target {
  version: string;
  title: string;
  focus: string;
  phases: Work[];
  history: Candidate[];
  note?: string;
}

function idea(letter: string, title: string, outcome?: string): Candidate {
  return { letter, title, outcome };
}

function proposed(letter: string, title: string, ...steps: string[]): Candidate {
  return { letter, title, steps: steps.map((name, i) => idea(String.fromCharCode(65 + i), name)) };
}

function wp(id: number, from: string | undefined, title: string, revisions?: string[]): Work {
  return { id: "WP" + id, from, title, state: "Complete", revisions };
}

function step(id: number, from: string, title: string, children: Work[], history?: Candidate[]): Work {
  return { id: "S" + id, title, from, state: "Complete", children, history };
}

const design: Work = {
  id: "P1", from: "G", title: "Website design", state: "Complete",
  children: [
    step(1, "A", "Visual identity and theme", [
      wp(1, "A", "Design direction"), wp(2, "B", "Branding, logo and wordmark"),
      wp(3, "C", "Color palette"), wp(4, "D", "Theme preferences"),
      wp(5, "E", "Typography and readability"), wp(6, "F", "Icons and imagery"),
      wp(7, "G", "Spacing, borders and shapes"), wp(8, "H", "Visual design review"),
    ]),
    step(2, "B", "Interface and interaction", [
      wp(1, "A", "Navigation and sitewide controls"), wp(2, "B", "Responsive design"),
      wp(3, "C", "Accessibility"), wp(4, "D", "Shared interactions"),
    ]),
    step(3, "C", "Layouts, templates and components", [
      wp(1, "A", "Shared layout"), wp(2, "B", "Page templates"), wp(3, "C", "Shared components"),
    ]),
  ],
};

const foundation: Work = {
  id: "P2", from: "A", title: "React foundation", state: "Complete",
  children: [
    step(1, "A", "Conversion setup", [
      wp(1, "A", "Repository and deployment checks"), wp(2, "B", "Source separation and publication rules"),
    ]),
    step(2, "B", "React setup", [
      wp(1, "A", "Architecture decision"), wp(2, "D", "Architecture assessment"),
      wp(3, "C", "Domain migration"), wp(4, "E", "Application organization"),
      wp(5, "B", "React application"), wp(6, "G", "Local development environment"),
      wp(7, "H", "Branch cleanup"), wp(8, "J", "Build and static routing"),
      wp(9, "K", "Dynamic runtime"), wp(10, "L", "Publication boundary"), wp(11, "F", "Protected staging"),
    ], [idea("I", "Build and architecture verification", "Split into J, K and L")]),
    step(3, "C", "Shared visual styles", [
      wp(1, "C", "Color palette"), wp(2, "D", "Typography"), wp(3, "E", "Theme behavior"),
      wp(4, "F", "Branding assets"), wp(5, "G", "Spacing and surfaces"),
    ], [idea("A", "Shared shell and Home", "Split into C–G"), idea("B", "Nested page and tool frame", "Deferred to page patterns")]),
    step(4, "D", "Site frame and navigation", [
      wp(1, "A", "Page structure"), wp(2, "B", "Header and desktop navigation"),
      wp(3, "C", "Mobile header and navigation"), wp(4, "F", "Site Map generation"),
      wp(5, "D", "Desktop Site Map rail"), wp(6, "G", "Mobile Site Map menu"), wp(7, "E", "Shared footer"),
    ]),
    step(5, "E", "Home page", [
      wp(1, "A", "Placeholder destinations"), wp(2, "C", "Path background"),
      wp(3, undefined, "Mobile viewport and scroll stability"), wp(4, "D", "Content panels"),
      wp(5, "E", "Vision paths"),
    ], [idea("B", "Home page", "Split into C and D")]),
    step(6, "F", "Development review tools", [
      wp(1, "A", "Viewport helper"), wp(2, "B", "Development notes"), wp(3, "C", "Reviewer roadmap"),
    ]),
  ],
};

const navigation: Work = {
  id: "P3", from: "B", title: "Navigation, search and page patterns", state: "In progress",
  children: [{
    id: "S1", from: "A", title: "Reusable layouts and shared behavior", state: "Awaiting closure",
    children: [
      wp(1, "A", "Responsive content area"), wp(2, "C", "Content page template"),
      wp(3, "G", "Hub template and About"), wp(4, "H", "Tools and Games hubs"),
      wp(5, "I", "Bible and Literature hubs"), wp(6, "J", "Help, Community and Resources hubs"),
      wp(7, "K", "Crown loader and feedback states"), wp(8, "L", "Golden Path 404"),
      wp(9, "F", "Directory page and integration checks"),
      wp(10, "M", "Header visual refinement", [
        "Initial header refinement", "Desktop tabs and selection styling", "Compact thorn wordmark",
      ]),
      wp(11, "N", "Footer visual refinement"), wp(12, "O", "Mobile bottom navigation"),
      wp(13, undefined, "Desktop Site Map rail"), wp(14, undefined, "Dev Tools theme switcher"),
      wp(15, undefined, "Gold palette consistency"), wp(16, undefined, "Light mode gold palette"),
    ],
    history: [
      idea("B", "Reusable page and state patterns", "Split into C–F"),
      idea("D", "Hub page template", "Split into G–J"),
      idea("E", "Page feedback states", "Split into K and L"),
    ],
  }],
  history: [idea("B", "Destination links and contextual navigation"), idea("C", "Site navigation search")],
};

export const targets: Target[] = [
  {
    version: "v0.2.0", title: "React conversion", focus: "P3 · S1 awaiting closure",
    phases: [design, foundation, navigation],
    history: [
      proposed("C", "Website pages and reusable content", "Home, About and policies", "Help and guidance",
        "Community and Resources directories", "Literature and translations", "Protected page structures"),
      proposed("D", "Tools, languages, Daily and Games", "Scripture and data access", "Tools", "Biblical languages", "Daily", "Games hub and categories"),
      proposed("E", "Bible Reader", "Design and behavior", "Implementation and testing"),
      proposed("F", "Integration, acceptance and transition", "Coverage and integration checks", "Map and acceptance review", "Transition and closeout"),
      idea("H", "Playable games and launch selection", "Deferred to v0.3.0"),
    ],
  },
  {
    version: "v0.3.0", title: "Games", focus: "P1 · S2 · WP1 preliminary game shortlist",
    phases: [{
      id: "P1", from: "A", title: "Preparation", state: "In progress",
      children: [
        { id: "S1", from: "A", title: "Idea recovery and consolidation", state: "Complete" },
        { id: "S2", from: "B", title: "Game review and launch planning", state: "In progress", children: [
          { id: "WP1", from: "A", title: "Preliminary game shortlist", state: "Current" },
          { id: "WP2", from: "B", title: "Individual concept reviews", state: "Planned" },
          { id: "WP3", from: "C", title: "Launch selection", state: "Planned" },
          { id: "WP4", from: "D", title: "Development order", state: "Planned" },
        ] },
      ],
      history: [idea("C", "Additional preparation if needed")],
    }],
    history: [],
    note: "Later phases will cover one selected game each.",
  },
];

export const future = [
  { letter: "A", title: "Accounts, identity, staff and persistence", description: "Shared accounts and saved progress." },
  { letter: "B", title: "Testimony, prayer and moderation", description: "Participation and safety features coordinated with accounts." },
  { letter: "C", title: "First public launch", description: "Launch when the site is ready. No date has been set.", milestone: true },
];
