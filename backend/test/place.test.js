const test = require('node:test');
const assert = require('node:assert/strict');
const { cleanPlace } = require('../graphql/utils/place');
const { fieldsOf } = require('./_schema');

test('cleanPlace: không gửi gì thì không đổi gì', () => {
  assert.deepEqual(cleanPlace({}), {});
});

test('cleanPlace: clear_place xoá ghim', () => {
  assert.deepEqual(cleanPlace({ clear_place: true, lat: 1, lng: 2 }), { place_name: '', lat: null, lng: null });
});

test('cleanPlace: toạ độ hợp lệ + tên được trim', () => {
  assert.deepEqual(cleanPlace({ lat: 10.77, lng: 106.7, place_name: ' Sài Gòn ' }), {
    place_name: 'Sài Gòn',
    lat: 10.77,
    lng: 106.7,
  });
});

test('cleanPlace: chỉ đổi tên', () => {
  assert.deepEqual(cleanPlace({ place_name: 'Vũng Tàu' }), { place_name: 'Vũng Tàu' });
});

test('cleanPlace: chặn toạ độ sai', () => {
  assert.throws(() => cleanPlace({ lat: 91, lng: 0 }), /Vĩ độ/);
  assert.throws(() => cleanPlace({ lat: 0, lng: -181 }), /Kinh độ/);
  assert.throws(() => cleanPlace({ lat: 10 }), /cả hai/);
  assert.throws(() => cleanPlace({ lat: Number.NaN, lng: 1 }), /Vĩ độ/);
  assert.throws(() => cleanPlace({ place_name: 'x'.repeat(81) }), /80/);
});

test('schema: StoryChapter có place_name, lat, lng', () => {
  for (const f of ['place_name', 'lat', 'lng']) assert.ok(fieldsOf('StoryChapter').includes(f), f);
});
