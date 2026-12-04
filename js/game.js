'use strict';

window.MintVocab = window.MintVocab || {};

(() => {
  let activeGameType = 'word';
  let gameQuestions = [];
  let gameIndex = 0;
  let correctCount = 0;
  let answered = false;
  let gameResults = [];

  function shuffle(items) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const rand = Math.floor(Math.random() * (i + 1));
      [result[i], result[rand]] = [result[rand], result[i]];
    }
    return result;
  }

  // Chuẩn hóa đáp án: gom khoảng trắng, đồng nhất dấu nháy, và linh hoạt dấu câu cuối ở Game 2
  function normalizeAnswer(value, isSentence) {
    let cleaned = String(value || '')
      .replace(/[‘’ʼ`]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/\s+/g, ' ')
      .trim()
      .toLocaleLowerCase();

    if (isSentence) {
      cleaned = cleaned
        .replace(/\s+([,.;:!?])/g, '$1')
        .replace(/[.!?]+$/g, '')
        .trim();
    }

    return cleaned;
  }

  function buildGameQuestions(type, selectedWords) {
    const { formatDate } = window.MintVocab;

    if (type === 'word') {
      return shuffle(selectedWords.map(word => ({
        type: 'word',
        word,
        prompt: word.meaning,
        answer: word.english,
        hint: `${word.type} · Bài học ${formatDate(word.studyDate)}`
      })));
    }

    const pairs = [];
    selectedWords.forEach(word => {
      word.examples.forEach(example => {
        if (example.english.trim() && example.vietnamese.trim()) {
          pairs.push({
            type: 'sentence',
            word,
            prompt: example.vietnamese,
            answer: example.english,
            hint: `Câu ví dụ của từ “${word.english}”`
          });
        }
      });
    });

    return shuffle(pairs);
  }

  function startSession(type, questions) {
    const { $, openModal, stopSpeech } = window.MintVocab;
    activeGameType = type;
    gameQuestions = shuffle(questions);
    gameIndex = 0;
    correctCount = 0;
    answered = false;
    gameResults = [];

    $('gameView').hidden = false;
    $('resultView').hidden = true;

    openModal('gameModal', {
      initialFocus: $('answerInput'),
      onClose: stopSpeech
    });

    showQuestion();
  }

  function launchGame(type) {
    const { state, getSelectedDates, showToast } = window.MintVocab;
    const selectedDates = getSelectedDates();

    if (!selectedDates.length) {
      showToast('Hãy tick chọn ít nhất một ngày học trước nhé.', true);
      return;
    }

    const dateSet = new Set(selectedDates);
    const selectedWords = state.words.filter(word => dateSet.has(word.studyDate));

    if (!selectedWords.length) {
      showToast('Ngày học đã chọn chưa có từ vựng.', true);
      return;
    }

    const questions = buildGameQuestions(type, selectedWords);
    if (!questions.length) {
      showToast('Các từ đã chọn chưa có cặp câu Anh – Việt. Hãy sửa từ để thêm bản dịch.', true);
      return;
    }

    startSession(type, questions);
  }

  function showQuestion() {
    const { $, stopSpeech } = window.MintVocab;
    stopSpeech();

    const question = gameQuestions[gameIndex];
    if (!question) {
      showResults();
      return;
    }

    answered = false;

    $('gameEyebrow').textContent = activeGameType === 'word'
      ? 'VOCAB CHALLENGE · 01'
      : 'SENTENCE CHALLENGE · 02';

    $('gameTitle').textContent = activeGameType === 'word'
      ? 'Đoán từ tiếng Anh'
      : 'Dịch câu ví dụ';

    $('questionCounter').textContent = `Câu ${gameIndex + 1}/${gameQuestions.length}`;
    $('progressPercent').textContent = `${Math.round((gameIndex / gameQuestions.length) * 100)}%`;
    $('progressBar').style.width = `${(gameIndex / gameQuestions.length) * 100}%`;
    $('scoreCounter').textContent = String(correctCount);

    $('questionLabel').textContent = activeGameType === 'word'
      ? 'NGHĨA TIẾNG VIỆT'
      : 'DỊCH SANG TIẾNG ANH';

    $('questionPrompt').textContent = question.prompt;
    $('questionHint').textContent = question.hint;

    $('answerLabel').textContent = activeGameType === 'word'
      ? 'Từ tiếng Anh tương ứng là gì?'
      : 'Hãy tự gõ nguyên câu tiếng Anh:';

    const input = $('answerInput');
    input.value = '';
    input.disabled = false;
    input.placeholder = activeGameType === 'word'
      ? 'Gõ từ tiếng Anh...'
      : 'Gõ toàn bộ câu tiếng Anh...';

    const feedback = $('answerFeedback');
    feedback.replaceChildren();
    feedback.className = 'answer-feedback';

    $('checkAnswer').hidden = false;
    $('checkAnswer').disabled = false;
    $('nextQuestion').hidden = true;

    window.requestAnimationFrame(() => {
      if (!$('gameModal').hidden && !input.disabled) {
        input.focus({ preventScroll: true });
      }
    });
  }

  function showResults() {
    const { $, el, stopSpeech } = window.MintVocab;
    stopSpeech();

    $('gameView').hidden = true;
    $('resultView').hidden = false;

    const total = gameQuestions.length;
    const percent = total ? Math.round((correctCount / total) * 100) : 0;

    $('finalScore').textContent = `${correctCount}/${total}`;
    $('finalPercent').textContent = `${percent}%`;
    $('resultMessage').textContent = percent === 100
      ? 'Xuất sắc! Bạn đã chinh phục tất cả câu hỏi. 🌟'
      : percent >= 70
        ? 'Tiến bộ tốt lắm! Ôn lại câu sai để ghi nhớ lâu hơn nhé.'
        : 'Cứ luyện tập từng chút một. Bạn sẽ làm tốt hơn ở lần tiếp theo!';

    const wrongCount = gameResults.filter(item => !item.correct).length;
    const retryWrongBtn = $('retryWrong');
    retryWrongBtn.hidden = wrongCount === 0;
    if (wrongCount > 0) {
      retryWrongBtn.textContent = `🎯 Ôn lại ${wrongCount} câu sai`;
    }

    const fragment = document.createDocumentFragment();
    gameResults.forEach(result => {
      const item = el('div', 'review-item');
      const details = el('div');

      details.append(
        el(
          'strong',
          '',
          result.question.type === 'word' ? result.question.word.english : result.question.answer
        ),
        el('small', '', `${result.question.prompt} · Bạn nhập: ${result.answer}`)
      );

      item.append(
        details,
        el(
          'span',
          `review-result ${result.correct ? 'good' : 'bad'}`,
          result.correct ? '✓ Đúng' : '✕ Sai'
        )
      );

      fragment.appendChild(item);
    });

    $('reviewList').replaceChildren(fragment);
  }

  function initGame() {
    const { $, el, createSpeakButton, closeModal } = window.MintVocab;

    $('launchWordGame').addEventListener('click', () => launchGame('word'));
    $('launchSentenceGame').addEventListener('click', () => launchGame('sentence'));

    $('answerForm').addEventListener('submit', event => {
      event.preventDefault();
      if (answered) return;

      const question = gameQuestions[gameIndex];
      const answer = $('answerInput').value.trim();

      if (!answer) {
        $('answerInput').focus();
        return;
      }

      const isSentence = activeGameType === 'sentence';
      const correct =
        normalizeAnswer(answer, isSentence) === normalizeAnswer(question.answer, isSentence);

      answered = true;

      const feedback = $('answerFeedback');
      feedback.className = `answer-feedback ${correct ? 'correct' : 'incorrect'}`;
      feedback.textContent = correct
        ? 'Chính xác! 🎉 Bạn đã nhớ đúng đáp án.'
        : `Chưa đúng rồi! ❌\nĐáp án đúng: ${question.answer}`;

      // Luôn hiện nút nghe phát âm sau khi trả lời (kể cả khi trả lời sai)
      const audioRow = el('div', 'answer-speech-row');
      const audioLabel = isSentence
        ? 'Nghe câu tiếng Anh gốc:'
        : `Nghe phát âm “${question.answer}”:`;
      audioRow.append(
        el('span', '', audioLabel),
        createSpeakButton(
          question.answer,
          isSentence ? 'Nghe toàn bộ câu tiếng Anh' : `Nghe phát âm từ ${question.answer}`,
          { directBind: true }
        )
      );
      feedback.appendChild(audioRow);

      if (correct) correctCount++;
      gameResults.push({ question, answer, correct });

      $('scoreCounter').textContent = String(correctCount);
      $('progressPercent').textContent = `${Math.round(((gameIndex + 1) / gameQuestions.length) * 100)}%`;
      $('progressBar').style.width = `${((gameIndex + 1) / gameQuestions.length) * 100}%`;

      $('answerInput').disabled = true;
      $('checkAnswer').hidden = true;

      const nextBtn = $('nextQuestion');
      nextBtn.hidden = false;
      nextBtn.textContent = gameIndex === gameQuestions.length - 1
        ? 'Xem kết quả 🏆'
        : 'Tiếp tục →';
      nextBtn.focus();
    });

    $('nextQuestion').addEventListener('click', () => {
      if (!answered) return;
      gameIndex++;
      if (gameIndex >= gameQuestions.length) {
        showResults();
      } else {
        showQuestion();
      }
    });

    $('retryWrong').addEventListener('click', () => {
      const wrongQuestions = gameResults
        .filter(item => !item.correct)
        .map(item => item.question);
      if (!wrongQuestions.length) return;
      startSession(activeGameType, wrongQuestions);
    });

    $('playAgain').addEventListener('click', () => {
      if (gameQuestions.length) {
        startSession(activeGameType, gameQuestions);
      } else {
        launchGame(activeGameType);
      }
    });

    $('closeGame').addEventListener('click', () => closeModal('gameModal'));
    $('finishGame').addEventListener('click', () => closeModal('gameModal'));
  }

  Object.assign(window.MintVocab, {
    initGame,
    normalizeAnswer
  });
})();
