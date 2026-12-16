import test from 'node:test';
import assert from 'node:assert/strict';
import {dhakaToday} from '../src/validators/schemas.js';
import {moneyCents} from '../src/models/domain.js';
test('Dhaka date rolls over at local midnight',()=>{assert.equal(dhakaToday(new Date('2026-12-16T17:59:59Z')),'2026-12-16');assert.equal(dhakaToday(new Date('2026-12-16T18:00:00Z')),'2026-12-17')});
test('amount cannot round to zero cents',()=>{assert.throws(()=>moneyCents(0.000000001));assert.equal(moneyCents(0.01),1);assert.throws(()=>moneyCents(1.001))});
