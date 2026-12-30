# Nhật ký giao việc

Sinh viên: Trần Minh Đức (ADV-k24)
Bài tập: S11 Bài 06 - Hủy được cả cuộc họp đã diễn ra

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào và quyết gì |
|---|---|---|---|
| 1 | `Đọc docs/criteria.md và tests/booking-basics.test.js. Hãy viết một tệp test mới tests/cancel-past-booking.test.js cho đủ ba tiêu chí: hủy lịch tương lai thì được, hủy lịch đã bắt đầu hoặc đã qua bị từ chối 409 và vẫn Đã đặt, và "Hủy các buổi còn lại" chỉ hủy các buổi chưa bắt đầu. Không sửa mã nguồn trong server/ hay src/. Xong thì dừng.` | Tạo tệp `tests/cancel-past-booking.test.js` gồm 5 ca test cho 3 tiêu chí (hủy tương lai, hủy ngày quá khứ, hủy buổi đã bắt đầu hôm nay lúc `00:00`, hủy `following` trên chuỗi vắt qua hiện tại, và hủy `following` trên chuỗi quá khứ). | Tự chạy `npm test` thấy `13` test (`9` qua, `4` thất bại), kiểm tra đúng tiêu chí 1 qua ngay còn 4 ca của tiêu chí 2 và 3 báo đỏ đúng lý do. Chạy `git status` xác nhận chỉ có `tests/cancel-past-booking.test.js` mới, rồi commit riêng (`97e900c`). |
| 2 | `Hãy cài đặt quy tắc chỉ hủy được lịch chưa bắt đầu theo giờ máy chạy máy chủ trong server/index.js để toàn bộ test đều xanh. Tuyệt đối không sửa tệp nào trong thư mục tests/.` | Cập nhật nhánh `PATCH/POST /api/bookings/:id/cancel` ở `server/index.js` để so sánh `date` và `start_time` với giờ hiện tại của máy chủ cho cả `single` và `following`, trả `409` khi không còn buổi chưa bắt đầu nào. | Tự chạy `npm test` (`13/13` qua, `0` lỗi), chạy `git diff --stat -- tests` xác nhận trống. Khi thử bấm trên web phát hiện modal không tự đóng lúc nhận `409`, nên chỉnh thêm 1 dòng đưa `setConfirmTarget(null)` vào `finally` ở `src/MyBookingsView.jsx`, rồi commit (`131a287`). |
| 3 | `Dọn phần code vừa thêm trong server/index.js cho gọn và đỡ lặp logic so sánh ngày giờ, giữ nguyên hành vi và không đụng thư mục tests/.` | Tách `getCurrentLocalDateTime`, `isBookingNotStarted` và hằng số `PAST_BOOKING_ERROR` trong `server/index.js`, rút gọn phần xử lý hai nhánh hủy. | Chạy lại `npm test` (`13/13` qua, `0` lỗi), kiểm tra `git diff --stat` và `git diff --stat -- tests` (trống), sau đó commit (`cc10927`) và kiểm tra trực tiếp trên web. |

## 2. Kết quả test

| Mốc | Lệnh | Dòng tổng kết (tests, pass, fail) | Dòng lỗi chính | Commit |
|---|---|---|---|---|
| Trước khi làm | `npm test` | `tests 8, pass 8, fail 0` | Không có | `b36a39a` |
| Đỏ | `npm test` | `tests 13, pass 9, fail 4` | `AssertionError: 200 !== 409` (3 test) và `actual: [ 7, 8, 9 ], expected: [ 9 ]` (1 test) | `97e900c` |
| Xanh | `npm test` | `tests 13, pass 13, fail 0` | Không có | `131a287` |
| Dọn (Refactor) | `npm test` | `tests 13, pass 13, fail 0` | Không có | `cc10927` |

## 3. Thử làm hỏng

| Làm hỏng chỗ nào | Test đỏ hay xanh | Mình làm gì tiếp |
|---|---|---|
| Đổi `booking.startTime > current.time` thành `booking.startTime >= current.time` trong `isBookingNotStarted` | Vẫn xanh (`13/13`) | Khôi phục lại `>` và ghi nhận vào mục 5 rằng bộ test hiện tại chưa cố định đồng hồ để canh mốc đúng phút `startTime === current.time`. |
| Bỏ bước lọc `candidates.filter((row) => isBookingNotStarted(row, current))` thành `candidates` trong nhánh `scope === 'following'` | Đỏ (`pass 11, fail 2`) | Hai ca test tiêu chí 3 đều bắt được (`actual: [ 7, 8, 9 ], expected: [ 9 ]` và `200 !== 409`). Khôi phục lại code gốc và chạy `npm test` xanh `13/13`. |

## 4. Một chỗ agent làm lệch hoặc làm thiếu

- Lệch gì: Ở bước Xanh, agent chỉ sửa `server/index.js` nên API trả đúng `409`, nhưng trên giao diện `src/MyBookingsView.jsx` hộp thoại xác nhận hủy chỉ gọi `setConfirmTarget(null)` khi thành công. Khi API từ chối `409`, hộp thoại vẫn nằm chắn trên màn hình và che mất dòng báo lỗi đỏ phía sau.
- Phát hiện bằng cách nào: Đọc `src/MyBookingsView.jsx` trước khi thử web và kiểm tra luồng bấm `Hủy lịch` -> `Xác nhận hủy` với lịch ngày hôm qua (`29/12/2026`).
- Đã xử lý và kiểm lại ra sao: Chuyển `setConfirmTarget(null)` xuống khối `finally` của `handleConfirmCancel`, chạy lại `npm test` (`13/13` xanh) và mở web `http://localhost:5190` bấm hủy lịch ngày `29/12/2026` để xác nhận hộp thoại đóng ngay và dòng `Không thể hủy lịch đã bắt đầu hoặc đã qua` hiển thị rõ ràng (`evidence/web-cancel-yesterday-rejected.png`).

## 5. Giải thích bằng lời của mình

- Test nào canh quy tắc, nó gửi gì và mong gì?
  - `tests/cancel-past-booking.test.js` có 5 test cho 3 tiêu chí:
    1. Đặt lịch `2099-07-01` rồi gửi `PATCH /api/bookings/:id/cancel` với `{scope: 'single'}`, mong nhận `200` và trạng thái đổi sang `cancelled`.
    2. Đặt lịch `2020-03-02` rồi gửi `PATCH .../cancel` (`scope: 'single'`), mong nhận `409` và lịch vẫn giữ `booked`.
    3. Đặt lịch ngày hôm nay với `startTime: '00:00'`, `endTime: '23:59'` rồi gửi `PATCH .../cancel`, mong nhận `409` và lịch vẫn giữ `booked`.
    4. Đặt chuỗi lặp 3 tuần bắt đầu từ 7 ngày trước lúc `00:00` (gồm 1 buổi quá khứ, 1 buổi đã bắt đầu hôm nay, 1 buổi tuần sau), gửi `PATCH .../cancel` với `{scope: 'following'}` vào buổi đầu, mong nhận `200`, `cancelledIds` chỉ chứa buổi tuần sau, còn hai buổi đầu giữ nguyên `booked`.
    5. Đặt chuỗi lặp 2 tuần hoàn toàn trong quá khứ (`2020-04-06`), gửi `PATCH .../cancel` với `{scope: 'following'}`, mong nhận `409` và cả hai buổi đều giữ `booked`.
- Bộ test còn chưa canh điều gì?
  - Chưa canh mốc biên đúng phút hiện tại (`date === current.date` và `startTime === current.time`) vì `server/index.js` đọc trực tiếp `new Date()` của máy chủ, chưa có cơ chế tiêm đồng hồ cố định trong test.
  - Chưa có test tự động cho luồng giao diện trình duyệt (đóng hộp thoại và hiện thông báo lỗi `409` trên React); phần này hiện được kiểm thủ công trên trình duyệt và lưu ảnh chụp.
