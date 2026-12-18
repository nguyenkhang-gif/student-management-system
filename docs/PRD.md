# PRD: Hệ thống quản lý sinh viên

Trạng thái: **đã duyệt** · Ngày: 2026-12-13

## 1. Mục tiêu

1. Học backend NestJS bằng cách tự viết toàn bộ, từ yêu cầu đến triển khai.
2. Có một dự án portfolio chạy được, giải thích được từng quyết định thiết kế.

Đây không phải sản phẩm cho một trường thật: chỉ dùng dữ liệu giả.

**Cách làm việc:** người học tự viết BE, FE và test. Claude giao đề bài kèm tiêu chí hoàn thành, gợi ý và review. Claude chỉ viết code khi được yêu cầu rõ ràng.

## 2. Người dùng

| Vai trò | Làm được gì |
|---|---|
| **Giáo vụ** (admin) | Quản lý tài khoản, môn học, phòng, học kỳ, lớp học phần, lịch học. Khóa điểm và sửa điểm đã khóa. |
| **Giảng viên** | Xem lịch dạy và danh sách lớp của mình. Đặt cột điểm, nhập và công bố điểm cho lớp của mình. |
| **Sinh viên** | Đăng ký/hủy lớp, xem lịch học, điểm và GPA của chính mình. |

## 3. Thuật ngữ

- **Môn học (Course):** ví dụ "Cơ sở dữ liệu", 3 tín chỉ. Có thể có môn tiên quyết.
- **Lớp học phần (Section):** một lần mở môn học trong một học kỳ, có giảng viên và sĩ số.
- **Lịch tuần (Schedule):** mẫu lặp, ví dụ "Thứ 2, tiết 1–3, phòng A101".
- **Buổi học (Session):** một buổi cụ thể theo ngày, được sinh ra từ lịch tuần.
- **Đăng ký (Enrollment):** một sinh viên trong một lớp học phần.

## 4. Phạm vi MVP

### 4.1 Tài khoản
- Giáo vụ tạo, vô hiệu hóa và đặt lại mật khẩu tài khoản. Không có tự đăng ký.
- Người dùng đăng nhập, đăng xuất, và phải đổi mật khẩu ở lần đăng nhập đầu tiên.

### 4.2 Danh mục
- Giáo vụ quản lý môn học (kèm môn tiên quyết), phòng học và học kỳ.
- Học kỳ có ngày bắt đầu/kết thúc, thời gian mở/đóng đăng ký và số tín chỉ tối đa.

### 4.3 Lớp học phần và thời khóa biểu
- Giáo vụ mở lớp, gán giảng viên, đặt sĩ số và lịch tuần. Hệ thống sinh các buổi học.
- Giáo vụ đổi ngày, tiết, phòng hoặc hủy một buổi học.
- Giảng viên và sinh viên xem lịch của mình theo tuần.

### 4.4 Đăng ký học phần
- Sinh viên xem các lớp đang mở, số chỗ còn lại, đăng ký và hủy.
- Khi bị từ chối, sinh viên thấy lý do cụ thể.

### 4.5 Điểm
- Giảng viên đặt cột điểm có trọng số, nhập điểm nháp và công bố.
- Giáo vụ khóa điểm. Sinh viên xem điểm đã công bố, GPA học kỳ và GPA tích lũy.

### Ngoài phạm vi
Điểm danh, học phí, phụ huynh, tự động xếp lịch, danh sách chờ, rút môn (điểm W), email, đăng nhập Google, app mobile, nhiều trường dùng chung, import Excel, trang cấu hình thang điểm.

## 5. Quy tắc nghiệp vụ

Mỗi quy tắc có mã để test và commit tham chiếu tới.

### Lịch học
- **SCH-1:** Hai buổi học trùng nhau khi cùng ngày và có khoảng tiết giao nhau. Tiết 1–3 và 4–6 không trùng; 1–3 và 3–5 có trùng.
- **SCH-2:** Trùng **phòng** hoặc **giảng viên**: chặn.
- **SCH-3:** Đổi một buổi làm **sinh viên** bị trùng: cảnh báo kèm danh sách, giáo vụ xác nhận thì mới lưu.
- **SCH-4:** Lịch tuần bị khóa từ khi đợt đăng ký mở. Sau đó chỉ đổi được từng buổi.
- **SCH-5:** Buổi học đã hủy không tính khi xét trùng lịch.

### Đăng ký
- **ENR-1:** Sinh viên chỉ đăng ký và tự hủy khi đợt đăng ký đang mở.
- **ENR-2:** Số đăng ký còn hiệu lực **không bao giờ** vượt sĩ số, kể cả khi nhiều người bấm cùng lúc. Lớp đầy thì từ chối.
- **ENR-3:** Không được trùng lịch với lớp đã đăng ký.
- **ENR-4:** Tổng tín chỉ trong học kỳ không vượt mức tối đa (mặc định 24). Mức này phải đúng cả khi một sinh viên gửi nhiều yêu cầu cùng lúc. Không có mức tối thiểu.
- **ENR-5:** Phải qua mọi môn tiên quyết ở học kỳ trước, với điểm **đã khóa**.
- **ENR-6:** Không đăng ký hai lớp của cùng một môn trong một học kỳ. Được học lại cả môn đã qua.
- **ENR-7:** Hết đợt đăng ký, chỉ giáo vụ hủy được và phải ghi lý do.
- **ENR-8:** Giáo vụ hủy lớp thì đăng ký chuyển sang "đã hủy", không bị xóa. Sinh viên thấy thông báo trên trang lịch học.

### Điểm
- **GRD-1:** Mỗi lớp tự đặt cột điểm. Tổng trọng số phải đúng 100% thì mới công bố được.
- **GRD-2:** Vòng đời: **nháp → đã công bố → đã khóa**. Sinh viên không thấy điểm nháp.
- **GRD-3:** Điểm từng cột từ 0 đến 10. Điểm tổng kết làm tròn 1 chữ số thập phân.
- **GRD-4:** Phải nhập đủ điểm cho mọi sinh viên thì mới công bố được; vắng thi thì nhập 0.
- **GRD-5:** Khi đã công bố nhưng chưa khóa, giảng viên vẫn sửa được và mọi thay đổi đều được ghi lịch sử.
- **GRD-6:** Khi đã khóa, chỉ giáo vụ sửa được và bắt buộc ghi lý do.
- **GRD-7:** Lịch sử điểm ghi người sửa, thời điểm, giá trị cũ → mới và lý do. Không ai sửa hay xóa được lịch sử qua API.
- **GRD-8:** Từ 4.0 trở lên là qua môn.
- **GRD-9:** GPA tính theo trọng số tín chỉ, chỉ dùng điểm đã khóa.
- **GRD-10:** GPA học kỳ tính mọi môn trong kỳ. GPA tích lũy lấy **điểm cao nhất** của mỗi môn; môn trượt vẫn tính cho đến khi học lại.

Bảng quy đổi, là hằng số trong code:

| Thang 10 | Chữ | Thang 4 |
|---|---|---|
| 8.5 – 10 | A | 4.0 |
| 8.0 – 8.4 | B+ | 3.5 |
| 7.0 – 7.9 | B | 3.0 |
| 6.5 – 6.9 | C+ | 2.5 |
| 5.5 – 6.4 | C | 2.0 |
| 5.0 – 5.4 | D+ | 1.5 |
| 4.0 – 4.9 | D | 1.0 |
| 0 – 3.9 | F | 0 |

### Phân quyền
- **AUTH-1:** Giảng viên chỉ truy cập lớp mình dạy. Sinh viên chỉ truy cập dữ liệu của mình. Kiểm tra ở BE, không dựa vào việc FE ẩn nút.
- **AUTH-2:** Tài khoản bị vô hiệu hóa không đăng nhập và không làm mới token được.
- **AUTH-3:** Người dùng chưa đổi mật khẩu lần đầu chỉ gọi được API đổi mật khẩu, đăng xuất và xem thông tin của chính mình (`GET /auth/me`).

## 6. Mô hình dữ liệu (mức khái niệm)

Đây chưa phải schema. Cột, khóa, index và ràng buộc là bài tập của từng mốc.

- `User` 1–1 `Student` hoặc `Lecturer` (giáo vụ chỉ cần `User`)
- `User` 1–n `RefreshToken`
- `Course` n–n `Course` (tiên quyết)
- `Semester` 1–n `Section`; `Course` 1–n `Section`; `Lecturer` 1–n `Section`
- `Section` 1–n `Schedule`; `Section` 1–n `Session`; `Room` 1–n `Session`
- `Student` n–n `Section`, qua `Enrollment`
- `Section` 1–n `GradeComponent`; `Enrollment` × `GradeComponent` → `Score`
- `Score` 1–n `ScoreHistory`

## 7. Kỹ thuật

| Phần | Lựa chọn | Ghi chú |
|---|---|---|
| Runtime | Node 22 LTS | Máy đang có 22.23.4, đủ cho mọi gói bên dưới |
| Repo | pnpm workspace: `apps/api`, `apps/web` | Không dùng Nx/Turborepo. Cần cài pnpm |
| BE | NestJS 12, REST, OpenAPI | Controller → Service → Prisma |
| ORM | **Prisma 7.10.1, ghim cứng phiên bản** | Xem cảnh báo bên dưới |
| DB | PostgreSQL | Chạy bằng Docker |
| Ngôn ngữ | **TypeScript 6.0.x** | Xem cảnh báo bên dưới |
| FE | Next.js 16, TanStack Query 5 | Không viết lại nghiệp vụ trong Next.js |
| Triển khai | Docker Compose → CI → Kubernetes local (kind) | Cần cài kind. VPS + k3s là tùy chọn sau MVP |

**Cảnh báo phiên bản (kiểm tra trên npm ngày 2026-12-13):**
- Thẻ `latest` của `prisma` đang trỏ vào bản thử nghiệm `8.0.0-rc.43`, trong khi `@prisma/client` là `7.10.1`. Cài không ghi phiên bản sẽ bị lệch. Ghim cả hai ở `7.10.1`.
- TypeScript mới nhất là 7.0.2, nhưng template NestJS 12 dùng `^6.0.2`, còn `ts-jest` (test) yêu cầu `<7`.

**Quyết định kiến trúc:**
- Service gọi thẳng `PrismaService`. Chỉ tách repository khi query phức tạp hoặc dùng ở nhiều nơi.
- Schema và migration được quản lý bằng Prisma, commit cùng code.
- Access token ngắn hạn cộng refresh token có xoay vòng và thu hồi được.

**Yêu cầu phi chức năng:**
- Mật khẩu và refresh token chỉ lưu dạng băm. Không ghi mật khẩu hay token vào log.
- Kiểm tra dữ liệu đầu vào ở mọi endpoint. Lỗi trả về theo một định dạng chung. Danh sách có phân trang.
- Múi giờ nghiệp vụ là `Asia/Ho_Chi_Minh`.
- Có lệnh seed dữ liệu giả để demo.

## 8. Chiến lược test

| Loại | Phạm vi |
|---|---|
| Unit | Logic thuần: giao tiết, sinh buổi học, điểm tổng kết, quy đổi, GPA |
| Integration (PostgreSQL thật) | Đăng ký, phân quyền, khóa điểm, lịch sử điểm |
| E2E | (1) Sinh viên đăng ký → thấy lịch. (2) Giảng viên công bố → giáo vụ khóa → sinh viên thấy GPA |

**Test bắt buộc:**
- 50 sinh viên đăng ký cùng lúc vào lớp còn 1 chỗ: đúng 1 người thành công.
- Một sinh viên gửi đồng thời nhiều đăng ký: không vượt tín chỉ, không trùng lịch.
- Sinh viên A không đọc được điểm của sinh viên B.

Không đặt mục tiêu % coverage.

## 9. Các mốc

Ước lượng thô theo 2–4h/ngày, 5 ngày/tuần: **khoảng 11 tuần**. Xem lại sau M1. Từ M1 đến M5, mỗi mốc gồm BE, test và màn hình FE tương ứng.

| Mốc | Nội dung | Xong khi | Tuần |
|---|---|---|---|
| **M0** | Monorepo, NestJS, Next.js, PostgreSQL, Prisma | Một lệnh bật DB; `GET /health` xác nhận kết nối được DB; có 1 test chạy qua | 0.5 |
| **M1** | Tài khoản, đăng nhập, phân quyền | AUTH-1 (phần vai trò), AUTH-2, AUTH-3 có test | 2 |
| **M2** | Môn học, phòng, học kỳ | CRUD có phân trang; chặn môn tiên quyết tạo thành vòng | 1 |
| **M3** | Lớp học phần, lịch tuần, buổi học | SCH-1, 2, 4, 5 có test; xem được lịch tuần | 2 |
| **M4** | Đăng ký học phần | ENR-1 đến ENR-8 (trừ ENR-5) và SCH-3 có test; test đồng thời chạy qua | 2 |
| **M5** | Điểm và GPA | GRD-1 đến GRD-10 và ENR-5 (cần điểm đã khóa) có test; 2 luồng E2E chạy qua | 2 |
| **M6** | Docker image, Compose, CI | Push code thì CI chạy lint, test, build | 0.5 |
| **M7** | Kubernetes local | Deploy lên kind; migration chạy trước khi app nhận traffic; dữ liệu còn nguyên khi pod DB khởi động lại; rollback được | 1 |

**Nếu trễ, cắt theo thứ tự:** môn tiên quyết (ENR-5) → đổi/hủy từng buổi (SCH-3). **Không cắt:** phân quyền, đăng ký, điểm, test.

**MVP hoàn thành khi:** M0–M7 đạt tiêu chí, README đủ để người khác tự chạy dự án, và có video hoặc link demo.

## 10. Quyết định bổ sung

- **Tiết học:** 12 tiết/ngày, mỗi tiết 50 phút, giờ bắt đầu là hằng số trong code.
- **Sau khi hết đợt đăng ký:** MVP không hỗ trợ giáo vụ thêm sinh viên vào lớp.
