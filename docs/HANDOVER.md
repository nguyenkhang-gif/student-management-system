# Handover

Cập nhật: 2026-12-13. Nhánh: `feat/m1-auth`. Đang ở **M1**, yêu cầu 3 và 4 trong [M1.md](M1.md).

Trạng thái dưới đây có thể đã cũ, nên kiểm tra `git status` và code trước khi tin.

## Mở session mới

> Đọc docs/HANDOVER.md, docs/README.md, docs/PRD.md và docs/M1.md. Tôi đang viết `JwtAuthGuard`. Hướng dẫn và review, không tự sửa code.

Trả lời bằng tiếng Việt. Cách làm việc nằm trong [README.md](README.md). Khi người học xin "doc" thì đưa link tài liệu chính thức; khi xin "code ví dụ" thì đưa code trong chat.

## Đã xong

- Schema và migration `init_v1`, đã áp dụng vào DB local.
- Seed tạo giáo vụ đầu tiên (`npx prisma db seed`).
- Đã cài `class-validator`, `class-transformer`, `@nestjs/swagger`.
- Khung `AuthModule`. `AuthController` và `AuthService` còn trống.
- `LoginDto`, `ChangePasswordDto`.
- Decorator `@Public(true)`, `@Roles([...])`, `@CurrentUser()`.

**Toàn bộ phần M1 này chưa commit.**

## Đang làm dở

`apps/api/src/auth/guards/jwt-auth.guard.ts`: đã đọc nhãn `@Public()` và lấy `request`.

- **Guard hiện luôn `return true`**, tức là chưa chặn ai. Chưa được đăng ký global.
- Còn thiếu: lấy token từ header `Authorization` → `JwtService.verifyAsync` → gán `request.user`. Thiếu token hoặc token sai thì `401`.
- Nên import `Reflector` từ `@nestjs/core`, không phải `@nestjs/core/services`.
- `roles.guard.ts` còn trống.

## Việc tiếp theo

1. Xóa code mẫu: `app.controller.ts`, `app.service.ts`, `app.controller.spec.ts`, `test/app.e2e-spec.ts`. Gỡ khỏi `AppModule`.
2. Commit migration, seed và khung auth.
3. Tạo migration mới: `RefreshToken.token` → `tokenHash @unique`; `mustChangePassword` mặc định `true`. Không sửa `init_v1`.
4. Nền API: gắn `ValidationPipe` trong `main.ts` (chưa gắn thì DTO chưa có tác dụng), exception filter chung, Swagger.
5. `POST /auth/login`: sai email và sai mật khẩu trả cùng một `401`.
6. Cấp JWT, viết xong `JwtAuthGuard`, đăng ký bằng `APP_GUARD` trong `AuthModule`. Gắn `@Public(true)` cho login, refresh và `/health`.
7. Refresh và logout → đổi mật khẩu (AUTH-3) → `RolesGuard` (đăng ký sau `JwtAuthGuard`) → quản lý tài khoản → FE.

## Thiết kế

Đã theo:

- Guard và decorator của đăng nhập nằm trong `src/auth/`. Thứ dùng chung, không thuộc nghiệp vụ nào, nằm trong `src/common/`.
- `AuthService` và `UsersService` gọi thẳng `PrismaService`, không gọi lẫn nhau.

Claude đề xuất, **người học chưa chốt**:

- Access token là JWT 15 phút. Refresh token là chuỗi ngẫu nhiên 7 ngày, lưu dạng băm, xoay vòng; dùng lại token cũ thì thu hồi mọi phiên của người đó.
- Refresh token để trong cookie `httpOnly`.
- Bỏ `email` khỏi `AuthUserPayload`.
- Giữ NestJS 11 và npm. PRD và M0 vẫn ghi NestJS 12 và pnpm.

## Còn nợ từ M0

Các ô trong M0.md đã được tick, nhưng những việc này chưa có trong repo hoặc chưa kiểm tra:

- `apps/web` (Next.js).
- `.env.example`.
- Hàm `validate` cho biến môi trường.
- Loại `prisma` và `prisma7.config.ts` trong `tsconfig.build.json`. Thiếu nó, build ra `dist/src/main.js` và `npm run start:prod` sẽ lỗi.
- Claude chưa thử tắt rồi bật lại DB trong lúc API đang chạy.

## Bẫy phiên bản

Kiểm tra trên npm ngày 2026-12-13. Nhiều bản mới nhất chỉ có ESM và làm Jest lỗi trong dự án này.

| Gói | Dùng | Tránh |
|---|---|---|
| `@nestjs/jwt` (**chưa cài**) | `11.0.2` | 12 (ESM) |
| `@nestjs/config` | 4 | 12 (ESM) |
| `@nestjs/swagger` | `11.4.8` | 12 (chỉ cho NestJS 12) |
| `prisma` | `7.10.1` | `latest` (bản thử nghiệm 8) |

Prisma 7: `migrate dev` không tự chạy `generate`, nên sửa schema xong phải chạy cả hai.

## Kết quả kiểm tra gần nhất

- `npx tsc --noEmit`: không lỗi.
- `npx jest`: 3 passed, 1 failed. Lỗi ở `app.controller.spec.ts` (code mẫu), hết khi làm việc số 1.

## Máy local

- `.env` và `apps/api/.env` không nằm trong git. Sang máy khác thì phải tạo lại.
- Dữ liệu Docker có database của dự án khác. **Không** purge hay reset Docker.
