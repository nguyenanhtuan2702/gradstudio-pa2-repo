# HARNESS — GradStudio (PA#5)

## 1. Team

| Name | Student ID | Parts of GradStudio |
|---|---|---|
| Nguyễn Anh Tuấn | 23120184 | PA#2 `index.html`; PA#3 React/Vite set-up, mock server, contract checker, G1/G2/G11; PA#4 server skeleton, config, database and seed, sign-in/JWT/roles, catalogue, Admin accounts and settings, uploads, S1–S5 tests; harness (rules file, CI) |
| Lê Công Phúc | 23120330 | PA#2 Admin screen (`studio.html`); PA#3 customer flow G3, G6 (customer side), G7, G9; PA#4 VNPay sandbox payments, staff jobs, photo choice and receipt, reminder e-mails; PA#5 formatter check (Prettier, `96bcd99`, `2c756e7`) and the format commit `6899ce5`, human gates (§6), incidents E and I |
| Đặng Hồng Minh | 24120090 | PA#2 `booking.html`; PA#3 Admin/Staff flow G4–G6, G8, G10; PA#4 chat, clash check and suggestions, proposals, bookings; PA#5 server linter and self-review evidence |

## 2. The gates

| Gate | What it checks | Tool | Command | Where it runs | Added in | Went red in |
|---|---|---|---|---|---|---|
| Server tests | R1–R9, S1–S5, sign-in, roles, seed — real HTTP against the app on PostgreSQL | `node:test` | `cd server && npm test` | local; CI job `server` | `8810b35` (scaffold, 10/12) | committed red before their code, e.g. `3b01828 test(R4)` (red) → feature commits; `1684d7f test(R2)` concurrency test red → Minh's fix (AI-LOG 2026-12-13 Minh) |
| Client linter | React and JS rules (`rules-of-hooks`, unused vars, React Compiler rules); errors and warnings fail since `15d9028` | `oxlint` with `client/.oxlintrc.json` | `cd client && npm run lint` | local; CI job `client` | `22a47a9` (23/11) | `rules-of-hooks` error on a helper named `useSlot`, renamed `fillProposal` (AI-LOG 2026-11-27 Minh, "Luồng Admin, Staff và tài liệu"); that state was never committed, rebuilt on `a2c37ba` on 27/12: [red](checks/tuan-pa5/client-lint-red.txt), [green](checks/tuan-pa5/client-lint-green.txt). In the history: `1323b7c` brought a `set-state-in-effect` warning, cleared by `eeceda6` ([output](checks/tuan-pa5/client-lint-incident-e.txt)). `15d9028` made warnings fail: [red](checks/tuan-pa5/client-lint-strict-red.txt) on an unused helper left since PA#3, [green](checks/tuan-pa5/client-lint-strict-green.txt) once removed |
| Client build | the React app compiles for `client/dist/` | Vite | `cd client && npm run build` | local; CI job `client` | `22a47a9` (23/11) | no real failure was recorded; a deliberate probe on 24/12 (one import broken in a scratch copy) exits 1, and 0 once restored: [red](checks/tuan-pa5/client-build-red.txt), [green](checks/tuan-pa5/client-build-green.txt) |
| Client UI tests | PA#4 screens on the real API (proposal notices, `current` thread, package/headcount) in jsdom | `node:test` + jsdom | `cd client && npm run test:pa4` | local; CI job `client` | `fcc80af` (13/12, Minh) | `fef83f6 test(R2)` committed red → `28f94ef fix(R2)` (AI-LOG 2026-12-14 Minh) |
| Contract check | every example in `docs/api/` against the running API, each file on a fresh seed and a fresh server | `tools/contract-check.mjs` (official since `25883bc`), run on every file by `tools/contract-check-all.mjs` | `node tools/contract-check-all.mjs` | local; CI job `contract` | `86227f8` (ours, 24/11) → `25883bc` (official, 14/12) → `115992e`, `ef01996` (all files, CI, 27/12) | red at `d7994d5` (contract changed first) until `e6acb7e` (code): `02-catalogue.md`, fields missing from the answer ([red](checks/tuan-pa5/contract-check-red.txt)); and on 10/12 `--only 06-admin.md` failed every `{{token:…}}` example, tool fixed in `ae2f29c` (AI-LOG 2026-12-10 Tuấn) |
| CI | runs the server, client and contract gates on every push and pull request | GitHub Actions, `.github/workflows/ci.yml` (Node 22, `postgres:17` service) | runs itself | GitHub | `ba2cc1e` (15/12) | run `49960740928` on `2c756e7` (17/12): both jobs red at the new format check, Prettier listed 62 server and 36 client files; lint, build and tests were skipped. Turned green by `6899ce5` (Prettier layout only; all 98 files equal Prettier applied to their previous version): run `50244141913` on `7059b43` (18/12), all seven steps green. Run `49970708989` (`c915cb6`) in between was red for the same reason |
| Formatter check | layout of `server/src`, `server/test` and `client/src` (JS, JSX, CSS) | Prettier 3.10.3, `.prettierrc.json` at the root | `cd server && npm run format:check`; `cd client && npm run format:check` | local; CI, first step of both jobs | `96bcd99` scripts and config, `2c756e7` CI step (17/12, Phúc) | run `49960740928` (17/12): 62 server and 36 client files not formatted; fixed by `6899ce5` ([server red](checks/phuc-pa5/server-format-red.txt), [client red](checks/phuc-pa5/client-format-red.txt) → [server green](checks/phuc-pa5/server-format-green.txt), [client green](checks/phuc-pa5/client-format-green.txt)) |
| Server linter | Node/ES-module JS in server/src and server/test; errors and warnings fail | Oxlint 1.94.0, server/.oxlintrc.json (Node globals) | `cd server && npm run lint` | local; configured in CI job server before tests | `304a67a` (15/12, Minh); CI step `29f217d` | Local lint exit 1 on three pre-existing unused parameters, then exit 0 after renaming them; [raw output](checks/minh-pa5/server-lint-red.txt) and [green output](checks/minh-pa5/server-lint-green.txt) |

A gate that cannot fail is not a gate. Weakening one to go green (test removed or `.skip`ped, assertion loosened, lint rule off, `eslint-disable`, a CI step that cannot fail) is forbidden by `AGENTS.md` unless the reason is written here or in that commit's message.

## 3. How to run them

From a fresh copy, with Node 22 (22.12+ for the lint tool; verified on 22.22.0) and an empty PostgreSQL 17 database:

```sh
git clone https://github.com/nguyenanhtuan2702/gradstudio-pa2-repo.git gradstudio && cd gradstudio
git checkout final
cd server && npm ci --ignore-scripts && cd ..
cd client && npm ci --ignore-scripts && cd ..
# Tests need only DATABASE_URL, pointing at an EMPTY test database: npm test wipes it and makes its own JWT_SECRET and VNPay test values.
export DATABASE_URL=postgres://user:pass@localhost:5432/gradstudio_test
```

Gates, one line each, from the repository root:

```sh
(cd server && npm run format:check)      # server formatter check
(cd server && npm run lint)              # server linter: warnings also fail
(cd server && npm test)                  # server tests
(cd client && npm run format:check)      # client formatter check
(cd client && npm run lint)              # client linter
(cd client && npm run build)             # client build
(cd client && npm run test:pa4)          # client UI tests (start the real API from server/)
node tools/contract-check-all.mjs        # contract: seeds and starts the API itself, port 3001 must be free
```

Every gate that needs a database wipes the one in `DATABASE_URL`, so run them one after another or give each its own empty database. To check one contract file by hand against a server you started: `node tools/contract-check.mjs --only 01-auth.md` (seed and restart before each file).

The workflow configures these eight gate commands on every push and pull request (subshells above keep the local shell at the root): <https://github.com/nguyenanhtuan2702/gradstudio-pa2-repo/actions>. These are the same commands as `AGENTS.md` ("Kiểm tra xong") and `.github/workflows/ci.yml`.

Local verification for Minh's changes before the delivery commits is documented in [checks/minh-pa5/README.md](checks/minh-pa5/README.md). It is not an Actions run or final-tag evidence. The server lint step ran on GitHub for the first time in run `49591320626` (`26aaa78`, 15/12), green. The initial delivery had no commits; the later git am request authorized separate delivery commits. These were prepared after the implementation and local checks, not recorded during those earlier steps.

Output of every gate on the final commit in a fresh copy: [`checks/gates-final.txt`](checks/gates-final.txt). Actions page: [`checks/ci-runs.png`](checks/ci-runs.png) (27/12, runs #1–#20; red #4 and #5, green again from #6). One run with its three jobs: [`checks/ci-run-jobs.png`](checks/ci-run-jobs.png) (#19, `2685b55`).

## 4. Rules file timeline

The rules file is `AGENTS.md` at the root. From PA#2 to PA#3 it was moved to `docs/pa2/AGENTS.md` and a new one started (`0283afa`, `e5a395d`). History: `git log --follow -p -- AGENTS.md`.

| Date | Commit | Author | Line added / changed / removed | Why (incident §5, AI-LOG entry, or team decision) |
|---|---|---|---|---|
| 2026-11-02 | `34d8ad2` | Tuấn | Created for PA#2: goals, fixed technology (no CSS/JS framework, no CDN or web fonts, no build step, no JavaScript), Never list (no backend, no real payment, no fake saving) | PA#2 rubric; team decision |
| 2026-11-04 | `44d248b` | Tuấn | Changed: the fixed-width example `width: 1200px` → `1280px`; a note on what JavaScript may be used for | Reason not recorded at the time; the commit message only says "Hoàn thành file index và bổ sung file css để thiết kế file index", and no AI-LOG entry mentions the rules file that day |
| 2026-11-04 | `5f36e04` | Tuấn | Technology section split into 2.1 HTML/CSS, 2.2 JavaScript, 2.3 dependencies, 2.4 run environment | Reason not recorded at the time; the commit message only says "Bổ sung và chỉnh sửa file agent" |
| 2026-11-05 | `e1ca74d` | Tuấn | Rewritten after the final brief: three screens, story data, states per page | The final GradStudio brief: AI-LOG 2026-11-05 "Dựng lại ba màn hình theo brief cuối" rebuilt the screens from it and says the final brief wins over the old `AGENTS.md`; the commit message only says "Update file agent" |
| 2026-11-06 | `31c856a` | Tuấn | Screen paths and who owns which page; the React allowance replaces "no framework" | AI-LOG 2026-11-06 "Đồng bộ tên thành viên và file HTML trong tài liệu": the ownership table was added to `README.md`, `AGENTS.md` and the other PA#2 documents |
| 2026-11-24 | `86227f8` | Tuấn | Added "PA#3 — React/API rules": `docs/api/` → mock → React order, relative `/api/...`, `MOCK_MODE`, `contract-check` on a fresh mock | PA#3 plan; AI-LOG 2026-11-24 "Chỉnh quy trình nghiệm thu theo nguyên tắc contract-first" |
| 2026-11-26 | `0283afa` | Tuấn | Root file removed; the PA#2 rules archived as `docs/pa2/AGENTS.md` | Repository clean-up for PA#3 (AI-LOG 2026-11-26 "Gom tài liệu PA#3 vào `docs/pa3/`") |
| 2026-12-01 | `e5a395d` | Tuấn | New PA#3 rules file; among others "Không tắt lint rule, thêm suppression, hoặc làm yếu test để đạt PASS" | Written during the PA#3 audit (AI-LOG 2026-11-30 "Audit và cleanup cấu trúc repository PA#3": "Tạo root `AGENTS.md` PA#3"). Why the lint/suppression line in particular was added is not recorded |
| 2026-12-10 | `db60bc7` | Tuấn | Rewritten for the Express server: stack, order `docs(api)` → `test` → `feat`, NEVER list (`.env`, `cors()`, string SQL, editing tests, install scripts, client money fields, uploads, stack traces, history rewrites), "done" check | PA#4 rubric (S1–S5, criterion 8) |
| 2026-12-10 | `dcdd432` | Tuấn | Added the root-files line; "move" files with `git mv` after writing it in `docs/pa3/REPOSITORY_CLEANUP_REPORT.md` | Root clean-up for PA#4 (`REPOSITORY_CLEANUP_REPORT.md` §6) |
| 2026-12-15 | `8d5ae66` | Tuấn | Added: PA#5 sources and "same commands in AGENTS.md, HARNESS.md §3 and CI"; never edit a handed-in AI-LOG entry; never weaken a gate to go green without a written reason; never bury a harness change in a feature commit | Team decision on reading the PA#5 rubric (criteria 2, 4, 6); AI-LOG 2026-12-15 "Dựng khung PA#5" |
| 2026-12-15 | `9565be8` | Tuấn | Changed: prompts go to `docs/pa5/brief.md`, log under `## PA#5`, each in its own commit; root files list the PA#5 hand-in; `BACKEND.md` kept at the root | PA#4 files moved to `docs/pa4/` (`4c5a99b`); team decision |
| 2026-12-15 | `4c9ff6c` | Tuấn | Added the client gate commands (`lint`, `build`, `test:pa4`) and "a new gate changes this file, HARNESS.md §3 and `ci.yml` together" | CI added in `ba2cc1e` |
| 2026-12-15 | `180e31b` | Tuấn | Added: never exclude a path by a bare name that is also a code folder; anchor it and check a fresh clone | Incident B (§5): `.gitignore` `uploads/` (fixed `2935e20`) and `robocopy /XD uploads` (AI-LOG 2026-12-15 "Tạo thư mục nộp bài") |
| 2026-12-15 | `f47fb63` | Minh | Added server `npm run lint` between install and tests; same command as the workflow and §3 | The new strict lint gate caught three unused parameters on the existing code; see local evidence and the PA#5 Minh log |
| 2026-12-17 | `f41729f` | Tuấn | Added `npm run format:check` to the server and client gate lines | Formatter gate added by Phúc in `96bcd99`, `2c756e7`; the three places must list the same commands |
| 2026-12-18 | `0ec1912` | Tuấn | Added: never edit `tools/contract-check.mjs`, the course's official tool; stop and ask instead | Incident G (§5): our patched copy (`b60a21b`, `ae2f29c`) drifted from the official tool, replaced in `25883bc` |
| 2026-12-24 | `04a0a5f` | Tuấn | Changed: the title says PA#4 → PA#6 instead of PA#4 only | Team decision: the file was out of date, it has held the PA#5 rules since `8d5ae66` |
| 2026-12-27 | `20e892a` | Tuấn | Added: never write into a component the data the API must send. Changed: the contract gate is one command, and client lint warnings fail | Incident J (§5), from the PA#3 feedback; gates changed in `15d9028`, `115992e`, `ef01996` |

The `f47fb63` row is the rules-only delivery commit created after the user requested git am. The gate, cleanup, CI, rules, evidence, dossier and log are separate delivery commits, but were packaged after implementation; this does not retroactively prove that each was committed when the original work happened.

Minh first gave the commits as `:/<message>` lookups because they were delivered with `git am` and the final hashes were not known yet; they are now on `main` and replaced by their hashes (`304a67a`, `29f217d`, `f47fb63`).

Every new change to `AGENTS.md`: its own commit, the reason in the message, and a row here the same day.

## 5. Self-review

Eleven incidents from PA#2, PA#3 and PA#4. An automated gate caught B, C and F, and the follow-up in E. Minh checked rows A, A2, D, F and H against the history and the dated log; evidence limits are explicit below.

| # | Milestone | What the assistant produced | What caught it | Fix commit | Rule added (row in §4) or why none | Owner |
|---|---|---|---|---|---|---|
| A | PA#2 | Three ARIA errors in page3.html, as reported in the 04/11 log: labels on generic divs and tabs without panels | Nu Checker, as recorded in AI-LOG 04/11; validator images exist in the historical tree | `54872a2` contains the corrected page and images; its parent is a placeholder, not the three-error version | Existing PA#2 rules required valid HTML/Nu Checker; no incident-specific new rule is evidenced. This is a reported incident, not a separately committed failing page; see A2 for a directly visible ARIA fix | Minh |
| A2 (separate) | PA#2 | booking.html gave a paragraph user-profile an aria-label forbidden for that role | Nu Checker error recorded in AI-LOG 06/11 Minh; checks/validator-booking.png and manual check in docs/pa2/checks | `e3bad4c`: the parent has the attribute and the fix removes it | No new rule needed: PA#2 AGENTS.md already required zero Nu Checker errors. This is the 06/11 paragraph-label issue, not a re-description of the three 04/11 errors | Minh |
| B | PA#4 | `.gitignore` line `uploads/` not anchored, so `server/src/uploads/` was never committed | `npm ci --ignore-scripts` + `npm test` on a clean `git worktree` | `2935e20` | `180e31b`: never exclude a path by a bare name that is also a code folder (the same mistake came back on 15/12 with `robocopy`) | Tuấn |
| C | PA#4 | S2 test regex too broad, flagged `jwt.sign(…, { algorithm: 'HS256' })` | `npm test` red after the scaffold, at `src/auth/jwt.js` | `8810b35` (the test was committed red in `daa750e`; the scaffold moved the sign/verify options into `SIGN_OPTIONS`/`VERIFY_OPTIONS`) | none new: the test was left as committed, as the existing rule "never edit a test to make it pass" (`db60bc7`) requires (AI-LOG 2026-12-10) | Tuấn |
| D | PA#4 | sendRequest compared a repeat wish with the old request instead of the latest proposal, according to the 10–11/12 log | The log reports two R2-request-revision failures; the regression cases are present in Git | `e611471` contains both the regression file and corrected comparison against previous.day/proposal time | No new rule proven for this incident; test-first was already required. Test and code arrived together in this commit, so this row does not claim a separate historical red test commit | Minh |
| E | PA#4 | `PaymentResultPage` used `confirmedKeyRef`, causing React StrictMode cleanup to leave it stuck on "Đang xác minh"; `BookingPage` still sent `{ scenario }` (server `400`) and called `navigate()` on the external VNPay URL (`1323b7c^`). Fix `1323b7c` then called `setIsConfirming(true)` synchronously in `useEffect`, triggering `react(set-state-in-effect)` | Browser (`npm run dev` under React StrictMode) + server `400` (`CHANGELOG-NOI-BO.md` 13/12, Tuấn); then `cd client && npm run lint` (`oxlint`) caught `PaymentResultPage.jsx:68` | `1323b7c` (`pendingConfirmRef` promise reuse, `{}` body, `window.location.assign()`); `eeceda6` (derived `isConfirming` from `outcome` keyed by `requestKey` to clear the lint warning) | None added to `AGENTS.md`: `docs/api/07-payments.md` and `AGENTS.md` already forbade `scenario`/fake gateway, and the existing `client npm run lint` gate (`oxlint`, `22a47a9`) caught the follow-up `set-state-in-effect` automatically | Phúc |
| F | PA#4 | Customer chat held users FOR UPDATE before the conversation; booking creation held the conversation before a users FK check | Automated real-HTTP/PostgreSQL test `1684d7f`; rechecked on 15/12: 500/deadlock at the test commit, then green after the fix | `08f9f23`: users FOR NO KEY UPDATE keeps routing serialized and permits the FK KEY SHARE lock; test unchanged | Existing transaction/ownership/test-first constraints were sufficient; no new AGENTS.md rule is recorded for this incident. Regression remains in the server test gate | Minh |
| G | PA#4 | our own rewrite of `contract-check.mjs` differed from the official tool | official tool run on 14/12 | `25883bc` | `0ec1912`: never edit `tools/contract-check.mjs`; if it looks wrong, stop and ask (our copy had been patched in `b60a21b`, `ae2f29c`) | Tuấn |
| H | PA#3 | Helper useSlot was interpreted as a React Hook in an event handler, according to AI-LOG 27/11 Minh | The dated log reports npm run lint / rules-of-hooks catching it; no raw red log or CI run from that day is retained | `a2c37ba` has the final fillProposal helper; the log entry is present in `f12bfb0`. No useSlot state/rename diff was found in the reachable SchedulePanel history | Existing client/.oxlintrc.json from `22a47a9` already made rules-of-hooks an error. No extra rule needed; do not attribute the later AGENTS.md suppression rule to this incident without evidence | Minh |
| I | PA#3 | Day 3 customer UI (`9e507b0^`) pre-selected `initialSelectedIds = ['photo-1']` in `BookingPhotoGallery` (contract specifies `selectedPhotoIds: []`), used non-contract `remindersSample` / `scheduledAtLabel` in `BookingPage`, and prioritized `selectedPackageName` over `preferredShootType` in `CustomerChatSection` so customers could not change the package dropdown | Contract/code review of Day 3 customer UI against `docs/api/03-chat.md` and `04-bookings.md` (AI-LOG 2026-11-27 Phúc), verified afterwards with Chrome Headless and `oxlint` (0 warnings, 0 errors) | `9e507b0` (`fix(customer): sua chon goi chat, schema reminders va selectedPhotoIds - Phuc`, direct diff on all 3 files) | None needed: PA#3 `AGENTS.md` (`86227f8`, 24/11) already required contract-first alignment with `docs/api/` | Phúc |
| J | PA#3 | `HomePage.jsx` carried the description, picture and text alternative of the three services in the component (`servicePresentation`), and repeated the Premium package's "2 giờ chụp và 30 ảnh chỉnh"; a new service would have shown neither | The lecturer's PA#3 feedback (27/12) on texts written into components, then a search of `client/src`; no gate of ours looked for it | `e6acb7e`; test `9b32950` committed red first (server catalogue and home page) | `20e892a`: never write API data into a component; extend the contract first (`d7994d5`) | Tuấn |

### Evidence notes for Minh's incidents

- **A versus A2:** `git show 54872a2^:page3.html` is a 31-line placeholder; `git show 54872a2:page3.html` shows the final groups/buttons, not a diff removing the three reported errors. Do not invent a committed red HTML state. The separate `git show e3bad4c -- booking.html` directly removes aria-label from a paragraph; the image/manual check were added in that commit. Nu Checker was not rerun today.
- **D:** `git log --follow -- server/test/R2-request-revision.test.js` introduces the file in `e611471`; `git show e611471 -- server/src/conversations/service.js server/test/R2-request-revision.test.js` contains both. The old log's pre-commit failure is reported, not established as a separately runnable old commit. The PA#4 audit note remains untouched.
- **F:** `1684d7f` is an ancestor of `08f9f23`. The diff between them changes the row-lock mode, not the concurrency test. The exact old test was rerun on PostgreSQL 17 in isolated historical worktrees and a dedicated test DB on 15/12: [red](checks/minh-pa5/f-history-red.txt), [green](checks/minh-pa5/f-history-green.txt). This is today's reproduction, not a newly invented run from December 13.
- **H:** the initial committed SchedulePanel already says fillProposal; no useSlot version was found in that reachable file history to check out. `f12bfb0` records the lint failure and rename in AI-LOG. This proves a recorded local lint incident, not a CI failure or a visible rename commit. On 27/12 the name was put back in a scratch copy of `a2c37ba`: the linter stops with the same `rules-of-hooks` error ([red](checks/tuan-pa5/client-lint-red.txt)); this is a rebuilt run, not the original one. The root-rules rationale stays 'not recorded' where the earlier timeline says so.
- These entries cross PA#2, PA#3 and PA#4. F supplies directly reproducible automated failure evidence; A and H retain their limits instead of inflating the claim. No earlier AI-LOG entry, submitted file, test or commit was changed to improve the story.

### Evidence notes for Phúc's incidents

- **E (`1323b7c` and `eeceda6`):** `git show 1323b7c` removes `depositScenario` / `navigate()` in `BookingPage.jsx` and switches `PaymentResultPage.jsx` from `confirmedKeyRef` to `pendingConfirmRef`; `git show eeceda6` then replaces synchronous `setIsConfirming(true)` / `setConfirmError(null)` inside `useEffect` with derived state from `outcome` keyed by `requestKey` so `oxlint` reports 0 warnings on `PaymentResultPage.jsx`.
- **I (`9e507b0`):** `git show 9e507b0` directly removes `initialSelectedIds = ['photo-1']`, `remindersSample`, and the `selectedPackageName` override across the three customer files; the commit includes both the before and after states in Git history.


## 6. Human gates

Steps not handed to the assistant (cannot be undone with one command, plus work deliberately kept human-only):

| Step | Who | Recorded in |
|---|---|---|
| Push to `main` (only after the member's explicit approval; assistants stop before pushing) | Tuấn, Phúc, Minh | Git commit/push history; `AGENTS.md` & `AI-LOG.md` (e.g. 2026-12-15 Minh, 2026-12-18 Phúc) |
| `npm run seed` / `npm test` wipe the database in `DATABASE_URL` (tests restricted to empty `gradstudio_test`; `tools/contract-check-all.mjs` refuses to start without an explicit `DATABASE_URL`) | Tuấn, Phúc, Minh | `AGENTS.md`, `HARNESS.md` §3, `docs/pa4/HUONG-DAN-CHAY.md` §3, `.github/workflows/ci.yml` (`postgres:17` test service) |
| Registering VNPay sandbox merchant account and typing the NCB test card on the real sandbox page (never live gateway, never assistant-driven) | Phúc, Tuấn | `AGENTS.md` NEVER list; `AI-LOG.md` 2026-12-10 & 2026-12-14 (Phúc: merchant registration, `GS-1003` 30% & `GS-1001` 70% sandbox payments), 2026-12-15 T11 (Tuấn, `Tool: none`) |
| Managing secrets in `marking.env` and `server/.env` (`JWT_SECRET`, `VNP_TMN_CODE`, `VNP_HASH_SECRET`, DB password — transferred out-of-band, never in git) | Phúc (`marking.env` setup/parity), Tuấn, Minh | `.gitignore` (`.env`, `.env.*`, `marking.env`, `*.env`, `!.env.example`), `server/.env.example` (empty secret placeholders), `server/test/S2-secrets.test.js`, `AGENTS.md` NEVER list, `AI-LOG.md` 2026-12-13 T9 (`git log --all -S` verified clean) |
| Sending reminder e-mails (`npm run reminders` pointed only at local Mailpit `127.0.0.1:1025` or fake SMTP in tests; never real external addresses) | Phúc, Tuấn | `server/.env.example`, `server/test/R9-reminders.test.js`, `AI-LOG.md` 2026-12-14 (Phúc Mailpit run) |
| Rewriting shared git history (`force-push`, `squash`, history rebase breaking `docs(api) → test → feat` order) — forbidden | Tuấn, Phúc, Minh | `AGENTS.md` NEVER list, `docs/pa5/PhanCongPA5.md` §4 |
| Work deliberately kept from the assistant (and rejected assistant suggestions) | Tuấn, Phúc, Minh | `AI-LOG.md` 2026-12-15 T11 (`Tool: none`: Tuấn ran G1–G11 manually on `client/dist` with NCB test card); `AI-LOG.md` 2026-12-10 & 2026-12-14 (Phúc: VNPay sandbox registration & browser card entry); `Rejected` lines in `AI-LOG.md` (2026-12-14 & 2026-12-15 Tuấn refusing assistant card entry / out-of-scope UI edits; Phúc & Minh checking `git diff -- server/test` to reject unsolicited test changes) |

No secret was ever committed (S2 check, `AI-LOG.md` 2026-12-13 T9; `git log --all --name-only` lists no `.env` or `marking.env`). `server/.env.example` leaves every secret empty; harmless settings such as `PORT` and the local placeholder `DATABASE_URL` keep an example value.

## 7. What we would change

On our next project the first gate would be a CI workflow on the very first commit that installs from the lockfile on a clean checkout (`npm ci --ignore-scripts`) and runs the format check, the linter and the tests on every push. We built the gates in the wrong order: the server started on 10/12, but CI first ran on 15/12, the server linter arrived on 15/12 and the formatter on 17/12. Each late gate cost us something a day-one gate would have caught for free: the scaffold `8810b35` was committed without `server/src/uploads/` while the author's machine stayed green because the files were on disk (incident B), the strict linter found unused parameters only after the code was written (`a04c1e6`), and the formatter turned CI red until one 98-file commit (`6899ce5`) reformatted all three members' folders and had to be checked file by file. With the four commands in place before the first feature, every later rule in `AGENTS.md` would have had an automated check behind it from the start. The three paragraphs below are each member's own view; all three name the same first gate.


**Minh's contribution:** On the next project I would put server lint and the existing tests in CI before the first server feature. The strict lint command found unused callback parameters immediately, and the concurrency regression demonstrated a failure that a successful build would miss. I would keep the same commands in the rules file and run guide and record each real failure when it happens. This is my contribution to §7, not a decision recorded on behalf of the whole team.

**Tuấn's contribution:** The gate I would set up first is the CI workflow itself, on the first commit, running `npm ci --ignore-scripts`, the format check and the tests on a clean checkout. Our server started on 10/12 but CI only ran on 15/12. On the first day the scaffold commit `8810b35` left out `server/src/uploads/` because of an unanchored `.gitignore` line, and my machine stayed green because the files were on disk; only a manual run in a clean worktree showed 13 of 15 tests red (incident B, fixed in `2935e20`). A CI run on that push would have caught it with nobody needing to remember. Adding the formatter last also cost us: Prettier arrived on 17/12, the next two CI runs went red, and the fix `6899ce5` rewrote 98 files across all three members' folders, 26 of them tests, which then had to be checked line by line to show it was layout only. Set up on day one, both would have cost nothing. I would also run the contract check in CI against a seeded server from the start: until 27/12 it was the one gate that ran only when someone started it by hand.

**Phúc's contribution:** On the next project I would set up the formatter check (`prettier --check`) together with CI from the very first commit and verify React effects under StrictMode on the real build early. Adding Prettier near the end turned CI red across 98 files (`6899ce5`), and an initial StrictMode/lint gap on `PaymentResultPage.jsx` required two follow-up fixes (`1323b7c`, `eeceda6`). Having format, lint, and tests run automatically on every push from day one keeps diffs small and catches StrictMode/hook issues immediately.
