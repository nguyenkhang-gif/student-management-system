# Bước 2: module `courses`, chưa có tiên quyết

**Mục tiêu:** tạo, xem, sửa môn qua API. Mẫu để làm theo: module `users`.
**Chưa làm ở bước này:** `prerequisiteIds` (bước 4), `active` trong PATCH và DELETE (bước 5), seed (bước 7).

## Thứ tự viết

| # | Việc | Thử được ngay |
|---|---|---|
| 1 | Tạo module, đăng ký vào `AppModule` | API khởi động không lỗi |
| 2 | `POST /courses` | Tạo `cs101`, database lưu `CS101` |
| 3 | `GET /courses/:id` | Xem lại môn vừa tạo |
| 4 | `GET /courses` | Phân trang, tìm kiếm, lọc |
| 5 | `PATCH /courses/:id` | Sửa tên, tín chỉ |
| 6 | Unit test cho service | `npx jest courses` |

Tạo khung, chạy trong `apps/api`:

```bash
npx nest g resource courses --no-spec
```

Chọn **REST API**, và chọn **No** khi hỏi sinh sẵn CRUD. File test tự thêm ở việc 6.

## Từng endpoint

### `POST /courses`: chỉ ADMIN, trả 201
- DTO: `code`, `name`, `credits`.
- `code`: cắt khoảng trắng và viết hoa bằng `@Transform`, rồi mới kiểm tra 2–20 ký tự gồm `A-Z`, `0-9`, `-`.
- `name`: cắt khoảng trắng, 1–200 ký tự. `credits`: số nguyên 1–10.
- Trùng mã: bắt `P2002`, trả 409. Làm giống `createUser`.

### `GET /courses/:id`: cả ba vai trò
- Không tìm thấy: 404.
- Không phải ADMIN mà môn đã ngừng dùng: cũng 404.

### `GET /courses`: cả ba vai trò
- DTO kế thừa `PaginationQueryDto`, thêm `search` và `active`.
- Tìm theo `code` hoặc `name`, không phân biệt hoa thường. Xếp theo `code`.
- Không phải ADMIN: luôn lọc `active = true`, bỏ qua giá trị client gửi.
- Trả `{ data, meta }` giống `/users`.

### `PATCH /courses/:id`: chỉ ADMIN, trả 200
- DTO chỉ có `name` và `credits`, đều không bắt buộc. Không có `code`.
- Không tìm thấy: bắt `P2025`, trả 404.

## Bẫy dễ dính

1. **`active=false` trên URL là chuỗi `"false"`**, mà `Boolean("false")` lại là `true`. Phải tự đổi: `"true"` thành `true`, `"false"` thành `false`, giá trị khác để `@IsBoolean()` báo 400.
2. **`@IsOptional()` bỏ qua cả `null`.** Gửi `{ "name": null }` sẽ lọt qua DTO, tới Prisma thì lỗi và API trả 500. Với PATCH, dùng `@ValidateIf((_, value) => value !== undefined)` thay cho `@IsOptional()`.
3. **`@Transform` nhận dữ liệu chưa kiểm tra.** Client gửi `code: 123` mà gọi thẳng `.trim()` thì API trả 500. Kiểm tra `typeof value === 'string'` trước, giống `ListUsersQueryDto`.
4. **Quên `@Roles([...])`** thì mọi người đều bị chặn. Endpoint GET cần ghi đủ ba vai trò.
5. **Lọc môn ngừng dùng phải nằm ở service**, không dựa vào việc web ẩn đi. Lấy vai trò bằng `@CurrentUser()`.

## Xong khi

- [ ] ` cs101 ` được lưu là `CS101`. Tạo lại `CS101`: 409.
- [ ] Tín chỉ 0, 11, 1.5 và `"3"`: 400. Tên chỉ có khoảng trắng: 400.
- [ ] `code: 123` trả 400, không phải 500.
- [ ] PATCH với `{ "name": null }`: 400. PATCH gửi `code`: mã không đổi.
- [ ] Sinh viên gọi POST hoặc PATCH: 403.
- [ ] Sinh viên gọi `GET /courses?active=false`: chỉ thấy môn đang dùng.
- [ ] `GET /courses?active=false` bằng ADMIN: chỉ thấy môn ngừng dùng.
- [ ] Id không tồn tại: 404. Id sai định dạng: 400.
- [ ] Unit test có các trường hợp: 409, 404, và lọc theo vai trò.

Để có môn ngừng dùng khi thử, sửa `active` bằng Postico, vì API chưa cho sửa ở bước này.
