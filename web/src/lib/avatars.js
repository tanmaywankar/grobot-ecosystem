function makeGrobotAvatar({ bg, screen, eye, accent, expression = "happy" }) {
  const eyesMarkup =
    expression === "happy"
      ? `<path d="M28 46 Q34 38 40 46" stroke="${eye}" stroke-width="4.5" stroke-linecap="round" fill="none"/>
         <path d="M56 46 Q62 38 68 46" stroke="${eye}" stroke-width="4.5" stroke-linecap="round" fill="none"/>`
      : expression === "sleepy"
      ? `<line x1="27" y1="45" x2="41" y2="45" stroke="${eye}" stroke-width="4.5" stroke-linecap="round"/>
         <line x1="55" y1="45" x2="69" y2="45" stroke="${eye}" stroke-width="4.5" stroke-linecap="round"/>`
      : expression === "wink"
      ? `<rect x="29" y="39" width="10" height="12" rx="5" fill="${eye}"/>
         <path d="M55 46 Q62 39 69 46" stroke="${eye}" stroke-width="4.5" stroke-linecap="round" fill="none"/>`
      : expression === "curious"
      ? `<circle cx="34" cy="45" r="5.5" fill="${eye}"/>
         <circle cx="62" cy="43" r="6.5" fill="${eye}"/>`
      : `<rect x="29" y="39" width="10" height="12" rx="5" fill="${eye}"/>
         <rect x="57" y="39" width="10" height="12" rx="5" fill="${eye}"/>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
    <rect width="96" height="96" fill="${bg}"/>
    <path d="M48 16 V25" stroke="${accent}" stroke-width="4" stroke-linecap="round"/>
    <circle cx="48" cy="14" r="4.5" fill="${accent}"/>
    <rect x="16" y="25" width="64" height="46" rx="16" fill="${screen}" stroke="${accent}" stroke-width="3.5"/>
    ${eyesMarkup}
    <path d="M38 78 H58" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const GROBOT_AVATARS = [
  {
    id: "mint-happy",
    label: "Happy Mint",
    src: makeGrobotAvatar({
      bg: "#1F211F",
      screen: "#111311",
      eye: "#99FFD5",
      accent: "#99FFD5",
      expression: "happy",
    }),
  },
  {
    id: "sage-alert",
    label: "Alert Sage",
    src: makeGrobotAvatar({
      bg: "#212A24",
      screen: "#111512",
      eye: "#B9F6CA",
      accent: "#69F0AE",
      expression: "alert",
    }),
  },
  {
    id: "cyan-wink",
    label: "Wink Cyan",
    src: makeGrobotAvatar({
      bg: "#1B2528",
      screen: "#101618",
      eye: "#80DEEA",
      accent: "#4DD0E1",
      expression: "wink",
    }),
  },
  {
    id: "peach-curious",
    label: "Curious Peach",
    src: makeGrobotAvatar({
      bg: "#2A211F",
      screen: "#151110",
      eye: "#FFCCBC",
      accent: "#FFAB91",
      expression: "curious",
    }),
  },
  {
    id: "lavender-sleepy",
    label: "Sleepy Lavender",
    src: makeGrobotAvatar({
      bg: "#23202A",
      screen: "#131118",
      eye: "#D1C4E9",
      accent: "#B39DDB",
      expression: "sleepy",
    }),
  },
  {
    id: "gold-happy",
    label: "Sunny Gold",
    src: makeGrobotAvatar({
      bg: "#29261D",
      screen: "#15130E",
      eye: "#FFE082",
      accent: "#FFD54F",
      expression: "happy",
    }),
  },
];

export const DEFAULT_AVATAR = GROBOT_AVATARS[0].src;

/**
 * Ensures we always render an in-app Grobot avatar rather than an external
 * Google/GitHub profile photo. Uses a deterministic fallback per user seed
 * for legacy accounts whose DB image is empty or an external URL.
 */
export function resolveGrobotAvatar(image, seed = "") {
  if (typeof image === "string" && image.startsWith("data:image/svg+xml")) {
    return image;
  }
  if (!seed) return DEFAULT_AVATAR;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return GROBOT_AVATARS[hash % GROBOT_AVATARS.length].src;
}
