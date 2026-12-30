export interface Pane {
  name: string;
  path: string;
  // The preview color doubles as the key for numbered play.
  label: [number, number];
  sample: number;
  neighbors?: string[];
  quick?: boolean;
}

type Inlay = { path: string; fill?: string; stroke?: string; width?: number; opacity?: number };
export type Panel = {
  detail: `light-${number}`;
  panel: { after: string | null; caption: string; lookFor: string; inlays: Inlay[] };
};

export type OriginalDetail = "star" | "sheep" | "boat";
export type Picture = {
  name: string;
  reference: string;
  panes: Pane[];
} & (Panel | { detail: OriginalDetail; panel?: never });

function pane(name: string, sample: number, x: number, y: number, path: string): Pane {
  return { name, sample, label: [x, y], path };
}

// The foreground overlaps the sky and hills. Each visible piece of glass has
// its own path and doubles as the touch target, including the lead around it.
export const pictures: Picture[] = [
  {
    name: "Bethlehem",
    reference: "Matthew 2:1–2, 9–10",
    detail: "star",
    panes: [
      pane("Upper left sky", 4, 125, 45, "M180 128 0 60V-5H180Z"),
      pane("Upper right sky", 3, 235, 45, "M180 128V-5H360V60Z"),
      pane("Left ray", 5, 53, 118, "M180 128 0 60V162Z"),
      pane("Right ray", 5, 307, 118, "M180 128 360 60V162Z"),
      pane("Left sky", 3, 95, 188, "M180 128 0 162V300H180Z"),
      pane("Right sky", 4, 269, 187, "M180 128 360 162V300H180Z"),
      pane("Star", 0, 180, 122, "M180 19 200 88 242 65 221 104 292 122 221 141 241 184 199 160 180 234 161 160 119 184 139 141 68 122 139 104 118 65 160 88Z"),
      pane("Left house", 1, 84, 310, "M0 278H119V402H0Z"),
      pane("Left roof", 2, 53, 263, "M-5 284 53 226 126 284Z"),
      pane("Right house", 9, 274, 309, "M228 274H362V402H228Z"),
      pane("Right roof", 2, 301, 251, "M234 282Q245 219 303 219Q358 219 365 282Z"),
      pane("Tall house", 9, 128, 322, "M107 265H253V401H107Z"),
      pane("Round roof", 5, 180, 237, "M99 266Q103 220 149 209L180 197 211 209Q257 220 261 266Z"),
      pane("Door", 8, 180, 352, "M144 401V333A36 36 0 0 1 216 333V401Z"),
    ],
  },
  {
    name: "Calm Sea",
    reference: "Mark 4:35–41",
    detail: "boat",
    panes: [
      pane("Upper sky", 5, 198, 50, "M-2 247V-2H362V247Z"),
      pane("Left sky", 4, 40, 147, "M-2 72Q134 86 182 214V291H-2Z"),
      pane("Right sky", 4, 321, 143, "M362 78Q240 126 164 227L362 291Z"),
      pane("Sun", 0, 254, 102, "M296 102a42 42 0 1 1-84 0 42 42 0 1 1 84 0"),
      pane("Left shore", 6, 29, 216, "M-2 176Q47 173 177 249V303H-2Z"),
      pane("Right shore", 6, 331, 206, "M362 169Q312 157 176 249V303H362Z"),
      pane("Large sail", 9, 123, 161, "M171 62Q60 106 42 228Q114 207 171 228Z"),
      pane("Small sail", 9, 217, 182, "M183 103Q265 148 310 224Q241 206 183 227Z"),
      pane("Boat", 8, 179, 286, "M36 247Q167 268 324 247Q305 311 237 332H118Q64 319 36 247Z"),
      pane("Rolling wave", 4, 124, 321, "M-2 263Q41 276 102 302T245 302Q300 273 362 263V402H-2Z"),
      pane("Near wave", 5, 201, 374, "M-2 339Q69 315 170 352T362 337V402H-2Z"),
    ],
  },
  {
    name: "Lost Sheep",
    reference: "Luke 15:4–6",
    detail: "sheep",
    panes: [
      pane("Morning sky", 5, 214, 52, "M-3 240V-5H363V240Z"),
      pane("Left sky", 4, 54, 119, "M-2 85Q106 101 179 193L0 257Z"),
      pane("Right sky", 4, 300, 114, "M363 51Q270 93 216 205L363 244Z"),
      pane("Sun", 0, 159, 92, "M202 92a43 43 0 1 1-86 0 43 43 0 1 1 86 0"),
      pane("Far hill", 6, 37, 168, "M-3 159Q105 120 241 217L-3 322Z"),
      pane("High hill", 6, 321, 176, "M363 141Q243 122 71 263L362 314Z"),
      pane("Meadow", 6, 323, 264, "M-3 241Q113 269 211 234Q300 204 363 216V402H-3Z"),
      pane("Left bank", 6, 87, 339, "M-3 321Q68 301 250 402H-3Z"),
      pane("Right bank", 6, 316, 375, "M363 299Q265 302 159 402H363Z"),
      pane("Fleece", 9, 271, 246, "M94 238C54 210 81 164 118 164Q126 128 172 145Q209 119 240 154C289 136 313 184 292 209Q333 240 296 268Q300 312 254 310Q237 348 192 323Q145 354 128 312Q87 324 81 283Q59 264 94 238Z"),
      pane("Face and ears", 8, 72, 211, "M107 221Q83 242 53 228Q38 215 45 183Q81 169 110 190Q154 166 198 192Q217 173 254 186Q264 213 246 231Q221 245 200 224C211 323 86 322 107 221Z"),
      pane("Fluffy curls", 9, 151, 176, "M94 198Q74 175 106 162Q115 135 143 146Q173 121 190 151Q223 149 220 175Q241 208 202 211Q180 227 159 207Q138 230 116 211Q102 215 94 198Z"),
    ],
  },
];

export function glassCatalog(extra?: (Picture & Panel)[]): Picture[] {
  if (!extra) return pictures;
  return [
    ...extra.filter(p => p.panel.after === null),
    ...pictures.flatMap(p => [p, ...extra.filter(next => next.panel.after === p.detail)]),
  ];
}
