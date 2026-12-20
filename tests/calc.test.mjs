// Run with: node --test
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import '../site/calc.js';

const { calculateTax } = globalThis.ImportTax;
const LIVE = JSON.parse(readFileSync(new URL('../site/constants.json', import.meta.url), 'utf-8'));
// tests/golden.json holds the results of the former Python formula ImportUnit.calculate_tax.
const GOLDEN = JSON.parse(readFileSync(new URL('./golden.json', import.meta.url), 'utf-8'));

test('each row of the golden table gives the same tax', () => {
    let count = 0;
    for (const { constants, rows } of GOLDEN.cases) {
        for (const [price, currency, expected] of rows) {
            const actual = calculateTax(price, currency, constants);
            assert.equal(Number(actual), Number(expected), `${price} ${currency} with ${JSON.stringify(constants)}`);
            count += 1;
        }
    }
    assert.ok(count > 9000, `the golden table has only ${count} rows`);
});

test('the limit is free on both sides of the boundary', () => {
    assert.equal(calculateTax('149.99', 'EUR', LIVE), '0.0');
    assert.equal(calculateTax('150', 'EUR', LIVE), '0.0');
    assert.equal(calculateTax('150.01', 'EUR', LIVE), '0.0');
    assert.equal(calculateTax('151', 'EUR', LIVE), '0.3');
});

test('a USD price gives the tax in USD', () => {
    assert.equal(calculateTax('170', 'EUR', LIVE), '6.4');
    assert.equal(calculateTax('200', 'USD', LIVE), '7.4');
});

test('a missing constant stops the calculation', () => {
    const { vat_rate: _, ...withoutVat } = LIVE;
    assert.throws(() => calculateTax('170', 'EUR', withoutVat), /vat_rate is not configured/);
    assert.throws(() => calculateTax('170', 'EUR', null), /not configured/);
});

test('a bad price or currency stops the calculation', () => {
    assert.throws(() => calculateTax('abc', 'EUR', LIVE), /price is not a decimal number/);
    assert.throws(() => calculateTax('170', 'GBP', LIVE), /currency must be one of/);
});
