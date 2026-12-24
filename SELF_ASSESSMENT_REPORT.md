# Self-assessment — PA#5

Submitted by:
- 23120184 — Nguyễn Anh Tuấn
- 23120330 — Lê Công Phúc
- 24120090 — Đặng Hồng Minh

Total I claim: 92 / 100

| Criterion | Max | I claim | Evidence |
|---|---|---|---|
| 1. The rules file and how it changed | 15 | 14 | `AGENTS.md` có stack, thứ tự làm việc, lệnh kiểm tra, quy ước và danh sách NEVER riêng cho sản phẩm này. `HARNESS.md` §4 có một dòng cho mỗi commit của file, từ `34d8ad2` (02/11) đến nay. Các dòng truy được về sự cố hoặc nhật ký: `180e31b` (sự cố B), `0ec1912` (sự cố G), `86227f8` (AI-LOG 2026-11-24). Chưa 15: ba thay đổi cũ (`44d248b`, `5f36e04`, một phần `e5a395d`) không được ghi lý do lúc đó, §4 nói rõ điều này; file dài khoảng 1.000 từ, hơi quá hai phút đọc. |
| 2. Gates that run and can fail | 25 | 23 | `server/` có formatter, linter, test; `client/` có formatter, linter, build, test giao diện. Bảy lệnh giống nhau ở `HARNESS.md` §3, `AGENTS.md` và `.github/workflows/ci.yml`. CI đỏ ở run `49960740928` (`2c756e7`), xanh lại nhờ `6899ce5` ở run `50244141913`: `checks/ci-runs.png`. Kết quả trên commit cuối: `checks/gates-final.txt`. Không test nào bị bỏ qua, không luật lint nào bị tắt. Chưa 25: lần đỏ của client build là phép thử có chủ đích (`checks/tuan-pa5/`); linter của client vẫn cho qua cảnh báo (còn một: `resultFor`); CI đến 15/12 mới có; contract check chưa nằm trong CI. |
| 3. Self-review: what the harness caught | 25 | 24 | `HARNESS.md` §5 có mười sự cố thuộc PA#2, PA#3 và PA#4, mỗi sự cố ghi rõ cách phát hiện và commit. Gate tự động bắt được: B (`npm test` trên worktree sạch, sửa ở `2935e20`, thêm luật `180e31b`), C (`npm test`, `8810b35`), F (test đồng thời `1684d7f`, sửa ở `08f9f23`, output đỏ và xanh trong `checks/minh-pa5/`). Bảy trong mười sự cố (A2, B, C, E, F, G, I) lần theo được trong commit, nhiều hơn mức ba sự cố đề yêu cầu. Chưa 25: với A, D và H, bản bị lỗi chưa từng được commit nên chỉ có nhật ký ghi lại; §5 nói rõ điều này. |
| 4. `AI-LOG.md` for the whole project | 20 | 18 | Một file cho PA#2, PA#3, PA#4 và PA#5, có ngày, công cụ, yêu cầu, Changed và Rejected; cả ba thành viên đều có mục của mình. Không dòng nào đã nộp ở PA#4 (`39c7a80`) bị xóa: `git diff 39c7a80 HEAD -- AI-LOG.md` chỉ có dòng thêm. Chưa 20: khi dời thư mục, `337de34` đã sửa đường dẫn trong năm dòng cũ của PA#2 và PA#3 (nội dung các mục vẫn như cũ; dòng đính chính ngày 24/12/2026 ghi lại đường dẫn gốc); vài mục thời đầu còn sơ sài. |
| 5. Human gates | 10 | 9 | `HARNESS.md` §6: push, reset database, thanh toán sandbox, bí mật, e-mail nhắc lịch, viết lại lịch sử; mỗi việc ghi ai làm và ghi ở đâu. Việc không giao cho trợ lý: đi hết G1–G11 chính thức bằng thẻ thử (`Tool: none`, AI-LOG 2026-12-15). Không commit nào chứa `.env` hay `marking.env`; các biến bí mật trong `server/.env.example` để trống. Chưa 10: `server/.env.example` vẫn có giá trị mặc định cho các thiết lập vô hại như `PORT`; luật về push và reset database chưa có hook chặn. |
| 6. Commit history of the harness | 5 | 4 | Ở PA#5, mỗi thay đổi rules file, gate, workflow hay nhật ký là một commit riêng, message nêu lý do (`ba2cc1e`, `304a67a`, `96bcd99`, `180e31b`, `0ec1912`). Chưa 5: 27 commit từ PA#2 đến PA#4 trộn rules file hoặc nhật ký với code (ví dụ `86227f8`, `28f94ef`); vài message PA#2 còn chung chung. Bốn commit tài liệu chưa push được tạo lại một-một ngày 18/12 để bỏ dòng đồng tác giả (hash cũ và mới ghi ở AI-LOG 2026-12-19). |
| **Total** | **100** | **92** | |

## What I did not manage

- **CI ngay từ đầu.** Server bắt đầu ngày 10/12 còn CI đến 15/12 mới có, nên CI không kiểm được những commit server đầu tiên, và sự cố B phải chạy tay mới thấy.
- **Lần đỏ thật cho mọi gate.** Client build chỉ có một phép thử có chủ đích; lần đỏ đầu của server lint và lỗi `useSlot` là ở máy cá nhân, không phải trên CI.
- **Tách commit harness trước PA#5.** Đến 14/12, thay đổi nhật ký và rules file vẫn hay đi chung với code. Nhóm không viết lại lịch sử đã push để che điều này.
- **Contract check trong CI.** Công cụ này cần server đang chạy với dữ liệu seed, nên vẫn phải có người chạy tay.

## What I would do differently

Đưa CI (cài sạch, format check, lint, test) vào ngay commit đầu tiên (`HARNESS.md` §7); ghi lý do của mỗi luật ngay hôm thêm luật; tách commit nhật ký khỏi commit code từ ngày đầu.
