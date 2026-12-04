'use strict';

window.MintVocab = window.MintVocab || {};

(() => {
  const expandedWordIds = new Set();

  function renderDateFilter() {
    const { $, sortedDates, formatDate } = window.MintVocab;
    const filter = $('dateFilter');
    const oldValue = filter.value || 'all';

    const fragment = document.createDocumentFragment();
    fragment.appendChild(new Option('Tất cả ngày', 'all'));

    sortedDates().forEach(date => {
      fragment.appendChild(new Option(`Ngày ${formatDate(date)}`, date));
    });

    filter.replaceChildren(fragment);
    filter.value = [...filter.options].some(option => option.value === oldValue)
      ? oldValue
      : 'all';
  }

  function renderWordCard(word) {
    const { el, formatDate, createSpeakButton } = window.MintVocab;
    const card = el('article', 'word-card');
    card.dataset.wordId = word.id;

    const top = el('div', 'word-card-top');
    const wordTitle = el('div', 'word-title-with-speech');
    wordTitle.append(
      el('h3', '', word.english),
      createSpeakButton(word.english, `Nghe phát âm từ ${word.english}`, {
        action: 'speak'
      })
    );

    top.append(wordTitle, el('span', 'type-pill', word.type || 'Khác'));

    const pronunciation = el(
      'p',
      'word-pronunciation',
      word.pronunciation || 'Chưa có phiên âm'
    );
    const date = el('span', 'word-date', `📅 ${formatDate(word.studyDate)}`);
    const meaningCaption = el('p', 'meaning-caption', 'NGHĨA TIẾNG VIỆT');
    const meaning = el('p', 'word-meaning', word.meaning);
    const examplesCaption = el(
      'p',
      'examples-caption',
      `CÂU VÍ DỤ (${word.examples.length})`
    );

    const previews = el('div', 'example-list');
    const isExpanded = expandedWordIds.has(word.id);
    const visibleExamples = isExpanded ? word.examples : word.examples.slice(0, 2);

    visibleExamples.forEach((example, idx) => {
      const preview = el('div', 'example-preview');
      preview.appendChild(el(
        'p',
        example.vietnamese ? 'example-vi' : 'example-vi missing-translation',
        example.vietnamese || 'Chưa có bản dịch tiếng Việt'
      ));

      const enRow = el('div', 'example-en-row');
      enRow.append(
        el('p', 'example-en', example.english),
        createSpeakButton(
          example.english,
          `Nghe câu ví dụ ${idx + 1} của từ ${word.english}`,
          { mini: true, action: 'speak' }
        )
      );

      preview.appendChild(enRow);
      previews.appendChild(preview);
    });

    if (word.examples.length > 2) {
      const hiddenCount = word.examples.length - 2;
      const toggleBtn = el(
        'button',
        'toggle-examples-btn',
        isExpanded ? 'Thu gọn ví dụ ▲' : `Xem thêm +${hiddenCount} ví dụ ▼`
      );
      toggleBtn.type = 'button';
      toggleBtn.dataset.action = 'toggle-examples';
      toggleBtn.dataset.wordId = word.id;
      previews.appendChild(toggleBtn);
    }

    if (!word.examples.length) {
      previews.appendChild(el('p', 'word-pronunciation', 'Chưa có câu ví dụ.'));
    }

    const actions = el('div', 'word-card-actions');
    actions.appendChild(el('span', 'example-count', `${word.examples.length} câu ví dụ`));

    const actionButtons = el('div', 'word-action-buttons');
    const editButton = el('button', 'edit-word-button', '✏️ Sửa');
    editButton.type = 'button';
    editButton.dataset.action = 'edit';
    editButton.dataset.wordId = word.id;

    const deleteButton = el('button', 'delete-word-button', '🗑️ Xóa');
    deleteButton.type = 'button';
    deleteButton.dataset.action = 'delete';
    deleteButton.dataset.wordId = word.id;

    actionButtons.append(editButton, deleteButton);
    actions.appendChild(actionButtons);

    card.append(
      top,
      pronunciation,
      date,
      meaningCaption,
      meaning,
      examplesCaption,
      previews,
      actions
    );

    return card;
  }

  function renderVault() {
    const { $, state, sortedDates, stripVietnameseAccents } = window.MintVocab;
    const grid = $('wordGrid');
    const rawSearch = $('searchInput').value.trim();
    const searchLower = rawSearch.toLocaleLowerCase();
    const searchNoAccent = stripVietnameseAccents(rawSearch);
    const dateFilter = $('dateFilter').value;
    const isFiltering = Boolean(rawSearch) || dateFilter !== 'all';

    const filtered = state.words
      .filter(word => {
        if (dateFilter !== 'all' && word.studyDate !== dateFilter) return false;
        if (!searchLower) return true;

        const englishMatch = word.english.toLocaleLowerCase().includes(searchLower);
        const meaningMatch = word.meaning.toLocaleLowerCase().includes(searchLower) ||
          stripVietnameseAccents(word.meaning).includes(searchNoAccent);

        return englishMatch || meaningMatch;
      })
      .sort((a, b) =>
        a.english.localeCompare(b.english, 'en', { sensitivity: 'base' })
      );

    const fragment = document.createDocumentFragment();
    filtered.forEach(word => fragment.appendChild(renderWordCard(word)));
    grid.replaceChildren(fragment);

    const emptyBox = $('vaultEmpty');
    const isEmpty = filtered.length === 0;
    emptyBox.hidden = !isEmpty;
    grid.hidden = isEmpty;

    // Phân biệt rõ kho rỗng thật sự và lọc/tìm kiếm không ra kết quả
    if (isEmpty) {
      if (state.words.length === 0) {
        $('vaultEmptyIcon').textContent = '🌱';
        $('vaultEmptyTitle').textContent = 'Kho từ đang chờ bạn!';
        $('vaultEmptyDesc').textContent = 'Thêm từ vựng đầu tiên để bắt đầu hành trình TOEIC nhé.';
        $('vaultEmptyAddBtn').hidden = false;
        $('vaultClearFilterBtn').hidden = true;
      } else {
        $('vaultEmptyIcon').textContent = '🔍';
        $('vaultEmptyTitle').textContent = 'Không tìm thấy từ phù hợp';
        $('vaultEmptyDesc').textContent = rawSearch
          ? `Không có từ tiếng Anh hoặc nghĩa nào khớp với “${rawSearch}”.`
          : 'Không có từ vựng nào trong ngày học đã chọn.';
        $('vaultEmptyAddBtn').hidden = true;
        $('vaultClearFilterBtn').hidden = false;
      }
    }

    $('vaultTotal').textContent = String(isFiltering ? filtered.length : state.words.length);
    $('vaultTotalLabel').textContent = isFiltering
      ? `kết quả / ${state.words.length} từ`
      : 'từ đã lưu';
    $('vaultCount').textContent = String(state.words.length);
    $('totalWords').textContent = String(state.words.length);
    $('streakDays').textContent = String(sortedDates().length);
  }

  function getSelectedDates() {
    return [...document.querySelectorAll('input[name="lessonDate"]:checked')]
      .map(input => input.value);
  }

  function updateSelectedSummary() {
    const { $, state } = window.MintVocab;
    const selectedSet = new Set(getSelectedDates());
    const count = state.words.reduce(
      (sum, word) => sum + (selectedSet.has(word.studyDate) ? 1 : 0),
      0
    );

    $('selectedSummary').textContent = selectedSet.size
      ? `Đã chọn ${selectedSet.size} ngày học · ${count} từ vựng`
      : 'Bạn chưa chọn ngày học.';
  }

  function renderLessonList() {
    const { $, el, state, sortedDates, formatDate } = window.MintVocab;
    const list = $('lessonList');
    const previousSelection = new Set(getSelectedDates());
    const dates = sortedDates();

    if (!dates.length) {
      list.replaceChildren(
        el('p', 'empty-lessons', 'Bạn chưa có ngày học nào. Hãy thêm từ vựng trước nhé.')
      );
      $('selectedSummary').textContent = 'Chưa có ngày học để chọn.';
      return;
    }

    // Gom số từ theo ngày trong 1 lượt duyệt O(N)
    const countByDate = new Map();
    for (const word of state.words) {
      countByDate.set(word.studyDate, (countByDate.get(word.studyDate) || 0) + 1);
    }

    const fragment = document.createDocumentFragment();
    dates.forEach(date => {
      const row = el('label', 'lesson-row');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.value = date;
      checkbox.name = 'lessonDate';
      checkbox.checked = previousSelection.has(date);

      const details = el('span', 'lesson-details');
      details.append(
        el('strong', '', formatDate(date)),
        el('small', '', `${countByDate.get(date) || 0} từ vựng`)
      );

      row.append(checkbox, details);
      fragment.appendChild(row);
    });

    list.replaceChildren(fragment);
    updateSelectedSummary();
  }

  function renderAll() {
    renderDateFilter();
    renderVault();
    renderLessonList();
  }

  function initVaultEvents() {
    const {
      $,
      debounce,
      speakEnglish,
      exportBackup,
      importBackupFile,
      showToast
    } = window.MintVocab;

    // 1 Event Delegation duy nhất cho toàn bộ thẻ từ trong Kho từ
    $('wordGrid').addEventListener('click', event => {
      const btn = event.target.closest('button[data-action]');
      if (!btn) return;

      const { action, wordId, speakText } = btn.dataset;
      if (action === 'speak' && speakText) {
        speakEnglish(speakText);
      } else if (action === 'toggle-examples' && wordId) {
        if (expandedWordIds.has(wordId)) {
          expandedWordIds.delete(wordId);
        } else {
          expandedWordIds.add(wordId);
        }
        renderVault();
      } else if (action === 'edit' && wordId) {
        window.MintVocab.openEditModal(wordId);
      } else if (action === 'delete' && wordId) {
        window.MintVocab.openDeleteModal(wordId);
      }
    });

    $('lessonList').addEventListener('change', event => {
      if (event.target.matches('input[name="lessonDate"]')) {
        updateSelectedSummary();
      }
    });

    $('searchInput').addEventListener('input', debounce(renderVault, 150));
    $('dateFilter').addEventListener('change', renderVault);

    $('vaultClearFilterBtn').addEventListener('click', () => {
      $('searchInput').value = '';
      $('dateFilter').value = 'all';
      renderVault();
      $('searchInput').focus();
    });

    $('selectAllDays').addEventListener('click', () => {
      document.querySelectorAll('input[name="lessonDate"]').forEach(input => {
        input.checked = true;
      });
      updateSelectedSummary();
    });

    $('clearDays').addEventListener('click', () => {
      document.querySelectorAll('input[name="lessonDate"]').forEach(input => {
        input.checked = false;
      });
      updateSelectedSummary();
    });

    $('exportBackup').addEventListener('click', () => {
      const count = exportBackup();
      showToast(`Đã tải bản sao lưu (${count} từ vựng).`);
    });

    $('importBackupBtn').addEventListener('click', () => {
      $('importBackupInput').click();
    });

    $('importBackupInput').addEventListener('change', async event => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file) return;

      try {
        const { added, skipped, invalid } = await importBackupFile(file);
        renderAll();

        if (added === 0) {
          showToast(
            skipped
              ? `Tất cả ${skipped} từ trong file đã tồn tại trong kho.`
              : 'Không có từ hợp lệ nào để khôi phục.',
            !skipped
          );
          return;
        }

        const extra = [];
        if (skipped) extra.push(`bỏ qua ${skipped} từ trùng`);
        if (invalid) extra.push(`${invalid} mục lỗi`);
        showToast(`Đã khôi phục ${added} từ mới${extra.length ? ` (${extra.join(', ')})` : ''}! ✨`);
      } catch (error) {
        showToast(error.message || 'Không thể đọc file sao lưu.', true);
      }
    });
  }

  Object.assign(window.MintVocab, {
    renderDateFilter,
    renderVault,
    renderLessonList,
    renderAll,
    getSelectedDates,
    updateSelectedSummary,
    initVaultEvents
  });
})();
