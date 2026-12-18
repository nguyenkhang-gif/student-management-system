# Tài liệu dự án

[PRD.md](PRD.md) là nguồn chính cho phạm vi và quy tắc nghiệp vụ. Nếu đề bài và PRD khác nhau thì theo PRD.

## Tiến độ

Trạng thái: chưa làm · đang làm · chờ review · xong

| Mốc | Nội dung | Trạng thái |
|---|---|---|
| [M0](M0.md) | Dựng nền dự án | đang làm ([còn nợ](HANDOVER.md#còn-nợ-từ-m0)) |
| [M1](M1.md) | Tài khoản, đăng nhập, phân quyền | API xong, web chờ PR |
| [M2](M2.md) | Môn học, phòng, học kỳ | đang làm |
| [M3](M3.md) | Lớp học phần, thời khóa biểu | chưa làm |
| [M4](M4.md) | Đăng ký học phần | chưa làm |
| [M5](M5.md) | Điểm và GPA | chưa làm |
| [M6](M6.md) | Docker image, Compose, CI | chưa làm |
| [M7](M7.md) | Kubernetes local | chưa làm |

Làm theo thứ tự, vì mốc sau dùng kết quả của mốc trước.

## Mở session mới

Đang làm dở thì đọc [HANDOVER.md](HANDOVER.md) trước.

Mở session trong thư mục này rồi nhắn, ví dụ:

> Đọc docs/README.md, docs/PRD.md và docs/M3.md. Tôi đang làm M3, bước 4. Review giúp tôi phần chặn trùng phòng.

## Cách làm việc

- Người học tự viết BE, FE và test.
- Claude giao đề, gợi ý và review. **Không sửa code khi chưa được yêu cầu rõ ràng** ("can thiệp đi").
- Khi review: nêu vấn đề, vì sao nó sai và gợi ý hướng sửa, chưa đưa lời giải ngay. Đối chiếu với mục "Test bắt buộc" và "Xong khi" của mốc.
- Quyết định mới hoặc thay đổi quy tắc thì cập nhật vào PRD.
