const test = require('node:test');
const assert = require('node:assert/strict');
const { cleanPreferences } = require('../graphql/utils/preferences');

test('chỉ giữ mục được gửi lên', () => {
  assert.deepEqual(cleanPreferences({ theme: 'ocean' }), { theme: 'ocean' });
  assert.deepEqual(cleanPreferences({ hue: 0, theme: null, music: false, la: 'x' }), { hue: 0, music: false });
});

test('từ chối giá trị sai dạng', () => {
  for (const bad of [{}, null, { theme: 'A b' }, { theme: '$set' }, { theme: '' }, { hue: 361 }, { hue: -1 }, { hue: 1.5 }])
    assert.throws(() => cleanPreferences(bad));
});
