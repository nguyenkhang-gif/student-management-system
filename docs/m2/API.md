# Kỹ thuật: API, vòng tiên quyết, khóa và test

Quy tắc COU-1 đến COU-9 nằm ở [PRD.md](PRD.md) mục 5. Bảng và cột nằm ở [ERD.md](ERD.md).

## 1. API

| Method | Đường dẫn | Ai | Trả về |
|---|---|---|---|
| GET | `/courses` | Mọi vai trò | 200, `{ data, meta }` giống `/users` |
| GET | `/courses/:id` | Mọi vai trò | 200, kèm `prerequisites` và `requiredBy` |
| POST | `/courses` | Giáo vụ | 201 |
| PATCH | `/courses/:id` | Giáo vụ | 200 |
| DELETE | `/courses/:id` | Giáo vụ | 204 |

**`GET /courses`**
- Tham số: `page`, `limit`, `search` (mã hoặc tên), `active`.
- Xếp theo `code`. Mã là duy nhất nên một dòng không xuất hiện ở hai trang.
- Người không phải giáo vụ luôn chỉ nhận môn đang dùng, dù gửi `active=false`.
- Mỗi môn có kèm `prerequisites`, để hiện trên bảng.

```json
{
  "data": [
    {
      "id": "<uuid>", "code": "CS201", "name": "Cơ sở dữ liệu", "credits": 3, "active": true,
      "prerequisites": [{ "id": "<uuid>", "code": "CS101", "name": "Nhập môn" }]
    }
  ],
  "meta": { "page": 1, "limit": 10, "total": 12, "totalPages": 2, "hasNextPage": true, "hasPrevPage": false }
}
```

**`GET /courses/:id`**
- `prerequisites`: các môn cần qua trước. `requiredBy`: các môn đang cần môn này. Mỗi phần tử gồm `id`, `code`, `name`.
- `requiredBy` chỉ trả cho giáo vụ.
- Người không phải giáo vụ mở môn đã ngừng dùng thì nhận 404.

**`POST /courses`**

```json
{ "code": "cs201", "name": "Cơ sở dữ liệu", "credits": 3, "prerequisiteIds": ["<uuid>"] }
```

**`PATCH /courses/:id`**
- Nhận `name`, `credits`, `active`, `prerequisiteIds`. Trường nào không gửi thì giữ nguyên.
- Web chỉ gửi trường đã đổi. Nếu luôn gửi cả `prerequisiteIds`, sửa tên một môn đã ngừng dùng có thể bị 400, vì tiên quyết của nó cũng có thể đã ngừng dùng.
- `prerequisiteIds` **không gửi** là giữ nguyên. Gửi `[]` là xóa hết. Hai trường hợp này khác nhau.
- `code` không nằm trong DTO, nên `whitelist` tự bỏ qua nếu client gửi lên.

**Lỗi**

| Tình huống | Mã |
|---|---|
| Thiếu trường, sai mã, tên hoặc tín chỉ, `prerequisiteIds` bị lặp | 400 |
| Môn tiên quyết không tồn tại hoặc đã ngừng dùng | 400 |
| Trùng mã | 409 |
| Tạo thành vòng | 409, nêu đường đi, ví dụ `CS101 → CS201 → CS101` |
| Ngừng dùng hoặc xóa môn đang được cần | 409, nêu mã các môn đang cần |
| Dùng lại môn có tiên quyết đã ngừng dùng | 409 |
| Không có quyền ghi | 403 |
| Không tìm thấy môn | 404 |

## 2. Vòng tiên quyết

| Trường hợp | Hợp lệ? |
|---|---|
| CSDL cần Nhập môn | Có |
| A cần A | Không |
| A cần B, B cần A | Không |
| A cần B, B cần C, C cần A | Không |
| D cần B và C, cả B và C đều cần A ("kim cương") | Có. Học được theo thứ tự A → B, C → D |

**Cách kiểm tra:** từ mỗi môn tiên quyết mới, đi tiếp theo các môn tiên quyết của nó. Gặp lại môn đang sửa thì có vòng.

- Viết thành hàm thuần nhận danh sách cặp (môn, tiên quyết), để test không cần DB.
- Khi sửa môn, bỏ các cặp cũ của môn đó trước khi kiểm tra, vì chúng sắp bị thay.
- Ghi nhớ môn đã đi qua, để "kim cương" không bị duyệt lặp.
- Tạo môn **mới** thì không thể có vòng, vì chưa môn nào cần nó.

## 3. Hai giáo vụ lưu cùng lúc

Một người lưu "A cần B", người kia lưu "B cần A". Cả hai cùng đọc dữ liệu cũ nên đều thấy hợp lệ, lưu xong thì thành vòng. `$transaction` thường không chặn được việc này.

Thứ tự bắt buộc trong transaction:
1. Lấy khóa: `SELECT pg_advisory_xact_lock(<số tự chọn>)`.
2. Đọc các môn và cặp tiên quyết.
3. Kiểm tra quy tắc.
4. Lưu. Transaction kết thúc thì khóa tự trả.

Đọc trước khi lấy khóa thì vẫn lỗi. Mọi thao tác đổi **tiên quyết** hoặc **trạng thái dùng** đều phải lấy cùng khóa này. Nếu không, một người có thể ngừng dùng môn A đúng lúc người kia chọn A làm tiên quyết.

Với Prisma, gọi câu lấy khóa bằng `$executeRaw`, vì nó không trả dữ liệu cần đọc.

## 4. Test

**Unit (hàm tìm vòng):** năm trường hợp ở mục 2, sửa môn khi danh sách cũ và mới khác nhau, và đồ thị rỗng.

**Integration (PostgreSQL thật):**
- `cs101` và ` CS101 ` trùng nhau: lần hai trả 409.
- Tín chỉ 0, 11 và 1.5 bị từ chối.
- Vòng ba môn bị chặn và **danh sách cũ còn nguyên**.
- `prerequisiteIds` không gửi thì giữ nguyên, gửi `[]` thì xóa hết.
- Hai yêu cầu cùng lúc "A cần B" và "B cần A": đúng một cái thành công.
- Ngừng dùng, dùng lại và xóa theo COU-6, COU-7, COU-8.
- Sinh viên tạo môn: 403. Sinh viên không thấy môn ngừng dùng, kể cả khi gửi `active=false`.
