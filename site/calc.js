// Ukraine customs tax for a parcel. The page, the userscript (through @require) and the tests load this file.
// The math uses exact fractions of BigInt, not floats, so the result matches decimal arithmetic.
(function (root) {
    'use strict';

    const CURRENCIES = ['EUR', 'USD'];
    const CONSTANT_NAMES = ['limit', 'duty_rate', 'vat_rate', 'euro_to_usd'];
    const DECIMAL_RE = /^[+-]?(\d+)(?:\.(\d+))?$/;

    // A fraction n / d with d > 0.
    function fraction(n, d) {
        return d < 0n ? { n: -n, d: -d } : { n: n, d: d };
    }

    function parseDecimal(text, name) {
        const match = DECIMAL_RE.exec(String(text).trim());
        if (!match) throw new Error(name + ' is not a decimal number: ' + text);
        const fractionDigits = match[2] || '';
        const n = BigInt(match[1] + fractionDigits);
        return fraction(String(text).trim().startsWith('-') ? -n : n, 10n ** BigInt(fractionDigits.length));
    }

    const add = (a, b) => fraction(a.n * b.d + b.n * a.d, a.d * b.d);
    const sub = (a, b) => fraction(a.n * b.d - b.n * a.d, a.d * b.d);
    const mul = (a, b) => fraction(a.n * b.n, a.d * b.d);
    const div = (a, b) => fraction(a.n * b.d, a.d * b.n);
    const lessOrEqual = (a, b) => a.n * b.d <= b.n * a.d;

    // Round to one decimal, a half away from zero, and give the text, for example "6.4".
    function roundToTenth(value) {
        const tenths = value.n * 10n;
        const sign = tenths < 0n ? -1n : 1n;
        const magnitude = sign * tenths;
        const rounded = sign * ((2n * magnitude + value.d) / (2n * value.d));
        const whole = rounded / 10n;
        const rest = (rounded < 0n ? -rounded : rounded) % 10n;
        return (rounded < 0n && whole === 0n ? '-' : '') + whole + '.' + rest;
    }

    function readConstants(constants) {
        if (!constants) throw new Error('The customs constants are not configured');
        const result = {};
        for (const name of CONSTANT_NAMES) {
            if (constants[name] === undefined || constants[name] === null) {
                throw new Error('The customs constant ' + name + ' is not configured');
            }
            result[name] = parseDecimal(constants[name], name);
        }
        if (result.euro_to_usd.n <= 0n) throw new Error('The rate euro_to_usd must be above 0');
        return result;
    }

    // Tax for a price in EUR or USD, in the same currency, as text with one decimal.
    // Below or at the limit the tax is "0.0".
    function calculateTax(price, currency, constants) {
        if (!CURRENCIES.includes(currency)) {
            throw new Error('The currency must be one of ' + CURRENCIES.join(', ') + ': ' + currency);
        }
        const c = readConstants(constants);
        const amount = parseDecimal(price, 'price');

        const priceEuro = currency === 'USD' ? div(amount, c.euro_to_usd) : amount;
        if (lessOrEqual(priceEuro, c.limit)) return '0.0';

        const excess = sub(priceEuro, c.limit);
        const duty = mul(excess, c.duty_rate);
        const vat = mul(add(excess, duty), c.vat_rate);
        const taxEuro = add(duty, vat);
        return roundToTenth(currency === 'USD' ? mul(taxEuro, c.euro_to_usd) : taxEuro);
    }

    root.ImportTax = { calculateTax: calculateTax, CURRENCIES: CURRENCIES };
})(globalThis);
