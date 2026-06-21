// Resolve fusion sprite URLs from head/body ids.
//
// Infinite Fusion sprites are named "<head>.<body>.png" (variants add a letter,
// e.g. "6.150a.png"). Unfused mons are just "<id>.png". Community repos host
// these by id; the exact host shifts over time, so the base URLs are
// configurable and the client falls through the list on a load error.

// Same CDN infinitefusiondex.com uses. "custom" = community art (and base mons),
// "generated" = autogen fusion fallback. Filenames are "<head>.<body>.png".
const DEFAULT_BASES = [
  "https://ifd-spaces.sfo2.cdn.digitaloceanspaces.com/custom",
  "https://ifd-spaces.sfo2.cdn.digitaloceanspaces.com/generated",
];

export function spriteBases(): string[] {
  const raw = process.env.SPRITE_BASE_URLS;
  if (!raw) return DEFAULT_BASES;
  return raw
    .split(",")
    .map((s) => s.trim().replace(/\/$/, ""))
    .filter(Boolean);
}

export type SpriteIds = {
  isFused: boolean;
  headId: number;
  bodyId: number | null;
  variant: string | null;
};

/** Filename portion, e.g. "102.127.png", "6.150a.png", or "25.png". */
export function spriteFileName(m: SpriteIds): string {
  const variant = m.variant ?? "";
  if (m.isFused && m.bodyId != null) {
    return `${m.headId}.${m.bodyId}${variant}.png`;
  }
  return `${m.headId}${variant}.png`;
}

/** Ordered candidate URLs to try for a sprite. */
export function spriteCandidates(m: SpriteIds): string[] {
  const file = spriteFileName(m);
  return spriteBases().map((base) => `${base}/${file}`);
}

/** Deep link to the infinitefusiondex.com page for this fusion. */
export function dexUrl(m: SpriteIds): string {
  if (m.isFused && m.bodyId != null) {
    return `https://infinitefusiondex.com/details/${m.headId}.${m.bodyId}`;
  }
  return `https://infinitefusiondex.com/details/${m.headId}`;
}
