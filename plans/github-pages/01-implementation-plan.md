# Move the calculator to GitHub Pages (approved 2026-12-20)

## Goal

GitHub Pages serves the calculator as a static page. The browser computes the tax in JavaScript. The constants live in a JSON file in the repository. The Amazon userscript computes the tax itself. The Django server, its API, its admin and its Docker image go away.

## Facts

- GitHub Pages is a static site hosting service. It runs no server code (docs.github.com, "What is GitHub Pages?").
- Limits: a site up to 1 GB, a soft bandwidth limit of 100 GB per month (docs.github.com, "GitHub Pages limits").
- Pages supports a custom domain. `tax.alertua.pp.ua` is behind Cloudflare now.
- Pages sends `Access-Control-Allow-Origin: *`, so any page can read a JSON file from it.
- The formula is `ImportUnit.calculate_tax` in `apps/import_tax_calculator/models.py`. It uses `Decimal` and rounds the result with `ROUND_HALF_UP` to 0.1.
- The live API answers `{"tax":6.4,"currency":"EUR"}` for 170 EUR and `{"tax":0.0,"currency":"USD"}` for 170 USD. These answers agree with a limit of 150 EUR, a duty of 10 % and a VAT of 20 %. The live EUR to USD rate is at least 1.14.
- The userscript calls `https://tax.alertua.pp.ua/calculate_api/` and updates itself through `@updateURL` from the raw file on GitHub.
- Node 27 is on this machine, so `node --test` runs the JavaScript tests here and in CI.

## Decisions

- The Django code goes away. One copy of the formula lives in `site/calc.js` (answer to question 3, 2026-12-20).
- The user approved this plan on 2026-12-20.
- The work in the main checkout goes into commits on `main` first. Then the worktree starts with the justfile (order of the user, 2026-12-20).

## Steps

Each step is one commit in the worktree `.claude/worktrees/github-pages` on the branch `feat/github-pages`, with one PR at the end.

1. Golden table. Run the current Python `calculate_tax` over a sweep of prices in EUR and USD with the live constants, and save the results to `tests/golden.json`. This step runs before the Django code goes away.
2. Live constants. Find the live EUR to USD rate. The user reads it in the admin. Else the agent finds it with about 20 API calls: a binary search on the USD limit, which is 150 × rate. Write `site/constants.json` with the limit, the duty rate, the VAT rate and the rate.
3. Formula. Write `site/calc.js` as a classic script that sets `globalThis.ImportTax`. It computes in exact decimal steps, not in floats, and it rounds half up to 0.1 as Python does. The same file serves the page, the userscript through `@require`, and the tests.
4. Tests. Write `tests/calc.test.js` for `node --test`. It checks each row of `tests/golden.json`, the limit on both sides (149.99, 150, 150.01), both currencies, and a missing constant. CI runs it in `tests.yml` instead of the Django tests.
5. Page. Write `site/index.html` with the same fields, the same checks (price above 0, currency EUR or USD) and the same links as `templates/calculate.html`. It loads `constants.json`. If the file does not load, the page shows an error.
6. Userscript 1.3.0. It loads `calc.js` through `@require` from the Pages URL and reads `constants.json` from Pages. `@connect` names the Pages host. Make sure that Tampermonkey, Violentmonkey and Greasemonkey 4 accept `@require` before the step relies on it.
7. Pages workflow. Add `.github/workflows/pages.yml` that publishes the folder `site/` with `actions/upload-pages-artifact` and `actions/deploy-pages` on each push to `main` that changes `site/`.
8. Removal. Remove the Django code: `apps/`, `config/`, `manage.py`, `templates/` and `static/`. Remove the container files: `Dockerfile`, `.dockerignore` and `.github/workflows/docker-image.yml`. Remove the Django dependencies and the Django hook of pre-commit. Remove the `docker` and `gitsubmodule` entries of `dependabot.yml`. `pyproject.toml` keeps only the dev tools. The justfile gets `test` (`node --test`), `serve` (a static server for `site/`), `pre` and `pre-update`.
9. README. Describe the page, the constants file, how to change a constant, and the userscript.
10. PR. Open the PR, wait for CI, and merge after the approval of the user.

## Steps of the user after the merge

11. Enable Pages in the repository settings with the source "GitHub Actions". The agent can do it with `gh api` after a go.
12. Wait until the userscript managers take version 1.3.0. Then point `tax.alertua.pp.ua` to `alertua.github.io` with a CNAME in Cloudflare, and set the custom domain in the Pages settings.
13. Stop the running Django server. The old images on ghcr stay, but no new image comes.

## Smoke cases

- The page on Pages: 170 EUR gives 6.4 EUR, 200 USD gives the same result as the golden table, 100 EUR gives 0.
- The page with a broken `constants.json` shows an error, not a wrong tax.
- The userscript on amazon.de and amazon.com shows the tax next to a price.

## Risks

- An old copy of the userscript calls `/calculate_api/` and gets an error until its manager updates it. How fast a manager updates is not known.
- A change of the customs law needs a commit to `constants.json`. If the law changes the formula itself, `calc.js` changes too.

## Time

- Agent: about 3 hours for steps 1 to 10 (estimate).
- User: about 15 minutes for steps 11 to 13, plus the wait in step 12 (estimate).
