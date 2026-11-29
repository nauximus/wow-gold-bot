// Pure WoW currency math. Everything is stored internally as integer copper.
// 1 gold = 100 silver = 10,000 copper.

export const COPPER_PER_SILVER = 100;
export const COPPER_PER_GOLD = 10_000;
export const AH_CUT = 0.05; // Auction House takes 5% of the sale price

const UNIT = { g: COPPER_PER_GOLD, s: COPPER_PER_SILVER, c: 1 };

/**
 * Parse a money string like "12g 50s 3c", "1.5g", "250s", "12,500g" or "1k" into copper.
 * A bare number with no unit is treated as gold. Suffixes k / m mean thousand / million gold.
 */
export function parseMoney(input) {
  const text = String(input).toLowerCase().replace(/,/g, '').replace(/\s+/g, '');
  if (!text) throw new Error('Empty amount.');

  const negative = text.startsWith('-');
  const body = negative ? text.slice(1) : text;

  // Shorthand: 1.5k, 2m (gold)
  const short = body.match(/^(\d+(?:\.\d+)?)([km])$/);
  if (short) {
    const mult = short[2] === 'k' ? 1_000 : 1_000_000;
    return sign(Math.round(Number(short[1]) * mult * COPPER_PER_GOLD), negative);
  }

  // Bare number => gold
  if (/^\d+(?:\.\d+)?$/.test(body)) {
    return sign(Math.round(Number(body) * COPPER_PER_GOLD), negative);
  }

  // Unit parts: 12g50s3c (spaces already removed)
  const re = /(\d+(?:\.\d+)?)([gsc])/g;
  let total = 0;
  let consumed = 0;
  let m;
  while ((m = re.exec(body)) !== null) {
    total += Number(m[1]) * UNIT[m[2]];
    consumed += m[0].length;
  }
  if (consumed === 0 || consumed !== body.length) {
    throw new Error(`Could not read amount "${input}". Try something like 12g 50s 3c.`);
  }
  return sign(Math.round(total), negative);
}

function sign(v, negative) {
  return negative ? -v : v;
}

/** Format copper as "1,234g 56s 78c" (zero parts are dropped). */
export function formatMoney(copper) {
  const neg = copper < 0;
  let c = Math.abs(Math.round(copper));
  const g = Math.floor(c / COPPER_PER_GOLD);
  c -= g * COPPER_PER_GOLD;
  const s = Math.floor(c / COPPER_PER_SILVER);
  c -= s * COPPER_PER_SILVER;

  const parts = [];
  if (g) parts.push(`${g.toLocaleString('en-US')}g`);
  if (s) parts.push(`${s}s`);
  if (c || parts.length === 0) parts.push(`${c}c`);
  return (neg ? '-' : '') + parts.join(' ');
}

/**
 * Evaluate an expression of money amounts and plain multipliers/divisors.
 * Examples: "12g 50s + 3g 75s", "150s * 20", "1000g / 4", "5k - 250g".
 * Rules: + and - take money amounts; * and / take plain numbers (x is accepted for *).
 */
export function evaluate(expr) {
  const tokens = tokenize(expr);
  if (tokens.length === 0) throw new Error('Nothing to calculate.');

  // First pass: apply * and / to the money term on their left.
  const terms = []; // { op: '+'|'-', value }
  let pendingOp = '+';
  let i = 0;
  while (i < tokens.length) {
    const t = tokens[i];
    if (t.type !== 'amount') throw new Error(`Expected an amount, got "${t.text}".`);
    let value = parseMoney(t.text);
    i++;
    while (i < tokens.length && (tokens[i].text === '*' || tokens[i].text === '/')) {
      const op = tokens[i].text;
      const next = tokens[i + 1];
      if (!next || next.type !== 'amount' || !/^\d+(?:\.\d+)?$/.test(next.text)) {
        throw new Error(`"${op}" needs a plain number after it (e.g. * 20).`);
      }
      const n = Number(next.text);
      if (op === '/' && n === 0) throw new Error('Cannot divide by zero.');
      value = op === '*' ? value * n : value / n;
      i += 2;
    }
    terms.push({ op: pendingOp, value });
    if (i < tokens.length) {
      const op = tokens[i].text;
      if (op !== '+' && op !== '-') throw new Error(`Unexpected "${op}".`);
      pendingOp = op;
      i++;
      if (i >= tokens.length) throw new Error(`Expression ends with "${op}".`);
    }
  }
  return Math.round(terms.reduce((sum, t) => (t.op === '+' ? sum + t.value : sum - t.value), 0));
}

function tokenize(expr) {
  const out = [];
  // Split around operators, keeping them. "x" between spaces/digits counts as *.
  const normalized = String(expr).toLowerCase().replace(/(\d|\s)x(\s|\d)/g, '$1*$2');
  const parts = normalized.split(/([+\-*/])/);
  for (const raw of parts) {
    const p = raw.trim();
    if (!p) continue;
    if ('+-*/'.includes(p)) out.push({ type: 'op', text: p });
    else out.push({ type: 'amount', text: p });
  }
  // A leading "-" makes the first amount negative.
  if (out[0]?.text === '-' && out[1]?.type === 'amount') {
    out.splice(0, 2, { type: 'amount', text: '-' + out[1].text });
  }
  return out;
}

/** Split an amount between n players. Returns each share and the leftover copper. */
export function split(copper, n) {
  if (!Number.isInteger(n) || n < 1) throw new Error('Player count must be a whole number of 1 or more.');
  const share = Math.floor(copper / n);
  return { share, remainder: copper - share * n };
}

/** Auction House: what you receive after the 5% cut, for qty items at unit price. */
export function auction(unitPrice, qty = 1) {
  const gross = unitPrice * qty;
  const cut = Math.round(gross * AH_CUT);
  return { gross, cut, net: gross - cut };
}

/** Profit for a craft/flip: sell (after AH cut) minus cost. */
export function profit(cost, sellPrice, qty = 1) {
  const { net } = auction(sellPrice, qty);
  const totalCost = cost * qty;
  return { totalCost, net, profit: net - totalCost };
}
