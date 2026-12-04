'use strict';

window.MintVocab = window.MintVocab || {};

(() => {
  const $ = id => document.getElementById(id);

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function formatDate(date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) {
      return 'Ngày chưa xác định';
    }
    const [year, month, day] = date.split('-');
    return `${day}/${month}/${year}`;
  }

  // Chuẩn hóa bỏ dấu tiếng Việt để tìm kiếm mượt cả có dấu lẫn không dấu
  function stripVietnameseAccents(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLocaleLowerCase();
  }

  function debounce(fn, waitMs = 150) {
    let timerId = null;
    return function debounced(...args) {
      window.clearTimeout(timerId);
      timerId = window.setTimeout(() => fn.apply(this, args), waitMs);
    };
  }

  /* Toast notification */
  let toastTimer = null;

  function showToast(message, isError = false) {
    const toast = $('toast');
    if (!toast) return;

    toast.textContent = message;
    toast.classList.toggle('toast-error', Boolean(isError));
    toast.classList.add('show');

    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.remove('show');
    }, isError ? 4200 : 3000);
  }

  /* Web Speech API TTS: cache giọng đọc để không rỗng ở lần bấm đầu */
  let cachedEnglishVoice = null;

  function pickEnglishVoice() {
    if (!('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices || !voices.length) return cachedEnglishVoice;

    cachedEnglishVoice =
      voices.find(v => /^en-US$/i.test(v.lang) && /natural|google|samantha|aria|jenny/i.test(v.name)) ||
      voices.find(v => /^en-US$/i.test(v.lang)) ||
      voices.find(v => /^en[-_]US/i.test(v.lang)) ||
      voices.find(v => /^en/i.test(v.lang)) ||
      null;

    return cachedEnglishVoice;
  }

  if ('speechSynthesis' in window) {
    pickEnglishVoice();
    if (typeof window.speechSynthesis.addEventListener === 'function') {
      window.speechSynthesis.addEventListener('voiceschanged', pickEnglishVoice);
    } else {
      window.speechSynthesis.onvoiceschanged = pickEnglishVoice;
    }
  }

  function stopSpeech() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  function speakEnglish(text) {
    const phrase = String(text || '').trim();
    if (!phrase) return;

    if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
      showToast('Trình duyệt này chưa hỗ trợ phát âm tự động.', true);
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(phrase);
    utterance.lang = 'en-US';
    utterance.rate = 0.88;
    utterance.pitch = 1;

    const voice = pickEnglishVoice();
    if (voice) utterance.voice = voice;

    utterance.onerror = event => {
      // Bỏ qua lỗi bình thường khi người dùng bấm phát câu khác ngắt câu đang đọc
      if (event && (event.error === 'canceled' || event.error === 'interrupted')) {
        return;
      }
      showToast('Không thể phát âm trên thiết bị này. Hãy kiểm tra giọng đọc của trình duyệt.', true);
    };

    window.speechSynthesis.speak(utterance);
  }

  function createSpeakButton(text, label = 'Nghe phát âm tiếng Anh', options = {}) {
    const { mini = false, action = '', directBind = false } = options;
    const button = el('button', mini ? 'speak-button speak-mini' : 'speak-button', '🔊');
    button.type = 'button';
    button.setAttribute('aria-label', label);
    button.setAttribute('title', label);

    if (action) {
      button.dataset.action = action;
      button.dataset.speakText = text;
    }

    if (directBind) {
      button.addEventListener('click', () => speakEnglish(text));
    }

    return button;
  }

  /* Modal Manager & Focus Trap */
  const FOCUSABLE_SELECTOR = [
    'a[href]',
    'button:not([disabled]):not([hidden])',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])'
  ].join(',');

  const modalStack = [];

  function getFocusableElements(modalEl) {
    return [...modalEl.querySelectorAll(FOCUSABLE_SELECTOR)].filter(
      node => !node.closest('[hidden]') && node.offsetParent !== null
    );
  }

  function hasOpenModal() {
    return modalStack.length > 0;
  }

  function openModal(modalId, options = {}) {
    const modal = $(modalId);
    if (!modal) return;

    const existingIdx = modalStack.findIndex(entry => entry.id === modalId);
    if (existingIdx >= 0) {
      modalStack.splice(existingIdx, 1);
    }

    modalStack.push({
      id: modalId,
      previousFocus: document.activeElement instanceof HTMLElement ? document.activeElement : null,
      onClose: typeof options.onClose === 'function' ? options.onClose : null
    });

    modal.hidden = false;
    document.body.style.overflow = 'hidden';

    window.requestAnimationFrame(() => {
      if (modal.hidden) return;
      const target = options.initialFocus instanceof HTMLElement
        ? options.initialFocus
        : getFocusableElements(modal)[0];
      if (target) target.focus({ preventScroll: true });
    });
  }

  function closeModal(modalId) {
    const modal = $(modalId);
    if (!modal || modal.hidden) return;

    modal.hidden = true;

    const idx = modalStack.findIndex(entry => entry.id === modalId);
    let closedEntry = null;
    if (idx >= 0) {
      [closedEntry] = modalStack.splice(idx, 1);
    }

    if (!modalStack.length) {
      document.body.style.overflow = '';
    }

    if (closedEntry && closedEntry.onClose) {
      closedEntry.onClose();
    }

    if (closedEntry && closedEntry.previousFocus && document.contains(closedEntry.previousFocus)) {
      closedEntry.previousFocus.focus({ preventScroll: true });
    }
  }

  function closeTopModal() {
    if (!modalStack.length) return false;
    const top = modalStack[modalStack.length - 1];
    closeModal(top.id);
    return true;
  }

  document.addEventListener('keydown', event => {
    if (!modalStack.length) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      closeTopModal();
      return;
    }

    if (event.key === 'Tab') {
      const top = modalStack[modalStack.length - 1];
      const modal = $(top.id);
      if (!modal || modal.hidden) return;

      const focusables = getFocusableElements(modal);
      if (!focusables.length) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  Object.assign(window.MintVocab, {
    $,
    el,
    formatDate,
    stripVietnameseAccents,
    debounce,
    showToast,
    speakEnglish,
    stopSpeech,
    createSpeakButton,
    openModal,
    closeModal,
    closeTopModal,
    hasOpenModal
  });
})();
