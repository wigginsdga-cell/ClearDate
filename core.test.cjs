'use strict';
// Run with: node --test tests/core.test.cjs
// Read the actual embedded calculation code. There is no copy to keep in sync.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const script = html.match(/<script id="core">([\s\S]*?)<\/script>/);
assert.ok(script, 'Missing embedded forecast engine');
const { cents, forecast, breakpoint } = vm.runInNewContext(script[1] + '\n;({cents, forecast, breakpoint})');

function item(kind, day, amount) {
  return { kind, day, amount, label: 'Example ' + kind };
}

test('the break point catches a same-day collision and does not depend on the slider', () => {
  const rows = [item('Deposit', '2027-01-05', '1250'), item('Bill', '2027-01-08', '740')];
  assert.match(breakpoint('450',rows), /3 days/);
  assert.match(breakpoint('740',rows), /No gap/);
  assert.match(breakpoint('-1',rows), /on-time/);
  assert.match(breakpoint('10',[]), /No dated/);
  assert.match(breakpoint('10',[item('Deposit','9999-12-31','1')]), /9999/);
});

test('count all source lines conservatively, including comments; check UI syntax', () => {
  const lines = html.split('\n').reduce((n,line) => n + Math.ceil(Buffer.byteLength(line)/120), 0);
  assert.ok(lines <= 300, 'Conservative line count: '+lines);
  for (const match of html.matchAll(/<script.*?>([\s\S]*?)<\/script>/g)) new vm.Script(match[1]);
});

function check(result, expected) {
  for (const [key, value] of Object.entries(expected)) {
    assert.equal(result[key], value, key);
  }
}

test('parse exact cents instead of rounding arbitrary precision', () => {
  for (const [input, expected] of [
    ['0', 0], ['-0.00', 0], ['+7.30', 730], [' 1.2 ', 120], ['-0.01', -1], ['0.29', 29],
    ['999999999.99', 99999999999], ['-123456789.01', -12345678901],
  ]) assert.equal(cents(input), expected, input);
  for (const bad of ['', ' ', '-', '1e3', '$7', '1,000', '1.001', '12x', 'Infinity',
    'NaN', '1 2', '0x20', '1000000000.00', '--1']) {
    assert.throws(() => cents(bad), 'Reject ' + JSON.stringify(bad));
  }
});

test('boundaries keep cumulative amounts exact and dates sortable', () => {
  const last = item('Deposit', '9999-12-31', '999999999.99');
  const rows = Array(250).fill(last);
  const result = forecast('999999999.99', rows, 0);
  assert.equal(result.end, 99999999999 * 251);
  assert.equal(Number.isSafeInteger(result.end), true);
  assert.throws(() => forecast('0', [...rows, last], 0), /250/);
  assert.throws(() => forecast('0', [last], 1), /9999/);
  assert.throws(() => forecast('0', [last, null], 0), /Row 2/);
});

test('the opening balance is itself an exposure, even with no future events', () => {
  check(forecast('0', [], 0), { low: 0, first: '', end: 0, held: 0, possible: 0 });
  const result = forecast('-4.50', [item('Deposit', '2027-01-01', '50')], 0);
  check(result, { low: -450, first: 'Opening', end: 4550 });
});

test('reaching exactly zero is not a shortfall; one more cent is', () => {
  const items = [item('Bill', '2027-01-01', '0.1'), item('Bill', '2027-01-02', '0.20')];
  check(forecast('0.30', items, 0), { low: 0, first: '', end: 0 });
  items.push(item('Bill', '2027-01-03', '0.01'));
  check(forecast('0.30', items, 0), { low: -1, first: '2027-01-03', end: -1 });
});

test('restricted or uncertain awards cannot hide an early gap', () => {
  const items = [
    item('Deposit', '2027-02-01', '1000'),
    item('Restricted', '2027-01-01', '2000'),
    item('Bill', '2027-01-31', '35.25'),
    item('Possible', '2027-01-01', '50000'),
    item('Bill', '2027-01-02', '101'),
  ];
  const result = forecast('100', items, 0);
  check(result, { low: -3625, first: '2027-01-02', end: 96375, held: 200000, possible: 5000000 });
  assert.equal(result.points.length, 3);
});

test('bills precede deposits on the same day, independent of input order', () => {
  const items = [
    item('Deposit', '2027-04-03', '150'),
    item('Bill', '2027-04-03', '20'),
    item('Bill', '2027-04-03', '25'),
  ];
  for (const rows of [items, [...items].reverse()]) {
    check(forecast('10', rows, 0), { low: -3500, first: '2027-04-03', end: 11500 });
  }
});

test('the delay moves deposits only, across leap day, year end and DST boundaries', () => {
  for (const [before, due, span] of [
    ['2028-02-28', '2028-02-29', 1],
    ['2026-12-18', '2027-01-01', 14],
    ['2027-03-13', '2027-03-15', 2],
    ['2027-11-06', '2027-11-08', 2],
  ]) {
    const rows = [item('Deposit', before, '50'), item('Bill', due, '25')];
    check(forecast('0', rows, span - 1), { low: 0, first: '', end: 2500 });
    check(forecast('0', rows, span), { low: -2500, first: due, end: 2500 });
    check(forecast('0', rows, 0), { low: 0, first: '', end: 2500 });
  }
});

test('malformed dates are rejected rather than silently rolling into the next month', () => {
  for (const day of ['', '1899-12-31', '1900-02-29', '2027-02-29', '2026-04-31',
    '2026-13-01', '2026-01-00', '2027-2-1', '2027-01-01T00:00:00Z']) {
    assert.throws(() => forecast('0', [item('Bill', day, '1')], 0), day);
  }
  for (const day of ['1900-01-01', '2000-02-29', '9999-12-31']) {
    check(forecast('0', [item('Bill', day, '1')], 0), { first: day });
  }
});

test('invalid rows, opening balance and delay stop the calculation', () => {
  const row = item('Bill', '2027-01-01', '7');
  for (const change of [{ label: '' }, { label: '   ' }, { amount: '0.00' }, { amount: '-2' },
    { amount: '2.999' }, { kind: 'Refund' }, { kind: 'toString' }]) {
    assert.throws(() => forecast('0', [row, { ...row, ...change }], 0), JSON.stringify(change));
  }
  assert.throws(() => forecast('not cash', [row], 0));
  for (const delay of [-1, 15, 2.5, NaN]) assert.throws(() => forecast('1', [row], delay));
});

test('for every delay setting, a separate calendar-day ledger agrees with the event model', () => {
  // Keep all dates within a single month. This oracle uses no date math or event sorting.
  for (let delay = 0; delay <= 14; delay++) {
    const rows = [];
    const days = Array.from({ length: 32 }, () => ({ in: 0, out: 0 }));
    const date = i => '2027-01-' + String(i).padStart(2, '0');
    for (let i = 1; i <= 16; i++) {
      const day = (i * 7) % 16 + 1;
      const out = (i * 73) % 97 + 1;
      const income = (i * 19) % 107 + 1;
      rows.push(item('Bill', date(day), String(out)), item('Deposit', date(i), String(income)));
      days[day].out += out;
      days[i + delay].in += income;
    }
    let balance = 100, minimum = balance, first = '';
    for (let i = 1; i <= 31; i++) {
      balance -= days[i].out;
      minimum = Math.min(minimum, balance);
      if (!first && balance < 0) first = date(i);
      balance += days[i].in;
    }
    check(forecast('100', rows, delay), { low: minimum * 100, first, end: balance * 100 });
  }
});
