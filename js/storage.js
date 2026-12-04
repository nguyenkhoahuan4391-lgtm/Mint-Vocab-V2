'use strict';

window.MintVocab = window.MintVocab || {};

(() => {
  const STORAGE_KEY = 'mintVocab_toeic_v3';
  const LEGACY_KEYS = ['toeicVocabApp_v2'];
  const CORRUPT_BACKUP_PREFIX = 'mintVocab_corrupt_backup_';

  const SAMPLE_WORDS = [
    {
      id: 'sample-submit-20261028',
      english: 'Submit',
      type: 'Động từ (Verb)',
      pronunciation: '/səbˈmɪt/',
      meaning: 'nộp bài, đệ trình',
      studyDate: '2026-10-28',
      examples: [
        {
          english: 'Please submit your report by Friday.',
          vietnamese: 'Vui lòng nộp báo cáo của bạn trước thứ Sáu.'
        },
        {
          english: 'You must submit the application online.',
          vietnamese: 'Bạn phải nộp đơn đăng ký trực tuyến.'
        },
        {
          english: 'Employees should submit their expenses every month.',
          vietnamese: 'Nhân viên nên nộp các khoản chi phí của mình mỗi tháng.'
        }
      ],
      createdAt: '2026-10-28T08:00:00.000Z'
    }
  ];

  function localDateString(date = new Date()) {
    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0')
    ].join('-');
  }

  function isValidDateString(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return false;
    }
    const [year, month, day] = value.split('-').map(Number);
    const parsed = new Date(year, month - 1, day);
    return (
      parsed.getFullYear() === year &&
      parsed.getMonth() === month - 1 &&
      parsed.getDate() === day
    );
  }

  function collapseSpaces(value) {
    return String(value || '').trim().replace(/\s+/g, ' ');
  }

  function normalizeExamples(word) {
    if (Array.isArray(word.examples)) {
      return word.examples
        .filter(item => item && typeof item.english === 'string')
        .map(item => ({
          english: item.english.trim(),
          vietnamese: typeof item.vietnamese === 'string' ? item.vietnamese.trim() : ''
        }))
        .filter(item => item.english);
    }

    const oldExample = typeof word.example === 'string' ? word.example.trim() : '';
    return oldExample ? [{ english: oldExample, vietnamese: '' }] : [];
  }

  function normalizeWord(word) {
    if (!word || typeof word !== 'object') return null;

    const english = collapseSpaces(typeof word.english === 'string' ? word.english : '');
    const meaning = collapseSpaces(typeof word.meaning === 'string' ? word.meaning : '');
    if (!english || !meaning) return null;

    const studyDate = isValidDateString(word.studyDate)
      ? word.studyDate
      : localDateString();

    return {
      id: typeof word.id === 'string' && word.id.trim()
        ? word.id.trim()
        : `word-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      english,
      type: typeof word.type === 'string' && word.type.trim()
        ? word.type.trim()
        : 'Khác (Other)',
      pronunciation: typeof word.pronunciation === 'string'
        ? word.pronunciation.trim()
        : '',
      meaning,
      studyDate,
      examples: normalizeExamples(word),
      createdAt: typeof word.createdAt === 'string' && word.createdAt
        ? word.createdAt
        : new Date().toISOString()
    };
  }

  // Sao lưu chuỗi hỏng trước khi khôi phục để tránh ghi đè mất vĩnh viễn dữ liệu cũ
  function backupCorruptRaw(raw) {
    try {
      if (typeof raw === 'string' && raw.length) {
        localStorage.setItem(`${CORRUPT_BACKUP_PREFIX}${Date.now()}`, raw);
      }
    } catch (backupError) {
      console.error('Không thể sao lưu dữ liệu lỗi:', backupError);
    }
  }

  const state = {
    words: [],
    recoveryWarning: ''
  };

  function loadWords() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      if (saved !== null) {
        let parsed;
        try {
          parsed = JSON.parse(saved);
        } catch (parseError) {
          console.error('Dữ liệu localStorage bị lỗi định dạng:', parseError);
          backupCorruptRaw(saved);
          state.recoveryWarning = 'Phát hiện dữ liệu lưu trữ bị lỗi định dạng. Bản gốc đã được sao lưu an toàn; bạn có thể dùng nút Khôi phục nếu có file JSON.';
          return [];
        }

        if (Array.isArray(parsed)) {
          return parsed.map(normalizeWord).filter(Boolean);
        }

        backupCorruptRaw(saved);
        state.recoveryWarning = 'Cấu trúc dữ liệu lưu trữ không hợp lệ và đã được sao lưu dự phòng.';
        return [];
      }

      for (const oldKey of LEGACY_KEYS) {
        const oldSaved = localStorage.getItem(oldKey);
        if (!oldSaved) continue;

        const oldParsed = JSON.parse(oldSaved);
        if (Array.isArray(oldParsed)) {
          const migrated = oldParsed.map(normalizeWord).filter(Boolean);
          if (migrated.length) {
            const sample = normalizeWord(SAMPLE_WORDS[0]);
            const existingIndex = migrated.findIndex(word =>
              word.english.toLocaleLowerCase() === 'submit' &&
              word.studyDate === '2026-10-28'
            );

            // Chỉ bổ sung ví dụ mẫu nếu từ chưa có ví dụ, không ghi đè ví dụ người dùng tự viết
            if (existingIndex >= 0 && !migrated[existingIndex].examples.length) {
              migrated[existingIndex] = {
                ...migrated[existingIndex],
                examples: sample.examples
              };
            } else if (existingIndex < 0) {
              migrated.push(sample);
            }

            localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
            return migrated;
          }
        }
      }

      const initialWords = SAMPLE_WORDS.map(normalizeWord).filter(Boolean);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initialWords));
      return initialWords;
    } catch (error) {
      console.error('Không thể đọc dữ liệu:', error);
      state.recoveryWarning = 'Không thể truy cập bộ nhớ trình duyệt (localStorage). Dữ liệu sẽ chỉ tồn tại tạm thời.';
      return SAMPLE_WORDS.map(normalizeWord).filter(Boolean);
    }
  }

  function saveWords() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.words));
      return true;
    } catch (error) {
      console.error('Không thể lưu dữ liệu:', error);
      if (window.MintVocab.showToast) {
        window.MintVocab.showToast('Không lưu được dữ liệu. Hãy kiểm tra bộ nhớ trình duyệt.', true);
      }
      return false;
    }
  }

  function sortedDates() {
    return [...new Set(state.words.map(word => word.studyDate).filter(Boolean))]
      .sort((a, b) => b.localeCompare(a));
  }

  function hasDuplicateWord(english, studyDate, excludeId = null) {
    const normalized = collapseSpaces(english).toLocaleLowerCase();
    return state.words.some(word =>
      word.id !== excludeId &&
      word.english.toLocaleLowerCase() === normalized &&
      word.studyDate === studyDate
    );
  }

  function exportBackup() {
    const payload = {
      app: 'MintVocab',
      version: 3,
      exportedAt: new Date().toISOString(),
      words: state.words
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `mintvocab-backup-${localDateString()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return state.words.length;
  }

  async function importBackupFile(file) {
    const text = await file.text();
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error('File không đúng định dạng JSON hợp lệ.');
    }

    const rawList = Array.isArray(parsed)
      ? parsed
      : (parsed && Array.isArray(parsed.words) ? parsed.words : null);

    if (!rawList) {
      throw new Error('File sao lưu không chứa danh sách từ vựng MintVocab.');
    }

    const existingKeys = new Set(
      state.words.map(w => `${w.english.toLocaleLowerCase()}::${w.studyDate}`)
    );
    const existingIds = new Set(state.words.map(w => w.id));

    const toAdd = [];
    let skipped = 0;
    let invalid = 0;

    for (const rawItem of rawList) {
      const normalized = normalizeWord(rawItem);
      if (!normalized) {
        invalid++;
        continue;
      }

      const key = `${normalized.english.toLocaleLowerCase()}::${normalized.studyDate}`;
      if (existingKeys.has(key)) {
        skipped++;
        continue;
      }

      if (existingIds.has(normalized.id)) {
        normalized.id = `import-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      }

      existingKeys.add(key);
      existingIds.add(normalized.id);
      toAdd.push(normalized);
    }

    if (!toAdd.length) {
      return { added: 0, skipped, invalid };
    }

    const previousWords = state.words;
    state.words = [...toAdd, ...state.words];

    if (!saveWords()) {
      state.words = previousWords;
      throw new Error('Không thể lưu dữ liệu khôi phục vào bộ nhớ trình duyệt.');
    }

    return { added: toAdd.length, skipped, invalid };
  }

  state.words = loadWords();

  Object.assign(window.MintVocab, {
    state,
    localDateString,
    isValidDateString,
    collapseSpaces,
    normalizeWord,
    saveWords,
    sortedDates,
    hasDuplicateWord,
    exportBackup,
    importBackupFile
  });
})();
