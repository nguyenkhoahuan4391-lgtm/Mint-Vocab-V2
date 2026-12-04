'use strict';

window.MintVocab = window.MintVocab || {};

(() => {
  let exampleUidCounter = 0;
  let editingWordId = null;
  let pendingDeleteWordId = null;

  function renumberExampleFields(container) {
    [...container.children].forEach((entry, index) => {
      const title = entry.querySelector('.example-entry-head strong');
      const remove = entry.querySelector('.remove-example');
      if (title) title.textContent = `Câu ví dụ ${index + 1}`;
      if (remove) remove.setAttribute('aria-label', `Xóa câu ví dụ ${index + 1}`);
    });
  }

  function addExampleField(container, example = {}, index = 0) {
    const { el } = window.MintVocab;
    const uid = ++exampleUidCounter;
    const viId = `example-vi-${uid}`;
    const enId = `example-en-${uid}`;

    const entry = el('div', 'example-entry');
    const head = el('div', 'example-entry-head');
    const title = el('strong', '', `Câu ví dụ ${index + 1}`);

    const remove = el('button', 'remove-example', '×');
    remove.type = 'button';
    remove.setAttribute('aria-label', `Xóa câu ví dụ ${index + 1}`);
    remove.title = 'Xóa câu ví dụ';

    remove.addEventListener('click', () => {
      if (container.children.length <= 1) {
        const viInput = entry.querySelector('[data-example-vietnamese]');
        const enInput = entry.querySelector('[data-example-english]');
        viInput.value = '';
        enInput.value = '';
        viInput.focus();
        return;
      }
      entry.remove();
      renumberExampleFields(container);
    });

    head.append(title, remove);

    const vietnameseLabel = el('label', 'field-label', 'Câu tiếng Việt *');
    vietnameseLabel.htmlFor = viId;

    const vietnameseInput = document.createElement('input');
    vietnameseInput.id = viId;
    vietnameseInput.name = `exampleVietnamese_${uid}`;
    vietnameseInput.type = 'text';
    vietnameseInput.required = true;
    vietnameseInput.maxLength = 600;
    vietnameseInput.placeholder = 'Nhập câu tiếng Việt làm đề bài đố (Ví dụ: Vui lòng nộp báo cáo của bạn.)';
    vietnameseInput.value = example.vietnamese || '';
    vietnameseInput.dataset.exampleVietnamese = 'true';

    const englishLabel = el('label', 'field-label', 'Câu tiếng Anh tương ứng *');
    englishLabel.htmlFor = enId;

    const englishInput = document.createElement('input');
    englishInput.id = enId;
    englishInput.name = `exampleEnglish_${uid}`;
    englishInput.type = 'text';
    englishInput.required = true;
    englishInput.maxLength = 600;
    englishInput.placeholder = 'Nhập câu tiếng Anh đáp án chính xác (Ví dụ: Please submit your report.)';
    englishInput.value = example.english || '';
    englishInput.dataset.exampleEnglish = 'true';

    entry.append(head, vietnameseLabel, vietnameseInput, englishLabel, englishInput);
    container.appendChild(entry);
    renumberExampleFields(container);
  }

  function readExampleFields(container) {
    return [...container.querySelectorAll('.example-entry')].map(entry => ({
      english: entry.querySelector('[data-example-english]').value.trim(),
      vietnamese: entry.querySelector('[data-example-vietnamese]').value.trim()
    }));
  }

  function validateWordPayload({ english, type, pronunciation, meaning, studyDate, examples }) {
    const { collapseSpaces, isValidDateString } = window.MintVocab;
    const cleanEnglish = collapseSpaces(english);
    const cleanMeaning = collapseSpaces(meaning);
    const cleanPronunciation = String(pronunciation || '').trim();

    if (!cleanEnglish || !type || !cleanMeaning || !isValidDateString(studyDate)) {
      throw new Error('Vui lòng điền đầy đủ từ tiếng Anh, từ loại, nghĩa và ngày học hợp lệ.');
    }

    if (!examples.length || examples.some(ex => !ex.english || !ex.vietnamese)) {
      throw new Error('Mỗi câu ví dụ cần có cả câu tiếng Anh và bản dịch tiếng Việt.');
    }

    return {
      english: cleanEnglish,
      type,
      pronunciation: cleanPronunciation,
      meaning: cleanMeaning,
      studyDate,
      examples
    };
  }

  function openEditModal(wordId) {
    const { $, state, openModal } = window.MintVocab;
    const word = state.words.find(item => item.id === wordId);
    if (!word) return;

    editingWordId = wordId;
    $('editWordSubtitle').textContent = `${word.english} · ${word.meaning}`;
    $('editEnglishWord').value = word.english;

    const typeSelect = $('editWordType');
    const hasOption = [...typeSelect.options].some(opt => opt.value === word.type);
    typeSelect.value = hasOption ? word.type : 'Khác (Other)';

    $('editPronunciation').value = word.pronunciation || '';
    $('editMeaning').value = word.meaning;
    $('editStudyDate').value = word.studyDate;

    const editExampleFields = $('editExampleFields');
    editExampleFields.replaceChildren();

    if (word.examples.length) {
      word.examples.forEach((example, idx) => addExampleField(editExampleFields, example, idx));
    } else {
      addExampleField(editExampleFields, {}, 0);
    }

    $('editMessage').textContent = '';
    $('editMessage').classList.remove('error');

    openModal('editModal', {
      initialFocus: $('editEnglishWord'),
      onClose: () => {
        editingWordId = null;
      }
    });
  }

  function openDeleteModal(wordId) {
    const { $, state, openModal } = window.MintVocab;
    const word = state.words.find(item => item.id === wordId);
    if (!word) return;

    pendingDeleteWordId = wordId;
    $('deleteWordPreview').textContent = `${word.english} · ${word.meaning}`;

    openModal('deleteModal', {
      initialFocus: $('cancelDelete'),
      onClose: () => {
        pendingDeleteWordId = null;
      }
    });
  }

  function confirmDeleteWord() {
    const { state, saveWords, renderAll, closeModal, showToast } = window.MintVocab;
    if (!pendingDeleteWordId) return;

    const word = state.words.find(item => item.id === pendingDeleteWordId);
    if (!word) {
      closeModal('deleteModal');
      return;
    }

    const previousWords = state.words;
    state.words = state.words.filter(item => item.id !== pendingDeleteWordId);

    if (!saveWords()) {
      state.words = previousWords;
      renderAll();
      closeModal('deleteModal');
      return;
    }

    renderAll();
    closeModal('deleteModal');
    showToast(`Đã xóa ${word.english} khỏi kho từ.`);
  }

  function initForms() {
    const {
      $,
      state,
      localDateString,
      hasDuplicateWord,
      saveWords,
      renderAll,
      closeModal,
      showToast
    } = window.MintVocab;

    const form = $('vocabForm');
    const exampleFields = $('exampleFields');
    const editExampleFields = $('editExampleFields');

    $('studyDate').value = localDateString();
    addExampleField(exampleFields, {}, 0);

    $('addExample').addEventListener('click', () => {
      addExampleField(exampleFields, {}, exampleFields.children.length);
      const input = exampleFields.lastElementChild?.querySelector('[data-example-vietnamese]');
      if (input) input.focus();
    });

    $('addEditExample').addEventListener('click', () => {
      addExampleField(editExampleFields, {}, editExampleFields.children.length);
      const input = editExampleFields.lastElementChild?.querySelector('[data-example-vietnamese]');
      if (input) input.focus();
    });

    form.addEventListener('submit', event => {
      event.preventDefault();

      const message = $('formMessage');
      message.textContent = '';
      message.classList.remove('error');

      let validated;
      try {
        validated = validateWordPayload({
          english: $('englishWord').value,
          type: $('wordType').value,
          pronunciation: $('pronunciation').value,
          meaning: $('meaning').value,
          studyDate: $('studyDate').value,
          examples: readExampleFields(exampleFields)
        });
      } catch (error) {
        message.textContent = error.message;
        message.classList.add('error');
        return;
      }

      if (hasDuplicateWord(validated.english, validated.studyDate)) {
        message.textContent = 'Từ này đã có trong kho ở ngày học đã chọn. Bạn có thể sửa từ hiện có.';
        message.classList.add('error');
        return;
      }

      const newWord = {
        id: `word-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        ...validated,
        createdAt: new Date().toISOString()
      };

      state.words.unshift(newWord);

      if (!saveWords()) {
        state.words = state.words.filter(word => word.id !== newWord.id);
        renderAll();
        return;
      }

      renderAll();
      form.reset();
      $('studyDate').value = localDateString();
      exampleFields.replaceChildren();
      addExampleField(exampleFields, {}, 0);

      message.textContent = `Đã thêm “${newWord.english}” vào kho từ vựng!`;
      showToast(`Đã lưu từ ${newWord.english}! ✨`);
    });

    $('editForm').addEventListener('submit', event => {
      event.preventDefault();

      const word = state.words.find(item => item.id === editingWordId);
      if (!word) return;

      const message = $('editMessage');
      message.textContent = '';
      message.classList.remove('error');

      let validated;
      try {
        validated = validateWordPayload({
          english: $('editEnglishWord').value,
          type: $('editWordType').value,
          pronunciation: $('editPronunciation').value,
          meaning: $('editMeaning').value,
          studyDate: $('editStudyDate').value,
          examples: readExampleFields(editExampleFields)
        });
      } catch (error) {
        message.textContent = error.message;
        message.classList.add('error');
        return;
      }

      if (hasDuplicateWord(validated.english, validated.studyDate, word.id)) {
        message.textContent = 'Đã có từ trùng tên ở ngày học này. Hãy kiểm tra lại.';
        message.classList.add('error');
        return;
      }

      const snapshot = { ...word, examples: [...word.examples] };
      Object.assign(word, validated);

      if (!saveWords()) {
        Object.assign(word, snapshot);
        message.textContent = 'Không lưu được thay đổi. Hãy thử lại.';
        message.classList.add('error');
        return;
      }

      renderAll();
      closeModal('editModal');
      showToast(`Đã cập nhật từ ${word.english}!`);
    });

    $('closeEdit').addEventListener('click', () => closeModal('editModal'));
    $('cancelDelete').addEventListener('click', () => closeModal('deleteModal'));
    $('confirmDelete').addEventListener('click', confirmDeleteWord);
  }

  Object.assign(window.MintVocab, {
    openEditModal,
    openDeleteModal,
    initForms
  });
})();
