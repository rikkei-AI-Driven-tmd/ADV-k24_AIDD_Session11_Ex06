import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {startTestServer} from './support/app-server.js';

let app;
before(async () => { app = await startTestServer(); });
after(async () => { await app.stop(); });

const localDateWithOffset = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

test('tiêu chí 1: hủy lịch trong tương lai thì được', async () => {
  await app.book({date: '2099-07-01', title: 'Họp tương lai'});
  const target = (await app.listBookings()).find((item) => item.title === 'Họp tương lai');
  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 200);
  const saved = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(saved.status, 'cancelled');
});

test('tiêu chí 2: hủy lịch đã qua bị từ chối 409, lịch vẫn "Đã đặt"', async () => {
  await app.book({date: '2020-03-02', title: 'Họp đã qua'});
  const target = (await app.listBookings()).find((item) => item.title === 'Họp đã qua');
  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 409);
  const saved = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(saved.status, 'booked');
});

test('tiêu chí 2: hủy lịch đã bắt đầu trong hôm nay bị từ chối 409, lịch vẫn "Đã đặt"', async () => {
  const today = localDateWithOffset(0);
  await app.book({date: today, startTime: '00:00', endTime: '23:59', title: 'Họp đang diễn ra'});
  const target = (await app.listBookings()).find((item) => item.title === 'Họp đang diễn ra');
  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 409);
  const saved = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(saved.status, 'booked');
});

test('tiêu chí 3: "Hủy các buổi còn lại" chỉ hủy những buổi chưa bắt đầu', async () => {
  const startDate = localDateWithOffset(-7);
  const created = await app.book({
    roomId: 2,
    date: startDate,
    startTime: '00:00',
    endTime: '01:00',
    title: 'Chuỗi qua hiện tại',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(created.status, 201);
  const series = (await app.listBookings()).filter((item) => item.seriesId === created.body.seriesId);
  assert.equal(series.length, 3);
  const [pastItem, startedTodayItem, futureItem] = series;

  const response = await app.api(`/api/bookings/${pastItem.id}/cancel`, 'PATCH', {scope: 'following'});
  assert.equal(response.status, 200);
  assert.deepEqual(response.body.cancelledIds, [futureItem.id]);

  const updated = (await app.listBookings()).filter((item) => item.seriesId === created.body.seriesId);
  assert.equal(updated.find((item) => item.id === pastItem.id).status, 'booked');
  assert.equal(updated.find((item) => item.id === startedTodayItem.id).status, 'booked');
  assert.equal(updated.find((item) => item.id === futureItem.id).status, 'cancelled');
});

test('tiêu chí 3: "Hủy các buổi còn lại" khi tất cả các buổi đều đã qua trả 409', async () => {
  const created = await app.book({
    roomId: 2,
    date: '2020-04-06',
    startTime: '09:00',
    endTime: '10:00',
    title: 'Chuỗi quá khứ',
    repeatWeekly: true,
    weeks: 2,
  });
  assert.equal(created.status, 201);
  const series = (await app.listBookings()).filter((item) => item.seriesId === created.body.seriesId);
  const response = await app.api(`/api/bookings/${series[0].id}/cancel`, 'PATCH', {scope: 'following'});
  assert.equal(response.status, 409);
  const updated = (await app.listBookings()).filter((item) => item.seriesId === created.body.seriesId);
  assert.ok(updated.every((item) => item.status === 'booked'));
});
