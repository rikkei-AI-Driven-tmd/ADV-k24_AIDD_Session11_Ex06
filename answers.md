# S11 Bài 06: Hủy được cả cuộc họp đã diễn ra

Sinh viên: Trần Minh Đức (ADV-k24)

## 1. Bước Đỏ: đọc lỗi từng test và giải thích

Sau khi giữ nguyên mã nền ở commit `b36a39a` (`8/8` test qua), mình thêm tệp `tests/cancel-past-booking.test.js` kiểm 3 tiêu chí trong `docs/criteria.md` và chạy `npm test` (chưa sửa mã nguồn).

Kết quả: `tests 13, pass 9, fail 4` (xem chi tiết tại `evidence/test-red.txt`).

| Test trong `tests/cancel-past-booking.test.js` | Kết quả ở bước Đỏ | Dòng lỗi chính / Giải thích |
|---|---|---|
| Tiêu chí 1: hủy lịch trong tương lai thì được | Qua ngay | Mã nền vốn cho phép hủy mọi lịch đang ở trạng thái `booked` và trả `200`, nên lịch tương lai (`2099-07-01`) đổi sang `cancelled` ngay mà không cần sửa code. |
| Tiêu chí 2: hủy lịch đã qua bị từ chối 409, lịch vẫn "Đã đặt" | Thất bại | `AssertionError: 200 !== 409`. Máy chủ vẫn trả `200` và hủy lịch ngày `2020-03-02`. |
| Tiêu chí 2: hủy lịch đã bắt đầu trong hôm nay bị từ chối 409, lịch vẫn "Đã đặt" | Thất bại | `AssertionError: 200 !== 409`. Máy chủ không so sánh `start_time` (`00:00`) với giờ hiện tại của máy chủ. |
| Tiêu chí 3: "Hủy các buổi còn lại" chỉ hủy những buổi chưa bắt đầu | Thất bại | `actual: [ 7, 8, 9 ], expected: [ 9 ]`. Nhánh `scope: 'following'` hủy luôn buổi quá khứ và buổi đã bắt đầu hôm nay thay vì chỉ hủy buổi tương lai. |
| Tiêu chí 3: "Hủy các buổi còn lại" khi tất cả các buổi đều đã qua trả 409 | Thất bại | `AssertionError: 200 !== 409`. Nhánh `following` hủy toàn bộ chuỗi quá khứ và trả `200`. |

Kiểm tra `git status --short` trước khi commit bước Đỏ:

```text
?? tests/cancel-past-booking.test.js
```

Đã commit riêng tệp test tại commit `97e900c` (`test: add tests for rejecting cancellation of started or past bookings`).

## 2. Bước Xanh: cài đặt quy tắc, không sửa tệp test

- Bổ sung kiểm tra ngày giờ hiện tại của máy chủ trong `server/index.js` cho cả nhánh hủy đơn (`scope: 'single'`) và nhánh hủy chuỗi (`scope: 'following'`).
- Chuyển `setConfirmTarget(null)` sang khối `finally` trong `src/MyBookingsView.jsx` để hộp thoại xác nhận tự đóng khi máy chủ trả `409`, giúp người dùng thấy ngay dòng báo lỗi.
- Chạy `npm test`: `tests 13, pass 13, fail 0` (xem `evidence/test-green.txt`).
- Kiểm tra `git diff --stat`:

```text
 server/index.js        | 29 +++++++++++++++++++++--------
 src/MyBookingsView.jsx |  2 +-
 2 files changed, 22 insertions(+), 9 deletions(-)
```

- Kiểm tra `git diff --stat -- tests`: trống (không sửa tệp test nào).
- Commit bước Xanh tại `131a287` (`feat: reject cancelling started or past bookings`).

## 3. Bước Dọn (Refactor): làm gọn phần vừa thêm

- Tách hai hàm nhỏ `getCurrentLocalDateTime` và `isBookingNotStarted` cùng hằng số `PAST_BOOKING_ERROR` ở `server/index.js`, bỏ phần tính ngày giờ lặp lại giữa hai nhánh hủy.
- Chạy lại `npm test`: `tests 13, pass 13, fail 0` (xem `evidence/test-refactor.txt`).
- Kiểm tra `git diff --stat -- tests`: trống.
- Commit bước Dọn tại `cc10927` (`refactor: extract local time check helpers for cancel`).

## 4. Kiểm tra thực tế trên web (`http://localhost:5190`)

Chạy `npm run server` (cổng `5191`) và `npm run dev` (cổng `5190`) vào ngày `30/12/2026`:

1. Trên màn `Đặt phòng`, đặt `Họp hôm qua` tại `Phòng Sen` ngày `29/12/2026`, `09:00–10:00` -> báo `Đã đặt phòng`.
2. Đặt tiếp `Họp ngày mai` tại `Phòng Sen` ngày `31/12/2026`, `09:00–10:00` -> báo `Đã đặt phòng`.
3. Sang `Lịch của tôi`, bấm `Hủy lịch` rồi `Xác nhận hủy` ở thẻ `Họp hôm qua` (`29/12/2026`):
   - `PATCH /api/bookings/4/cancel` trả `409 Conflict`.
   - Giao diện hiện thông báo `Không thể hủy lịch đã bắt đầu hoặc đã qua`, thẻ `Họp hôm qua` giữ nguyên trạng thái `Đã đặt`.
   - Ảnh chụp: `evidence/web-cancel-yesterday-rejected.png`.
4. Bấm `Hủy lịch` rồi `Xác nhận hủy` ở thẻ `Họp ngày mai` (`31/12/2026`):
   - `PATCH /api/bookings/5/cancel` trả `200 OK`.
   - Thẻ `Họp ngày mai` đổi sang `Đã hủy` và mất nút `Hủy lịch`, còn thẻ `Họp hôm qua` vẫn ở trạng thái `Đã đặt`.
   - Ảnh chụp: `evidence/web-cancel-tomorrow-cancelled.png`.
