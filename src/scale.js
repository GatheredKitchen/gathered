// Scales the quantity at the start of an ingredient line.
const UNI = { "¼":1/4, "½":1/2, "¾":3/4, "⅓":1/3, "⅔":2/3, "⅛":1/8, "⅜":3/8, "⅝":5/8, "⅞":7/8, "⅙":1/6 };
const U = "[¼½¾⅓⅔⅛⅜⅝⅞⅙]";
const Q = `(?:\\d+\\s*${U}|\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|${U}|\\d*\\.\\d+|\\d+)`;
const LEAD = new RegExp(`^(\\s*)(${Q})(?:(\\s*(?:-|–|to)\\s*)(${Q}))?`);
const PACKAGE_SIZE = /^\s*-?\s*(oz|ounce|lb|pound|g\b|gram|ml|inch)/i;

function toNumber(q) {
  const uni = q.match(new RegExp(`^(\\d*)\\s*(${U})$`));
  if (uni) return Number(uni[1] || 0) + UNI[uni[2]];
  return q.trim().split(/\s+/).reduce((sum, part) => {
    const [n, d] = part.split("/");
    return sum + (d ? Number(n) / Number(d) : Number(n));
  }, 0);
}

function format(value) {
  const whole = Math.floor(value + 0.001);
  const rest = value - whole;
  if (rest < 0.02) return String(whole);
  const hit = Object.entries(UNI).find(([, v]) => Math.abs(rest - v) < 0.02);
  if (hit) return whole ? `${whole}${hit[0]}` : hit[0];
  return String(Math.round(value * 100) / 100);
}

export function scaleIngredient(ingredient, multiplier) {
  if (multiplier === 1 || !ingredient) return ingredient;
  return ingredient.replace(LEAD, (match, space, first, sep, second, offset, full) => {
    const scaled = space + format(toNumber(first) * multiplier);
    if (!second) return scaled;
    // "1-18oz jar" is one 18oz jar, not a range
    const isPackage = sep.trim() !== "to" && PACKAGE_SIZE.test(full.slice(match.length));
    return scaled + sep + (isPackage ? second : format(toNumber(second) * multiplier));
  });
}
