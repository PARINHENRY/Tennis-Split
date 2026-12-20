import assert from 'node:assert/strict';
import { splitShares, computeBalances, sumBalances, rupeesToPaise, formatINR, whoPaysAmong } from '../src/utils/balanceUtils.js';

assert.equal(rupeesToPaise('500'), 50000);
assert.equal(rupeesToPaise('12.5'), 1250);
assert.equal(rupeesToPaise('0.07'), 7);
assert.equal(formatINR(-45000), '-₹450');
assert.equal(formatINR(50001, { signed: true }), '+₹500.01');

for (const total of [50000, 50001, 1, 99999]) {
  for (let n = 1; n <= 7; n++) {
    const ids = Array.from({ length: n }, (_, i) => 'p' + i);
    const s = splitShares(total, ids, 'seed' + total);
    assert.equal(Object.values(s).reduce((a, b) => a + b, 0), total);
    const v = Object.values(s);
    assert.ok(Math.max(...v) - Math.min(...v) <= 1);
  }
}

const players = ['a', 'b', 'c', 'd'].map((id) => ({ id, name: id }));
const sessions = [
  { id: 's1', date: '2026-01-01', totalCostPaise: 50000, entries: [{ playerId: 'a', amountPaidPaise: 50000 }, { playerId: 'b', amountPaidPaise: 0 }, { playerId: 'c', amountPaidPaise: 0 }] },
  { id: 's2', date: '2026-01-02', totalCostPaise: 60001, entries: [{ playerId: 'b', amountPaidPaise: 40000 }, { playerId: 'c', amountPaidPaise: 20001 }, { playerId: 'd', amountPaidPaise: 0 }, { playerId: 'a', amountPaidPaise: 0 }] },
];
const bal = computeBalances(players, sessions);
assert.equal(sumBalances(bal), 0);
assert.deepEqual(whoPaysAmong(['a', 'd'], bal).length >= 1, true);
console.log('balance math OK', bal);
