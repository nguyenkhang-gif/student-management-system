# Handover

Cập nhật: 2026-12-26. Nhánh: `feat/m2-catalog` (đã push, chưa mở PR). Đang ở **M2, bước 5**: còn phần xóa môn (`DELETE /courses/:id`).

Trạng thái dưới đây có thể đã cũ, nên kiểm tra `git status`, code và test trước khi tin.

## Mở session mới

> Đọc docs/HANDOVER.md, docs/README.md và docs/m2/README.md. Tôi đang làm M2 bước 5: viết DELETE `/courses/:id`. Hướng dẫn và review, không tự sửa code.

- Trả lời bằng tiếng Việt. Người học tự viết backend; Claude giao đề, review, viết test để người học đọc. **Không sửa code khi chưa được yêu cầu rõ ràng.**
- Review: nêu lỗ hổng, vì sao sai và hướng sửa. Người học tự sửa.
- Xin "doc" thì đưa link tài liệu chính thức. Xin "code ví dụ" thì đưa code trong chat, không sửa file.
- Người học hay hỏi "đã note chưa": lệnh hoặc quyết định mới thì ghi vào docs.
- Web do agent viết (herdr, xem mục Web). Commit và PR không thêm dòng ghi công (attribution).
- **Trước khi merge `main` vào nhánh, báo những thay đổi có thể làm hỏng cách người học đang thử API** (ví dụ đổi tên trường JSON làm hỏng script Postman).

## Tài liệu M2

[docs/m2/README.md](m2/README.md) là cửa vào: 10 quyết định, thứ tự 8 bước, link tới PRD, ERD, API, MIGRATION và STEP-2. Tất cả đã **duyệt**.

## Đã xong

- **M1 API:** PR #5. **Sửa API cho web** (token camelCase): PR #6. **M1 web:** PR #9. Cả ba đã merge vào `main`.
- **M2 bước 1:** `eef4a47` (bảng `Course`, `CoursePrerequisite`, 2 migration), `ed5577c` (docs M2).
- **M2 bước 2:** `42b8f2e` (POST, GET danh sách), `f3191a7` (GET `/:id`, PATCH). 85 test courses qua.
  - `GET /courses`: phân trang, `search` theo mã hoặc tên, xếp theo `code`. Người không phải ADMIN luôn bị gán `active = true` trong service.
  - `GET /courses/:id`: kèm `prerequisites` và `requiredBy` dạng mảng phẳng. Môn ngừng dùng trả 404 với người không phải ADMIN.
  - `PATCH /courses/:id`: chỉ `name`, `credits`. Dùng `@ValidateIf((_, v) => v !== undefined)` thay `@IsOptional()` để `null` bị 400. Bắt `P2025` thành 404.
- **M2 bước 3:** `407469d`. Hàm thuần `hasCycle(courseId, newPrereqIds, edges)` trong `src/courses/prerequisite-cycle.ts`, DFS bằng stack và `visited`. 18 test qua.
- **M2 bước 4:** `aeca64f`. `prerequisiteIds` trong POST và PATCH, chạy trong `$transaction` có khóa `pg_advisory_xact_lock(1000)`. **Mọi thao tác đổi tiên quyết hoặc `active` phải dùng đúng số 1000.** 133 test courses qua.
  - PATCH: `undefined` là giữ nguyên, `[]` là xóa hết, nên không được viết `?? []`.
  - Tìm vòng bằng `findMany` mọi cặp rồi gọi `hasCycle`. Đổi sang recursive CTE để sau, xem issue #11.
- **M2 bước 5, phần 1:** `ab4b2ec`. PATCH nhận `active`, đúng COU-6 và COU-7, lỗi 409 kèm mã môn. 147 test courses qua. Tách thành endpoint riêng hay không: issue #12.
- `f75c095`: merge `origin/main` (gồm PR #6) vào `feat/m2-catalog`.
- **Seed dev:** `prisma/seed-dev.ts` có 8 môn (`CS101`, `CS102`, `CS201`, `CS202`, `CS301`, `MA101`, `MA102`, `CS199` ngừng dùng) và 7 cặp tiên quyết, dùng `upsert`. Chạy trong `apps/api`: `npx tsx prisma/seed-dev.ts`.

## Việc tiếp theo

1. **Dọn `courses.controller.ts`:** xóa khối `@Post("") updateWithId` (khai báo `POST /courses` lần thứ hai, không bao giờ chạy) và `console.log("mail")`. Trong `courses.service.ts`, `update` còn lấy khóa hai lần (vô hại), bỏ lần thứ hai trong khối `prereIds`.
2. **Bước 5, phần còn lại**, theo COU-8 trong [m2/PRD.md](m2/PRD.md):
   - DELETE: 204. Còn môn nào cần nó, kể cả môn đã ngừng dùng, thì 409 kèm mã môn. Không có môn thì 404.
   - Lấy khóa `1000` trước khi đọc.
3. `GET` đang lệch với [m2/API.md](m2/API.md): danh sách phải kèm `prerequisites`; `requiredBy` chỉ trả cho giáo vụ.
4. Bước 6 đến 8: integration test (issue #10) → seed ít nhất 10 môn (đang có 8) → trang web.
5. **Chưa chốt:** API.md đòi 409 nêu đường đi của vòng (`CS101 → CS201 → CS101`), còn `hasCycle` chỉ trả boolean. Đang tạm trả câu chung.
6. Chưa bàn: PRD phòng học và học kỳ (phần còn lại của M2).

## Việc nhỏ còn treo

- `app.controller.spec.ts` hỏng từ trước: test mẫu chưa cung cấp `PrismaService` cho `AppService`.
- `main` có 12 commit mới hơn (PR #9), nên merge `origin/main` trước khi mở PR.
- Lint chưa sạch: nhiều lỗi prettier, khoảng 25 lỗi `no-unsafe` / `unnecessary-assertion` trong các file spec Claude viết. Người học để sau.
- `list-course.dto.ts` còn trường thừa `name!: boolean`.
- Chưa chốt: ADMIN không gửi `active` thì thấy gì; PATCH body rỗng `{}`; có ẩn môn ngừng dùng trong `requiredBy` không; ghi quy ước "API dùng camelCase" vào PRD.
- M1: ô integration test trong M1.md (chuyển sang issue #10); thử web bằng tài khoản giáo vụ thật.

Issue mở: #3 (argon2), #4 (dọn refresh token), #7 (`CHECK` với Prisma), #8 (Prisma 8 sau MVP), #10 (integration test với PostgreSQL thật), #11 (tìm vòng bằng CTE), #12 (tách endpoint ngừng dùng môn).

## Web

- Agent `web` chạy bằng herdr: space `studentmanage`, terminal `t20`, Opus effort low. Cấu hình trong `.agents/` (không nằm trong git), gọi qua `~/.agent-teams/bin/team -C .agents ...`. Session tài khoản khác có thể không dùng được agent này.
- Trang môn học (`/admin/courses`) là bước 8 của M2, theo PRD.md mục 6 đến 8.

## Bẫy

- Chạy `npx prisma ...` **trong `apps/api`**. Chạy ở thư mục gốc thì npx đòi cài `prisma@8.0.0-rc` → chọn `n`.
- Prisma 7: `migrate dev` không tự `generate`. `CHECK` phải viết tay trong file migration.
- **Không sửa migration đã chạy**, kể cả một dòng trống: checksum lệch thì Prisma đòi reset. Muốn đổi gì thì tạo migration mới. Prisma đòi reset thì **dừng lại**, không reset.
- Prisma: `update` và `findUniqueOrThrow` ném `P2025`, trùng unique ném `P2002`. Không bắt thì API trả 500.
- `ValidationPipe` không bật `enableImplicitConversion`: query string luôn là chuỗi (cần `@Transform`), body JSON giữ nguyên kiểu. Không bật `forbidNonWhitelisted`, nên trường lạ bị bỏ âm thầm.
- JSON của API dùng camelCase (`accessToken`, `refreshToken`). Postman: body phải chọn **raw → JSON**, chọn Text thì body thành `{}` và PATCH trả 200 mà không đổi gì.
- Gói: `@nestjs/jwt` 11, `@nestjs/config` 4, `@nestjs/swagger` 11.4.8, `prisma` 7.10.1. Bản mới hơn chỉ có ESM hoặc là bản thử nghiệm.
- `npx jest`: test mẫu `app.controller.spec.ts` hỏng từ trước, không liên quan.

## Máy local

- `.env` và `apps/api/.env` không nằm trong git. Không đưa mật khẩu seed, token hay `JWT_SECRET` vào chat. `source .env` lỗi vì có dòng `PORT ` (gọi nhầm lệnh `port` của MacPorts).
- Bật DB: `docker compose up -d --wait` ở thư mục gốc. Lỗi `P1001` nghĩa là DB chưa bật.
- Dữ liệu Docker có database của dự án khác. **Không** purge hay reset Docker.
- API của người học chạy ở cổng 3000, đừng tắt.

## Còn nợ từ M0

`.env.example`, hàm `validate` biến môi trường, loại `prisma` và `prisma7.config.ts` khỏi `tsconfig.build.json`, thử tắt rồi bật DB khi API đang chạy.
