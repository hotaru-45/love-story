const test = require('node:test');
const assert = require('node:assert/strict');
const { buildWrapped, chapterMonth } = require('../graphql/utils/wrapped');
const { fieldsOf } = require('./_schema');

const base = {
  settings: { couple_person1: 'Duy', couple_person2: 'Thư', start_date: '2025-12-24' },
  checkins: [],
  answers: [],
  notes: [],
  photos_count: 0,
  chapters: [],
  chat_count: 0,
  bucket: [],
  capsules_count: 0,
  pings_total: 0,
};
const ci = (date, partner, mood = '') => ({ date, partner, mood });

test('days_together tính từ start_date tới hôm nay; trống thì 0', () => {
  assert.equal(buildWrapped(base, '2026-12-24').days_together, 365);
  assert.equal(buildWrapped({ ...base, settings: { ...base.settings, start_date: '2025-12-24T00:00:00.000Z' } }, '2026-12-24').days_together, 365);
  assert.equal(buildWrapped({ ...base, settings: {} }, '2026-12-24').days_together, 0);
});

test('điểm danh: ngày đủ và chuỗi dài nhất', () => {
  const checkins = [
    ci('2026-01-01', 'male'), ci('2026-01-01', 'female'),
    ci('2026-01-02', 'male'), ci('2026-01-02', 'female'),
    ci('2026-01-05', 'male'), ci('2026-01-05', 'female'),
    ci('2026-01-06', 'male'),
  ];
  const w = buildWrapped({ ...base, checkins }, '2026-12-24');
  assert.equal(w.checkin_full_days, 3);
  assert.equal(w.checkin_best_streak, 2);
});

test('mood mỗi người giảm dần, bỏ rỗng', () => {
  const checkins = [ci('2026-01-01', 'male', 'happy'), ci('2026-01-02', 'male', 'calm'), ci('2026-01-03', 'male', 'happy'), ci('2026-01-04', 'male', '')];
  assert.deepEqual(buildWrapped({ ...base, checkins }, '2026-12-24').moods_male, [
    { mood: 'happy', count: 2 },
    { mood: 'calm', count: 1 },
  ]);
});

test('câu trả lời đáng nhớ = ngày cả hai trả lời dài nhất; không có thì null', () => {
  const answers = [
    { date: '2026-02-01', partner: 'male', answer: 'ngắn', question: 'Q1' },
    { date: '2026-02-01', partner: 'female', answer: 'cũng ngắn', question: 'Q1' },
    { date: '2026-03-01', partner: 'male', answer: 'một câu trả lời rất dài và thật lòng', question: 'Q2' },
    { date: '2026-03-01', partner: 'female', answer: 'em cũng vậy', question: 'Q2' },
    { date: '2026-04-01', partner: 'male', answer: 'x'.repeat(400), question: 'Q3' },
  ];
  const w = buildWrapped({ ...base, answers }, '2026-12-24');
  assert.deepEqual(w.favorite_answer, { date: '2026-03-01', question: 'Q2', male_answer: 'một câu trả lời rất dài và thật lòng', female_answer: 'em cũng vậy' });
  assert.equal(w.answers_both_days, 2);
  assert.equal(w.answers_total, 5);
  assert.equal(buildWrapped(base, '2026-12-24').favorite_answer, null);
});

test('tháng rực rỡ nhất: chương (theo ngày kỷ niệm), note, bucket xong; hoà thì tháng sớm hơn', () => {
  const w = buildWrapped(
    {
      ...base,
      chapters: [{ date: '14/02/2026' }, { date: '20/02/2026' }, { date: 'không rõ', created_at: new Date('2026-05-03T05:00:00Z') }],
      notes: [{ author_partner: 'female', created_at: new Date('2026-05-10T05:00:00Z') }],
      bucket: [{ done: true, done_at: '2026-05-20' }, { done: false, done_at: '' }],
    },
    '2026-12-24'
  );
  assert.deepEqual(w.top_month, { month: '2026-05', count: 3 });
  const tie = buildWrapped({ ...base, chapters: [{ date: '01/03/2026' }, { date: '01/01/2026' }] }, '2026-12-24');
  assert.deepEqual(tie.top_month, { month: '2026-01', count: 1 });
  assert.equal(buildWrapped(base, '2026-12-24').top_month, null);
});

test('chapterMonth đọc dd/MM/yyyy, rơi về created_at', () => {
  assert.equal(chapterMonth({ date: '14/02/2026' }), '2026-02');
  assert.equal(chapterMonth({ date: '', created_at: new Date('2026-07-01T10:00:00Z') }), '2026-07');
  assert.equal(chapterMonth({ date: 'Mùa hè' }), null);
});

test('đếm: note theo người, nơi đã ghim, bucket, tỉ lệ đoán', () => {
  const w = buildWrapped(
    {
      ...base,
      notes: [{ author_partner: 'male' }, { author_partner: 'female' }, { author_partner: 'female' }],
      chapters: [{ date: '', lat: 10.7, lng: 106.6 }, { date: '', lat: null, lng: null }, { date: '' }],
      bucket: [{ done: true, done_at: '2026-01-01' }, { done: false }],
      answers: [
        { date: '2026-01-01', partner: 'male', answer: 'a', guess: 'g', guess_score: 'right' },
        { date: '2026-01-01', partner: 'female', answer: 'b', guess: 'g', guess_score: 'wrong' },
      ],
    },
    '2026-12-24'
  );
  assert.equal(w.notes_count, 3);
  assert.equal(w.notes_by_male, 1);
  assert.equal(w.notes_by_female, 2);
  assert.equal(w.places_count, 1);
  assert.equal(w.bucket_done, 1);
  assert.equal(w.bucket_total, 2);
  assert.equal(w.guess_rate, 0.5);
  assert.equal(buildWrapped(base, '2026-12-24').guess_rate, null);
});

test('schema có Wrapped_summary', () => {
  assert.ok(fieldsOf('Query').includes('Wrapped_summary'));
  for (const f of ['days_together', 'favorite_answer', 'top_month', 'moods_male', 'places_count', 'pings_total']) {
    assert.ok(fieldsOf('WrappedSummary').includes(f), f);
  }
});
