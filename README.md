[![Stand With Ukraine](https://raw.githubusercontent.com/vshymanskyy/StandWithUkraine/main/banner-direct-single.svg)](https://stand-with-ukraine.pp.ua)
[![Made in Ukraine](https://img.shields.io/badge/made_in-Ukraine-ffd700.svg?labelColor=0057b7)](https://stand-with-ukraine.pp.ua)
[![Stand With Ukraine](https://raw.githubusercontent.com/vshymanskyy/StandWithUkraine/main/badges/StandWithUkraine.svg)](https://stand-with-ukraine.pp.ua)
[![Russian Warship Go Fuck Yourself](https://raw.githubusercontent.com/vshymanskyy/StandWithUkraine/main/badges/RussianWarship.svg)](https://stand-with-ukraine.pp.ua)

# Customs Tax Calculator

A web page that calculates the customs tax on a parcel that you import to Ukraine: https://alertua.github.io/import_tax_calculator/

## Features

- Calculates the customs tax from the price of a parcel.
- Takes a price in Euro or in US Dollar, and gives the tax in the same currency.
- Runs in the browser. GitHub Pages serves the page, and no server computes the tax.

## How the calculation works

If the price in Euro is at or below the limit, the tax is zero. Above the limit, the duty is a rate of the excess, and the VAT is a rate of the excess plus the duty. The tax is the duty plus the VAT, rounded to 0.1. A price in US Dollar goes to Euro with the exchange rate, and the tax goes back to US Dollar with the same rate.

The formula is in [site/calc.js](site/calc.js). It uses exact decimal math, not floating point numbers.

## Change a constant

The limit, the duty rate, the VAT rate and the Euro to US Dollar rate are in [site/constants.json](site/constants.json). To change a value, edit this file and push it to `main`. The workflow `Pages` runs the tests and publishes the page. The userscript reads the new values within 5 minutes.

## Development

The tools are [just](https://github.com/casey/just), [uv](https://docs.astral.sh/uv/) and [Node.js](https://nodejs.org/).

| Command | What it does |
|---|---|
| `just serve` | Serves the folder `site` on http://127.0.0.1:8000 |
| `just test` | Runs the tests of the formula with `node --test` |
| `just pre` | Runs the pre-commit hooks on each file |

The tests compare the formula with [tests/golden.json](tests/golden.json). This table holds the results of the former Django version of the calculator for 9564 prices. If a change of the formula changes a result, the tests fail.

[Amazon Userscript](userscripts/README.md)

## GitHub

https://github.com/ALERTua/import_tax_calculator
