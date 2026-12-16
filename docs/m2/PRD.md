# PRD: Môn học

Trạng thái: **đã duyệt** · Ngày: 2026-12-16
File này nói hệ thống **phải làm gì**. Cách làm nằm ở [ERD.md](ERD.md) và [API.md](API.md).

## 1. Vấn đề và mục tiêu

Muốn mở lớp (M3), cho sinh viên đăng ký (M4) và tính GPA (M5) thì phải có danh mục môn học đúng trước. Môn sai tín chỉ làm sai GPA. Tiên quyết tạo thành vòng làm sinh viên không bao giờ đăng ký được.

**Mục tiêu:**
1. Giáo vụ tự quản lý danh mục môn trên web, không cần sửa database.
2. Danh mục luôn hợp lệ: không trùng mã, không có vòng tiên quyết, không mất môn đang được dùng.
3. Có một mẫu CRUD tốt để làm lại cho phòng học và học kỳ.

**Ngoài phạm vi:** khoa, ngành, chương trình đào tạo, tiên quyết kiểu "A hoặc B", môn học song song, import Excel, lịch sử thay đổi môn.

## 2. Người dùng và quyền

| Việc | Giáo vụ | Giảng viên | Sinh viên |
|---|---|---|---|
| Xem môn đang dùng | Có | Có | Có |
| Xem môn đã ngừng dùng | Có | Không | Không |
| Xem "môn nào đang cần môn này" | Có | Không | Không |
| Tạo, sửa, ngừng dùng, dùng lại, xóa | Có | Không | Không |

Ở M2 chỉ giáo vụ có màn hình. API đã cho hai vai trò kia xem, màn hình của họ làm ở M4.

## 3. Từ ngữ

- **Môn tiên quyết:** môn phải **qua** trước. "CSDL cần Nhập môn" nghĩa là chưa qua Nhập môn thì chưa đăng ký được CSDL.
- **Vòng:** các môn cần lẫn nhau, nên không môn nào học trước được. Ví dụ A cần B, B cần A.
- **Đang dùng / ngừng dùng:** môn ngừng dùng vẫn còn trong hệ thống để giữ lịch sử, nhưng không chọn được cho việc mới.

## 4. Dữ liệu giáo vụ nhập

| Trường | Bắt buộc | Quy định | Sửa được? |
|---|---|---|---|
| Mã môn | Có | 2–20 ký tự, chỉ gồm chữ không dấu, số và `-`. Tự cắt khoảng trắng hai đầu và viết hoa | Không |
| Tên môn | Có | 1–200 ký tự, không được chỉ có khoảng trắng. Được trùng tên | Có |
| Tín chỉ | Có | Số nguyên từ 1 đến 10 | Có. Từ M3: khóa khi môn đã có lớp |
| Môn tiên quyết | Không | Nhiều môn, không lặp, chỉ chọn môn đang dùng | Có |
| Trạng thái | | Môn mới luôn là "Đang dùng" | Có |

## 5. Quy tắc nghiệp vụ

Test và commit tham chiếu theo mã.

| Mã | Quy tắc | Vì sao |
|---|---|---|
| **COU-1** | Mã môn được cắt khoảng trắng và viết hoa trước khi lưu. `cs101` và `CS101` là một | Tránh hai môn giống nhau |
| **COU-2** | Mã môn không sửa được. Gõ sai thì xóa và tạo lại khi chưa ai dùng | Mã nằm trên bảng điểm và giấy tờ |
| **COU-3** | Tín chỉ là số nguyên từ 1 đến 10. Từ M3, môn đã có lớp thì không đổi được | GPA cũ không được tự thay đổi |
| **COU-4** | Phải qua **mọi** môn tiên quyết. Môn được chọn phải tồn tại và đang dùng | |
| **COU-5** | Không được tạo vòng tiên quyết, dài bao nhiêu cũng vậy | Sinh viên sẽ bị kẹt |
| **COU-6** | Không ngừng dùng được môn khi một môn **đang dùng** khác cần nó | Môn kia sẽ không ai học được |
| **COU-7** | Chỉ dùng lại được môn khi mọi môn tiên quyết của nó đang dùng | Giữ COU-6 luôn đúng |
| **COU-8** | Không xóa được môn khi có môn khác cần nó, kể cả môn đã ngừng dùng. Từ M3, môn đã có lớp cũng không xóa được | Không mất dữ liệu liên quan |
| **COU-9** | Đổi tiên quyết chỉ áp dụng cho lượt đăng ký sau đó (M5) | Không hủy đăng ký đã có |

**Ngừng dùng hay xóa?**

| Tình huống | Ngừng dùng | Xóa |
|---|---|---|
| Không môn nào cần, chưa có lớp | Được | Được |
| Một môn đang dùng cần nó | Không | Không |
| Chỉ có môn đã ngừng dùng cần nó | Được | Không |
| Đã có lớp (từ M3) | Được | Không |

## 6. Chức năng

### F1. Xem và tìm môn

> Là giáo vụ, tôi muốn tìm nhanh một môn theo mã hoặc tên để xem hoặc sửa.

**Đạt khi:**
- [ ] Mỗi trang 10 môn, xếp theo mã. Có tổng số môn và nút chuyển trang.
- [ ] Tìm `cs` ra cả môn có mã `CS101` lẫn môn có tên chứa "cs", không phân biệt hoa thường.
- [ ] Lọc được: Đang dùng (mặc định), Ngừng dùng, Tất cả.
- [ ] Đổi từ khóa hoặc bộ lọc thì về trang 1. Tải lại trang vẫn giữ nguyên bộ lọc.
- [ ] Mỗi dòng có mã, tên, tín chỉ, mã các môn tiên quyết và trạng thái.

### F2. Tạo môn

> Là giáo vụ, tôi muốn thêm môn mới, kèm tiên quyết nếu có.

**Luồng chính:**
1. Bấm "Thêm môn". Hộp thoại mở ra.
2. Nhập mã, tên, tín chỉ. Chọn tiên quyết nếu cần.
3. Bấm "Lưu". Hộp thoại đóng, danh sách tự cập nhật.

**Đạt khi:**
- [ ] Nhập ` cs101 ` thì môn được lưu là `CS101`.
- [ ] Trùng mã: báo lỗi ở ô mã, hộp thoại vẫn mở và **giữ nguyên** dữ liệu đã nhập.
- [ ] Thiếu hoặc sai trường nào thì báo ngay dưới trường đó.
- [ ] Một tiên quyết không hợp lệ thì **không lưu gì cả**, không tạo môn thiếu tiên quyết.
- [ ] Bấm "Lưu" hai lần liên tiếp chỉ tạo một môn.

### F3. Sửa môn

> Là giáo vụ, tôi muốn sửa tên, tín chỉ hoặc tiên quyết khi có thay đổi.

**Đạt khi:**
- [ ] Hộp thoại mở với dữ liệu hiện tại. Ô mã chỉ để đọc.
- [ ] Chỉ gửi trường đã thay đổi. Sửa tên không làm mất tiên quyết.
- [ ] Bỏ hết tiên quyết rồi lưu thì môn không còn tiên quyết nào.
- [ ] Tạo thành vòng: báo rõ đường đi, và danh sách tiên quyết cũ **còn nguyên**.
- [ ] Hai giáo vụ cùng sửa một môn: người lưu sau thắng. Nhưng hai người lưu cùng lúc không bao giờ tạo được vòng.

### F4. Chọn môn tiên quyết (nằm trong F2 và F3)

1. Gõ mã hoặc tên vào ô tìm kiếm. Chỉ hiện môn **đang dùng**.
2. Bấm một kết quả để thêm vào danh sách đã chọn.
3. Bấm nút bỏ cạnh môn để gỡ ra.

**Đạt khi:**
- [ ] Không hiện chính môn đang sửa và các môn đã chọn.
- [ ] Dùng được hoàn toàn bằng bàn phím.

### F5. Ngừng dùng và dùng lại

> Là giáo vụ, tôi muốn ngừng một môn cũ mà không mất lịch sử của nó.

**Đạt khi:**
- [ ] Có hỏi xác nhận, nêu mã và tên môn.
- [ ] Bị chặn theo COU-6: hiện danh sách các môn đang cần môn này.
- [ ] Ngừng dùng xong, môn không còn trong ô chọn tiên quyết, và sinh viên, giảng viên không xem được nữa.
- [ ] Dùng lại bị chặn theo COU-7: nói rõ phải dùng lại môn nào trước.

### F6. Xóa môn

> Là giáo vụ, tôi muốn xóa hẳn môn vừa tạo nhầm.

**Đạt khi:**
- [ ] Có hỏi xác nhận, nêu mã, tên và câu "Không khôi phục được".
- [ ] Bị chặn theo COU-8: hiện các môn đang cần môn này. Gợi ý ngừng dùng nếu ngừng dùng được.
- [ ] Xóa môn có tiên quyết thì chỉ mất môn đó, các môn tiên quyết của nó còn nguyên.
- [ ] Xóa xong tạo lại được môn cùng mã.

## 7. Màn hình `/admin/courses`

Menu của giáo vụ có thêm mục "Môn học". Vai trò khác vào đường dẫn này thì về trang chủ của mình.

**Danh sách**

```
 Môn học                                             [ Thêm môn ]
 [Tìm theo mã hoặc tên____] [Đang dùng v] [Tìm]
 Mã      Tên               Tín chỉ   Tiên quyết      Trạng thái
 CS101   Nhập môn          3         —               Đang dùng    ...
 CS201   Cơ sở dữ liệu     3         CS101, MA102    Đang dùng    ...
 12 môn                                     < Trang 1 / 2 >
```

Menu `...` có: Sửa, Ngừng dùng (hoặc Dùng lại), Xóa.

**Hộp thoại thêm và sửa**

```
 Sửa môn học
 Mã môn      CS201  (không sửa được)
 Tên môn     [Cơ sở dữ liệu_______________]
 Tín chỉ     [3__]   Từ 1 đến 10
 Tiên quyết  [Tìm theo mã hoặc tên________]
             CS101 · Nhập môn          [Bỏ]
             MA102 · Toán rời rạc      [Bỏ]
                              [ Hủy ]  [ Lưu ]
```

**Hộp thoại khi bị chặn**

```
 Không ngừng dùng được CS101
 Các môn sau đang cần môn này:
   CS201 · Cơ sở dữ liệu
   CS202 · Cấu trúc dữ liệu
 Hãy bỏ CS101 khỏi tiên quyết của các môn trên trước.
                                        [ Đóng ]
```

**Các trạng thái của danh sách**

| Trạng thái | Hiển thị |
|---|---|
| Chưa có môn nào | "Chưa có môn học nào." kèm nút Thêm môn |
| Tìm không ra | "Không tìm thấy môn phù hợp." kèm nút xóa bộ lọc |
| Đang sang trang | Giữ bảng cũ cho đến khi có dữ liệu mới |
| Không tải được | "Không tải được danh sách môn." kèm nút Thử lại |

Cách làm, giao diện và cache giống trang Tài khoản, xem [M1-WEB.md](../M1-WEB.md) mục 5 và 6.

## 8. Câu thông báo

| Tình huống | Câu hiển thị |
|---|---|
| Mã sai định dạng | "Mã môn gồm 2–20 ký tự: chữ không dấu, số và dấu gạch ngang." |
| Tên trống | "Hãy nhập tên môn." |
| Tín chỉ sai | "Tín chỉ phải là số nguyên từ 1 đến 10." |
| Trùng mã | "Mã môn CS101 đã tồn tại." |
| Tiên quyết không còn dùng được | "Một môn tiên quyết không còn tồn tại hoặc đã ngừng dùng. Hãy chọn lại." |
| Tạo thành vòng | "Không lưu được vì tiên quyết tạo thành vòng: CS101 → CS201 → CS101." |
| Dùng lại bị chặn | "Cần dùng lại các môn tiên quyết trước: MA102." |
| Môn đã bị người khác xóa | "Môn học không còn tồn tại." rồi tải lại danh sách |
| API lỗi hoặc mất kết nối | "Không kết nối được hệ thống. Thử lại sau." Giữ dữ liệu đã nhập |

## 9. Quyết định bổ sung (duyệt ngày 2026-12-16)

1. Mã môn 2–20 ký tự, chỉ gồm chữ không dấu, số và `-`.
2. Tên môn tối đa 200 ký tự.
3. Danh sách mặc định lọc "Đang dùng".
4. Hai người cùng sửa một môn thì người lưu sau thắng, không cảnh báo.
5. COU-7: dùng lại môn cần mọi tiên quyết đang dùng.
6. Từ M3, môn ngừng dùng thì không mở được lớp mới, còn lớp đang có vẫn học bình thường.

## 10. Xong khi

- [ ] Mọi ô "Đạt khi" ở mục 6 đã được kiểm tra trên web với API thật.
- [ ] Các test trong [API.md](API.md) chạy qua.
- [ ] Seed có ít nhất 10 môn, vài môn có tiên quyết, chạy lại không tạo trùng.
