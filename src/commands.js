// Turns a chat message into a reply string. Kept separate from the Fluxer client
// so it can be tested without connecting to anything.
import { parseMoney, formatMoney, evaluate, split, auction, profit } from './gold.js';

export const PREFIX = process.env.BOT_PREFIX || '!';

const HELP = [
  '**WoW Gold Calculator**',
  'Amounts: `12g 50s 3c`, `1.5g`, `250s`, `5k` (= 5,000g). A bare number means gold.',
  '',
  `\`${PREFIX}gold <expression>\`: math with gold, e.g. \`${PREFIX}gold 12g 50s + 3g 75s\` or \`${PREFIX}gold 150s * 20\``,
  `\`${PREFIX}split <amount> <players>\`: split loot, e.g. \`${PREFIX}split 10k 5\``,
  `\`${PREFIX}ah <price> [qty]\`: what you get after the 5% AH cut, e.g. \`${PREFIX}ah 45g 20\``,
  `\`${PREFIX}profit <cost> <sell price> [qty]\`: flip/craft profit after the AH cut`,
  `\`${PREFIX}help\`: this message`,
].join('\n');

/** Returns a reply string, or null if the message is not a command for this bot. */
export function handleCommand(content) {
  if (!content.startsWith(PREFIX)) return null;
  const [rawName, ...rest] = content.slice(PREFIX.length).trim().split(/\s+/);
  const name = (rawName || '').toLowerCase();
  const args = rest.join(' ');

  try {
    switch (name) {
      case 'help':
      case 'goldhelp':
        return HELP;

      case 'gold':
      case 'g': {
        if (!args) return `Usage: \`${PREFIX}gold 12g 50s + 3g 75s\``;
        return `**${formatMoney(evaluate(args))}**`;
      }

      case 'split': {
        if (rest.length < 2) return `Usage: \`${PREFIX}split <amount> <players>\``;
        const n = Number(rest.at(-1));
        const total = parseMoney(rest.slice(0, -1).join(' '));
        const { share, remainder } = split(total, n);
        let msg = `**${formatMoney(total)}** split ${n} ways = **${formatMoney(share)}** each`;
        if (remainder) msg += ` (${formatMoney(remainder)} left over)`;
        return msg;
      }

      case 'ah': {
        if (!args) return `Usage: \`${PREFIX}ah <price> [qty]\``;
        const { amount, qty } = amountAndQty(rest);
        const r = auction(amount, qty);
        return [
          `Sale: ${formatMoney(r.gross)}${qty > 1 ? ` (${qty} × ${formatMoney(amount)})` : ''}`,
          `AH cut (5%): -${formatMoney(r.cut)}`,
          `You receive: **${formatMoney(r.net)}**`,
        ].join('\n');
      }

      case 'profit': {
        // Expect: <cost> <sell> [qty]; cost/sell must be single tokens like 12g50s or 12.5g
        if (rest.length < 2) return `Usage: \`${PREFIX}profit <cost> <sell price> [qty]\` (write each price without spaces, e.g. 12g50s)`;
        const cost = parseMoney(rest[0]);
        const sell = parseMoney(rest[1]);
        const qty = rest[2] ? Number(rest[2]) : 1;
        if (!Number.isInteger(qty) || qty < 1) throw new Error('Quantity must be a whole number of 1 or more.');
        const r = profit(cost, sell, qty);
        const emoji = r.profit >= 0 ? '📈' : '📉';
        return [
          `Cost: ${formatMoney(r.totalCost)}`,
          `Sold (after 5% cut): ${formatMoney(r.net)}`,
          `${emoji} Profit: **${formatMoney(r.profit)}**`,
        ].join('\n');
      }

      default:
        return null; // not our command; stay quiet
    }
  } catch (err) {
    return `⚠️ ${err.message}`;
  }
}

// "45g 20" => amount 45g, qty 20. "45g 50s" => amount 45g50s, qty 1.
function amountAndQty(parts) {
  const last = parts.at(-1);
  if (parts.length > 1 && /^\d+$/.test(last)) {
    return { amount: parseMoney(parts.slice(0, -1).join(' ')), qty: Number(last) };
  }
  return { amount: parseMoney(parts.join(' ')), qty: 1 };
}
