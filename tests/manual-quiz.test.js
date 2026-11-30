const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'src', 'index.html'), 'utf8');
const manualsSource = fs.readFileSync(path.join(root, 'src', 'lib', 'manuals.js'), 'utf8');

function load(file) {
  const sandbox = Object.create(null);
  vm.runInNewContext(fs.readFileSync(path.join(root, 'src', 'lib', file), 'utf8'), sandbox);
  return sandbox;
}

const quizzes = load('manual-quizzes.js').ManualQuizzes;
const manuals = load('manuals-data.js').ManualsData;
require('../src/lib/quiz-schedule.js');
const ManualQuiz = require('../src/lib/manual-quiz.js');

test('quizzes exist for Chaturbate, Stripchat, model communication and dictionary', () => {
  for (const slug of [
    'chaturbate-guide', 'stripchat-guide', 'stripchat-basics', 'stripchat-newsletter',
    'stripchat-my-data', 'stripchat-show-settings', 'stripchat-feed', 'stripchat-extensions',
    'model-communication', 'dictionary'
  ]) {
    assert.ok(quizzes[slug], `нет теста для ${slug}`);
    assert.ok(manuals.articles[slug], `тест привязан к несуществующей статье ${slug}`);
  }
});

test('every quiz question is well formed', () => {
  for (const [slug, quiz] of Object.entries(quizzes)) {
    assert.ok(quiz.title, `${slug}: нет названия`);
    assert.ok(quiz.questions.length >= 5, `${slug}: слишком мало вопросов`);
    const positions = new Set();
    quiz.questions.forEach((question, index) => {
      const label = `${slug} #${index + 1}`;
      assert.ok(question.text.trim(), `${label}: пустой вопрос`);
      assert.equal(question.answers.length, 4, `${label}: нужно 4 варианта`);
      assert.equal(new Set(question.answers).size, 4, `${label}: повторяющиеся варианты`);
      assert.ok(Number.isInteger(question.correctIndex) && question.correctIndex >= 0 &&
        question.correctIndex < 4, `${label}: некорректный correctIndex`);
      assert.ok(question.explanation, `${label}: нет пояснения`);
      positions.add(question.correctIndex);
    });
    assert.ok(positions.size >= 3, `${slug}: правильный ответ почти всегда на одном месте`);
  }
});

test('quiz scripts load before the manuals module and the article header uses them', () => {
  const quizData = html.indexOf('lib/manual-quizzes.js');
  const quizModule = html.indexOf('lib/manual-quiz.js');
  const manualsModule = html.indexOf('lib/manuals.js');
  assert.ok(quizData >= 0 && quizData < quizModule && quizModule < manualsModule);
  assert.match(manualsSource, /ManualQuiz\.createButton\(article\.slug\)/);
});

test('scoring and pass threshold', () => {
  const questions = [{ correctIndex: 0 }, { correctIndex: 1 }, { correctIndex: 2 }, { correctIndex: 3 }];
  assert.equal(ManualQuiz.score(questions, [0, 1, 0, 0]), 2);
  assert.equal(ManualQuiz.isPassed(7, 10), true);
  assert.equal(ManualQuiz.isPassed(6, 10), false);
  assert.equal(ManualQuiz.isPassed(0, 0), false);
});

test('telegram username is validated and normalized', () => {
  assert.equal(ManualQuiz.normalizeUsername('@Operator_01'), 'Operator_01');
  assert.equal(ManualQuiz.normalizeUsername('  operator01 '), 'operator01');
  assert.equal(ManualQuiz.normalizeUsername('https://t.me/operator01'), 'operator01');
  assert.equal(ManualQuiz.normalizeUsername('t.me/operator01?start=1'), 'operator01');
  for (const bad of ['', '@', 'abc', '1operator', 'опер_тор', 'oper ator', 'operator_', 'op__erator', 'a'.repeat(33)]) {
    assert.equal(ManualQuiz.normalizeUsername(bad), '', `должен быть отклонён: ${bad}`);
  }
});

test('quiz is open only from 10:00 to 23:00 Moscow time', () => {
  const msk = (h, m = 0) => Date.UTC(2026, 10, 29, h - 3, m);
  assert.equal(ManualQuiz.isOpenAt(msk(9, 59)), false);
  assert.equal(ManualQuiz.isOpenAt(msk(10, 0)), true);
  assert.equal(ManualQuiz.isOpenAt(msk(15, 30)), true);
  assert.equal(ManualQuiz.isOpenAt(msk(22, 59)), true);
  assert.equal(ManualQuiz.isOpenAt(msk(23, 0)), false);
  assert.equal(ManualQuiz.isOpenAt(Date.UTC(2026, 10, 29, 0, 30)), false); // 03:30 МСК
  assert.equal(ManualQuiz.msUntilOpen(msk(9, 0)), 60 * 60 * 1000);
  assert.equal(ManualQuiz.msUntilOpen(msk(23, 0)), 11 * 60 * 60 * 1000);
});

test('special window opens quizzes round the clock 21:30 MSK 30.11 – 21:30 MSK 01.12', () => {
  const at = (day, h, m = 0) => Date.UTC(2026, day.month - 1, day.d, h - 3, m);
  const nov30 = { month: 11, d: 30 };
  const dec1 = { month: 12, d: 1 };
  const dec2 = { month: 12, d: 2 };
  assert.equal(ManualQuiz.isOpenAt(at(nov30, 21, 29)), true);   // обычные часы
  assert.equal(ManualQuiz.isOpenAt(at(nov30, 23, 30)), true);   // ночью — особое окно
  assert.equal(ManualQuiz.isOpenAt(at(dec1, 3, 0)), true);
  assert.equal(ManualQuiz.isOpenAt(at(dec1, 9, 59)), true);
  assert.equal(ManualQuiz.isOpenAt(at(dec1, 21, 29)), true);
  assert.equal(ManualQuiz.isOpenAt(at(dec1, 23, 30)), false);   // окно кончилось, обычный режим
  assert.equal(ManualQuiz.isOpenAt(at(dec2, 3, 0)), false);
  const special = globalThis.QuizSchedule.specialWindowAt(at(dec1, 3, 0));
  assert.equal(globalThis.QuizSchedule.formatTime(special.to), '21:30');
  assert.equal(globalThis.QuizSchedule.formatDate(special.to), '1 декабря');
});
