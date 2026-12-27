# Self-assessment — PA#5

Submitted by:
- 23120184 — Nguyễn Anh Tuấn
- 23120330 — Lê Công Phúc
- 24120090 — Đặng Hồng Minh

Total I claim: 86 / 100

| Criterion | Max | I claim | Evidence |
|---|---|---|---|
| 1. The rules file and how it changed | 15 | 13 | `AGENTS.md` có stack, lệnh kiểm tra (giống `HARNESS.md` §3 và CI), quy ước và danh sách NEVER riêng cho sản phẩm này. `HARNESS.md` §4 có một dòng cho mỗi commit của file, từ `34d8ad2` (02/11) đến nay. Dòng truy được về sự cố: `180e31b` (sự cố B), `0ec1912` (sự cố G); về nhật ký: `86227f8` (AI-LOG 2026-11-24). Trừ 2: file dài hơn 1.000 từ, quá mức hai phút đọc; ba thay đổi cũ (`44d248b`, `5f36e04`, một phần `e5a395d`) không được ghi lý do lúc đó. |
| 2. Gates that run and can fail | 25 | 23 | Tám lệnh format, lint, test, build, contract check giống nhau ở `HARNESS.md` §3, `AGENTS.md` và `.github/workflows/ci.yml`; đều qua trên bản clone mới: `checks/gates-final.txt`. CI đỏ ở run `49960740928` (`2c756e7`), xanh lại nhờ `6899ce5` ở run `50244141913`: `checks/ci-runs.png`; đủ ba job ở run `52083655319` (`2685b55`): `checks/ci-run-jobs.png`. Mỗi gate có một lần đỏ ghi ở §2; contract check đỏ ở `d7994d5`, xanh lại ở `e6acb7e`. Không test nào bị bỏ qua, không luật lint nào bị tắt; cảnh báo lint cũng làm đỏ. Trừ 2: CI đến 15/12 mới có, contract check đến 27/12 mới vào CI; client build chỉ có lần đỏ do thử có chủ đích (`checks/tuan-pa5/`). |
| 3. Self-review: what the harness caught | 25 | 23 | `HARNESS.md` §5 có mười một sự cố thuộc PA#2, PA#3 và PA#4, mỗi sự cố ghi cách phát hiện, commit và luật thêm sau đó hoặc lý do không cần. Gate tự động bắt được: B (`npm test` trên worktree sạch, sửa ở `2935e20`, thêm luật `180e31b`), C (`npm test`, `8810b35`), F (test đồng thời `1684d7f` đỏ, sửa ở `08f9f23`, output trong `checks/minh-pa5/`), và lỗi thứ hai của E (lint, `eeceda6`). Trừ 2: với A, D và H, bản bị lỗi chưa từng được commit nên chỉ có nhật ký ghi lại; phần lớn sự cố không sinh ra luật mới. §5 nói rõ cả hai điều. |
| 4. `AI-LOG.md` for the whole project | 20 | 16 | Một file cho PA#2 đến PA#5, đúng thứ tự ngày, có công cụ và yêu cầu; cả ba thành viên đều có mục. Không dòng nào đã nộp ở PA#4 (`39c7a80`) bị xóa: `git diff 39c7a80 HEAD -- AI-LOG.md` chỉ có dòng thêm. Trừ 4: hơn 20 mục PA#3 không có dòng Rejected; hai mục 2026-12-10 và một mục 2026-12-13 dẫn mã commit không có trong repo (đính chính ngày 27/12 ghi mã đúng); `337de34` đã sửa đường dẫn trong năm dòng cũ (đính chính ngày 24/12). |
| 5. Human gates | 10 | 8 | `HARNESS.md` §6: push, reset database, thanh toán sandbox, bí mật, e-mail nhắc lịch, viết lại lịch sử; mỗi việc ghi ai làm và ghi ở đâu. Việc không giao cho trợ lý: đi hết G1–G11 bằng thẻ thử (`Tool: none`, AI-LOG 2026-12-15). Không commit nào chứa `.env` hay `marking.env`. Trừ 2: không có hook chặn push và reset database, chỉ có luật; `server/.env.example` để trống các bí mật nhưng vẫn có giá trị mẫu cho thiết lập thường như `PORT`. |
| 6. Commit history of the harness | 5 | 3 | Ở PA#5, mỗi thay đổi rules file, gate, workflow hay nhật ký là một commit riêng, message nêu đổi gì (`ba2cc1e`, `304a67a`, `96bcd99`, `180e31b`, `0ec1912`). Trừ 2: 25 commit từ PA#2 đến PA#4 trộn rules file hoặc nhật ký với code (ví dụ `86227f8`, `28f94ef`); vài message PA#2 còn chung chung (`e1ca74d`). Bốn commit tài liệu chưa push được tạo lại một-một ngày 18/12 để bỏ dòng đồng tác giả (ghi ở AI-LOG 2026-12-19). |
| **Total** | **100** | **86** | |

## What I did not manage

- **CI ngay từ đầu.** Server bắt đầu ngày 10/12 còn CI đến 15/12 mới có, nên CI không kiểm được những commit server đầu tiên, và sự cố B phải chạy tay mới thấy.
- **Lần đỏ thật cho mọi gate.** Chạy lại linter của client trên cả 40 commit từng đổi code, test hay cấu hình của `client/` theo cấu hình lúc đó (cảnh báo chưa làm đỏ) không ra commit nào đỏ, vì lỗi được sửa trước khi commit. Lần đỏ đầu của server lint và lỗi `useSlot` là ở máy cá nhân, không phải trên CI.
- **Tách commit harness trước PA#5.** Đến 14/12, thay đổi nhật ký và rules file vẫn hay đi chung với code. Nhóm không viết lại lịch sử đã push để che điều này.
- **Contract check trong CI từ sớm.** Đến 27/12 mới đưa vào CI; trước đó phải có người chạy tay, nên không ai chắc nó được chạy ở mỗi lần push.
- **Dữ liệu viết sẵn trong component.** Không gate nào của nhóm bắt được lỗi này; nhóm chỉ sửa sau khi đọc nhận xét PA#3 của thầy (sự cố J).
- **Mã commit trong nhật ký.** Vài mục của tháng 12 ghi mã commit ở máy người làm; khi đưa vào `main` mã đổi mà nhật ký không cập nhật. Đến 27/12 mới đính chính. Với hai mục 2026-12-10, test và code vào `main` chung một commit, nên lịch sử không chứng minh được test đỏ có trước.

## What I would do differently

Đưa CI (cài sạch, format check, lint, test) vào ngay commit đầu tiên (`HARNESS.md` §7); ghi lý do của mỗi luật ngay hôm thêm luật; tách commit nhật ký khỏi commit code từ ngày đầu.
