# WoW Gold Calculator bot for Fluxer

A chat bot that does World of Warcraft gold math: adding prices, splitting loot, the AH cut and flip profit.
Built with [`@fluxerjs/core`](https://fluxer.js.org/), a community Fluxer library.

## Commands

| Command | Example | Result |
|---|---|---|
| `!gold <expr>` | `!gold 12g 50s + 3g 75s` | **16g 25s** |
| | `!gold 150s * 20` | **30g** |
| `!split <amount> <players>` | `!split 10k 4` | 2,500g each |
| `!ah <price> [qty]` | `!ah 45g 20` | 900g sale, -45g cut, **855g** received |
| `!profit <cost> <sell> [qty]` | `!profit 10g 20g 5` | **45g** profit |
| `!help` | | Lists the commands |

Amount formats: `12g 50s 3c`, `1.5g`, `250s`, `5k` (5,000g), `2m`. A number with no unit means gold.

## Setup

### 1. Create the bot user and get its token
Your application already exists (Application ID `1576512609958502402`).
1. Open the application in Fluxer (User Settings → Applications; you may need Developer Mode on).
2. Find the **Bot** section and copy (or reset) the **bot token**.
3. Treat the token like a password. Anyone who has it can control the bot. If it leaks, reset it.

### 2. Invite the bot to your community
In the application's OAuth2 / URL generator, tick the **bot** scope and the permissions
**View Channels**, **Send Messages** and **Read Message History**, then open the generated
**Authorize URL**. If the portal doesn't build one for you, it follows the usual format:

```
https://web.fluxer.app/oauth2/authorize?client_id=1576512609958502402&scope=bot&permissions=68608
```

(68608 = View Channels + Send Messages + Read Message History. Prefer the portal's URL if its domain differs.)

### 3. Run it
Requires Node.js 22.13 or newer.

```bash
npm install
```

```bash
cp .env.example .env
```

Paste the token into `.env` after `FLUXER_BOT_TOKEN=`, then:

```bash
npm start
```

You should see `Logged in as ...`. Type `!help` in a channel the bot can see.

### 4. Keep it online
The bot only answers while `npm start` is running. To run it 24/7, host it on an always-on machine
or a small VPS, using `pm2` or a systemd service.

## Development
- `src/gold.js`: currency math (integer copper, no rounding drift)
- `src/commands.js`: turns message text into a reply
- `src/bot.js`: Fluxer connection
- `npm test`: runs the unit tests
