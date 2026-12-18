# M1 Web: plan và PRD các trang

Trạng thái: **chờ duyệt** · Ngày: 2026-12-15
Nguồn: `PRD.md` mục 4.1, AUTH-1 đến AUTH-3, và `M1.md` yêu cầu 7.

Khác với `PRD.md` mục 1: phần web của M1 do agent viết. Backend vẫn do người học tự viết.

## 1. Mục tiêu

Cả ba vai trò đăng nhập, đổi mật khẩu lần đầu và đăng xuất được trên web. Giáo vụ quản lý được tài khoản.

**Ngoài phạm vi:** quên mật khẩu, trang hồ sơ, tạo tài khoản giáo vụ, sửa hoặc xóa tài khoản, dark mode, nhiều ngôn ngữ, và mọi màn hình từ M2 trở đi.

## 2. Danh sách trang

| Đường dẫn | Ai vào được | Làm gì |
|---|---|---|
| `/` | Mọi người | Chuyển hướng theo trạng thái đăng nhập và vai trò |
| `/login` | Chưa đăng nhập | Đăng nhập |
| `/change-password` | Đã đăng nhập | Đổi mật khẩu, bắt buộc ở lần đầu |
| `/admin/users` | Giáo vụ | Danh sách, tạo, vô hiệu hóa, đặt lại mật khẩu |
| `/lecturer` | Giảng viên | Trang chủ trống, chờ M3 |
| `/student` | Sinh viên | Trang chủ trống, chờ M3 |
| `/status` | Mọi người | Trạng thái API, lấy từ `/health` (yêu cầu còn thiếu của M0) |

**Quy tắc chuyển hướng, xét từ trên xuống:**
1. Chưa đăng nhập hoặc phiên hết hạn: về `/login`.
2. `mustChangePassword = true`: chỉ vào được `/change-password`.
3. Vào trang của vai trò khác: về trang chủ của vai trò mình.

Chuyển hướng chỉ để tiện dùng. Phân quyền thật nằm ở API (AUTH-1).

## 3. PRD từng trang

### 3.1 `/login`

```
        Quản lý sinh viên
        Email      [______________]
        Mật khẩu   [______________]
        [        Đăng nhập        ]
```

- **API:** `POST /auth/login`, rồi `GET /auth/me` để biết vai trò.
- **Thành công:** `mustChangePassword` thì sang `/change-password`, còn lại về trang chủ theo vai trò.
- **Lỗi:**

| Tình huống | Hiển thị |
|---|---|
| 401 (sai email, sai mật khẩu, bị vô hiệu hóa) | "Email hoặc mật khẩu không đúng." Cùng một câu cho cả ba |
| 400 | "Email hoặc mật khẩu không hợp lệ." |
| API không trả lời hoặc 5xx | "Không kết nối được hệ thống. Thử lại sau." |

- Lỗi thì giữ lại email đã nhập. Đang gửi thì khóa nút.
- Có thông báo khi bị đưa về đây: "Phiên đã hết hạn" hoặc "Đã đổi mật khẩu, hãy đăng nhập lại".

### 3.2 `/change-password`

```
        Đổi mật khẩu
        (lần đầu) Bạn cần đổi mật khẩu tạm trước khi tiếp tục.
        Mật khẩu hiện tại      [______________]
        Mật khẩu mới           [______________]  Ít nhất 6 ký tự
        Nhập lại mật khẩu mới  [______________]
        [ Đổi mật khẩu ]   Đăng xuất
```

- **API:** `POST /auth/change-password` với `oldPassword`, `newPassword`, `confirmNewPassword`.
- **Web tự kiểm tra trước:** mật khẩu mới từ 6 ký tự, hai lần nhập giống nhau, khác mật khẩu hiện tại. Lỗi hiện ngay dưới ô sai.
- **API báo sai mật khẩu cũ:** "Mật khẩu hiện tại không đúng."
- **Thành công:** xóa cookie và về `/login`. Lý do: API thu hồi mọi refresh token khi đổi mật khẩu, nên phiên cũ không dùng tiếp được.

### 3.3 Khung trang chung

```
 Quản lý sinh viên | Tài khoản            gv@truong.vn (Giáo vụ) v
 -----------------------------------------------------------------
                         nội dung trang
```

- Menu theo vai trò: giáo vụ có "Tài khoản", hai vai trò còn lại có "Trang chủ". Không hiện mục của các mốc chưa làm.
- Menu người dùng: "Đổi mật khẩu" và "Đăng xuất". API chỉ trả email nên khung hiện email, không hiện tên.
- **Đăng xuất:** gọi `POST /auth/logout`, xóa cookie, về `/login`. API lỗi vẫn xóa cookie.

### 3.4 `/lecturer` và `/student`

Lời chào kèm email và một câu: "Lịch dạy sẽ có ở đây" hoặc "Lịch học sẽ có ở đây". Không có dữ liệu giả.

### 3.5 `/admin/users`

```
 Tài khoản                                        [ Tạo tài khoản ]
 [Tìm theo tên hoặc mã____] [Tất cả vai trò v] [Tìm]
 Tên            Mã     Email        Vai trò     Trạng thái
 Nguyễn Văn A   SV01   a@...        Sinh viên   Hoạt động      ...
 Trần Thị B     GV01   b@...        Giảng viên  Vô hiệu hóa    ...
 22 tài khoản                               < Trang 1 / 3 >
```

**Danh sách** (`GET /users?page&limit&role&search`)
- 10 dòng mỗi trang, mới nhất trước. Tìm kiếm, lọc và số trang nằm trên URL. Đổi bộ lọc thì về trang 1.
- Chỉ tìm theo tên và mã, vì API chưa tìm theo email. Không có bộ lọc trạng thái, vì API chưa hỗ trợ.
- Trạng thái: "Hoạt động", "Chờ đổi mật khẩu", "Vô hiệu hóa". Vô hiệu hóa được ưu tiên hiển thị.
- Giáo vụ không có tên và mã: hiện dấu "—".
- Không có kết quả: "Không tìm thấy tài khoản phù hợp" kèm nút xóa bộ lọc.

**Tạo tài khoản** (`POST /users`)
- Hộp thoại gồm vai trò (Sinh viên hoặc Giảng viên), họ tên, mã, email.
- Thành công: hiện mật khẩu tạm kèm nút sao chép và câu "Mật khẩu này chỉ hiện một lần". Đóng hộp thoại là mất.
- 409: "Email hoặc mã đã tồn tại." Giữ nguyên dữ liệu đã nhập.

**Vô hiệu hóa và mở lại** (`PATCH /users/:id/disabled`)
- Hỏi xác nhận kèm email. Nói rõ người đó bị đăng xuất ngay.

**Đặt lại mật khẩu** (`POST /users/:id/reset-password`)
- Hỏi xác nhận, sau đó hiện mật khẩu tạm giống lúc tạo.

Dòng của chính mình không có hai thao tác trên. 404: "Tài khoản không còn tồn tại", rồi tải lại danh sách.

## 4. Phiên đăng nhập

- Trình duyệt chỉ nói chuyện với Next.js. Next.js gọi API, nên không cần CORS và JavaScript ở trình duyệt không thấy token.
- Hai cookie `httpOnly`, `SameSite=Lax`, `Secure` ở production: access token 14 phút (API cho 15 phút), refresh token 1 giờ.
- **Chỗ làm mới token duy nhất là `src/proxy.ts`** (tên mới của middleware trong Next.js 16), vì Server Component không ghi được cookie. Access token hết hạn thì proxy làm mới, ghi cookie mới và chuyển token mới cho trang đang tải.
- **Hai tab cùng làm mới:** API chỉ cho dùng refresh token một lần. Proxy gộp các yêu cầu có cùng refresh token thành một lần gọi và giữ kết quả khoảng 10 giây. Cách này chỉ đúng khi chạy **một** tiến trình Next.js; xem lại ở M7.
- API từ chối làm mới (401): xóa cookie, về `/login`. API mất kết nối: giữ cookie và báo lỗi, không đăng xuất người dùng.
- `/login` chỉ chuyển hướng đi khi `GET /auth/me` thành công, không chỉ dựa vào việc có cookie. Nếu không, tài khoản vừa bị vô hiệu hóa sẽ bị chuyển hướng vòng lặp.
- Mọi thao tác ghi dùng Server Action. Next.js so khớp `Origin`, cùng với `SameSite=Lax`, để chống CSRF.
- Không ghi token hay mật khẩu vào log hoặc URL.
- Phiên dài tối đa 1 giờ kể cả khi đang dùng, theo thiết kế của API.

## 5. Thiết kế

- Công cụ hành chính: nền sáng, chữ rõ, bảng gọn, một màu nhấn xanh đậm. Màu đỏ chỉ dùng cho lỗi và vô hiệu hóa. Không gradient, không hình trang trí.
- Trạng thái luôn có chữ, không chỉ dựa vào màu.
- Dùng được ở 375px (bảng cuộn ngang trong khung) và 1280px.
- Mọi ô nhập có nhãn; dùng được bằng bàn phím; hộp thoại dùng `<dialog>` của trình duyệt.
- Giao diện và thông báo lỗi bằng tiếng Việt. Không hiện nguyên văn lỗi tiếng Anh của API.

## 6. Kỹ thuật

- Next.js 16 (App Router), TypeScript, Tailwind, npm, cổng 3001. Biến môi trường `API_URL`.
- Một hàm gọi API dùng chung, chỉ chạy ở server. Ghi dữ liệu bằng Server Action.
- Thư viện thêm duy nhất ở M1: **TanStack Query 5**, dùng cho dữ liệu danh sách.

**Cache bằng TanStack Query**
- Trình duyệt gọi `GET /api/users` của Next.js (Route Handler). Next.js đọc cookie rồi gọi API, nên token vẫn không lộ ra JavaScript.
- Khóa cache gồm trang, vai trò và từ khóa. Dữ liệu được coi là mới trong 30 giây: quay lại trang hoặc bộ lọc vừa xem thì không gọi lại API.
- Lần tải đầu lấy dữ liệu ở server rồi chuyển vào cache, để không phải gọi thêm lần nữa. Khi sang trang, giữ bảng cũ cho đến khi có dữ liệu mới.
- Tạo, vô hiệu hóa hoặc đặt lại mật khẩu xong thì làm mới danh sách ngay. Thay đổi của giáo vụ khác có thể hiện trễ tới khi dữ liệu được tải lại.
- **Không cache** vai trò và `mustChangePassword`: server luôn hỏi `GET /auth/me`.
- **Không giữ** mật khẩu tạm trong cache: đóng hộp thoại là xóa.
- Xóa toàn bộ cache khi đăng xuất, đổi mật khẩu hoặc hết phiên, để người đăng nhập sau không thấy dữ liệu của người trước.
- Hết phiên thì `/api/*` trả 401 dạng JSON, không chuyển hướng. Phía trình duyệt nhận 401 thì về `/login`. Không tự thử lại với lỗi 4xx.
- Test: `node --test` cho phần gộp làm mới token và quy tắc chuyển hướng.

## 7. Kế hoạch

Một agent (Opus, effort low), một nhánh `feat/m1-web`, mỗi việc một lượt review rồi mới sang việc sau.

| # | Việc | Xong khi |
|---|---|---|
| 1 | Dựng Next.js, TanStack Query, hàm gọi API, kiểu dáng chung, `/status` | Lint và build qua; `/status` đúng cả khi API bật và tắt |
| 2 | `/login`, cookie, `proxy.ts`, đăng xuất | Ba vai trò đăng nhập và đăng xuất được; hai yêu cầu cùng lúc khi token hết hạn đều thành công |
| 3 | `/change-password`, khung trang, chuyển hướng, trang chủ hai vai trò | Tài khoản mới buộc phải đổi mật khẩu; vào trang sai vai trò bị chuyển về |
| 4 | `/admin/users` | Đủ bốn thao tác ở mục 3.5, gồm cả trường hợp lỗi; quay lại trang vừa xem trong 30 giây không gọi lại API; thao tác xong danh sách tự cập nhật |

**Cách kiểm tra:** agent chạy lint, test và build. Claude ở phiên chính đọc toàn bộ diff và thử trên trình duyệt ở 375px và 1280px. Chủ dự án duyệt trước khi push, mở PR và merge.

## 8. Hợp đồng API đã chốt

- `GET /auth/me` gọi được cả khi chưa đổi mật khẩu. Trả `sub`, `email`, `role`, `mustChangePassword`.
- `login` và `refresh` trả `accessToken`, `refreshToken`. `refresh` và `logout` nhận `refreshToken`.
- Đổi mật khẩu mà sai mật khẩu hiện tại: 400, `message` là `Current password is incorrect`.
