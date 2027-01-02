// Builds one grocery list from planned recipes: scales each recipe, adds matching
// quantities together, and sorts by aisle. Lines it can't read are kept as written.
import { scaleIngredient } from "./scale.js";

const FRACTIONS = { "¼": 0.25, "½": 0.5, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": 0.125, "⅜": 0.375, "⅝": 0.625, "⅞": 0.875, "⅙": 1 / 6 };

const UNITS = {
  cup: "cup", cups: "cup", c: "cup",
  tbsp: "tbsp", tbl: "tbsp", tablespoon: "tbsp", tablespoons: "tbsp",
  tsp: "tsp", teaspoon: "tsp", teaspoons: "tsp",
  oz: "oz", ounce: "oz", ounces: "oz",
  lb: "lb", lbs: "lb", pound: "lb", pounds: "lb",
  g: "g", gram: "g", grams: "g", kg: "kg", ml: "ml", l: "l",
  clove: "clove", cloves: "clove", can: "can", cans: "can", jar: "jar", jars: "jar",
  pinch: "pinch", package: "package", packages: "package", pkg: "package", stick: "stick", sticks: "stick",
  stalk: "stalk", stalks: "stalk", slice: "slice", slices: "slice", head: "head", heads: "head",
  bunch: "bunch", bunches: "bunch", sprig: "sprig", sprigs: "sprig",
};
const PLURAL = { cup: "cups", clove: "cloves", can: "cans", jar: "jars", package: "packages", stick: "sticks", stalk: "stalks", slice: "slices", head: "heads", bunch: "bunches", sprig: "sprigs" };

// Only words we know are countable get a plural added, so "celery" or "rice" stay as written.
const COUNTABLE = /\b(egg|yolk|onion|shallot|carrot|apple|banana|lemon|lime|orange|peach|pear|potato|tomato|pepper|avocado|cucumber|mushroom|jalapeño|tortilla|bun|roll|breast|thigh)$/i;
const plural = (name) => name.replace(COUNTABLE, (w) => (/(potato|tomato|peach)$/i.test(w) ? `${w}es` : `${w}s`));

// Prep notes at the END of a line ("garlic minced") don't change what you buy.
// Leading words stay, so "diced tomatoes" is still its own item.
const PREP = /(\s+(finely|roughly|coarsely|thinly|freshly))?\s+(minced|chopped|diced|sliced|grated|shredded|softened|melted|divided|peeled)$/i;
const SIZE = /^(small|medium|large)\s+/i;

// Every way a recipe writes salt or pepper ends up on one line for each.
const SEASONING = /^(?:(?:kosher|sea|table|fine)\s+)?(salt(?:\s*(?:and|&)\s*(?:freshly\s+)?(?:ground\s+)?(?:black\s+)?pepper)?|(?:freshly\s+)?(?:(?:ground|cracked)\s+)?(?:black\s+)?pepper)(?:[\s,(]+(?:adjust|or|to|taste|as|needed|freshly|ground)\b\)?)*$/i;
const SPOONS = { tsp: 1, tbsp: 3 };

const readSeasoning = (item) => {
  const m = item.name.match(SEASONING);
  // A counted "2 peppers" is the vegetable, so only spoon amounts or no amount count here.
  if (!m || (item.qty !== null && !["tsp", "tbsp", "pinch", ""].includes(item.unit))) return null;
  if (item.qty !== null && !item.unit && !/salt|black|ground|cracked/i.test(m[1])) return null;
  const names = [/salt/i.test(m[1]) && "salt", /pepper/i.test(m[1]) && "pepper"].filter(Boolean);
  // One amount written for both can't be split, so it is left off.
  const tsp = names.length === 1 && SPOONS[item.unit] ? item.qty * SPOONS[item.unit] : 0;
  return { names, tsp };
};

const AISLES = [
  ["Spices & Staples", /\b(salt|pepper(corns?)?$|black pepper|cinnamon|cumin|paprika|oregano|chili powder|nutmeg|vanilla|extract|baking (soda|powder)|yeast|seasoning|oil|vinegar|spray)\b/],
  ["Pantry & Dry Goods", /\b(flour|sugar|rice|pasta|noodles?|oats?|broth|stock|sauce|beans?|lentils?|honey|syrup|chocolate|chips|cocoa|walnuts?|pecans?|almonds?|peanut butter|bread ?crumbs?|cans?|canned|tomato paste|crackers?|cereal|soups?|bouillon|gravy)\b/],
  ["Meat & Seafood", /\b(beef|chicken|pork|turkey|sausage|bacon|ham|steak|roast|fish|salmon|shrimp|tuna|venison)\b/],
  ["Dairy & Eggs", /\b(milk|butter|cream|cheese|yogurt|eggs?|mozzarella|parmesan|cheddar)\b/],
  ["Produce", /\b(apples?|bananas?|berr(y|ies)|lemons?|limes?|oranges?|onions?|garlic|carrots?|potato(es)?|tomato(es)?|peppers?|lettuce|spinach|kale|broccoli|celery|cucumbers?|zucchini|squash|mushrooms?|herbs?|parsley|cilantro|basil|ginger|avocados?|corn)\b/],
  ["Bakery", /\b(bread|buns?|rolls?|tortillas?)\b/],
];

const aisleFor = (name) => (AISLES.find(([, re]) => re.test(name)) || ["Other"])[0];

// Reads "1 ½", "1½", "1/2", "2.5" from the start of a line.
const readQuantity = (line) => {
  const m = line.match(/^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?\s*[¼½¾⅓⅔⅛⅜⅝⅞⅙]?|[¼½¾⅓⅔⅛⅜⅝⅞⅙])\s*/);
  if (!m) return null;
  let total = 0;
  for (const part of m[1].match(/\d+\/\d+|\d+(?:\.\d+)?|[¼½¾⅓⅔⅛⅜⅝⅞⅙]/g)) {
    if (part in FRACTIONS) total += FRACTIONS[part];
    else if (part.includes("/")) { const [a, b] = part.split("/").map(Number); total += b ? a / b : 0; }
    else total += Number(part);
  }
  const rest = line.slice(m[0].length);
  // Ranges ("2-3") and package sizes ("1-18oz jar") stay as written.
  return /^([-–]|to\b)/.test(rest) ? null : { total, rest };
};

const formatQuantity = (n) => {
  const whole = Math.floor(n + 0.02);
  const part = n - whole;
  if (part < 0.04) return String(whole);
  const [symbol, value] = Object.entries(FRACTIONS).sort((a, b) => Math.abs(a[1] - part) - Math.abs(b[1] - part))[0];
  if (Math.abs(value - part) > 0.05) return String(Math.round(n * 100) / 100);
  return (whole ? String(whole) : "") + symbol;
};

const singular = (s) => s.replace(/(tomato|potato|peach)es\b/, "$1").replace(/ies$/, "y").replace(/([^s])s$/, "$1");

const readItem = (line) => {
  const q = readQuantity(line);
  if (!q) return { name: line, key: line.toLowerCase(), qty: null, unit: "" };
  const words = q.rest.split(/\s+/);
  const unit = UNITS[words[0]?.toLowerCase().replace(/\.$/, "")] || "";
  if (unit) words.shift();
  const name = words.join(" ").replace(/\([^)]*\)/g, "").split(",")[0].replace(/^of /, "").trim().replace(PREP, "").replace(PREP, "");
  // Size only matters for the total on counted items, so "1 small onion" adds to "onions".
  const base = unit ? name : name.replace(SIZE, "");
  return { name, base, key: singular(base.toLowerCase()), qty: q.total, unit };
};

export function buildGroceryList(entries, recipesById) {
  const items = new Map();
  const seasonings = new Map();
  for (const entry of entries) {
    const recipe = recipesById.get(entry.recipe_id);
    const batches = Number(entry.batches);
    if (!recipe || !batches) continue;
    for (const raw of recipe.ingredients || []) {
      if (!raw || raw.startsWith("—")) continue;
      const line = scaleIngredient(raw, batches).trim();
      const item = readItem(line);
      const seasoning = readSeasoning(item);
      if (seasoning) {
        for (const name of seasoning.names) seasonings.set(name, (seasonings.get(name) || 0) + seasoning.tsp);
        continue;
      }
      const id = `${item.key}|${item.unit}|${item.qty === null ? "text" : "qty"}`;
      const have = items.get(id);
      if (!have) items.set(id, { ...item, id, times: 1 });
      else {
        have.times += 1;
        if (item.qty !== null) {
          have.qty += item.qty;
          if (have.name !== item.name) have.name = have.base;
        }
      }
    }
  }
  const groups = {};
  for (const it of items.values()) {
    let text;
    if (it.qty === null) text = it.times > 1 ? `${it.name} (×${it.times})` : it.name;
    else {
      const unit = it.qty > 1 ? PLURAL[it.unit] || it.unit : it.unit;
      const name = !it.unit && it.qty > 1 ? plural(it.name) : it.name;
      text = [formatQuantity(it.qty), unit, name].filter(Boolean).join(" ");
    }
    const aisle = it.unit === "can" || it.unit === "jar" ? "Pantry & Dry Goods" : aisleFor(it.key);
    (groups[aisle] ||= []).push({ id: it.id, text });
  }
  for (const [name, tsp] of seasonings) {
    const label = name === "salt" ? "Salt" : "Pepper";
    const text = tsp ? `${label} (${formatQuantity(tsp)} tsp)` : label;
    (groups["Spices & Staples"] ||= []).push({ id: `${name}|seasoning`, text });
  }
  const order = ["Produce", "Meat & Seafood", "Dairy & Eggs", "Bakery", "Pantry & Dry Goods", "Spices & Staples", "Other"];
  return order.filter((a) => groups[a]).map((aisle) => ({ aisle, items: groups[aisle].sort((a, b) => a.id.localeCompare(b.id)) }));
}
