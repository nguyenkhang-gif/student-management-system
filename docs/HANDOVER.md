# Handover

Cập nhật: 2026-12-18. Nhánh: `feat/m2-catalog`. Đang ở **M2, bước 2**: viết `POST /courses`.

Trạng thái dưới đây có thể đã cũ, nên kiểm tra `git status`, code và test trước khi tin.

## Mở session mới

> Đọc docs/HANDOVER.md, docs/README.md và docs/m2/README.md. Tôi đang làm M2 bước 2, sửa `POST /courses` cho qua hết test. Hướng dẫn và review, không tự sửa code.

- Trả lời bằng tiếng Việt. Người học tự viết backend; Claude giao đề, review, viết test để người học đọc. **Không sửa code khi chưa được yêu cầu rõ ràng.**
- Review: nêu lỗ hổng, vì sao sai và hướng sửa. Người học tự sửa.
- Người học hay hỏi "đã note chưa": lệnh hoặc quyết định mới thì ghi vào docs.
- Web do agent viết (herdr, xem mục Web). Commit và PR không thêm dòng ghi công (attribution).

## Tài liệu M2

[docs/m2/README.md](m2/README.md) là cửa vào: 10 quyết định, thứ tự 8 bước, link tới PRD, ERD, API, MIGRATION và STEP-2. Tất cả đã **duyệt**.

## Đã xong

- **M1 API:** merge ở PR #5.
- **M1 web:** 11 commit trên nhánh `feat/m1-web`, **chưa push**. Đã thử đăng nhập, đăng xuất, đổi mật khẩu với API thật. Chưa thử bằng tài khoản giáo vụ thật.
- **M2 bước 1** (đã commit trên `feat/m2-catalog`, chưa push):
  - `eef4a47`: bảng `Course`, `CoursePrerequisite` và 2 migration `add_course`, `add_course_checks`. Đã áp dụng vào DB local; đã thử tín chỉ 0, trùng mã, môn cần chính nó đều bị DB từ chối.
  - `ed5577c`: toàn bộ docs M2.

## Đang làm dở (chưa commit)

`apps/api/src/courses/`: module đã nối vào `AppModule`. Có 2 file test do Claude viết: `courses.service.spec.ts` và `courses.controller.spec.ts`.

`npx jest courses` hiện **23 qua, 3 hỏng**. Còn phải sửa:

1. `courses.controller.ts`: bỏ `@HttpCode(200)` ở `@Post()` để trả 201.
2. `create-course.dto.ts`: `name` thiếu `@IsNotEmpty()`, nên tên rỗng hoặc toàn khoảng trắng vẫn lọt.

Lỗi nhỏ, test không bắt:
- Câu báo trùng trong service vẫn chép từ users: `'Email or code already exists'`.
- Hàm controller tên `createUser`, nên đổi thành `create`.
- `@Get()` rỗng với `query: any`: xóa tạm hoặc viết luôn.
- Import thừa trong DTO, controller.

Đã sửa đúng: bỏ `findUnique`, tạo thẳng rồi bắt `P2002` (để PostgreSQL xử lý hai người tạo cùng mã).

## Việc tiếp theo

1. Qua hết 26 test của `create`, rồi commit.
2. `GET /courses/:id`, `GET /courses`, `PATCH /courses/:id`. Bẫy và tiêu chí "Xong khi" trong [STEP-2.md](m2/STEP-2.md). Viết xong từng endpoint thì Claude review và viết test.
3. Bước 3 đến 8 theo [m2/README.md](m2/README.md): hàm tìm vòng, tiên quyết kèm khóa, ngừng dùng và xóa, integration test, seed, trang web.
4. Chưa bàn: PRD phòng học và học kỳ (phần còn lại của M2).

## Việc chờ người học

- **Merge [PR #6](https://github.com/nguyenkhang-gif/student-management-system/pull/6)** (`fix/auth-contract`): sửa API đăng nhập cho web. `feat/m2-catalog` tạo từ `main` nên chưa có phần sửa này. Sau khi merge: `git merge origin/main` vào `feat/m2-catalog`.
- Push `feat/m1-web` và mở PR vào `main`: chưa duyệt. Nhánh này xếp chồng trên `fix/auth-contract`.

Issue mở: #3 (argon2), #4 (dọn refresh token), #7 (`CHECK` với Prisma), #8 (cân nhắc Prisma 8 sau MVP).

## Web

- Agent `web` chạy bằng herdr: space `studentmanage`, terminal `t20`, Opus effort low. Cấu hình trong `.agents/` (không nằm trong git), gọi qua `~/.agent-teams/bin/team -C .agents ...`. Session tài khoản khác có thể không dùng được agent này.
- Plan và PRD các trang M1 web: `docs/M1-WEB.md`, **chỉ có trên** `fix/auth-contract` và `feat/m1-web`.
- Trang môn học (`/admin/courses`) là bước 8 của M2, theo PRD.md mục 6 đến 8.

## Bẫy

- Chạy `npx prisma ...` **trong `apps/api`**. Chạy ở thư mục gốc thì npx đòi cài `prisma@8.0.0-rc` → chọn `n`.
- Prisma 7: `migrate dev` không tự `generate`. `CHECK` phải viết tay trong file migration.
- **Không sửa migration đã chạy**, kể cả một dòng trống: checksum lệch thì Prisma đòi reset. Muốn đổi gì thì tạo migration mới. Prisma đòi reset thì **dừng lại**, không reset.
- Gói: `@nestjs/jwt` 11, `@nestjs/config` 4, `@nestjs/swagger` 11.4.8, `prisma` 7.10.1. Bản mới hơn chỉ có ESM hoặc là bản thử nghiệm.
- `npx jest`: test mẫu `app.controller.spec.ts` hỏng từ trước, không liên quan.

## Máy local

- `.env` và `apps/api/.env` không nằm trong git. Không đưa mật khẩu seed, token hay `JWT_SECRET` vào chat.
- Bật DB: `docker compose up -d --wait` ở thư mục gốc. Lỗi `P1001` nghĩa là DB chưa bật.
- Dữ liệu Docker có database của dự án khác. **Không** purge hay reset Docker.
- API của người học chạy ở cổng 3000, đừng tắt.

## Còn nợ từ M0

`.env.example`, hàm `validate` biến môi trường, loại `prisma` và `prisma7.config.ts` khỏi `tsconfig.build.json`, thử tắt rồi bật DB khi API đang chạy.
