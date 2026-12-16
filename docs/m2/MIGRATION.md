# Các lệnh tạo migration

## Bước 0: bật database

Mở Docker Desktop, rồi chạy ở **thư mục gốc** dự án:

```bash
docker compose up -d --wait
```

Gặp lỗi `P1001: Can't reach database server` nghĩa là database chưa bật.

## Bước 1 đến 7

Chạy trong `apps/api`, đúng thứ tự. Sau bước 4, nhờ review file SQL rồi mới chạy bước 5.

| # | Lệnh | Để làm gì | Đụng tới database? |
|---|---|---|---|
| 1 | `npx prisma format` | Căn lề `schema.prisma` | Không |
| 2 | `npx prisma validate` | Kiểm tra schema đúng cú pháp và quan hệ. Báo lỗi thì sửa, chưa đi tiếp | Không |
| 3 | `npx prisma migrate dev --create-only --name add_course` | Sinh file `prisma/migrations/<thời gian>_add_course/migration.sql`, chưa áp dụng vào bảng thật | Có, dùng database tạm để so sánh |
| 4 | Tự thêm SQL `CHECK` vào cuối file vừa sinh | Prisma schema không khai báo được `CHECK` | Không |
| 5 | `npx prisma migrate dev` | Chạy migration, tạo bảng thật | **Có** |
| 6 | `npx prisma generate` | Sinh lại Prisma Client để code dùng được `prisma.course`. Prisma 7 không tự chạy bước này | Không |
| 7 | `npx prisma migrate status` | Xác nhận mọi migration đã được áp dụng | Chỉ đọc |

## Bước 4: hai ràng buộc

Thêm vào cuối `prisma/migrations/<thời gian>_add_course/migration.sql`:

```sql
ALTER TABLE "Course" ADD CONSTRAINT "Course_credits_check" CHECK ("credits" BETWEEN 1 AND 10);
```

Ràng buộc thứ hai tự viết cho `CoursePrerequisite`: `courseId` khác `prerequisiteId`.

**Vì sao phải viết tay?** Prisma 7 không có cú pháp `CHECK` trong `schema.prisma`, nhưng vẫn chạy SQL tự viết trong file migration.

- DTO chỉ chặn dữ liệu đi qua API. Seed, SQL chạy tay và code gọi thẳng Prisma không qua DTO, nên cần `CHECK` làm lớp chặn cuối.
- Tên bảng và cột phải có dấu `"`. Không có thì PostgreSQL đổi thành chữ thường và không tìm thấy bảng.
- Ràng buộc này chỉ nằm trong file migration, nhìn schema không thấy. Vì vậy ghi comment trong schema: `credits Int // CHECK 1–10, xem migration add_course`.

## Sau bước 7: thử database có chặn không

```sql
INSERT INTO "Course" ("id", "code", "name", "credits", "updatedAt")
VALUES (gen_random_uuid(), 'TEST1', 'Thử', 0, now());
```

Phải tự điền `id` và `updatedAt`, vì hai giá trị này do Prisma tạo, không phải database.

- [ ] Tín chỉ 0 (lệnh trên): bị từ chối.
- [ ] Đổi tín chỉ thành 3: thêm được. Chạy lại lần nữa: bị từ chối vì trùng mã.
- [ ] Thêm vào `CoursePrerequisite` một dòng có `courseId` và `prerequisiteId` cùng là id của `TEST1`: bị từ chối.
- [ ] Xóa môn `TEST1` sau khi thử xong.

## Lưu ý

- `validate` chỉ kiểm tra cú pháp và quan hệ. Nó không biết thiết kế có đúng ý hay không, nên vẫn phải so với [ERD.md](ERD.md).
- **Sai ở bước 3, 4 (chưa chạy bước 5):** xóa thư mục migration vừa sinh, sửa schema rồi làm lại từ bước 3.
- **Sai sau bước 5:** không sửa file migration cũ. Sửa schema rồi tạo migration mới.
- Prisma hỏi **reset database** thì chọn không, vì reset xóa hết dữ liệu.
- Commit cả `schema.prisma` và thư mục migration.
