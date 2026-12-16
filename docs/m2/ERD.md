# ERD: Môn học

```mermaid
erDiagram
    Course ||--o{ CoursePrerequisite : "courseId (môn cần học)"
    Course ||--o{ CoursePrerequisite : "prerequisiteId (môn phải qua trước)"

    Course {
        uuid id PK
        string code UK
        string name
        int credits
        boolean active
        datetime createdAt
        datetime updatedAt
    }

    CoursePrerequisite {
        uuid courseId PK, FK
        uuid prerequisiteId PK, FK
    }
```

## Vì sao có 2 bảng?

Một môn có thể cần nhiều môn, và một môn có thể được nhiều môn khác cần. Đó là quan hệ **n–n của `Course` với chính nó**, nên cần một bảng nối.

Mỗi dòng của bảng nối là một câu: "`courseId` cần `prerequisiteId`". Ví dụ CSDL cần Nhập môn và Toán rời rạc:

| courseId | prerequisiteId |
|---|---|
| CSDL | Nhập môn |
| CSDL | Toán rời rạc |

## `Course`

| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | uuid | khóa chính | |
| `code` | text | duy nhất | Ví dụ `CS101`, luôn viết hoa |
| `name` | text | bắt buộc | Được trùng nhau |
| `credits` | int | `CHECK` từ 1 đến 10 | |
| `active` | boolean | mặc định `true` | `false` là ngừng dùng |
| `createdAt`, `updatedAt` | timestamp | | Giống các bảng đã có |

## `CoursePrerequisite`

| Cột | Ràng buộc | Khi môn bị xóa |
|---|---|---|
| `courseId` | khóa ngoại tới `Course` | `Cascade`: xóa CSDL thì các dòng "CSDL cần gì" mất theo |
| `prerequisiteId` | khóa ngoại tới `Course` | `Restrict`: không xóa được Nhập môn khi CSDL còn cần nó |

- **Khóa chính ghép** (`courseId`, `prerequisiteId`): DB tự chặn khai trùng.
- **`CHECK` hai cột khác nhau:** chặn A cần A.
- **Index riêng cho `prerequisiteId`:** để tìm nhanh "những môn nào đang cần môn này". Khóa chính ghép chỉ giúp tìm theo `courseId`.

## DB chặn được gì?

| Lỗi | Ai chặn |
|---|---|
| Trùng mã, trùng cặp tiên quyết, tín chỉ sai, A cần A | DB |
| Xóa môn đang là tiên quyết | DB (`Restrict`) |
| Vòng dài: A → B → A, A → B → C → A | Code, vì ràng buộc của DB chỉ nhìn một dòng |

Code vẫn nên kiểm tra trước để báo lỗi dễ hiểu. DB là lớp bảo vệ cuối cùng.

## Lưu ý với Prisma

- Prisma schema không khai báo được `CHECK`. Tạo migration bằng `npx prisma migrate dev --create-only`, thêm SQL `CHECK` vào file, rồi mới chạy migration.
- Hai khóa ngoại cùng trỏ tới `Course`, nên Prisma bắt đặt tên cho từng quan hệ bằng `@relation("...")`.
- Nếu Prisma hỏi **reset database** thì dừng lại, vì reset sẽ xóa hết dữ liệu.

## Nối với các mốc sau

- **M3:** `Course` 1–n `Section` (lớp học phần). Khóa ngoại dùng `Restrict`, nên môn đã có lớp sẽ không xóa được.
- **M5:** khi đăng ký, đọc `CoursePrerequisite` để kiểm tra sinh viên đã qua đủ môn chưa (ENR-5).
- **Nếu thêm ngành sau này:** thêm bảng `Program` và `ProgramCourse`, không phải sửa `Course`.
