import 'dotenv/config';
import { Client, Events } from '@fluxerjs/core';
import { handleCommand } from './commands.js';

const token = process.env.FLUXER_BOT_TOKEN;
if (!token) {
  console.error('Missing FLUXER_BOT_TOKEN. Copy .env.example to .env and paste your bot token.');
  process.exit(1);
}

const client = new Client();

client.on(Events.Ready, () => {
  console.log(`Logged in as ${client.user?.username}. Try !help in a channel the bot can see.`);
});

client.on(Events.MessageCreate, async (message) => {
  if (message.author.bot) return; // ignore other bots (and ourselves)
  const reply = handleCommand(message.content ?? '');
  if (!reply) return;
  try {
    await message.reply(reply);
  } catch (err) {
    console.error('Failed to send reply:', err);
  }
});

await client.login(token);
