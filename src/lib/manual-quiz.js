(function attachManualQuiz(root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ManualQuiz = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function createManualQuiz(root) {
  'use strict';

  const STORAGE_KEY = 'oh_manual_quiz_v1';
  const PASS_RATIO = 0.7;
  let active = null;

  function element(tag, className, text) {
    const node = root.document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function getQuiz(slug) {
    const quizzes = root.ManualQuizzes;
    const quiz = quizzes && Object.prototype.hasOwnProperty.call(quizzes, slug) ? quizzes[slug] : null;
    return quiz && Array.isArray(quiz.questions) && quiz.questions.length ? quiz : null;
  }

  function has(slug) {
    return Boolean(getQuiz(slug));
  }

  function score(questions, answers) {
    return questions.reduce((sum, question, index) =>
      sum + (answers[index] === question.correctIndex ? 1 : 0), 0);
  }

  function isPassed(correct, total) {
    return total > 0 && correct / total >= PASS_RATIO;
  }

  function loadResults() {
    try {
      const saved = JSON.parse(root.localStorage.getItem(STORAGE_KEY) || '{}');
      return saved && typeof saved === 'object' ? saved : {};
    } catch { return {}; }
  }

  function saveResult(slug, correct, total) {
    try {
      const results = loadResults();
      const previous = results[slug];
      if (!previous || correct / total >= previous.correct / previous.total) {
        results[slug] = { correct, total, at: Date.now() };
        root.localStorage.setItem(STORAGE_KEY, JSON.stringify(results));
      }
    } catch { /* localStorage can be unavailable in private contexts */ }
  }

  function bestResultText(slug) {
    const best = loadResults()[slug];
    if (!best || !best.total) return '';
    return `Лучший результат: ${best.correct}/${best.total}`;
  }

  function close() {
    if (!active) return;
    root.document.removeEventListener('keydown', active.onKey);
    active.overlay.remove();
    const trigger = active.trigger;
    active = null;
    if (trigger && root.document.contains(trigger)) {
      const best = trigger.querySelector('.manual-quiz-best');
      if (best) best.textContent = bestResultText(trigger.dataset.slug);
      trigger.focus();
    }
  }

  function renderQuestion() {
    const { quiz, body, index, answers } = active;
    const question = quiz.questions[index];
    const total = quiz.questions.length;
    body.replaceChildren();

    const progress = element('div', 'manual-quiz-progress');
    progress.append(
      element('span', '', `Вопрос ${index + 1} из ${total}`),
      element('span', '', `Верно: ${score(quiz.questions.slice(0, index), answers)}`)
    );
    const bar = element('div', 'manual-quiz-bar');
    const fill = element('span');
    fill.style.width = `${(index / total) * 100}%`;
    bar.appendChild(fill);

    const text = element('h3', 'manual-quiz-question', question.text);
    const list = element('div', 'manual-quiz-answers');
    const explanation = element('div', 'manual-quiz-explanation hidden');
    const next = element('button', 'btn primary manual-quiz-next hidden',
      index + 1 < total ? 'Следующий вопрос →' : 'Показать результат');
    next.type = 'button';

    question.answers.forEach((answer, answerIndex) => {
      const button = element('button', 'manual-quiz-answer');
      button.type = 'button';
      button.append(
        element('span', 'manual-quiz-letter', String.fromCharCode(65 + answerIndex)),
        element('span', '', answer)
      );
      button.addEventListener('click', () => {
        if (answers[index] != null) return;
        answers[index] = answerIndex;
        const correct = answerIndex === question.correctIndex;
        Array.from(list.children).forEach((node, nodeIndex) => {
          node.disabled = true;
          if (nodeIndex === question.correctIndex) node.classList.add('correct');
          else if (nodeIndex === answerIndex) node.classList.add('wrong');
        });
        explanation.replaceChildren(
          element('strong', '', correct ? 'Верно!' : 'Неверно.'),
          element('span', '', ' ' + (question.explanation || ''))
        );
        explanation.classList.toggle('is-wrong', !correct);
        explanation.classList.remove('hidden');
        next.classList.remove('hidden');
        next.focus();
      });
      list.appendChild(button);
    });

    next.addEventListener('click', () => {
      active.index += 1;
      if (active.index < total) renderQuestion();
      else renderResult();
    });

    body.append(progress, bar, text, list, explanation, next);
    const first = list.querySelector('button');
    if (first) first.focus();
  }

  function renderResult() {
    const { quiz, body, answers, slug } = active;
    const total = quiz.questions.length;
    const correct = score(quiz.questions, answers);
    const passed = isPassed(correct, total);
    saveResult(slug, correct, total);
    body.replaceChildren();

    const result = element('div', 'manual-quiz-result' + (passed ? ' passed' : ' failed'));
    result.append(
      element('div', 'manual-quiz-result-icon', passed ? '✓' : '✕'),
      element('h3', '', passed ? 'Тест пройден' : 'Тест не пройден'),
      element('p', 'manual-quiz-result-score',
        `${correct} из ${total} · ${Math.round((correct / total) * 100)}%`),
      element('p', 'manual-quiz-result-hint',
        passed ? 'Отличная работа!' : `Для прохождения нужно не меньше ${Math.ceil(total * PASS_RATIO)} верных ответов. Перечитайте мануал и попробуйте снова.`)
    );
    body.appendChild(result);

    const mistakes = quiz.questions
      .map((question, index) => ({ question, index, answer: answers[index] }))
      .filter((entry) => entry.answer !== entry.question.correctIndex);
    if (mistakes.length) {
      const list = element('div', 'manual-quiz-mistakes');
      list.appendChild(element('h4', '', 'Ошибки'));
      mistakes.forEach(({ question, index, answer }) => {
        const item = element('div', 'manual-quiz-mistake');
        item.appendChild(element('strong', '', `${index + 1}. ${question.text}`));
        item.appendChild(element('span', 'wrong', `Ваш ответ: ${question.answers[answer] || '—'}`));
        item.appendChild(element('span', 'correct', `Правильно: ${question.answers[question.correctIndex]}`));
        list.appendChild(item);
      });
      body.appendChild(list);
    }

    const actions = element('div', 'manual-quiz-actions');
    const retry = element('button', 'btn ghost', 'Пройти заново');
    retry.type = 'button';
    retry.addEventListener('click', () => start(slug, active.trigger));
    const done = element('button', 'btn primary', 'Закрыть');
    done.type = 'button';
    done.addEventListener('click', close);
    actions.append(retry, done);
    body.appendChild(actions);
    done.focus();
  }

  function start(slug, trigger) {
    const quiz = getQuiz(slug);
    if (!quiz || !root.document) return;
    if (active) {
      root.document.removeEventListener('keydown', active.onKey);
      active.overlay.remove();
    }

    const overlay = element('div', 'manual-quiz-overlay');
    const dialog = element('div', 'manual-quiz-dialog');
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-label', quiz.title);
    const head = element('div', 'manual-quiz-head');
    head.appendChild(element('span', '', quiz.title));
    const closeButton = element('button', 'manual-quiz-close', '✕');
    closeButton.type = 'button';
    closeButton.setAttribute('aria-label', 'Закрыть тест');
    closeButton.addEventListener('click', close);
    head.appendChild(closeButton);
    const body = element('div', 'manual-quiz-body');
    dialog.append(head, body);
    overlay.appendChild(dialog);
    overlay.addEventListener('click', (event) => { if (event.target === overlay) close(); });

    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        close();
      }
    };
    root.document.addEventListener('keydown', onKey);
    root.document.body.appendChild(overlay);

    active = { slug, quiz, overlay, body, trigger, onKey, index: 0, answers: [] };
    renderQuestion();
  }

  function createButton(slug) {
    const quiz = getQuiz(slug);
    if (!quiz) return null;
    const button = element('button', 'manual-quiz-button');
    button.type = 'button';
    button.dataset.slug = slug;
    const copy = element('span', 'manual-quiz-button-copy');
    copy.append(
      element('strong', '', 'Пройти тест'),
      element('small', '', `${quiz.questions.length} вопросов по этой статье`)
    );
    button.append(
      element('span', 'manual-quiz-button-icon', '✓'),
      copy,
      element('span', 'manual-quiz-best', bestResultText(slug))
    );
    button.addEventListener('click', () => start(slug, button));
    return button;
  }

  return Object.freeze({ has, createButton, start, close, score, isPassed, PASS_RATIO });
});
