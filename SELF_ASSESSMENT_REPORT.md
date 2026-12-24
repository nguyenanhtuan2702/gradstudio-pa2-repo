# Self-assessment — PA#5

Submitted by:
- 23120184 — Nguyễn Anh Tuấn
- 23120330 — Lê Công Phúc
- 24120090 — Đặng Hồng Minh

Total I claim: 86 / 100

| Criterion | Max | I claim | Evidence |
|---|---|---|---|
| 1. The rules file and how it changed | 15 | 13 | `AGENTS.md`: stack, order of work, commands, conventions and a NEVER list about this product. `HARNESS.md` §4 has a row for each of its commits from `34d8ad2` (02/11) on. Lines that trace to an incident or a log entry: `180e31b` (incident B), `0ec1912` (incident G), `86227f8` (AI-LOG 2026-11-24). Not 15: the reason for three older changes (`44d248b`, `5f36e04`, part of `e5a395d`) was not recorded at the time, and §4 says so; the file is about 1,000 words, long for a two-minute read. |
| 2. Gates that run and can fail | 25 | 22 | Formatter, linter and tests for `server/`, and formatter, linter, build and UI tests for `client/`: `HARNESS.md` §2–§3, the same seven commands in `AGENTS.md` and `.github/workflows/ci.yml`. CI red run `49960740928` (`2c756e7`), turned green by `6899ce5` in run `50244141913`: `checks/ci-runs.png`. Final output: `checks/gates-final.txt`. No test skipped, no lint rule switched off. Not 25: the red run of the client build is a deliberate probe (`checks/tuan-pa5/`), the client linter lets warnings through (one, `resultFor`), CI only started on 15/12, and the contract check is not in CI. |
| 3. Self-review: what the harness caught | 25 | 22 | `HARNESS.md` §5: ten incidents from PA#2, PA#3 and PA#4, each with its check and commit. Caught by an automated gate: B (`npm test` on a clean worktree, fixed in `2935e20`, rule `180e31b`), C (`npm test`, `8810b35`), F (concurrency test `1684d7f`, fixed in `08f9f23`; red and green output in `checks/minh-pa5/`). Not 25: for A, D and H the failing version was never committed, so only the log shows it; §5 says so. |
| 4. `AI-LOG.md` for the whole project | 20 | 17 | One file with PA#2, PA#3, PA#4 and PA#5, dated, with tool, request, Changed and Rejected; all three members have entries. Nothing handed in with PA#4 (`39c7a80`) was removed: `git diff 39c7a80 HEAD -- AI-LOG.md` only adds lines. Not more: `337de34` changed file paths inside five handed-in PA#2 and PA#3 lines when the files moved (corrected by a dated note, 2026-12-24), and some early entries are thin. |
| 5. Human gates | 10 | 9 | `HARNESS.md` §6: push, database reset, sandbox payment, secrets, reminder e-mails and history rewrites, with who and where recorded. Kept from the assistant: the official G1–G11 walk with the test card (`Tool: none`, AI-LOG 2026-12-15). No `.env` or `marking.env` in any commit; the secret variables in `server/.env.example` are empty. Not 10: most of these gates are rules and habits; no hook stops a push or a database reset. |
| 6. Commit history of the harness | 5 | 3 | In PA#5 each change to the rules file, a gate, the workflow or the log is its own commit with its reason (`ba2cc1e`, `304a67a`, `96bcd99`, `180e31b`, `0ec1912`). Not more: 27 commits from PA#2 to PA#4 mix the rules file or the log with code (e.g. `86227f8`, `28f94ef`), and some PA#2 messages are vague. Four unpushed documentation commits were recreated one for one on 18/12 to drop a co-author line (old and new hashes in AI-LOG 2026-12-19). |
| **Total** | **100** | **86** | |

## What I did not manage

- **CI from the start.** The server began on 10/12 and CI on 15/12, so CI never saw the first server commits, and incident B was found by hand.
- **A real red run for every gate.** The client build has only a deliberate probe, and the first server-lint and `useSlot` failures were local, not CI runs.
- **Separate harness commits before PA#5.** Until 14/12 log and rules changes often travelled with the code they described. We did not rewrite the pushed history to hide it.
- **The contract check in CI.** It needs a seeded, running server, so someone still has to start it by hand.

## What I would do differently

Put CI with a clean install, the format check, the linter and the tests in the first commit (`HARNESS.md` §7), write the reason for each rule on the day it is added, and commit the log separately from the code from the first day.
