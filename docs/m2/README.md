# M2: Môn học

Trạng thái: **đã duyệt** · Ngày: 2026-12-16
Chi tiết hóa phần "Môn học" của [M2.md](../M2.md). Phòng học và học kỳ chưa bàn, sẽ viết sau.

## Đọc theo thứ tự

1. File này: các quyết định và thứ tự làm.
2. [PRD.md](PRD.md): mục tiêu, quy tắc, từng chức năng, màn hình và câu thông báo.
3. [ERD.md](ERD.md): bảng, cột, ràng buộc trong database.
4. [API.md](API.md): endpoint, mã lỗi, cách tìm vòng, khóa và test.
5. [MIGRATION.md](MIGRATION.md): các lệnh tạo bảng, dùng ở bước 1.
6. [STEP-2.md](STEP-2.md): hướng dẫn viết module `courses`, dùng ở bước 2.

## Các quyết định

| # | Câu hỏi | Quyết định |
|---|---|---|
| 1 | Xóa môn | Chưa ai dùng thì xóa hẳn. Đã dùng thì chỉ "ngừng dùng" |
| 2 | Sửa tín chỉ | Khóa khi môn đã có lớp học phần (làm ở M3) |
| 3 | Mã môn | Tự viết hoa và cắt khoảng trắng. Không sửa được sau khi tạo |
| 4 | Giới hạn tín chỉ | Số nguyên từ 1 đến 10 |
| 5 | Lưu môn tiên quyết | Gửi cả danh sách, API thay danh sách cũ |
| 6 | Hai giáo vụ lưu cùng lúc | Dùng một khóa chung trong transaction |
| 7 | Ai được xem | Mọi vai trò xem môn đang dùng. Môn ngừng dùng chỉ giáo vụ thấy |
| 8 | Ngừng dùng môn đang là tiên quyết | Chặn |
| 9 | Xóa môn đang là tiên quyết | Chặn |
| 10 | Đổi tiên quyết khi đã có người đăng ký | Chỉ áp dụng cho lượt đăng ký sau đó (làm ở M5) |

Sáu quyết định bổ sung nằm ở [PRD.md](PRD.md) mục 9.

**Ngoài phạm vi:** khoa, ngành, chương trình đào tạo, kiểu tiên quyết "A hoặc B", môn học song song, import Excel. Vì chưa có ngành, sinh viên xem được mọi môn đang dùng. Việc **đăng ký** mới bị giới hạn bởi tiên quyết, tín chỉ và trùng lịch.

## Thứ tự làm

Mỗi bước nên là một commit chạy được. Chủ dự án viết backend, agent viết web.

| Bước | Làm gì | Xong khi |
|---|---|---|
| 1 | Schema và migration cho 2 bảng | Thử thêm trùng mã, tín chỉ 0 và A cần A bằng SQL: DB đều từ chối |
| 2 | Tạo, xem, sửa môn, **chưa có** tiên quyết | Phân trang, tìm kiếm, trùng mã trả 409, sinh viên không ghi được |
| 3 | Hàm thuần tìm vòng | Unit test qua, không cần DB |
| 4 | Gắn tiên quyết vào tạo và sửa, kèm khóa | Vòng bị chặn, "kim cương" được lưu |
| 5 | Ngừng dùng, dùng lại, xóa | Đúng quy tắc COU-6 đến COU-8 |
| 6 | Integration test với PostgreSQL thật | Hai yêu cầu cùng lúc: chỉ một cái thành công |
| 7 | Seed ít nhất 10 môn, vài môn có tiên quyết | Chạy lại nhiều lần không tạo trùng |
| 8 | Trang quản lý môn học | Theo mục 6 đến 8 của PRD.md |

Bước 3 không phụ thuộc bước nào, nên làm lúc nào cũng được.
