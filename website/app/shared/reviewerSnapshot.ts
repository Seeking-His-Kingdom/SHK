// Refresh at every step close, at phase close, on target changes or by request.
// Only reviewer-safe copy belongs here. Candidate letters are local to their parent.
export const updated = "Jan 2, 2027";

export interface Candidate {
  letter: string;
  title: string;
  outcome?: string;
  children?: Candidate[];
}

export interface Work {
  id: string;
  title: string;
  state: "Complete" | "Awaiting closure" | "In progress" | "Current" | "Planned" | "Cancelled" | "Superseded";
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
    version: "v0.3.0", state: "Complete", title: "Initial content and games", focus: "Released",
    phases: [
      { id: "P1", title: "Preparation", state: "Complete", from: "A",
        children: [
          { id: "S1", title: "Recover and consolidate game ideas", state: "Complete", from: "A" },
          { id: "S2", title: "Game review and launch planning", state: "Complete", from: "B",
            children: [
              { id: "WP1", title: "Preliminary game shortlist", state: "Complete", from: "A" },
              { id: "WP2", title: "Individual concept reviews", state: "Complete", from: "B" },
              { id: "WP3", title: "Launch selection", state: "Complete", from: "C" },
              { id: "WP4", title: "Development order", state: "Complete", from: "D" },
            ],
          },
          { id: "S3", title: "Children’s Games collection and page", state: "Complete", from: "E",
            children: [
              { id: "WP1", title: "Design principles", state: "Complete", from: "A" },
              { id: "WP2", title: "Idea generation", state: "Complete", from: "B" },
              { id: "WP3", title: "Selection and prioritization", state: "Complete", from: "C" },
              { id: "WP4", title: "Children’s Games page", state: "Complete", from: "D" },
            ],
          },
          { id: "S4", title: "Shared datasets and translations", state: "Complete", from: "C",
            children: [
              { id: "WP1", title: "Game data requirements", state: "Complete", from: "A" },
              { id: "WP2", title: "Existing data and source review", state: "Complete", from: "B" },
              { id: "WP3", title: "Translation and answer rules", state: "Complete", from: "C" },
              { id: "WP4", title: "Subjects and attributes", state: "Complete", from: "D" },
              { id: "WP5", title: "Key Scripture dataset", state: "Complete", from: "E" },
              { id: "WP6", title: "Daily Verse calendar and editorial handoff", state: "Complete", from: "K" },
              { id: "WP7", title: "Shared data readiness", state: "Complete", from: "H" },
              { id: "WP8", title: "Bible story events", state: "Complete", from: "I" },
            ],
            history: [
              { letter: "F", title: "Vocabulary and readiness review", outcome: "Split" },
              { letter: "G", title: "Supplementary vocabulary", outcome: "Deferred" },
              { letter: "J", title: "Trivia source check", outcome: "Deferred" },
              { letter: "L", title: "Scripture game suitability", outcome: "Deferred" },
            ],
          },
        ],
        history: [
          { letter: "D", title: "Individual game page template and related games", outcome: "Deferred" },
        ],
      },
      { id: "P2", title: "Website pages and reusable content families", state: "Complete", from: "B",
        children: [
          { id: "S1", title: "Set up v0.3.0 development, parallel work and protected staging", state: "Complete", from: "F",
            children: [
              { id: "WP1", title: "Temporary parallel work arrangement for SHK", state: "Complete", from: "A" },
              { id: "WP2", title: "Development branches and local environments", state: "Complete", from: "B" },
              { id: "WP3", title: "Deployment checks, reviewer roadmap and protected staging transition", state: "Complete", from: "C" },
              { id: "WP4", title: "Final integrated verification", state: "Complete", from: "D" },
            ],
          },
          { id: "S2", title: "Finalize the Launch Site Map", state: "Complete", from: "G",
            children: [
              { id: "WP1", title: "Reconcile the post-conversion maps", state: "Complete", from: "A" },
              { id: "WP2", title: "Finalize first-launch scope", state: "Complete", from: "B" },
              { id: "WP3", title: "Site Map launch classifications and canceled records", state: "Complete", from: "E" },
              { id: "WP4", title: "Clarify the Site Map hierarchy and simplify the menu", state: "Complete", from: "F" },
              { id: "WP5", title: "Adjust primary tabs and group mobile Search with Menu", state: "Complete", from: "G" },
            ],
            history: [
              { letter: "C", title: "Select the v0.3.0 scope", outcome: "Deferred" },
              { letter: "D", title: "Revise the provisional website steps", outcome: "Deferred" },
            ],
          },
          { id: "S3", title: "Select the v0.3.0 website scope", state: "Complete" },
          { id: "S4", title: "Mission & Vision", state: "Complete", from: "I",
            children: [
              { id: "WP1", title: "Page planning and Acts 2 recovery", state: "Complete" },
              { id: "WP2", title: "Vision Planning", state: "Complete" },
              { id: "WP3", title: "Mission and Vision page implementation", state: "Complete" },
            ],
          },
          { id: "S5", title: "Shared Scripture for Daily and Random Verse", state: "Cancelled", from: "Y",
            history: [
              { letter: "A", title: "Review the Scripture source and data contract", outcome: "Deferred" },
              { letter: "B", title: "Build and validate the Scripture import and lookup", outcome: "Deferred" },
              { letter: "C", title: "Connect Daily and Random Verse", outcome: "Deferred" },
            ],
          },
        ],
        history: [
          { letter: "A", title: "Home, About and policy structure", outcome: "Superseded" },
          { letter: "B", title: "Help and guided information", outcome: "Split" },
          { letter: "C", title: "Community and Resources directories", outcome: "Split" },
          { letter: "D", title: "Literature and translation page families", outcome: "Deferred" },
          { letter: "E", title: "Represent protected launch-intended interfaces", outcome: "Deferred" },
          { letter: "H", title: "About pages", outcome: "Split" },
          { letter: "J", title: "Beliefs", outcome: "First version accepted" },
          { letter: "K", title: "Team", outcome: "First version accepted" },
          { letter: "L", title: "Get Involved", outcome: "First version accepted" },
          { letter: "M", title: "Start Here", outcome: "First version accepted" },
          { letter: "N", title: "Salvation", outcome: "Deferred" },
          { letter: "O", title: "Contact & Feedback", outcome: "First version accepted" },
          { letter: "P", title: "Find a Church", outcome: "First version accepted" },
          { letter: "Q", title: "SHK Social Media", outcome: "First version accepted" },
          { letter: "R", title: "Free Bibles", outcome: "Deferred" },
          { letter: "S", title: "Daily", outcome: "Completed in Phase 3" },
          { letter: "T", title: "Random Verse", outcome: "Completed in Phase 3" },
          { letter: "U", title: "Find", outcome: "Starter index accepted" },
          { letter: "V", title: "Grow", outcome: "Starter index accepted" },
          { letter: "W", title: "Build", outcome: "Starter index accepted" },
          { letter: "X", title: "Christian Basics", outcome: "Deferred" },
        ],
      },
      { id: "P3", title: "Shared Scripture and starter game datasets", state: "Complete", from: "C",
        children: [
          { id: "S1", title: "Website data storage and publishing", state: "Complete", from: "F",
            children: [
              { id: "WP1", title: "Drive folder organization and storage locations", state: "Superseded", from: "A" },
              { id: "WP2", title: "Review and reorganize existing Website files", state: "Complete", from: "F" },
              { id: "WP3", title: "Editable sources and approvals", state: "Complete", from: "B" },
              { id: "WP4", title: "Git and delivery storage", state: "Complete", from: "C" },
              { id: "WP5", title: "Publishing and validation", state: "Complete", from: "D" },
              { id: "WP6", title: "Apply and document the approved layout", state: "Complete", from: "E" },
            ],
          },
          { id: "S2", title: "Establish shared Scripture and data access", state: "Complete", from: "A",
            children: [
              { id: "WP1", title: "Historical research and decision recovery", state: "Complete", from: "A" },
              { id: "WP2", title: "Translation inventory and selection", state: "Complete", from: "I" },
              { id: "WP3", title: "Licensing and provenance", state: "Complete", from: "J" },
              { id: "WP4", title: "Supporting Bible data inventory and decisions", state: "Complete", from: "B" },
              { id: "WP5", title: "Curated dataset inventory and decisions", state: "Complete", from: "C" },
              { id: "WP6", title: "Scripture formatting and structure", state: "Complete", from: "K" },
              { id: "WP7", title: "Data delivery and shared access architecture", state: "Complete", from: "D" },
              { id: "WP8", title: "Scripture import and validation", state: "Complete", from: "E" },
              { id: "WP9", title: "Shared data lookup implementation", state: "Complete", from: "F" },
              { id: "WP10", title: "Daily and Random Verse integration", state: "Complete", from: "G" },
              { id: "WP11", title: "Testing and protected staging", state: "Complete", from: "H" },
            ],
          },
          { id: "S3", title: "Prepare and stage the Primary Bible editions", state: "Complete", from: "G",
            children: [
              { id: "WP1", title: "WEB Updated conversion and validation", state: "Complete", from: "A" },
              { id: "WP2", title: "ASV conversion and validation", state: "Complete", from: "B" },
              { id: "WP3", title: "BSB conversion and validation", state: "Complete", from: "D" },
              { id: "WP4", title: "WLC conversion and validation", state: "Complete", from: "E" },
              { id: "WP5", title: "Greek Textus Receptus conversion and validation", state: "Complete", from: "F" },
              { id: "WP6", title: "Greek Septuagint conversion and validation", state: "Complete", from: "G" },
              { id: "WP7", title: "LXX2012 English Septuagint conversion and validation", state: "Complete", from: "H" },
              { id: "WP8", title: "Shared edition index and protected staging", state: "Complete", from: "C" },
              { id: "WP9", title: "Scripture Sources and Attributions", state: "Complete", from: "I" },
            ],
          },
          { id: "S4", title: "Children’s Bible reading and story data", state: "Complete", from: "H",
            children: [
              { id: "WP1", title: "BBE source and Primary scope", state: "Complete", from: "A" },
              { id: "WP2", title: "BBE conversion and validation", state: "Complete", from: "B" },
              { id: "WP3", title: "BBE integration and protected staging", state: "Complete", from: "C" },
              { id: "WP4", title: "Children’s Bible story-source review", state: "Complete", from: "D" },
              { id: "WP5", title: "Children’s Bible story pilot data", state: "Complete", from: "E" },
            ],
          },
          { id: "S5", title: "Supporting Bible data", state: "Complete", from: "I",
            children: [
              { id: "WP1", title: "Shared book catalog and aliases", state: "Complete", from: "A" },
              { id: "WP2", title: "Human-readable Scripture references", state: "Complete", from: "B" },
              { id: "WP3", title: "Embedded Scripture cross-references", state: "Complete", from: "C" },
              { id: "WP4", title: "Public-domain Greek Strong’s dictionary", state: "Complete", from: "D" },
              { id: "WP5", title: "KJV Greek Strong’s word links", state: "Complete", from: "E" },
              { id: "WP6", title: "Hebrew Strong’s dictionary and attribution", state: "Complete", from: "F" },
              { id: "WP7", title: "KJV Hebrew Strong’s word links", state: "Complete", from: "G" },
              { id: "WP8", title: "KJV Hebrew Strong’s concordance", state: "Complete", from: "H" },
              { id: "WP9", title: "Hebrew Strong’s part-of-speech labels", state: "Complete", from: "I" },
              { id: "WP10", title: "Greek Strong’s study data and tagging", state: "Complete", from: "J" },
              { id: "WP11", title: "Septuagint book aliases and reader data review", state: "Complete", from: "K" },
              { id: "WP12", title: "Investigate cross-edition verse maps", state: "Complete", from: "L" },
              { id: "WP13", title: "Build and validate cross-edition verse map candidates", state: "Complete", from: "M" },
              { id: "WP14", title: "Finish the English and Textus Receptus verse map", state: "Complete", from: "N" },
              { id: "WP15", title: "Resolve the 27 Hebrew verse map exceptions", state: "Complete", from: "O" },
              { id: "WP16", title: "Review Greek Brenton and English LXX2012 verse mappings", state: "Complete", from: "P" },
              { id: "WP17", title: "Prepare the Parallel Gospels index", state: "Complete", from: "Q" },
            ],
          },
          { id: "S6", title: "Curated collections and website snapshots", state: "Complete", from: "E",
            children: [
              { id: "WP1", title: "Refresh the four private collection snapshots", state: "Complete" },
            ],
          },
        ],
        history: [
          { letter: "B", title: "Convert the Tools experiences", outcome: "Random Verse complete. Remaining tools deferred." },
          { letter: "C", title: "Convert Biblical Languages at the agreed depth", outcome: "Deferred" },
          { letter: "D", title: "Convert the Daily experience", outcome: "Initial Daily page complete. Follow-ups deferred." },
          { letter: "E", title: "Plan the starter game datasets" },
        ],
      },
      {
      id: "P4", from: "E", title: "Games development", state: "Complete",
      children: [
        { id: "S1", from: "A", title: "Initial gameplay review", state: "Complete" },
        step(2, "B", "Disciples and Pharisees · Shared game page", [
          wp(1, "A", "Game workspace and layout"), wp(2, "B", "Shared game page"),
          wp(3, "C", "Setup and private deal"), wp(4, "D", "Host-led round"),
          wp(5, "E", "Peter and John playtest roles"),
        ]),
        step(3, "C", "Book Order Quiz", [
          wp(1, "A", "Build the Line and Unscramble"), wp(2, "B", "Six additional modes"),
        ]),
        step(4, "E", "Twenty Questions", [wp(1, "A", "Shared-phone playtest")]),
        step(5, "F", "Hangman", [wp(1, "A", "Playable preview")]),
        step(6, "G", "Passphrase", [wp(1, "A", "Playable preview")]),
        step(7, "H", "Verse Unscramble", [wp(1, "A", "Playable preview")]),
        step(8, "I", "Trivia", [wp(1, "A", "Local playtest with templates and optional AI drafts")]),
        step(9, "K", "Scriptle", [wp(1, "A", "Daily and Unlimited playtest with six clues")]),
        step(10, "L", "Ark Pairs and the children’s game template", [wp(1, "A", "Animal Cards and Meadow playtest")]),
        step(11, "M", "Fill the Nets", [wp(1, "A", "Match and Count playtest")]),
        step(12, "N", "Creation Homes", [wp(1, "A", "Tap and drag playtest")]),
        step(13, "O", "A Window of Light", [wp(1, "A", "Free coloring playtest")]),
        step(14, "P", "Rainbow of Promise", [wp(1, "A", "Color and arrange playtest")]),
        step(15, "Q", "Most Mentioned", [
          wp(1, "A", "KJV personal name counts"), wp(2, "B", "Most Mentioned local playtest"),
        ]),
        step(16, "R", "Joyful Noise", [wp(1, "A", "Instrument pattern playtest")]),
        step(17, "S", "Shared children’s game sounds", [wp(1, "A", "Action, retry, round and finish sounds")]),
        step(18, "T", "Shared adult game timer sounds", [wp(1, "A", "Countdown warnings, ticking and time-up tone")]),
        step(19, "U", "Whose Satchel?", [wp(1, "A", "Illustrated clues and Scripture explanations")]),
        step(20, "V", "Story Shuffle", [wp(1, "A", "Illustrated sequence playtest")]),
        step(22, "X", "Letters on the Move", [wp(1, "A", "Illustrated letter delivery")]),
        step(23, "Y", "Mend the Net", [wp(1, "A", "Shape patch playtest")]),
        step(24, "Z", "Games on protected staging", [wp(1, "A", "Integrate the 19 accepted game previews")]),
        step(25, "AA", "Mobile game layout and full-screen play", [
          wp(1, "A", "Pilot Passphrase and Mend the Net"), wp(2, "B", "Roll out full-screen play across the remaining games"),
          wp(3, "C", "Protected staging and phone review"),
        ]),
        step(26, "AB", "Responsive full-screen layouts for six children’s games", [
          wp(1, "A", "Adapt two reading games and four illustrated scenes"), wp(2, "B", "Protected staging and phone review"),
        ]),
        step(27, "AC", "Page navigation and game cards", [
          wp(1, "A", "Shared back arrow for Games and other pages"),
          wp(2, "B", "Illustrated cards for regular games"),
        ]),
        step(28, "AD", "Shared Scripture for regular games", [
          wp(1, "A", "Verse Unscramble and the Key Scripture snapshot"),
          wp(2, "B", "Nine editions, grouped translation controls and progressive hints"),
          wp(3, "C", "Read Trivia citations after answering"),
          wp(4, "D", "Shared See Scripture utility"),
          wp(5, "E", "Keep Key Scripture passages complete across editions"),
          wp(6, "F", "Book Order Quiz and the shared 66-book catalog"),
          wp(7, "G", "Shared subjects and post-game Scripture reading"),
          wp(8, "H", "Verse Unscramble answer reveal and touch placement"),
          wp(9, "I", "Combined regular games and phone review"),
        ]),
        step(29, "AE", "Shared Scripture for children’s games", [
          wp(1, "A", "Open Bible in Basic English passages from five parent notes"),
          wp(2, "B", "Open a passage in the Bible Reader and return to the game"),
          wp(3, "C", "Picture readings in A Window of Light"),
          wp(4, "D", "Delivery readings in Letters on the Move"),
          wp(5, "E", "Clue and hint readings in Whose Satchel?"),
          wp(6, "F", "Scene readings in completed Story Shuffle stories"),
        ]),
        step(30, "AF", "Game hubs and Bible story order", [
          wp(1, "A", "Shared Games headings and children’s browsing order", ["Random opening rounds and replay rotation in Story Shuffle and Whose Satchel?"]),
        ]),
        step(31, "AG", "Free play and guided play for children", [
          wp(1, "A", "Color by Number and Play the Instruments"),
        ]),
        step(32, "AH", "Dress Up", [
          wp(1, "A", "Two characters and a mix-and-match wardrobe"),
        ]),
        step(33, "AI", "Pieces of Light", [
          wp(1, "A", "Fit stained glass into three Bible pictures"),
        ]),
        step(34, "AJ", "Joyful Noise Free Play examples", [
          wp(1, "A", "Play along with three optional examples"),
        ]),
        step(35, "AK", "Whose Satchel? clue review", [
          wp(1, "A", "Noah’s ark, dove and rainbow"),
          wp(2, "B", "Jonah’s ship, shade plant and great fish"),
          wp(3, "C", "Keep three illustrated clues and remove the extra hint"),
          wp(4, "D", "Peter’s rock and rooster"),
          wp(5, "E", "David’s crown, harp and sling"),
          wp(6, "F", "Esther’s clues in story order"),
          wp(7, "G", "Moses’s basket, burning bush and stone tablets"),
        ]),
        step(36, "AL", "Shared animal expansion", [
          wp(1, "A", "More animals for Ark Pairs and Creation Homes"),
          wp(2, "B", "A prehistoric trio"),
        ]),
        step(37, "AM", "Memory Match", [
          wp(1, "A", "Solo and two-player picture matching"),
          wp(2, "B", "Alternate turns after every attempt"),
        ]),
        step(38, "AO", "Guess the Animal", [
          wp(1, "A", "Pick the Picture and Pick the Name"),
        ]),
        step(39, "AN", "The Creation Book", [
          wp(1, "A", "Seven illustrated days and an animal gallery"),
          wp(2, "B", "Build the picture by tapping the story in order"),
        ]),
        step(40, "AP", "Children’s shelf and Ark Pairs", [
          wp(1, "A", "Windows of Light, shelf order and Meadow"),
          wp(2, "B", "Dress Up crown and festival dress fit"),
        ]),
        step(41, "AQ", "Bible in Color", [
          wp(1, "A", "Creation in Free Color and Color by Number"),
          wp(2, "B", "Story collections"),
          wp(3, "C", "The Breath of Life"),
          wp(4, "D", "The Garden of Eden"),
          wp(5, "E", "Naming the Animals"),
          wp(6, "F", "The First Meeting"),
          wp(7, "G", "The Temptation"),
          wp(8, "H", "Open Eyes"),
          wp(9, "I", "Hiding Among the Trees"),
          wp(10, "J", "The Curse"),
          wp(11, "K", "East of Eden"),
          wp(12, "L", "Complete the Garden of Eden collection"),
          wp(13, "M", "The Farmer"),
          wp(14, "N", "The Shepherd"),
          wp(15, "O", "Refine the illustration of The Farmer"),
          wp(16, "P", "Picture and template downloads"),
          wp(17, "Q", "Complete Cain and Abel and refresh the galleries"),
        ]),
        step(42, "AR", "Bible in Color picture previews", [
          wp(1, "A", "Creation cover and zoomable picture previews"),
        ]),
        step(43, "AS", "Bible in Color · Noah and the Flood", []),
        step(44, "AT", "Games performance and coloring tools", [
          wp(1, "A", "Review game loading and responsiveness"),
          wp(2, "B", "Improve loading and reuse illustrated covers"),
          wp(3, "C", "Review shared coloring architecture"),
          wp(4, "D", "Share artwork and export three picture versions"),
        ]),
        {
          id: "S45", from: "AU", title: "Game data and illustration expansion", state: "Complete",
          children: [
            wp(1, "A", "Shared subjects for Twenty Questions, Passphrase and Hangman"),
            wp(2, "B", "Scriptle roster and rotation"),
            wp(3, "F", "Scriptle name clue and tile order"),
            wp(4, "C", "Trivia question pool"),
            wp(5, "G", "Daily Trivia and related games"),
            wp(6, "H", "Game hub artwork"),
            wp(7, "I", "Bible in Color gallery progress"),
            wp(8, "D", "Whose Satchel? clues and illustrations"),
            wp(9, "J", "Story Shuffle stories and illustrations"),
            wp(10, "E", "Memory Match artwork"),
            wp(11, "K", "New window shapes"),
            wp(12, "L", "Ten pictures for both Light games"),
            wp(13, "M", "Bible in Color navigation and layout"),
            wp(14, "N", "Game controls and Site Map order"),
            wp(15, "O", "Prepare Games for the combined review"),
          ],
        },
      ],
      history: [
        idea("D", "Verse Telephone", "Deferred"),
        idea("J", "Biblical Languages", "Deferred until vocabulary is available"),
        idea("W", "Verse Detective", "Deferred pending passage and answer review"),
      ],
      },
      {
        id: "P5", title: "Bible Reader conversion", state: "Complete", from: "D",
        children: [
          {
            id: "S1", title: "Confirm the Reader design and retained behavior", state: "Complete", from: "A",
            children: [wp(1, "A", "Reader design and interaction review")],
          },
          {
            id: "S2", title: "Implement and validate the Reader", state: "Complete", from: "B",
            children: [
              wp(1, "A", "Reader components and reading navigation", ["Local Reader approved"]),
              wp(2, "B", "Reader integration and user review", ["Protected staging approved on phone"]),
            ],
          },
          {
            id: "S3", title: "Red-letter reading", state: "Complete", from: "C",
            children: [
              wp(1, "A", "Highlight native speech in the Reader", ["KJV and WEB approved on protected staging", "Reader refinements approved on phone"]),
              wp(2, "B", "Prepare a speech chapter index", ["KJV and WEB chapter index deployed with the Reader"]),
              wp(3, "C", "Build and review Words of Jesus", ["Reading settings and filter approved on phone"]),
            ],
            history: [
              idea("B", "Prepare a speech chapter index", "Promoted to WP2"),
              idea("C", "Build and review Words of Jesus", "Promoted to WP3"),
            ],
          },
          {
            id: "S4", title: "Parallel Gospels mode", state: "Complete", from: "D",
            children: [
              wp(1, "A", "Review the tool entry points and Gospel comparison layout", ["Desktop and phone layout approved", "Local Tools and Bible links verified"]),
              wp(2, "B", "Connect the verified episode index and attribution", ["406 ranges verified in six editions", "Protected staging approved on phone"]),
              wp(3, "C", "Build and verify Parallel Gospels in the Reader", ["Protected staging approved on phone", "KJV and WEB red-letter highlighting shares the Reader preference"]),
              wp(4, "D", "Finish v0.3 Tools discovery", [
                "Tools entries and Red Letter Bible contrast approved",
                "Random Verse translation and passage controls, automatic draw, and one-tap reset deployed to protected staging",
              ]),
            ],
            history: [
              idea("B", "Connect the verified episode index and attribution", "Promoted to WP2"),
              idea("C", "Build and verify Parallel Gospels in the Reader", "Promoted to WP3"),
              idea("D", "Add Tools entries for both reading views", "Promoted to WP4"),
            ],
          },
          {
            id: "S5", from: "E", title: "Investigate an interlinear Bible mode", state: "Complete",
            revisions: [
              "Interlinear and KJV–Greek TR Split View are approved for v0.3 and deployed together to protected staging",
            ],
            children: [
              wp(1, "A", "Verify and reconcile the KJV and TR alignment data", [
                "Verified 124,299 word links against the pinned Reader editions using CrossWire’s 2016 archive",
                "Recorded the reuse notice and saved the verified local dataset",
              ]),
              wp(2, "B", "Build the single-verse Interlinear dialog", [
                "Accepted the KJV–Greek TR popup, match highlighting, and theme colors",
                "Saved the approved popup in the local Website checkout",
              ]),
              wp(3, "C", "Build the KJV and TR Split View", [
                "Approved aligned verse rows with a narrower left gutter and gold dividers on narrow screens",
                "Saved the approved Split View in the local Website checkout",
              ]),
            ],
          },
          {
            id: "S6", from: "F", title: "Open selected verses in external study sites", state: "Complete",
            revisions: ["Approved for v0.3 and deployed to protected staging"],
            children: [
              wp(1, undefined, "Add and verify the Reader’s external study links", [
                "Open selected verses in Bible Gateway, Blue Letter Bible, or YouVersion",
                "Verified verse ranges and edition fallbacks and saved the approved links locally",
              ]),
            ],
          },
          step(7, "G", "Testament Connections", [
            wp(1, undefined, "Confirm the design and initial data scope"),
            wp(2, undefined, "Build the standalone tool and Reader links", [
              "Explore 408 WEB cross-Testament connections from Tools or Immersive Bible",
              "Book and range views, paired passage previews, and press-and-hold arrows approved on protected staging",
              "Tools restored to both primary navigation bars",
            ]),
          ]),
          step(8, "H", "Resume Bible reading", [
            wp(1, undefined, "Remember and restore the last Reader chapter", ["Verified across tabs in the same browser and approved locally"]),
          ]),
          step(9, "I", "Share Bible passages, pages, tools and games", [
            wp(1, undefined, "Build and review passage sharing in the Reader", ["Approved locally"]),
            wp(2, undefined, "Share pages, tool views and games", [
              "Page, game and verse selection sharing approved locally",
            ]),
          ]),
          step(10, "J", "SHK’s Favorite Verses", [
            wp(1, undefined, "Build and review SHK’s Favorite Verses", [
              "Approved the Favorites tool and Immersive Bible filter locally",
              "Verified the shared verse layout and selection controls in Favorite Verses and Red Letter Bible",
            ]),
          ]),
          {
            id: "S11", title: "Search Scripture by word or phrase", state: "Complete", from: "K",
            children: [
              wp(1, undefined, "Build and validate the KJV search data and matcher", [
                "Approved the KJV corpus and exact word and phrase matches in Bible order locally",
              ]),
              wp(2, undefined, "Build and review Scripture search in Immersive Bible", [
                "Verified reference search, highlighted KJV matches, exact verse links, and return to results",
                "Approved the compact Search popup with both modes and independently scrolling results on protected staging",
              ]),
            ],
          },
          {
            id: "S12", title: "Word Study from a verse", state: "Complete", from: "L",
            children: [
              wp(1, undefined, "Build and review KJV Word Study in Immersive Bible", [
                "Word Study and the shared popup close controls reviewed on protected staging",
                "Selected-word contrast approved on a phone on protected staging",
              ]),
            ],
          },
        ],
        history: [
          idea("D", "Parallel Gospels mode", "Promoted to Step 4"),
          idea("E", "Investigate an interlinear Bible mode", "Promoted to Step 5"),
          idea("F", "Open selected verses in external study sites", "Promoted to Step 6"),
          idea("G", "Interactive Scripture cross-references", "Promoted to Step 7"),
          idea("H", "Resume Bible reading", "Promoted to Step 8"),
          idea("I", "Share passages, tools and games", "Promoted to Step 9"),
          idea("J", "Browse Key Scripture", "Promoted to Step 10 as SHK’s Favorite Verses"),
          idea("K", "Search Scripture by word or phrase", "Promoted to Step 11"),
          idea("L", "Word Study from a verse", "Promoted to Step 12"),
        ],
      },
      {
        id: "P6", title: "Biblical Languages and Strong’s Concordance", state: "Complete", from: "F",
        children: [
          step(1, "A", "Review the Greek and Hebrew Strong’s datasets", []),
          step(2, "B", "Build the first Strong’s reference catalog", [
            wp(1, "A", "Greek and Hebrew indexes and shared word entry"),
          ]),
          step(3, "D", "Build Strong’s Concordance Search", [
            wp(1, "A", "Define the first SCS features and data requirements"),
            wp(2, "B", "Rebuild and validate the SCS data"),
            wp(3, "C", "Build the first Strong’s Concordance Search tool"),
          ], [idea("C", "Build the first Strong’s Concordance Search tool", "Promoted to WP3")]),
          {
            id: "S4", from: "E", title: "Biblical Language Learning", state: "Complete",
            children: [
              wp(1, "B", "Build and validate the complete Greek vocabulary course data", ["Course and alphabet guide approved locally"]),
              wp(2, "C", "Build the Greek Strong’s Vocabulary learning experience", ["First course accepted for v0.3"]),
              wp(3, "D", "Build the Hebrew vocabulary course and learning interface", [
                "Torah-first course accepted for v0.3",
                "Language icons and the direct Bible shortcut published to protected staging",
              ]),
            ],
            history: [
              idea("A", "Define the first Greek and Hebrew learning experience", "Planning complete"),
              idea("B", "Build and validate the complete Greek vocabulary course data", "Promoted to WP1"),
              idea("C", "Build the Greek Strong’s Vocabulary learning experience", "Promoted to WP2"),
              idea("D", "Build the Hebrew vocabulary course and learning interface", "Promoted to WP3"),
            ],
          },
          {
            id: "S5", title: "Vocabulary practice and review redesign", state: "Complete", from: "F",
            children: [
              wp(1, "A", "Build shared vocabulary progress and daily review", [
                "Greek and Hebrew study pools, daily review, and saved progress accepted on protected staging",
              ]),
              wp(2, "B", "Build the vocabulary tank and session interface", [
                "Vocabulary home, daily review, and varied study questions approved on protected staging after phone review",
              ]),
            ],
            history: [
              idea("A", "Build shared vocabulary progress and daily review", "Promoted to WP1"),
              idea("B", "Build the vocabulary tank and session interface", "Promoted to WP2"),
            ],
          },
        ],
        history: [
          idea("D", "Plan and rebuild the Strong’s Concordance Search dataset", "Promoted to Step 3"),
          idea("E", "Biblical Language Learning", "Promoted to Step 4"),
          idea("F", "Vocabulary practice and review redesign", "Promoted to Step 5"),
        ],
      },
    ],
    history: [],
  },
  {
    version: "v0.3.1", state: "Complete", title: "Website maintenance and Daily update",
    focus: "Released",
    phases: [
      { id: "P1", from: "A", title: "Website fixes and reader review", state: "Complete",
        children: [
          "Change translations after looking up references",
          "Select verses in results and passage windows",
          "Compare more translations in Split View",
          "Finish, share and advance in Bible in Color",
          "Simplify the full-screen coloring toolbar",
          "Show more Scriptle name suggestions",
          "Check website performance and data use",
          "Open devotional readings directly in the reader",
          "Protect vocabulary progress when storage fails",
          "Reduce repeated Scripture downloads",
          "Verify the reader files in the build",
          "Number colors for each picture",
          "Restore pinch zoom in Bible in Color",
          "Improve full-screen layouts in both Light games",
          "Choose characters for two-player Memory Match",
          "Prepare the release checks",
          "Add Bible Reference Distribution, Timeline Links and Word Search",
        ].map((title, i): Work => ({ id: "S" + (i + 1), title, state: "Complete" })),
      },
      { id: "P2", from: "B", title: "Daily system update", state: "Complete",
        children: [
          "Daily Psalm", "Daily Devotional in Immersive Bible", "Reader modes and tools",
          "Next Steps and Daily layout", "Browse earlier readings", "Daily Verse and Key Scripture updates",
          "Compact Psalm and Proverb readings", "Daily translation picker",
          "Use the selected translation in the reader", "Read in another app", "Play Scriptle on Daily",
        ].map((title, i): Work => ({ id: "S" + (i + 1), title, state: "Complete" })),
      },
      { id: "P3", from: "C", title: "Staging and release review", state: "Complete",
        children: [{ id: "S1", title: "Protected staging and phone review", state: "Complete" }],
      },
    ],
    history: [],
  },
  {
    version: "v0.3.2", state: "Active", title: "Website maintenance",
    focus: "Daily readings, vocabulary and games on protected staging",
    phases: [
      { id: "P1", title: "Daily and website maintenance", state: "In progress",
        children: [
          "Open daily passages without leaving Daily", "Read the Daily Verse in context and share the day",
          "Keep Greek and Hebrew reviews accurate overnight", "Show progress for each word",
          "Use the standard gold for actions", "Offer optional answer sounds",
          "Show vocabulary round results", "Show Scripture coverage first", "Switch Scripture scope",
          "Read Daily Devotional one passage at a time", "Update the Daily and Tools home cards",
          "Keep one protected staging site across releases",
        ].map((title, i): Work => ({ id: "S" + (i + 1), title, state: i === 9 ? "Complete" : "Awaiting closure" })),
      },
      { id: "P2", title: "Biblical Language Learning", state: "Complete",
        children: [
          "Verify vocabulary sources and preserve saved progress", "Design reusable vocabulary records",
          "Verify the Greek dictionary and prepare a 21-word pilot", "Simplify meanings for the first 1,000 Greek entries",
        ].map((title, i): Work => ({ id: "S" + (i + 1), title, state: "Complete" })),
      },
      { id: "P3", title: "Group Games", state: "In progress",
        children: [
          "Twenty Questions and Who Am I?", "Play Who Am I? on a shared phone", "Passphrase",
          "Bible Charades", "Bible Drawing", "Imposter", "Optional timed turns", "Bible Drawing sketch timer",
          "Review the combined games and Restore the Verse",
        ].map((title, i): Work => ({ id: "S" + (i + 1), title, state: i === 8 ? "Current" : "Complete" })),
      },
    ],
    history: [],
  },
  {
    version: "v0.4.0", state: "Active", title: "Accounts, identity and persistence",
    focus: "Accounts and Games development",
    phases: [
      { id: "P1", title: "Database and backend foundations", state: "Awaiting closure" },
      { id: "P2", title: "Authentication and account security", state: "In progress" },
      { id: "P3", title: "Games development", state: "In progress" },
    ],
    history: [],
  },
];

export const future: FutureTarget[] = [
  { letter: "B", title: "Testimony, prayer and moderation", description: "Participation and safety features coordinated with accounts." },
  { letter: "C", title: "First public launch", description: "The React site is live. No date has been set for the v1.0.0 launch.", milestone: true },
];
