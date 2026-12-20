# Progress: GitHub Pages

Plan: `01-implementation-plan.md` (approved 2026-12-20).

- [ ] ⬜P1. Golden table from the Python formula.
- [ ] ⬜P2. Live constants into `site/constants.json`.
- [ ] ⬜P3. `site/calc.js`.
- [ ] ⬜P4. `tests/calc.test.js` and CI.
- [ ] ⬜P5. `site/index.html`.
- [ ] ⬜P6. Userscript 1.3.0.
- [ ] ⬜P7. Pages workflow.
- [ ] ⬜P8. Removal of Django.
- [ ] ⬜P9. README.
- [ ] ⬜P10. PR, CI, merge.
- [ ] ⬜P11. Enable Pages (user, or agent after a go).
- [ ] ⬜P12. DNS switch after the userscript update (user).
- [ ] ⬜P13. Stop the Django server (user).

## State

- The main checkout holds uncommitted work of this session: `justfile`, the dev group in `pyproject.toml` and `uv.lock`, the ty fixes in four files. The index also holds changes of `.pre-commit-config.yaml` that this session did not make.
- Worktree and branch are not created yet.

## Facts for the next session

- Live API: 170 EUR → 6.4, 170 USD → 0.0. Live rate is at least 1.14.
- `node --version` gives v27.0.0-alpha.
- `uv run python manage.py ...` needs `--env-file .env`, else SECRET_KEY fails.
