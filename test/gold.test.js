import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseMoney, formatMoney, evaluate, split, auction, profit } from '../src/gold.js';
import { handleCommand } from '../src/commands.js';

test('parseMoney', () => {
  assert.equal(parseMoney('12g 50s 3c'), 125_003);
  assert.equal(parseMoney('12g50s3c'), 125_003);
  assert.equal(parseMoney('1.5g'), 15_000);
  assert.equal(parseMoney('250s'), 25_000);
  assert.equal(parseMoney('100'), 1_000_000);
  assert.equal(parseMoney('5k'), 50_000_000);
  assert.equal(parseMoney('12,500g'), 125_000_000);
  assert.throws(() => parseMoney('abc'));
  assert.throws(() => parseMoney('12g foo'));
});

test('formatMoney', () => {
  assert.equal(formatMoney(125_003), '12g 50s 3c');
  assert.equal(formatMoney(0), '0c');
  assert.equal(formatMoney(12_345_670_000), '1,234,567g');
  assert.equal(formatMoney(-5_000), '-50s');
});

test('evaluate', () => {
  assert.equal(formatMoney(evaluate('12g 50s + 3g 75s')), '16g 25s');
  assert.equal(formatMoney(evaluate('150s * 20')), '30g');
  assert.equal(formatMoney(evaluate('150s x 20')), '30g');
  assert.equal(formatMoney(evaluate('1000g / 4')), '250g');
  assert.equal(formatMoney(evaluate('5k - 250g')), '4,750g');
  assert.equal(formatMoney(evaluate('10g + 2g * 3')), '16g');
  assert.equal(formatMoney(evaluate('-5g + 10g')), '5g');
  assert.throws(() => evaluate('10g * 2g'));
  assert.throws(() => evaluate('10g /'));
  assert.throws(() => evaluate('10g / 0'));
});

test('split / auction / profit', () => {
  assert.deepEqual(split(100, 3), { share: 33, remainder: 1 });
  assert.deepEqual(auction(1_000_000), { gross: 1_000_000, cut: 50_000, net: 950_000 });
  assert.equal(profit(100_000, 200_000, 2).profit, 2 * 190_000 - 200_000);
});

test('handleCommand', () => {
  assert.equal(handleCommand('hello'), null);
  assert.equal(handleCommand('!unknown'), null);
  assert.equal(handleCommand('!gold 12g 50s + 3g 75s'), '**16g 25s**');
  assert.match(handleCommand('!split 10k 4'), /2,500g\*\* each/);
  assert.match(handleCommand('!ah 45g 20'), /You receive: \*\*855g\*\*/);
  assert.match(handleCommand('!profit 10g 20g 5'), /Profit: \*\*45g\*\*/);
  assert.match(handleCommand('!gold banana'), /^⚠️/);
  assert.match(handleCommand('!help'), /WoW Gold Calculator/);
});
