// ==UserScript==
// @name         Amazon Ukraine Customs Tax Calculator
// @namespace    https://www.amazon.com
// @version      1.3.0
// @description  Calculate Ukraine customs tax for Amazon products
// @author       Alexey ALERT Rubasheff
// @homepageURL  https://github.com/ALERTua/import_tax_calculator/blob/main/userscripts/amazon.user.js
// @updateURL    https://github.com/ALERTua/import_tax_calculator/raw/refs/heads/main/userscripts/amazon.user.js
// @downloadURL  https://github.com/ALERTua/import_tax_calculator/raw/refs/heads/main/userscripts/amazon.user.js
// @source       https://github.com/ALERTua/import_tax_calculator/raw/refs/heads/main/userscripts/amazon.user.js
// @match        *://www.amazon.com/*
// @match        *://www.amazon.ae/*
// @match        *://www.amazon.be/*
// @match        *://www.amazon.ca/*
// @match        *://www.amazon.cn/*
// @match        *://www.amazon.co.jp/*
// @match        *://www.amazon.co.uk/*
// @match        *://www.amazon.co.za/*
// @match        *://www.amazon.com.au/*
// @match        *://www.amazon.com.br/*
// @match        *://www.amazon.com.mx/*
// @match        *://www.amazon.com.tr/*
// @match        *://www.amazon.de/*
// @match        *://www.amazon.eg/*
// @match        *://www.amazon.es/*
// @match        *://www.amazon.fr/*
// @match        *://www.amazon.in/*
// @match        *://www.amazon.it/*
// @match        *://www.amazon.nl/*
// @match        *://www.amazon.pl/*
// @match        *://www.amazon.sa/*
// @match        *://www.amazon.se/*
// @match        *://www.amazon.sg/*
// @exclude      *://*.amazon.*/ap/signin*
// @require      https://raw.githubusercontent.com/ALERTua/import_tax_calculator/main/site/calc.js
// @connect      raw.githubusercontent.com
// @grant        GM_xmlhttpRequest
// ==/UserScript==

(function () {
    'use strict';

    // The script managers download the @require file only at install, so the constants come at runtime
    const CONSTANTS_URL = 'https://raw.githubusercontent.com/ALERTua/import_tax_calculator/main/site/constants.json';

    // Only currencies supported by the calculator (EUR, USD)
    const HOST_CURRENCY = {
        'www.amazon.com': 'USD',
        'www.amazon.de': 'EUR',
        'www.amazon.fr': 'EUR',
        'www.amazon.it': 'EUR',
        'www.amazon.es': 'EUR',
        'www.amazon.nl': 'EUR',
        'www.amazon.be': 'EUR',
        'www.amazon.pl': 'EUR',
        'www.amazon.se': 'EUR',
    };

    const defaultCurrency = HOST_CURRENCY[document.location.hostname];
    if (!defaultCurrency) {
        console.info('Customs Tax Calculator: hostname not supported, skipping: ' + document.location.hostname);
        return;
    }

    // Symbols that imply a currency the calculator doesn't support → skip the price
    const UNSUPPORTED_RE = /CA\$|AU\$|MX\$|HK\$|S\$|R\$|£|¥|₹|kr|zł|﷼/;

    function parsePrice(text) {
        if (UNSUPPORTED_RE.test(text)) return null;
        const numMatch = text.match(/[+-]?\d[\d,.  ]*\d|\d/);
        if (!numMatch) return null;
        let raw = numMatch[0].replace(/[  ]/g, '');
        // European format: "1.234,56" → "1234.56"; US format: "1,234.56" → "1234.56"
        raw = /,\d{1,2}$/.test(raw) ? raw.replace(/\./g, '').replace(',', '.') : raw.replace(/,/g, '');
        const price = parseFloat(raw);
        if (!isFinite(price) || price <= 0) return null;

        let currency = null;
        if (/€|\bEUR\b/i.test(text)) currency = 'EUR';
        else if (/\$|\bUSD\b/i.test(text)) currency = 'USD';
        if (!currency) currency = defaultCurrency;

        return { price: price, currency: currency };
    }

    // One request per page load; a failure is not kept, so the next price tries again
    let constantsPromise = null;

    function loadConstants() {
        if (constantsPromise) return constantsPromise;
        constantsPromise = new Promise(function (resolve, reject) {
            GM_xmlhttpRequest({
                method: 'GET',
                url: CONSTANTS_URL,
                onload: function (response) {
                    if (response.status !== 200) {
                        reject(new Error('constants: HTTP ' + response.status));
                        return;
                    }
                    // raw.githubusercontent.com sends JSON as text/plain, so parse the text
                    try {
                        resolve(JSON.parse(response.responseText));
                    } catch (err) {
                        reject(new Error('constants: ' + err.message));
                    }
                },
                onerror: function () { reject(new Error('constants: network error')); },
                ontimeout: function () { reject(new Error('constants: timeout')); },
            });
        });
        constantsPromise.catch(function () { constantsPromise = null; });
        return constantsPromise;
    }

    function fetchTax(price, currency) {
        return loadConstants().then(function (constants) {
            // toFixed(2) gives calc.js a decimal text, not a float
            return { tax: ImportTax.calculateTax(price.toFixed(2), currency, constants), currency: currency };
        });
    }

    function renderLabel(container, text, title) {
        const span = document.createElement('span');
        span.className = 'customs-tax-label';
        span.style.marginLeft = '4px';
        span.style.opacity = '0.8';
        span.textContent = text;
        if (title) span.title = title;
        container.parentNode.insertBefore(span, container.nextSibling);
    }

    function processOffscreen(offscreenEl) {
        const container = offscreenEl.closest('.a-price');
        if (!container || container.dataset.taxApplied) return;
        container.dataset.taxApplied = '1';

        const parsed = parsePrice(offscreenEl.textContent.trim());
        if (!parsed) return;

        fetchTax(parsed.price, parsed.currency)
            .then(function (data) {
                renderLabel(container, ' + Tax: ' + parseFloat(data.tax).toFixed(2) + ' ' + data.currency);
            })
            .catch(function (err) {
                console.error('Customs Tax Calculator: ' + err.message);
                renderLabel(container, ' + Tax: ?', err.message);
            });
    }

    function scan(root) {
        const nodes = (root || document).querySelectorAll('.a-price span.a-offscreen');
        for (let i = 0; i < nodes.length; i++) processOffscreen(nodes[i]);
    }

    console.info('Customs Tax Calculator initialized');
    scan();

    // Coalesce mutation bursts. Amazon's SPA fires many tiny mutations during reflow;
    // we don't want to scan the DOM on each one. Buffer added nodes and flush on idle.
    const pendingRoots = new Set();
    let scheduled = false;

    function flush() {
        scheduled = false;
        for (const root of pendingRoots) {
            if (root.matches && root.matches('.a-price span.a-offscreen')) processOffscreen(root);
            else if (root.querySelectorAll) scan(root);
        }
        pendingRoots.clear();
    }

    function schedule() {
        if (scheduled) return;
        scheduled = true;
        const ric = window.requestIdleCallback || function (cb) { return setTimeout(cb, 200); };
        ric(flush, { timeout: 500 });
    }

    const observer = new MutationObserver(function (mutations) {
        for (const m of mutations) {
            for (const node of m.addedNodes) {
                if (node.nodeType !== 1) continue;
                pendingRoots.add(node);
            }
        }
        if (pendingRoots.size) schedule();
    });
    observer.observe(document.body, { childList: true, subtree: true });
})();
