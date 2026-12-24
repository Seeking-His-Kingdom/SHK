// Refresh at every step close, at phase close, on target changes or by request.
// Only reviewer-safe copy belongs here. Candidate letters are local to their parent.
export const updated = "Dec 24, 2026";

export interface Candidate {
  letter: string;
  title: string;
  outcome?: string;
  children?: Candidate[];
}

export interface Work {
  id: string;
  title: string;
  state: "Complete" | "Awaiting closure" | "In progress" | "Current" | "Planned" | "Cancelled";
  from?: string;
  children?: Work[];
  history?: Candidate[];
  revisions?: string[];
}

export interface Target {
  version: string;
  state: "Active" | "Complete";
  title: string;
  focus: string;
  phases: Work[];
  history: Candidate[];
  note?: string;
}

export interface FutureTarget {
  letter: string;
  title: string;
  description: string;
  milestone?: boolean;
  phases?: Candidate[];
}

function idea(letter: string, title: string, outcome?: string): Candidate {
  return { letter, title, outcome };
}

function proposed(letter: string, title: string, ...children: (Candidate | string)[]): Candidate {
  return { letter, title, children: children.map((item, i) =>
    typeof item === "string" ? idea(String.fromCharCode(65 + i), item) : item) };
}

function wp(id: number, from: string | undefined, title: string, revisions?: string[], state: Work["state"] = "Complete"): Work {
  return { id: "WP" + id, from, title, state, revisions };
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
  id: "P3", from: "B", title: "Navigation, search and page patterns", state: "Complete",
  children: [{
    id: "S1", from: "A", title: "Reusable layouts and shared behavior", state: "Complete",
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
  }, {
    id: "S2", from: "B", title: "Navigation, links and search", state: "Complete",
    children: [
      wp(1, "C", "Destination consistency and availability"),
      wp(2, "D", "Legacy link compatibility", undefined, "Cancelled"),
      wp(3, "E", "Quick Access, Help and Feedback"),
      wp(4, "G", "Search indexing and destination matching"),
      wp(5, "H", "Search interface and interaction"),
      wp(6, "I", "Account placeholder and header navigation"),
      wp(7, "J", "Desktop navigation rail and layout"),
    ],
    history: [
      idea("A", "Destination availability and compatibility", "Split into C and D"),
      idea("B", "Floating cross and parent navigation", "Split into E and F"),
      idea("F", "Contextual navigation and history", "Cancelled"),
    ],
  }, {
    id: "S3", from: "D", title: "React transition and release", state: "Complete",
    children: [
      wp(1, "A", "Legacy snapshot and rollback notes"),
      wp(2, "F", "React release readiness"),
      wp(3, "G", "Missing-page performance"),
      wp(4, "I", "Static 404 delivery and performance retest"),
      wp(5, "H", "Responsive review"),
      wp(6, "C", "Production configuration and access"),
      wp(7, "D", "Site transition preparation"),
      wp(8, "J", "Public React transition and verification"),
      wp(9, "E", "Release acceptance and handover"),
    ],
    history: [idea("B", "React release readiness", "Split into F, G and H")],
  }],
  history: [idea("C", "Site navigation search", "Merged → S2")],
};

export const targets: Target[] = [
  {
    version: "v0.2.0", state: "Complete", title: "React conversion", focus: "React is live",
    phases: [design, foundation, navigation],
    history: [
      idea("C", "Website pages and reusable content", "Moved to v0.3.0 · B"),
      idea("D", "Tools, languages, Daily and Games", "Moved to v0.3.0"),
      idea("E", "Bible Reader", "Moved to v0.3.0 · D"),
      idea("F", "Integration, acceptance and transition", "Deferred · transition covered in P3 · S3"),
      idea("H", "Playable games and launch selection", "Deferred to v0.3.0"),
    ],
  },
  {
    version: "v0.3.0", state: "Active", title: "Initial content and games", focus: "Candidate C planning · Shared Scripture and starter game datasets",
    phases: [{
      id: "P1", from: "A", title: "Preparation", state: "In progress",
      children: [
        { id: "S1", from: "A", title: "Idea recovery and consolidation", state: "Complete" },
        step(2, "B", "Game review and launch planning", [
          wp(1, "A", "Preliminary game shortlist"), wp(2, "B", "Individual concept reviews"),
          wp(3, "C", "Launch selection"), wp(4, "D", "Development order"),
        ]),
        step(3, "E", "Children’s Games collection and page", [
          wp(1, "A", "Design principles"), wp(2, "B", "Idea generation"),
          wp(3, "C", "Selection and prioritization"), wp(4, "D", "Children’s Games page"),
        ]),
        {
          id: "S4", from: "C", title: "Shared datasets and translations", state: "In progress",
          children: [
            wp(1, "A", "Game data requirements"), wp(2, "B", "Existing data and source review"),
            wp(3, "C", "Translation and answer rules"), wp(4, "D", "Subjects and attributes"),
            wp(5, "E", "Key Scripture dataset"),
            wp(6, "K", "Daily Verse calendar and editorial handoff"),
          ],
          history: [
            idea("F", "Vocabulary and readiness review", "Split into G and H"),
            idea("G", "Supplementary vocabulary"), idea("H", "Shared data readiness"),
            idea("I", "Bible story events"), idea("J", "Trivia source check"),
            idea("L", "Scripture game suitability", "Deferred to individual game development"),
          ],
        },
      ],
      history: [idea("D", "Individual game page template and related games")],
    }, {
      id: "P2", from: "B", title: "Website pages and reusable content", state: "Complete",
      children: [
        step(1, "F", "Development setup and protected staging", [
          wp(1, "A", "Parallel website and Games work"),
          wp(2, "B", "Development branches and local environments"),
          wp(3, "C", "Deployment checks, reviewer roadmap and protected staging"),
          wp(4, "D", "Final integrated verification"),
        ]),
        step(2, "G", "Finalize the Launch Site Map", [
          wp(1, "A", "Reconcile the post-conversion maps"),
          wp(2, "B", "Finalize first-launch scope"),
          wp(3, "E", "Site Map launch classifications and canceled records"),
          wp(4, "F", "Clarify the Site Map hierarchy and simplify the menu"),
          wp(5, "G", "Adjust primary tabs and group mobile Search with Menu"),
        ], [
          idea("C", "Select the v0.3.0 scope", "Moved to Step 3"),
          idea("D", "Revise the provisional website steps", "Moved to Step 3"),
        ]),
        { id: "S3", title: "Select the v0.3.0 website scope", state: "Complete" },
        { id: "S4", from: "I", title: "Mission & Vision", state: "Complete", children: [
          { id: "WP1", title: "Page planning and Acts 2 recovery", state: "Complete" },
          { id: "WP2", title: "Vision Planning", state: "Complete" },
          { id: "WP3", title: "Mission and Vision page implementation", state: "Complete" },
        ] },
        { id: "S5", from: "Y", title: "Shared Scripture for Daily and Random Verse", state: "Cancelled" },
      ],
      history: [
        idea("A", "Home, About and policies", "See individual page candidates"),
        idea("B", "Help and guidance", "Split into M–O"),
        idea("C", "Community and Resources directories", "Split into P–R"),
        idea("D", "Literature and translations", "Deferred beyond v0.3.0"),
        idea("E", "Protected page structures", "Deferred beyond v0.3.0"),
        idea("H", "About pages", "Split into I–L"),
        idea("J", "Beliefs", "First version complete"),
        idea("K", "Team", "First version complete"),
        idea("L", "Get Involved", "First version complete"),
        idea("M", "Start Here", "First version complete"),
        idea("N", "Salvation", "Deferred beyond v0.3.0"),
        idea("O", "Contact & Feedback", "First version complete"),
        idea("P", "Find a Church", "First version complete"),
        idea("Q", "SHK Social Media", "First version complete"),
        idea("R", "Free Bibles", "Optional · deferred"),
        idea("S", "Daily", "Local preview · continues under Phase Candidate C"),
        idea("T", "Random Verse", "Local preview · continues under Phase Candidate C"),
        idea("U", "Find", "Starter index complete"),
        idea("V", "Grow", "Starter index complete"),
        idea("W", "Build", "Starter index complete"),
        idea("X", "Christian Basics", "Deferred beyond v0.3.0"),
      ],
    }],
    history: [
      proposed("C", "Shared Scripture and starter game datasets",
        proposed("A", "Establish shared Scripture and data access", "Sources, editions and identifiers", "Import, lookup and data validation"),
        idea("B", "Tools", "Random Verse as a first consumer"),
        idea("C", "Biblical Languages", "Deferred to later planning"),
        idea("D", "Daily", "Daily Verse and Daily Proverb as first consumers"),
        idea("E", "Plan the starter game datasets")),
      proposed("D", "Bible Reader",
        proposed("A", "Design and behavior", "Reader design and interaction review"),
        proposed("B", "Implementation and testing", "Reader components and navigation", "Reader integration and user review")),
    ],
  },
];

export const future: FutureTarget[] = [
  { letter: "A", title: "Accounts, identity, staff and persistence", description: "Shared accounts and saved progress." },
  { letter: "B", title: "Testimony, prayer and moderation", description: "Participation and safety features coordinated with accounts." },
  { letter: "C", title: "First public launch", description: "The React site is live. No date has been set for the v1.0.0 launch.", milestone: true },
];
