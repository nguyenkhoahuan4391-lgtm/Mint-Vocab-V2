'use strict';

window.MintVocab = window.MintVocab || {};

(() => {
  function setTab(tabName, { focusTab = false } = {}) {
    const tabs = [...document.querySelectorAll('.nav-tab[role="tab"]')];

    tabs.forEach(button => {
      const selected = button.dataset.tab === tabName;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-selected', String(selected));
      button.tabIndex = selected ? 0 : -1;
      if (selected && focusTab) button.focus();
    });

    document.querySelectorAll('[data-panel]').forEach(panel => {
      const selected = panel.dataset.panel === tabName;
      panel.classList.toggle('active', selected);
      panel.hidden = !selected;
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function initNavigation() {
    const tabs = [...document.querySelectorAll('.nav-tab[role="tab"]')];

    tabs.forEach((button, index) => {
      button.addEventListener('click', () => setTab(button.dataset.tab));

      button.addEventListener('keydown', event => {
        let nextIndex = null;
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') nextIndex = 0;
        else if (event.key === 'End') nextIndex = tabs.length - 1;

        if (nextIndex !== null) {
          event.preventDefault();
          setTab(tabs[nextIndex].dataset.tab, { focusTab: true });
        }
      });
    });

    document.querySelectorAll('[data-go-tab]').forEach(button => {
      button.addEventListener('click', () => setTab(button.dataset.goTab));
    });

    // Đóng modal khi bấm vào backdrop
    document.querySelectorAll('[data-close-modal]').forEach(backdrop => {
      backdrop.addEventListener('click', () => {
        window.MintVocab.closeModal(backdrop.dataset.closeModal);
      });
    });
  }

  // Vuốt từ mép trái để quay về Kho từ: chỉ gắn touchmove non-passive khi đang tracking mép trái và không mở modal
  function initEdgeSwipe() {
    const EDGE_ZONE = 26;
    const MIN_SWIPE_X = 78;
    const MAX_VERTICAL_DRIFT = 64;

    let startX = 0;
    let startY = 0;
    let tracking = false;
    let horizontalIntent = false;

    function onTouchMove(event) {
      if (!tracking || event.touches.length !== 1) return;

      const touch = event.touches[0];
      const deltaX = touch.clientX - startX;
      const deltaY = touch.clientY - startY;

      if (Math.abs(deltaY) > MAX_VERTICAL_DRIFT && Math.abs(deltaY) > Math.abs(deltaX)) {
        stopTracking();
        return;
      }

      if (deltaX > 12 && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
        horizontalIntent = true;
      }

      if (horizontalIntent && deltaX > 12 && event.cancelable) {
        event.preventDefault();
      }
    }

    function stopTracking() {
      if (!tracking) return;
      tracking = false;
      horizontalIntent = false;
      document.removeEventListener('touchmove', onTouchMove, { passive: false });
    }

    document.addEventListener('touchstart', event => {
      if (event.touches.length !== 1 || window.MintVocab.hasOpenModal()) {
        stopTracking();
        return;
      }

      const touch = event.touches[0];
      const activeTab = document.querySelector('.nav-tab.active')?.dataset.tab;

      if (touch.clientX <= EDGE_ZONE && (activeTab === 'add' || activeTab === 'games')) {
        tracking = true;
        horizontalIntent = false;
        startX = touch.clientX;
        startY = touch.clientY;
        document.addEventListener('touchmove', onTouchMove, { passive: false });
      }
    }, { passive: true });

    document.addEventListener('touchend', event => {
      if (!tracking) return;

      const touch = event.changedTouches[0];
      const deltaX = touch.clientX - startX;
      const deltaY = touch.clientY - startY;

      stopTracking();

      if (
        !window.MintVocab.hasOpenModal() &&
        deltaX >= MIN_SWIPE_X &&
        Math.abs(deltaY) <= MAX_VERTICAL_DRIFT &&
        deltaX > Math.abs(deltaY) * 1.2
      ) {
        setTab('vault');
      }
    }, { passive: true });

    document.addEventListener('touchcancel', stopTracking, { passive: true });
  }

  function bootstrap() {
    const {
      state,
      initVaultEvents,
      initForms,
      initGame,
      renderAll,
      showToast
    } = window.MintVocab;

    initNavigation();
    initVaultEvents();
    initForms();
    initGame();
    initEdgeSwipe();
    renderAll();

    if (state.recoveryWarning) {
      showToast(state.recoveryWarning, true);
    }
  }

  window.MintVocab.setTab = setTab;
  bootstrap();
})();
