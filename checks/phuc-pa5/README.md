# Phúc — local PA#5 formatter gate verification (2026-12-17..18)

This directory retains raw local output and exit codes before and after running Prettier (`3.10.3`) on `server/` and `client/`. These are local checks, **not** `checks/gates-final.txt`, the post-push green GitHub Actions run, or a `final` tag.

## Environment and configuration

- `prettier@3.10.3` (`--ignore-scripts`, zero install scripts declared in `npm view prettier scripts`), configured via root `.prettierrc.json` (`semi: false`, `singleQuote: true`, `trailingComma: "all"`, `tabWidth: 2`, `printWidth: 100`, `endOfLine: "auto"`).
- Gate commands:
  - `cd server && npm run format:check` → `prettier --check "src/**/*.js" "test/**/*.js"`
  - `cd client && npm run format:check` → `prettier --check "src/**/*.{js,jsx,css}"`
- Added in `96bcd99` (config + scripts) and `2c756e7` (`.github/workflows/ci.yml`, first step of both `server` and `client` jobs).

## Red -> Green formatter checks

1. **Before formatting (local RED):**
   - `server-format-red.txt`: `cd server && npm run format:check` → exit `1` (`Code style issues found in 62 files`).
   - `client-format-red.txt`: `cd client && npm run format:check` → exit `1` (`Code style issues found in 36 files`).
   - On GitHub Actions after pushing `2c756e7`, run `49960740928` also failed genuinely at `Format check` in both jobs.
2. **After formatting (`6899ce5`, local GREEN):**
   - `server-format-green.txt`: `cd server && npm run format:check` → exit `0` (`All matched files use Prettier code style!`).
   - `client-format-green.txt`: `cd client && npm run format:check` → exit `0` (`All matched files use Prettier code style!`).

## Post-format gate verification (on `gradstudio_test`, empty test DB)

- `cd server && npm ci --ignore-scripts` → exit `0`
- `cd server && npm run lint` (`oxlint --deny-warnings src test`) → exit `0` (`Found 0 warnings and 0 errors`, 77 files)
- `cd server && npm test` → exit `0` (**111/111 PASS, 0 fail, 0 skipped**)
- `cd client && npm ci --ignore-scripts` → exit `0`
- `cd client && npm run lint` (`oxlint`) → exit `0` (`Found 1 warning and 0 errors`, 47 files, only pre-existing `resultFor` in `tests/mock-mode-regression.mjs:827`)
- `cd client && npm run build` (`vite build`) → exit `0` (62 modules)
- `cd client && npm run test:pa4` → exit `0` (**7/7 PASS, 0 fail, 0 skipped**)
