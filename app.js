(() => {
  'use strict';

  const STORAGE_KEY = 'glycotrace_pwa_entries_v1';
  const MEAL_HISTORY_KEY = 'glycotrace_past_meals_v1';
  const EXERCISE_HISTORY_KEY = 'glycotrace_recent_exercises_v1';
  const LOW_TARGET = 70;
  const HIGH_TARGET = 180;
  const URGENT_LOW = 54;
  const VERY_HIGH = 250;

  const CONTEXT_SCHEMAS = {
    'After Meals': {
      title: 'After Meals — Meal & Timing',
      timingLabel: 'How long ago did you eat?',
      timingUnit: 'min',
      defaultTiming: 120,
      presets: [
        { label: '30m', val: 30 },
        { label: '1h', val: 60 },
        { label: '2h', val: 120 },
        { label: '3h', val: 180 },
      ],
      linkedFactor: 'food',
      foodPlaceholder: 'What did you eat? (type for past meals)',
      formatTiming: (v) => (v === 0 ? 'just ate' : v >= 60 && v % 60 === 0 ? `${v / 60}h ago` : `${v}m ago`),
    },
    'Before Meals': {
      title: 'Before Meals — Timing',
      timingLabel: 'Eating in how many minutes?',
      timingUnit: 'min',
      defaultTiming: 15,
      presets: [
        { label: 'Now', val: 0 },
        { label: '15m', val: 15 },
        { label: '30m', val: 30 },
        { label: '45m', val: 45 },
      ],
      formatTiming: (v) => (v === 0 ? 'eating now' : `in ${v}m`),
    },
    'After Exercise': {
      title: 'After Exercise — Recovery Timing',
      timingLabel: 'Finished exercising how long ago?',
      timingUnit: 'min',
      defaultTiming: 15,
      presets: [
        { label: 'Just now', val: 0 },
        { label: '15m', val: 15 },
        { label: '30m', val: 30 },
        { label: '1h', val: 60 },
      ],
      linkedFactor: 'exercise',
      exercisePlaceholder: 'Activity completed (e.g. Brisk walk, cycling)',
      formatTiming: (v) => (v === 0 ? 'just finished' : v >= 60 && v % 60 === 0 ? `${v / 60}h ago` : `${v}m ago`),
    },
    'Before Exercise': {
      title: 'Before Exercise — Timing',
      timingLabel: 'Starting in how many minutes?',
      timingUnit: 'min',
      defaultTiming: 15,
      presets: [
        { label: 'Now', val: 0 },
        { label: '15m', val: 15 },
        { label: '30m', val: 30 },
        { label: '60m', val: 60 },
      ],
      formatTiming: (v) => (v === 0 ? 'starting now' : `in ${v}m`),
    },
    'After OTC Medication': {
      title: 'After OTC Medication — Timing',
      timingLabel: 'Taken how long ago?',
      timingUnit: 'min',
      defaultTiming: 60,
      presets: [
        { label: '30m', val: 30 },
        { label: '1h', val: 60 },
        { label: '2h', val: 120 },
        { label: '4h', val: 240 },
      ],
      linkedFactor: 'otcMeds',
      formatTiming: (v) => (v === 0 ? 'just taken' : v >= 60 && v % 60 === 0 ? `${v / 60}h ago` : `${v}m ago`),
    },
    'After Stress': {
      title: 'After Stress — Intensity & Timing',
      timingLabel: 'Stress started or peaked how long ago?',
      timingUnit: 'min',
      defaultTiming: 30,
      presets: [
        { label: '15m', val: 15 },
        { label: '30m', val: 30 },
        { label: '1h', val: 60 },
        { label: '2h', val: 120 },
      ],
      hasLevel: true,
      linkedFactor: 'other',
      otherPlaceholder: 'Stressor or trigger (e.g. work deadline, travel)',
      formatTiming: (v) => (v === 0 ? 'ongoing' : v >= 60 && v % 60 === 0 ? `${v / 60}h ago` : `${v}m ago`),
    },
    Fasting: {
      title: 'Fasting — Duration',
      timingLabel: 'Fasting duration',
      timingUnit: 'hrs',
      defaultTiming: 12,
      presets: [
        { label: '12h', val: 12 },
        { label: '14h', val: 14 },
        { label: '16h', val: 16 },
        { label: '18h', val: 18 },
      ],
      formatTiming: (v) => `${v}h fasted`,
    },
  };

  const state = {
    entries: loadEntries(),
    mealHistory: [],
    exerciseHistory: [],
    selectedContext: '',
    contextLevel: 'Moderate',
    autoOpenedFactor: null,
    activeFactors: {
      food: false,
      exercise: false,
      otcMeds: false,
      other: false,
    },
    exerciseType: 'Cardio',
    exerciseIntensity: 'Moderate',
    chartRange: '7', // '7' | '14' | '30' | 'all'
    chartContext: 'all',
    chartOverlays: {
      exercise: true,
      food: true,
      otcMeds: true,
      other: true,
    },
    inspectedId: null,
    searchQuery: '',
    undoSnapshot: null,
    undoTimer: null,
    deferredInstallPrompt: null,
  };

  // DOM References
  const el = {
    offlineBanner: document.getElementById('offline-banner'),
    installBtn: document.getElementById('install-app-btn'),
    iosModal: document.getElementById('ios-install-modal'),
    closeIosModalBtn: document.getElementById('close-ios-modal-btn'),
    kpiLatestVal: document.getElementById('kpi-latest-value'),
    kpiLatestMeta: document.getElementById('kpi-latest-meta'),
    kpiAvgVal: document.getElementById('kpi-avg-value'),
    kpiAvgMeta: document.getElementById('kpi-avg-meta'),
    kpiTirVal: document.getElementById('kpi-tir-value'),
    kpiTirMeta: document.getElementById('kpi-tir-meta'),
    kpiFactorsVal: document.getElementById('kpi-factors-value'),
    kpiFactorsMeta: document.getElementById('kpi-factors-meta'),
    entryForm: document.getElementById('entry-form'),
    editingId: document.getElementById('editing-id'),
    cancelEditBtn: document.getElementById('cancel-edit-btn'),
    saveEntryBtn: document.getElementById('save-entry-btn'),
    glucoseInput: document.getElementById('glucose-input'),
    timestampInput: document.getElementById('timestamp-input'),
    setNowBtn: document.getElementById('set-now-btn'),
    contextPills: document.getElementById('context-pills'),
    clearContextBtn: document.getElementById('clear-context-btn'),
    contextFollowup: document.getElementById('context-followup'),
    contextFollowupTitle: document.getElementById('context-followup-title'),
    contextLevelWrap: document.getElementById('context-level-wrap'),
    contextLevelBtns: document.querySelectorAll('.context-level-btn'),
    contextTimingLabel: document.getElementById('context-timing-label'),
    contextTimingInput: document.getElementById('context-timing-input'),
    contextTimingUnit: document.getElementById('context-timing-unit'),
    contextTimingPresets: document.getElementById('context-timing-presets'),
    contextNoteInput: document.getElementById('context-note-input'),
    factorToggles: document.querySelectorAll('.factor-toggle'),
    detailFood: document.getElementById('detail-food'),
    detailExercise: document.getElementById('detail-exercise'),
    detailOtcMeds: document.getElementById('detail-otcMeds'),
    detailOther: document.getElementById('detail-other'),
    foodNote: document.getElementById('food-note'),
    mealAutocomplete: document.getElementById('meal-autocomplete'),
    recentExerciseChips: document.getElementById('recent-exercise-chips'),
    exerciseTypeBtns: document.querySelectorAll('.exercise-type-btn'),
    intensityBtns: document.querySelectorAll('.intensity-btn'),
    exerciseDuration: document.getElementById('exercise-duration'),
    presetMinBtns: document.querySelectorAll('.mini-btn[data-mins]'),
    exerciseNote: document.getElementById('exercise-note'),
    medsNote: document.getElementById('meds-note'),
    otherNote: document.getElementById('other-note'),
    formError: document.getElementById('form-error'),
    rangeBtns: document.querySelectorAll('.range-btn'),
    chartContextFilter: document.getElementById('chart-context-filter'),
    overlayBtns: document.querySelectorAll('.overlay-toggle'),
    correlationSvg: document.getElementById('correlation-svg'),
    chartInspector: document.getElementById('chart-inspector'),
    recentCountLabel: document.getElementById('recent-count-label'),
    logSearchInput: document.getElementById('log-search-input'),
    recentLogList: document.getElementById('recent-log-list'),
    loadSampleBtn: document.getElementById('load-sample-btn'),
    exportJsonBtn: document.getElementById('export-json-btn'),
    importJsonInput: document.getElementById('import-json-input'),
    exportCsvBtn: document.getElementById('export-csv-btn'),
    clearAllBtn: document.getElementById('clear-all-btn'),
    dataStatusMsg: document.getElementById('data-status-msg'),
    toastBar: document.getElementById('toast-bar'),
    toastMessage: document.getElementById('toast-message'),
    toastUndoBtn: document.getElementById('toast-undo-btn'),
  };

  // --- Initialization ---
  initServiceWorker();
  initInstallHandling();
  initConnectivityBanner();
  initHistories();
  setTimestampToNow();
  bindEvents();
  renderAll();

  // --- Service Worker & PWA Install ---
  function initServiceWorker() {
    if ('serviceWorker' in navigator) {
      let refreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (refreshing) return;
        refreshing = true;
        window.location.reload();
      });

      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('./sw.js', { updateViaCache: 'none' })
          .then((reg) => reg.update().catch(() => {}))
          .catch(() => {
            // Non-fatal if preview iframe blocks SW scope
          });
      });
    }
  }

  function initInstallHandling() {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;

    if (isStandalone) return;

    const isIOS = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
    if (isIOS) {
      el.installBtn.hidden = false;
      el.installBtn.textContent = 'Install on iOS';
    }

    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      state.deferredInstallPrompt = event;
      el.installBtn.hidden = false;
      el.installBtn.textContent = 'Install App';
    });

    window.addEventListener('appinstalled', () => {
      state.deferredInstallPrompt = null;
      el.installBtn.hidden = true;
      showToast('GlycoTrace installed for offline use.', false);
    });

    el.installBtn.addEventListener('click', async () => {
      if (state.deferredInstallPrompt) {
        state.deferredInstallPrompt.prompt();
        const choice = await state.deferredInstallPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          state.deferredInstallPrompt = null;
          el.installBtn.hidden = true;
        }
      } else if (isIOS) {
        el.iosModal.hidden = false;
      }
    });

    el.closeIosModalBtn.addEventListener('click', () => {
      el.iosModal.hidden = true;
    });
  }

  function initConnectivityBanner() {
    const syncStatus = () => {
      el.offlineBanner.hidden = navigator.onLine;
    };
    syncStatus();
    window.addEventListener('online', syncStatus);
    window.addEventListener('offline', syncStatus);
  }

  // --- Storage ---
  function loadEntries() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter(isValidEntry) : [];
    } catch {
      return [];
    }
  }

  function saveEntries() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.entries));
    } catch {
      showDataStatus('Could not write to browser localStorage.');
    }
  }

  function isValidEntry(item) {
    return (
      item &&
      typeof item === 'object' &&
      typeof item.id === 'string' &&
      typeof item.timestamp === 'number' &&
      Number.isFinite(item.timestamp)
    );
  }

  function normalizeExerciseIntensity(raw) {
    if (raw === 'Low' || raw === 'Light') return 'Low';
    if (raw === 'High' || raw === 'Vigorous') return 'High';
    return 'Moderate';
  }

  function normalizeExerciseType(raw) {
    return raw === 'Strength' ? 'Strength' : 'Cardio';
  }

  function initHistories() {
    try {
      const mealsRaw = localStorage.getItem(MEAL_HISTORY_KEY);
      if (mealsRaw) {
        const parsed = JSON.parse(mealsRaw);
        if (Array.isArray(parsed)) {
          state.mealHistory = parsed.filter((m) => typeof m === 'string' && m.trim() !== '');
        }
      }
    } catch {
      state.mealHistory = [];
    }

    try {
      const exRaw = localStorage.getItem(EXERCISE_HISTORY_KEY);
      if (exRaw) {
        const parsed = JSON.parse(exRaw);
        if (Array.isArray(parsed)) {
          state.exerciseHistory = parsed.filter(
            (ex) => ex && typeof ex === 'object' && typeof ex.durationMin === 'number',
          );
        }
      }
    } catch {
      state.exerciseHistory = [];
    }

    if (state.mealHistory.length === 0 || state.exerciseHistory.length === 0) {
      syncHistoriesFromEntries();
    }
  }

  function saveHistories() {
    try {
      localStorage.setItem(MEAL_HISTORY_KEY, JSON.stringify(state.mealHistory));
      localStorage.setItem(EXERCISE_HISTORY_KEY, JSON.stringify(state.exerciseHistory));
    } catch {
      // Ignore storage quota issues
    }
  }

  function recordMealHistory(mealName) {
    const clean = (mealName || '').trim();
    if (!clean || clean === 'Meal / snack logged') return;
    const lower = clean.toLowerCase();
    state.mealHistory = [
      clean,
      ...state.mealHistory.filter((m) => m.toLowerCase() !== lower),
    ].slice(0, 30);
    saveHistories();
  }

  function exerciseSignature(ex) {
    const type = normalizeExerciseType(ex.type);
    const intensity = normalizeExerciseIntensity(ex.intensity);
    const dur = Math.round(Number(ex.durationMin) || 30);
    const note = (ex.note || '').trim().toLowerCase();
    return `${type}|${intensity}|${dur}|${note}`;
  }

  function recordExerciseHistory(ex) {
    if (!ex || typeof ex.durationMin !== 'number') return;
    const normalized = {
      type: normalizeExerciseType(ex.type),
      intensity: normalizeExerciseIntensity(ex.intensity),
      durationMin: Math.round(ex.durationMin),
      note: (ex.note || '').trim(),
    };
    const sig = exerciseSignature(normalized);
    state.exerciseHistory = [
      normalized,
      ...state.exerciseHistory.filter((item) => exerciseSignature(item) !== sig),
    ].slice(0, 6);
    saveHistories();
  }

  function syncHistoriesFromEntries() {
    const sortedDesc = [...state.entries].sort((a, b) => b.timestamp - a.timestamp);
    const seenMeals = new Set(state.mealHistory.map((m) => m.toLowerCase()));
    const seenEx = new Set(state.exerciseHistory.map(exerciseSignature));

    sortedDesc.forEach((entry) => {
      const f = entry.factors || {};
      if (f.food?.note && f.food.note !== 'Meal / snack logged') {
        const clean = f.food.note.trim();
        if (clean && !seenMeals.has(clean.toLowerCase())) {
          seenMeals.add(clean.toLowerCase());
          state.mealHistory.push(clean);
        }
      }
      if (f.exercise && typeof f.exercise.durationMin === 'number') {
        const normalized = {
          type: normalizeExerciseType(f.exercise.type),
          intensity: normalizeExerciseIntensity(f.exercise.intensity),
          durationMin: Math.round(f.exercise.durationMin),
          note: (f.exercise.note || '').trim(),
        };
        const sig = exerciseSignature(normalized);
        if (!seenEx.has(sig)) {
          seenEx.add(sig);
          state.exerciseHistory.push(normalized);
        }
      }
    });

    state.mealHistory = state.mealHistory.slice(0, 30);
    state.exerciseHistory = state.exerciseHistory.slice(0, 6);
    saveHistories();
  }

  // --- Event Bindings ---
  function bindEvents() {
    const quickJumpBtn = document.getElementById('quick-jump-log');
    if (quickJumpBtn) {
      quickJumpBtn.addEventListener('click', () => {
        setTimeout(() => el.glucoseInput.focus(), 100);
      });
    }

    el.setNowBtn.addEventListener('click', setTimestampToNow);

    el.contextPills.addEventListener('click', (e) => {
      const btn = e.target.closest('.context-pill');
      if (!btn) return;
      const ctx = btn.dataset.context || '';
      const next = state.selectedContext === ctx ? '' : ctx;
      selectContext(next, true);
    });

    el.clearContextBtn.addEventListener('click', () => {
      selectContext('', true);
    });

    el.contextLevelBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.contextLevel = btn.dataset.level || 'Moderate';
        syncContextLevelUI();
      });
    });

    el.contextTimingPresets.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-timing-val]');
      if (!btn) return;
      el.contextTimingInput.value = btn.dataset.timingVal || '';
    });

    el.factorToggles.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.factor;
        if (!key) return;
        state.activeFactors[key] = !state.activeFactors[key];
        if (state.autoOpenedFactor === key && !state.activeFactors[key]) {
          state.autoOpenedFactor = null;
        }
        syncFactorUI();
      });
    });

    el.exerciseTypeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.exerciseType = btn.dataset.exType === 'Strength' ? 'Strength' : 'Cardio';
        syncExerciseTypeUI();
      });
    });

    el.intensityBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.exerciseIntensity = btn.dataset.intensity || 'Moderate';
        syncExerciseIntensityUI();
      });
    });

    el.presetMinBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        el.exerciseDuration.value = btn.dataset.mins || '30';
      });
    });

    el.recentExerciseChips.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-ex-idx]');
      if (!chip) return;
      const idx = Number(chip.dataset.exIdx);
      const item = state.exerciseHistory[idx];
      if (!item) return;
      state.exerciseType = normalizeExerciseType(item.type);
      state.exerciseIntensity = normalizeExerciseIntensity(item.intensity);
      el.exerciseDuration.value = String(item.durationMin);
      el.exerciseNote.value = item.note || '';
      syncExerciseTypeUI();
      syncExerciseIntensityUI();
    });

    el.foodNote.addEventListener('input', renderMealAutocomplete);
    el.foodNote.addEventListener('focus', renderMealAutocomplete);
    el.foodNote.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        el.mealAutocomplete.hidden = true;
      }
    });

    const pickMealItem = (e) => {
      const item = e.target.closest('.autocomplete-item');
      if (!item) return;
      if (e.type === 'mousedown') e.preventDefault();
      el.foodNote.value = item.dataset.meal || '';
      el.mealAutocomplete.hidden = true;
    };
    el.mealAutocomplete.addEventListener('mousedown', pickMealItem);
    el.mealAutocomplete.addEventListener('click', pickMealItem);

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.autocomplete-wrap')) {
        el.mealAutocomplete.hidden = true;
      }
    });

    el.cancelEditBtn.addEventListener('click', resetForm);
    el.entryForm.addEventListener('submit', handleFormSubmit);

    el.rangeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.chartRange = btn.dataset.range || '7';
        el.rangeBtns.forEach((b) =>
          b.classList.toggle('is-selected', b === btn),
        );
        state.inspectedId = null;
        renderChart();
        renderSummary();
      });
    });

    el.chartContextFilter.addEventListener('change', () => {
      state.chartContext = el.chartContextFilter.value;
      state.inspectedId = null;
      renderChart();
      renderSummary();
    });

    el.overlayBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.overlay;
        if (!key) return;
        const next = !state.chartOverlays[key];
        state.chartOverlays[key] = next;
        btn.classList.toggle('is-active', next);
        btn.setAttribute('aria-pressed', String(next));
        renderChart();
      });
    });

    el.logSearchInput.addEventListener('input', () => {
      state.searchQuery = el.logSearchInput.value.trim().toLowerCase();
      renderRecentList();
    });

    el.recentLogList.addEventListener('click', (e) => {
      const editBtn = e.target.closest('[data-action="edit"]');
      if (editBtn) {
        startEditEntry(editBtn.dataset.id);
        return;
      }
      const delBtn = e.target.closest('[data-action="delete"]');
      if (delBtn) {
        deleteEntry(delBtn.dataset.id);
      }
    });

    el.loadSampleBtn.addEventListener('click', handleLoadSampleWeek);
    el.exportJsonBtn.addEventListener('click', handleExportJson);
    el.importJsonInput.addEventListener('change', handleImportJson);
    el.exportCsvBtn.addEventListener('click', handleExportCsv);
    el.clearAllBtn.addEventListener('click', handleClearAll);
    el.toastUndoBtn.addEventListener('click', handleUndo);
  }

  // --- Form Logic ---
  function setTimestampToNow() {
    el.timestampInput.value = toLocalDateTimeInput(new Date());
  }

  function toLocalDateTimeInput(date) {
    const pad = (n) => String(n).padStart(2, '0');
    return (
      `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
      `T${pad(date.getHours())}:${pad(date.getMinutes())}`
    );
  }

  function selectContext(nextCtx, autoLinkFactor) {
    if (autoLinkFactor && state.autoOpenedFactor) {
      const prevKey = state.autoOpenedFactor;
      if (isFactorEmpty(prevKey)) {
        state.activeFactors[prevKey] = false;
      }
      state.autoOpenedFactor = null;
    }

    state.selectedContext = nextCtx;
    const schema = CONTEXT_SCHEMAS[nextCtx];

    if (schema) {
      el.contextTimingInput.value =
        schema.defaultTiming !== undefined ? String(schema.defaultTiming) : '';
      el.contextNoteInput.value = '';
      if (schema.hasLevel) {
        state.contextLevel = 'Moderate';
      }
      if (autoLinkFactor && schema.linkedFactor) {
        if (!state.activeFactors[schema.linkedFactor]) {
          state.activeFactors[schema.linkedFactor] = true;
          state.autoOpenedFactor = schema.linkedFactor;
        }
      }
    } else {
      el.contextTimingInput.value = '';
      el.contextNoteInput.value = '';
    }

    syncContextPillsUI();
    syncFactorUI();
  }

  function isFactorEmpty(key) {
    if (key === 'food') return !el.foodNote.value.trim();
    if (key === 'exercise') return !el.exerciseNote.value.trim();
    if (key === 'otcMeds') return !el.medsNote.value.trim();
    if (key === 'other') return !el.otherNote.value.trim();
    return true;
  }

  function syncContextPillsUI() {
    const pills = el.contextPills.querySelectorAll('.context-pill');
    pills.forEach((pill) => {
      const active = pill.dataset.context === state.selectedContext;
      pill.classList.toggle('is-selected', active);
      pill.setAttribute('aria-pressed', String(active));
    });
    el.clearContextBtn.hidden = !state.selectedContext;
    syncContextFollowupUI();
  }

  function syncContextFollowupUI() {
    const schema = CONTEXT_SCHEMAS[state.selectedContext];
    if (!schema) {
      el.contextFollowup.hidden = true;
      el.foodNote.placeholder = 'Meal or snack (e.g. Oats & berries)';
      el.exerciseNote.placeholder = 'Activity (e.g. Brisk walk, cycling)';
      el.otherNote.placeholder = 'Stress, sleep, illness, hydration, caffeine...';
      return;
    }

    el.contextFollowup.hidden = false;
    el.contextFollowupTitle.textContent = schema.title;
    el.contextTimingLabel.textContent = schema.timingLabel;
    el.contextTimingUnit.textContent = schema.timingUnit;
    el.contextTimingPresets.innerHTML = schema.presets
      .map(
        (p) =>
          `<button type="button" class="mini-btn" data-timing-val="${p.val}">${p.label}</button>`,
      )
      .join('');

    el.contextLevelWrap.hidden = !schema.hasLevel;
    if (schema.hasLevel) syncContextLevelUI();

    if (schema.notePlaceholder) {
      el.contextNoteInput.hidden = false;
      el.contextNoteInput.placeholder = schema.notePlaceholder;
    } else {
      el.contextNoteInput.hidden = true;
    }

    el.foodNote.placeholder = schema.foodPlaceholder || 'Meal or snack (e.g. Oats & berries)';
    el.exerciseNote.placeholder = schema.exercisePlaceholder || 'Activity (e.g. Brisk walk, cycling)';
    el.otherNote.placeholder = schema.otherPlaceholder || 'Stress, sleep, illness, hydration, caffeine...';
  }

  function syncContextLevelUI() {
    el.contextLevelBtns.forEach((btn) => {
      btn.classList.toggle('is-selected', btn.dataset.level === state.contextLevel);
    });
  }

  function syncFactorUI() {
    el.factorToggles.forEach((btn) => {
      const key = btn.dataset.factor;
      const active = Boolean(state.activeFactors[key]);
      btn.setAttribute('aria-pressed', String(active));
    });
    el.detailFood.hidden = !state.activeFactors.food;
    el.detailExercise.hidden = !state.activeFactors.exercise;
    el.detailOtcMeds.hidden = !state.activeFactors.otcMeds;
    el.detailOther.hidden = !state.activeFactors.other;
    if (state.activeFactors.exercise) {
      renderRecentExerciseChips();
    }
    if (!state.activeFactors.food) {
      el.mealAutocomplete.hidden = true;
    }
  }

  function syncExerciseTypeUI() {
    el.exerciseTypeBtns.forEach((btn) => {
      btn.classList.toggle('is-selected', btn.dataset.exType === state.exerciseType);
    });
  }

  function syncExerciseIntensityUI() {
    el.intensityBtns.forEach((btn) => {
      btn.classList.toggle(
        'is-selected',
        btn.dataset.intensity === state.exerciseIntensity,
      );
    });
  }

  function renderMealAutocomplete() {
    const q = el.foodNote.value.trim().toLowerCase();
    const matches = state.mealHistory.filter((meal) => {
      if (!q) return true;
      const lower = meal.toLowerCase();
      return lower.includes(q) && lower !== q;
    });

    if (matches.length === 0) {
      el.mealAutocomplete.hidden = true;
      el.mealAutocomplete.innerHTML = '';
      return;
    }

    el.mealAutocomplete.innerHTML = matches
      .slice(0, 8)
      .map(
        (meal) =>
          `<button type="button" class="autocomplete-item" role="option" data-meal="${escapeHtml(meal)}">${escapeHtml(meal)}</button>`,
      )
      .join('');
    el.mealAutocomplete.hidden = false;
  }

  function renderRecentExerciseChips() {
    if (state.exerciseHistory.length === 0) {
      el.recentExerciseChips.hidden = true;
      el.recentExerciseChips.innerHTML = '';
      return;
    }

    el.recentExerciseChips.innerHTML = state.exerciseHistory
      .map((ex, idx) => {
        const label = ex.note
          ? `${ex.type} · ${ex.intensity} · ${ex.durationMin}m (${ex.note})`
          : `${ex.type} · ${ex.intensity} · ${ex.durationMin}m`;
        return `<button type="button" class="recent-chip" data-ex-idx="${idx}">${escapeHtml(label)}</button>`;
      })
      .join('');
    el.recentExerciseChips.hidden = false;
  }

  function showFormError(msg) {
    if (!msg) {
      el.formError.hidden = true;
      el.formError.textContent = '';
    } else {
      el.formError.hidden = false;
      el.formError.textContent = msg;
    }
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    showFormError('');

    const rawGlucose = el.glucoseInput.value.trim();
    let glucoseMgDl = null;
    if (rawGlucose !== '') {
      const parsed = Number(rawGlucose);
      if (!Number.isFinite(parsed) || parsed < 20 || parsed > 600) {
        showFormError('Blood sugar must be between 20 and 600 mg/dL (or leave blank to log factors only).');
        return;
      }
      glucoseMgDl = Math.round(parsed);
    }

    const ts = new Date(el.timestampInput.value).getTime();
    if (!Number.isFinite(ts)) {
      showFormError('Please select a valid date and time.');
      return;
    }

    const factors = {};
    if (state.activeFactors.food) {
      const mealName = el.foodNote.value.trim() || 'Meal / snack logged';
      factors.food = {
        note: mealName,
      };
      recordMealHistory(mealName);
    }

    if (state.activeFactors.exercise) {
      const dur = Number(el.exerciseDuration.value);
      if (!Number.isFinite(dur) || dur <= 0 || dur > 600) {
        showFormError('Exercise duration must be between 1 and 600 minutes.');
        return;
      }
      factors.exercise = {
        type: state.exerciseType,
        intensity: state.exerciseIntensity,
        durationMin: Math.round(dur),
        note: el.exerciseNote.value.trim() || '',
      };
      recordExerciseHistory(factors.exercise);
    }

    if (state.activeFactors.otcMeds) {
      factors.otcMeds = {
        note: el.medsNote.value.trim() || 'OTC medication taken',
      };
    }

    if (state.activeFactors.other) {
      factors.other = {
        note: el.otherNote.value.trim() || 'Other factor noted',
      };
    }

    const hasFactor = Object.keys(factors).length > 0;
    if (glucoseMgDl === null && !hasFactor && !state.selectedContext) {
      showFormError('Enter a blood sugar reading or select at least one context or influencing factor.');
      return;
    }

    let contextDetails = null;
    const schema = CONTEXT_SCHEMAS[state.selectedContext];
    if (schema) {
      const rawTiming = el.contextTimingInput.value.trim();
      let timingValue = null;
      if (rawTiming !== '') {
        const parsedTiming = Number(rawTiming);
        if (!Number.isFinite(parsedTiming) || parsedTiming < 0 || parsedTiming > 720) {
          showFormError(`Enter a valid ${schema.timingUnit} value for ${state.selectedContext}.`);
          return;
        }
        timingValue = Math.round(parsedTiming);
      }
      const note = !el.contextNoteInput.hidden ? el.contextNoteInput.value.trim() : '';
      const level = schema.hasLevel ? state.contextLevel : '';
      const parts = [];
      if (level) parts.push(level);
      if (timingValue !== null) parts.push(schema.formatTiming(timingValue));
      if (note) parts.push(note);
      if (parts.length > 0) {
        contextDetails = {
          timingValue,
          timingUnit: schema.timingUnit,
          level: level || undefined,
          note: note || undefined,
          summary: parts.join(' · '),
        };
      }
    }

    const editingId = el.editingId.value.trim();
    if (editingId) {
      state.entries = state.entries.map((item) =>
        item.id === editingId
          ? {
              ...item,
              timestamp: ts,
              glucoseMgDl,
              context: state.selectedContext,
              contextDetails,
              factors,
            }
          : item,
      );
      showToast('Entry updated.', false);
    } else {
      const newEntry = {
        id: `gt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: ts,
        glucoseMgDl,
        context: state.selectedContext,
        contextDetails,
        factors,
      };
      state.entries.unshift(newEntry);
      showToast('Entry saved locally.', false);
    }

    saveEntries();
    resetForm();
    renderAll();
  }

  function resetForm() {
    el.editingId.value = '';
    el.glucoseInput.value = '';
    setTimestampToNow();
    state.selectedContext = '';
    state.contextLevel = 'Moderate';
    state.autoOpenedFactor = null;
    el.contextTimingInput.value = '';
    el.contextNoteInput.value = '';
    state.activeFactors = {
      food: false,
      exercise: false,
      otcMeds: false,
      other: false,
    };
    state.exerciseType = 'Cardio';
    state.exerciseIntensity = 'Moderate';
    el.foodNote.value = '';
    el.mealAutocomplete.hidden = true;
    el.exerciseDuration.value = '30';
    el.exerciseNote.value = '';
    el.medsNote.value = '';
    el.otherNote.value = '';
    el.cancelEditBtn.hidden = true;
    el.saveEntryBtn.textContent = 'Save';
    document.querySelectorAll('.js-save-entry-btn').forEach((b) => {
      b.textContent = 'Save Entry';
    });
    showFormError('');
    syncContextPillsUI();
    syncFactorUI();
    syncExerciseTypeUI();
    syncExerciseIntensityUI();
  }

  function startEditEntry(id) {
    const entry = state.entries.find((item) => item.id === id);
    if (!entry) return;

    el.editingId.value = entry.id;
    el.glucoseInput.value = entry.glucoseMgDl !== null && entry.glucoseMgDl !== undefined
      ? String(entry.glucoseMgDl)
      : '';
    el.timestampInput.value = toLocalDateTimeInput(new Date(entry.timestamp));
    state.selectedContext = entry.context || '';
    state.autoOpenedFactor = null;

    const cd = entry.contextDetails || {};
    state.contextLevel = cd.level || 'Moderate';

    const f = entry.factors || {};
    state.activeFactors = {
      food: Boolean(f.food),
      exercise: Boolean(f.exercise),
      otcMeds: Boolean(f.otcMeds),
      other: Boolean(f.other),
    };

    el.foodNote.value = f.food?.note || '';

    state.exerciseType = normalizeExerciseType(f.exercise?.type);
    state.exerciseIntensity = normalizeExerciseIntensity(f.exercise?.intensity);
    el.exerciseDuration.value = f.exercise?.durationMin ? String(f.exercise.durationMin) : '30';
    el.exerciseNote.value = f.exercise?.note || '';

    el.medsNote.value = f.otcMeds?.note || '';
    el.otherNote.value = f.other?.note || '';

    el.cancelEditBtn.hidden = false;
    el.saveEntryBtn.textContent = 'Update';
    document.querySelectorAll('.js-save-entry-btn').forEach((b) => {
      b.textContent = 'Update Entry';
    });
    showFormError('');
    syncContextPillsUI();

    el.contextTimingInput.value =
      cd.timingValue !== null && cd.timingValue !== undefined ? String(cd.timingValue) : '';
    el.contextNoteInput.value = cd.note || '';

    syncFactorUI();
    syncExerciseTypeUI();
    syncExerciseIntensityUI();

    document.getElementById('log-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function deleteEntry(id) {
    const idx = state.entries.findIndex((item) => item.id === id);
    if (idx === -1) return;
    state.undoSnapshot = [...state.entries];
    state.entries = state.entries.filter((item) => item.id !== id);
    if (el.editingId.value === id) resetForm();
    if (state.inspectedId === id) state.inspectedId = null;
    saveEntries();
    renderAll();
    showToast('Entry deleted.', true);
  }

  // --- Filtering & Analytics ---
  function getFilteredChartEntries() {
    const sorted = [...state.entries].sort((a, b) => a.timestamp - b.timestamp);
    if (sorted.length === 0) return [];

    const latestTs = Math.max(Date.now(), sorted[sorted.length - 1].timestamp);
    let minTs = 0;
    if (state.chartRange !== 'all') {
      const days = Number(state.chartRange);
      minTs = latestTs - days * 24 * 60 * 60 * 1000;
    }

    return sorted.filter((item) => {
      if (item.timestamp < minTs) return false;
      if (state.chartContext !== 'all' && item.context !== state.chartContext) {
        return false;
      }
      return true;
    });
  }

  function getGlucoseStatus(val) {
    if (val < URGENT_LOW) return { label: 'Urgent Low', glyph: '▼', cls: 'status-danger', color: '#dc2626' };
    if (val < LOW_TARGET) return { label: 'Low', glyph: '▽', cls: 'status-warn', color: '#d97706' };
    if (val <= HIGH_TARGET) return { label: 'In Range', glyph: '●', cls: 'status-in-range', color: '#15803d' };
    if (val <= VERY_HIGH) return { label: 'Elevated', glyph: '△', cls: 'status-warn', color: '#d97706' };
    return { label: 'Very High', glyph: '▲', cls: 'status-danger', color: '#dc2626' };
  }

  // --- Render All ---
  function renderAll() {
    renderSummary();
    renderChart();
    renderRecentList();
  }

  function renderSummary() {
    const sortedDesc = [...state.entries].sort((a, b) => b.timestamp - a.timestamp);
    const latestWithGlucose = sortedDesc.find(
      (item) => typeof item.glucoseMgDl === 'number',
    );

    if (latestWithGlucose) {
      const st = getGlucoseStatus(latestWithGlucose.glucoseMgDl);
      el.kpiLatestVal.textContent = String(latestWithGlucose.glucoseMgDl);
      const timeStr = new Date(latestWithGlucose.timestamp).toLocaleTimeString(undefined, {
        hour: 'numeric',
        minute: '2-digit',
      });
      el.kpiLatestMeta.textContent = `${st.glyph} ${st.label} · ${timeStr}`;
      el.kpiLatestMeta.className = `summary-sub ${st.cls}`;
    } else {
      el.kpiLatestVal.textContent = '—';
      el.kpiLatestMeta.textContent = 'No readings yet';
      el.kpiLatestMeta.className = 'summary-sub';
    }

    const windowEntries = getFilteredChartEntries();
    const glucoseEntries = windowEntries.filter((e) => typeof e.glucoseMgDl === 'number');

    if (glucoseEntries.length > 0) {
      const avg = Math.round(
        glucoseEntries.reduce((acc, e) => acc + e.glucoseMgDl, 0) / glucoseEntries.length,
      );
      const inRangeCount = glucoseEntries.filter(
        (e) => e.glucoseMgDl >= LOW_TARGET && e.glucoseMgDl <= HIGH_TARGET,
      ).length;
      const tirPct = Math.round((inRangeCount / glucoseEntries.length) * 100);

      el.kpiAvgVal.textContent = String(avg);
      el.kpiAvgMeta.textContent = `${glucoseEntries.length} readings`;
      el.kpiTirVal.textContent = String(tirPct);
      el.kpiTirMeta.textContent = `${inRangeCount}/${glucoseEntries.length} in 70–180`;
    } else {
      el.kpiAvgVal.textContent = '—';
      el.kpiAvgMeta.textContent = 'Target 70–180';
      el.kpiTirVal.textContent = '—';
      el.kpiTirMeta.textContent = '0 in range';
    }

    const factorCount = windowEntries.reduce((acc, e) => {
      const f = e.factors || {};
      return acc + (f.food ? 1 : 0) + (f.exercise ? 1 : 0) + (f.otcMeds ? 1 : 0) + (f.other ? 1 : 0);
    }, 0);
    el.kpiFactorsVal.textContent = String(factorCount);
    el.kpiFactorsMeta.textContent =
      state.chartRange === 'all' ? 'All entries' : `${state.chartRange}d window`;
  }

  // --- SVG Correlation Timeline Chart ---
  function renderChart() {
    const svg = el.correlationSvg;
    const entries = getFilteredChartEntries();
    const width = 760;
    const height = 340;
    const pad = { top: 20, right: 20, bottom: 86, left: 48 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);

    if (entries.length === 0) {
      svg.innerHTML = `
        <rect x="${pad.left}" y="${pad.top}" width="${plotW}" height="${plotH}" rx="8" fill="#f8fafc" stroke="#cbd5e1" stroke-dasharray="4 4" />
        <text x="${width / 2}" y="${pad.top + plotH / 2}" text-anchor="middle" fill="#64748b" font-size="13">
          No entries match the active filters. Log a reading or tap Load Sample Week below.
        </text>
      `;
      renderInspector(null);
      return;
    }

    const glucosePoints = entries.filter((e) => typeof e.glucoseMgDl === 'number');
    const minVal = glucosePoints.reduce((m, e) => Math.min(m, e.glucoseMgDl), 55);
    const maxVal = glucosePoints.reduce((m, e) => Math.max(m, e.glucoseMgDl), 210);
    const yMin = Math.max(30, Math.floor((minVal - 10) / 10) * 10);
    const yMax = Math.max(220, Math.ceil((maxVal + 15) / 20) * 20);

    const xMin = entries[0].timestamp;
    const xMax = Math.max(xMin + 3600000, entries[entries.length - 1].timestamp);

    const toX = (ts) => pad.left + ((ts - xMin) / (xMax - xMin)) * plotW;
    const toY = (val) => pad.top + (1 - (val - yMin) / (yMax - yMin)) * plotH;

    const parts = [];

    // Target Range Shaded Band (70 - 180)
    const yHigh = toY(HIGH_TARGET);
    const yLow = toY(LOW_TARGET);
    parts.push(
      `<rect x="${pad.left}" y="${yHigh}" width="${plotW}" height="${Math.max(0, yLow - yHigh)}" fill="#10b981" fill-opacity="0.09" />`,
    );

    // Horizontal Gridlines
    const yTicks = [40, 70, 100, 140, 180, 220, 260, 300].filter(
      (t) => t >= yMin && t <= yMax,
    );
    yTicks.forEach((tick) => {
      const y = toY(tick);
      const isThresh = tick === LOW_TARGET || tick === HIGH_TARGET;
      parts.push(
        `<line x1="${pad.left}" y1="${y}" x2="${pad.left + plotW}" y2="${y}" stroke="${isThresh ? '#94a3b8' : '#e2e8f0'}" stroke-width="1" ${isThresh ? 'stroke-dasharray="4 4"' : ''} />`,
      );
      parts.push(
        `<text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" fill="#64748b" font-size="11" font-family="ui-monospace, monospace">${tick}</text>`,
      );
    });

    // Factor Track Lanes beneath main chart
    const activeLanes = [
      { key: 'exercise', label: 'Exercise', color: '#0d9488' },
      { key: 'food', label: 'Food', color: '#d97706' },
      { key: 'otcMeds', label: 'OTC Meds', color: '#2563eb' },
      { key: 'other', label: 'Other', color: '#6366f1' },
    ].filter((lane) => state.chartOverlays[lane.key]);

    const laneTop = pad.top + plotH + 14;
    const laneHeight = 14;
    activeLanes.forEach((lane, idx) => {
      const cy = laneTop + idx * laneHeight;
      parts.push(
        `<line x1="${pad.left}" y1="${cy}" x2="${pad.left + plotW}" y2="${cy}" stroke="#f1f5f9" stroke-width="8" stroke-linecap="round" />`,
      );
      parts.push(
        `<text x="${pad.left - 6}" y="${cy + 3}" text-anchor="end" fill="${lane.color}" font-size="9.5" font-weight="600">${lane.label}</text>`,
      );
    });

    // X-Axis Time Labels
    const xLabelY = height - 6;
    const tickCount = 5;
    for (let i = 0; i <= tickCount; i++) {
      const ts = xMin + ((xMax - xMin) * i) / tickCount;
      const x = toX(ts);
      const label = new Date(ts).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      });
      const anchor = i === 0 ? 'start' : i === tickCount ? 'end' : 'middle';
      parts.push(
        `<text x="${x}" y="${xLabelY}" text-anchor="${anchor}" fill="#64748b" font-size="10.5" font-family="ui-monospace, monospace">${label}</text>`,
      );
    }

    // Correlation vertical drop-lines & Factor Markers
    entries.forEach((entry) => {
      const f = entry.factors || {};
      const x = toX(entry.timestamp);
      const matchedLanes = activeLanes.filter((lane) => Boolean(f[lane.key]));
      if (matchedLanes.length === 0) return;

      // Vertical correlation line from top of glucose plot to lowest active lane
      const topY = typeof entry.glucoseMgDl === 'number' ? toY(entry.glucoseMgDl) : pad.top + plotH;
      const bottomLaneIdx = activeLanes.indexOf(matchedLanes[matchedLanes.length - 1]);
      const bottomY = laneTop + bottomLaneIdx * laneHeight;
      parts.push(
        `<line x1="${x}" y1="${topY}" x2="${x}" y2="${bottomY}" stroke="#cbd5e1" stroke-width="1" stroke-dasharray="2 3" />`,
      );

      matchedLanes.forEach((lane) => {
        const laneIdx = activeLanes.indexOf(lane);
        const cy = laneTop + laneIdx * laneHeight;
        let shape = '';
        if (lane.key === 'exercise') {
          // Diamond
          shape = `<polygon points="${x},${cy - 5} ${x + 5},${cy} ${x},${cy + 5} ${x - 5},${cy}" fill="${lane.color}" />`;
        } else if (lane.key === 'food') {
          // Triangle
          shape = `<polygon points="${x},${cy - 5} ${x + 5},${cy + 4} ${x - 5},${cy + 4}" fill="${lane.color}" />`;
        } else if (lane.key === 'otcMeds') {
          // Square
          shape = `<rect x="${x - 4}" y="${cy - 4}" width="8" height="8" rx="1.5" fill="${lane.color}" />`;
        } else {
          // Circle
          shape = `<circle cx="${x}" cy="${cy}" r="4" fill="${lane.color}" />`;
        }

        parts.push(`
          <g class="chart-hit-target" data-entry-id="${entry.id}" style="cursor:pointer;">
            ${shape}
            <circle cx="${x}" cy="${cy}" r="14" fill="transparent" />
          </g>
        `);
      });
    });

    // Blood Sugar Curve Line
    if (glucosePoints.length >= 2) {
      const pathD = glucosePoints
        .map(
          (p, i) =>
            `${i === 0 ? 'M' : 'L'} ${toX(p.timestamp).toFixed(1)} ${toY(p.glucoseMgDl).toFixed(1)}`,
        )
        .join(' ');
      parts.push(
        `<path d="${pathD}" fill="none" stroke="#0f172a" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />`,
      );
    }

    // Blood Sugar Point Markers
    glucosePoints.forEach((entry) => {
      const x = toX(entry.timestamp);
      const y = toY(entry.glucoseMgDl);
      const st = getGlucoseStatus(entry.glucoseMgDl);
      const isInspected = state.inspectedId === entry.id;
      parts.push(`
        <g class="chart-hit-target" data-entry-id="${entry.id}" style="cursor:pointer;">
          <circle cx="${x}" cy="${y}" r="${isInspected ? 6.5 : 4.2}" fill="${st.color}" stroke="#ffffff" stroke-width="1.75" />
          <circle cx="${x}" cy="${y}" r="16" fill="transparent" />
        </g>
      `);
    });

    // Inspected vertical crosshair
    const inspectedEntry = entries.find((e) => e.id === state.inspectedId) || null;
    if (inspectedEntry) {
      const ix = toX(inspectedEntry.timestamp);
      parts.push(
        `<line x1="${ix}" y1="${pad.top}" x2="${ix}" y2="${pad.top + plotH}" stroke="#0f172a" stroke-width="1" stroke-dasharray="3 3" pointer-events="none" />`,
      );
    }

    svg.innerHTML = parts.join('');

    svg.querySelectorAll('.chart-hit-target').forEach((node) => {
      const inspectHandler = () => {
        const id = node.getAttribute('data-entry-id');
        if (!id || state.inspectedId === id) return;
        state.inspectedId = id;
        renderChart();
      };
      node.addEventListener('pointerenter', inspectHandler);
      node.addEventListener('click', inspectHandler);
    });

    renderInspector(inspectedEntry);
  }

  function renderInspector(entry) {
    if (!entry) {
      el.chartInspector.innerHTML = `
        <span class="inspector-placeholder">
          Tap or hover any reading point or factor marker on the timeline to inspect details.
        </span>
      `;
      return;
    }

    const timeStr = new Date(entry.timestamp).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });

    const glucoseHtml =
      typeof entry.glucoseMgDl === 'number'
        ? (() => {
            const st = getGlucoseStatus(entry.glucoseMgDl);
            return `<strong class="tabular">${entry.glucoseMgDl} mg/dL</strong> <span class="${st.cls}">${st.glyph} ${st.label}</span>`;
          })()
        : `<strong>Factor Log</strong>`;

    const contextLabel = formatContextDisplay(entry);
    const contextHtml = contextLabel
      ? `<span class="meta-sep">·</span><span>${escapeHtml(contextLabel)}</span>`
      : '';

    const factorSummaries = formatFactorParts(entry.factors).join(' · ');
    const factorHtml = factorSummaries
      ? `<span class="meta-sep">·</span><span>${escapeHtml(factorSummaries)}</span>`
      : '';

    el.chartInspector.innerHTML = `
      <div class="inspector-details">
        ${glucoseHtml}
        ${contextHtml}
        ${factorHtml}
      </div>
      <span class="tabular">${timeStr}</span>
    `;
  }

  function formatContextDisplay(entry) {
    if (!entry.context) return '';
    const summary = entry.contextDetails?.summary;
    return summary ? `${entry.context} (${summary})` : entry.context;
  }

  // --- Recent Log List ---
  function renderRecentList() {
    const q = state.searchQuery;
    const sorted = [...state.entries].sort((a, b) => b.timestamp - a.timestamp);
    const filtered = sorted.filter((entry) => {
      if (!q) return true;
      const gStr = entry.glucoseMgDl !== null && entry.glucoseMgDl !== undefined ? String(entry.glucoseMgDl) : '';
      const ctx = formatContextDisplay(entry).toLowerCase();
      const factorsStr = formatFactorParts(entry.factors).join(' ').toLowerCase();
      const dateStr = new Date(entry.timestamp).toLocaleString().toLowerCase();
      return gStr.includes(q) || ctx.includes(q) || factorsStr.includes(q) || dateStr.includes(q);
    });

    el.recentCountLabel.textContent = `${filtered.length} of ${state.entries.length} stored entries`;

    if (filtered.length === 0) {
      el.recentLogList.innerHTML = `
        <div class="log-empty">
          ${state.entries.length === 0
            ? 'No entries recorded yet. Use Quick Unified Log above or Load Sample Week below.'
            : 'No entries match your search filter.'}
        </div>
      `;
      return;
    }

    el.recentLogList.innerHTML = filtered
      .map((entry) => {
        const timeStr = new Date(entry.timestamp).toLocaleString(undefined, {
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        });

        const topValueHtml =
          typeof entry.glucoseMgDl === 'number'
            ? (() => {
                const st = getGlucoseStatus(entry.glucoseMgDl);
                return `
                  <span class="log-glucose">${entry.glucoseMgDl} mg/dL</span>
                  <span class="${st.cls}">${st.glyph} ${st.label}</span>
                `;
              })()
            : `<span class="log-factor-only">Factor Only</span>`;

        const contextLabel = formatContextDisplay(entry);
        const contextPart = contextLabel
          ? `<span class="meta-sep">·</span><span class="log-meta-text">${escapeHtml(contextLabel)}</span>`
          : '';

        const factorParts = formatFactorParts(entry.factors);
        const factorsRow =
          factorParts.length > 0
            ? `<div class="log-factors-line">${factorParts.map((p) => `<span>${escapeHtml(p)}</span>`).join('')}</div>`
            : '';

        return `
          <article class="log-item">
            <div class="log-item-main">
              <div class="log-item-top">
                ${topValueHtml}
                ${contextPart}
                <span class="meta-sep">·</span>
                <span class="log-meta-text tabular">${timeStr}</span>
              </div>
              ${factorsRow}
            </div>
            <div class="log-item-actions">
              <button type="button" class="btn btn-secondary btn-sm" data-action="edit" data-id="${escapeHtml(entry.id)}">
                Edit
              </button>
              <button type="button" class="btn btn-danger-outline btn-sm" data-action="delete" data-id="${escapeHtml(entry.id)}">
                Delete
              </button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function formatFactorParts(factors) {
    if (!factors) return [];
    const list = [];
    if (factors.food) {
      list.push(`Food: ${factors.food.note}`);
    }
    if (factors.exercise) {
      const exType = normalizeExerciseType(factors.exercise.type);
      const exInt = normalizeExerciseIntensity(factors.exercise.intensity);
      const note = factors.exercise.note ? ` — ${factors.exercise.note}` : '';
      list.push(
        `Exercise: ${exType} · ${exInt} · ${factors.exercise.durationMin} min${note}`,
      );
    }
    if (factors.otcMeds) {
      list.push(`OTC Meds: ${factors.otcMeds.note}`);
    }
    if (factors.other) {
      list.push(`Other: ${factors.other.note}`);
    }
    return list;
  }

  // --- Data Portability & Sample Data ---
  function handleLoadSampleWeek() {
    state.undoSnapshot = [...state.entries];
    state.entries = buildSampleWeekEntries();
    state.inspectedId = null;
    syncHistoriesFromEntries();
    saveEntries();
    renderAll();
    if (state.activeFactors.exercise) renderRecentExerciseChips();
    showDataStatus(`Loaded ${state.entries.length} sample entries across 7 days.`);
    showToast('Loaded sample 7-day dataset.', true);
  }

  function buildSampleWeekEntries() {
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const entries = [];

    const makeTs = (daysAgo, hour, minute) => {
      const d = new Date(now - daysAgo * dayMs);
      d.setHours(hour, minute, 0, 0);
      return d.getTime();
    };

    const templates = [
      { d: 6, h: 7, m: 15, g: 94, ctx: 'Fasting', factors: {} },
      { d: 6, h: 8, m: 0, g: null, ctx: 'Before Meals', factors: { food: { note: 'Steel-cut oats & blueberries' } } },
      { d: 6, h: 9, m: 45, g: 146, ctx: 'After Meals', factors: {} },
      { d: 6, h: 17, m: 10, g: 118, ctx: 'Before Exercise', factors: {} },
      { d: 6, h: 18, m: 5, g: 96, ctx: 'After Exercise', factors: { exercise: { type: 'Cardio', intensity: 'Moderate', durationMin: 35, note: 'Neighborhood walk' } } },
      { d: 6, h: 22, m: 15, g: 108, ctx: 'Before Bed', factors: {} },

      { d: 5, h: 7, m: 10, g: 98, ctx: 'Fasting', factors: {} },
      { d: 5, h: 12, m: 30, g: 105, ctx: 'Before Meals', factors: { food: { note: 'Turkey sourdough sandwich & apple' } } },
      { d: 5, h: 14, m: 15, g: 172, ctx: 'After Meals', factors: {} },
      { d: 5, h: 16, m: 0, g: 164, ctx: 'After Stress', factors: { other: { note: 'Tight afternoon deadline' } } },
      { d: 5, h: 22, m: 30, g: 114, ctx: 'Before Bed', factors: {} },

      { d: 4, h: 7, m: 20, g: 91, ctx: 'Fasting', factors: {} },
      { d: 4, h: 11, m: 15, g: null, ctx: '', factors: { otcMeds: { note: 'Ibuprofen 200mg for headache' } } },
      { d: 4, h: 13, m: 0, g: 119, ctx: 'After OTC Medication', factors: { food: { note: 'Salmon quinoa bowl' } } },
      { d: 4, h: 15, m: 0, g: 151, ctx: 'After Meals', factors: {} },
      { d: 4, h: 18, m: 30, g: 128, ctx: 'Before Exercise', factors: {} },
      { d: 4, h: 19, m: 30, g: 88, ctx: 'After Exercise', factors: { exercise: { type: 'Cardio', intensity: 'High', durationMin: 45, note: 'Indoor cycling intervals' } } },

      { d: 3, h: 7, m: 0, g: 89, ctx: 'Fasting', factors: {} },
      { d: 3, h: 8, m: 30, g: 102, ctx: 'Before Meals', factors: { food: { note: 'Two eggs, avocado toast' } } },
      { d: 3, h: 10, m: 15, g: 129, ctx: 'After Meals', factors: {} },
      { d: 3, h: 19, m: 0, g: 116, ctx: 'Before Meals', factors: { food: { note: 'Pasta primavera' } } },
      { d: 3, h: 20, m: 50, g: 192, ctx: 'After Meals', factors: {} },
      { d: 3, h: 22, m: 45, g: 138, ctx: 'Before Bed', factors: {} },

      { d: 2, h: 7, m: 25, g: 101, ctx: 'Fasting', factors: {} },
      { d: 2, h: 12, m: 20, g: 107, ctx: 'Before Meals', factors: { food: { note: 'Chicken Caesar salad' } } },
      { d: 2, h: 14, m: 0, g: 124, ctx: 'After Meals', factors: {} },
      { d: 2, h: 17, m: 30, g: null, ctx: 'After Exercise', factors: { exercise: { type: 'Strength', intensity: 'Low', durationMin: 25, note: 'Mobility & core' } } },
      { d: 2, h: 22, m: 20, g: 104, ctx: 'Before Bed', factors: {} },

      { d: 1, h: 7, m: 10, g: 93, ctx: 'Fasting', factors: { other: { note: '7.5h restful sleep' } } },
      { d: 1, h: 13, m: 10, g: 112, ctx: 'Before Meals', factors: { food: { note: 'Burrito bowl with black beans' } } },
      { d: 1, h: 15, m: 0, g: 162, ctx: 'After Meals', factors: {} },
      { d: 1, h: 18, m: 0, g: 131, ctx: 'Before Exercise', factors: {} },
      { d: 1, h: 19, m: 0, g: 99, ctx: 'After Exercise', factors: { exercise: { type: 'Strength', intensity: 'Moderate', durationMin: 40, note: 'Upper body weights' } } },

      { d: 0, h: 7, m: 15, g: 95, ctx: 'Fasting', factors: {} },
      { d: 0, h: 10, m: 0, g: 138, ctx: 'After Meals', factors: { food: { note: 'Greek yogurt, walnuts, chia' } } },
      { d: 0, h: 12, m: 45, g: 109, ctx: 'After OTC Medication', factors: { otcMeds: { note: 'Daily allergy tablet (loratadine)' } } },
    ];

    templates.forEach((t, idx) => {
      const ts = makeTs(t.d, t.h, t.m);
      if (ts <= now) {
        entries.push({
          id: `sample-${idx}-${ts}`,
          timestamp: ts,
          glucoseMgDl: t.g,
          context: t.ctx,
          factors: t.factors,
        });
      }
    });

    return entries.sort((a, b) => b.timestamp - a.timestamp);
  }

  function handleExportJson() {
    const payload = {
      app: 'GlycoTrace',
      exportedAt: new Date().toISOString(),
      entries: state.entries,
    };
    downloadFile(
      JSON.stringify(payload, null, 2),
      `glycotrace-backup-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json',
    );
    showDataStatus(`Exported ${state.entries.length} entries as JSON.`);
  }

  function handleImportJson(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const rawList = Array.isArray(parsed) ? parsed : parsed?.entries;
        if (!Array.isArray(rawList)) {
          showDataStatus('Invalid JSON format: expected an entries array.');
          return;
        }
        const valid = rawList.filter(isValidEntry);
        state.undoSnapshot = [...state.entries];

        // Merge by id without duplicates
        const map = new Map(state.entries.map((item) => [item.id, item]));
        valid.forEach((item) => map.set(item.id, item));
        state.entries = Array.from(map.values()).sort((a, b) => b.timestamp - a.timestamp);

        syncHistoriesFromEntries();
        saveEntries();
        renderAll();
        if (state.activeFactors.exercise) renderRecentExerciseChips();
        showDataStatus(`Imported ${valid.length} entries from ${file.name}.`);
        showToast(`Imported ${valid.length} entries.`, true);
      } catch {
        showDataStatus('Could not parse JSON file.');
      } finally {
        el.importJsonInput.value = '';
      }
    };
    reader.readAsText(file);
  }

  function handleExportCsv() {
    const headers = [
      'Timestamp (ISO)',
      'Glucose (mg/dL)',
      'Status',
      'Context',
      'Context Details',
      'Food Note',
      'Exercise Type',
      'Exercise Intensity',
      'Exercise Duration (min)',
      'Exercise Note',
      'OTC Meds',
      'Other Factor',
    ];

    const sorted = [...state.entries].sort((a, b) => b.timestamp - a.timestamp);
    const rows = sorted.map((entry) => {
      const f = entry.factors || {};
      const status =
        typeof entry.glucoseMgDl === 'number' ? getGlucoseStatus(entry.glucoseMgDl).label : 'Factor Only';
      const cells = [
        new Date(entry.timestamp).toISOString(),
        typeof entry.glucoseMgDl === 'number' ? entry.glucoseMgDl : '',
        status,
        entry.context || '',
        entry.contextDetails?.summary || '',
        f.food?.note || '',
        f.exercise ? normalizeExerciseType(f.exercise.type) : '',
        f.exercise ? normalizeExerciseIntensity(f.exercise.intensity) : '',
        f.exercise?.durationMin ?? '',
        f.exercise?.note || '',
        f.otcMeds?.note || '',
        f.other?.note || '',
      ];
      return cells
        .map((c) => `"${String(c).replace(/"/g, '""')}"`)
        .join(',');
    });

    downloadFile(
      [headers.join(','), ...rows].join('\n'),
      `glycotrace-log-${new Date().toISOString().slice(0, 10)}.csv`,
      'text/csv;charset=utf-8;',
    );
    showDataStatus(`Exported ${sorted.length} entries as CSV.`);
  }

  function handleClearAll() {
    if (state.entries.length === 0) {
      showDataStatus('Log is already empty.');
      return;
    }
    state.undoSnapshot = [...state.entries];
    state.entries = [];
    state.inspectedId = null;
    resetForm();
    saveEntries();
    renderAll();
    showDataStatus('Cleared all local entries.');
    showToast('Cleared all entries.', true);
  }

  function handleUndo() {
    if (!state.undoSnapshot) return;
    state.entries = state.undoSnapshot;
    state.undoSnapshot = null;
    saveEntries();
    renderAll();
    hideToast();
    showDataStatus('Previous entries restored.');
  }

  function showDataStatus(msg) {
    el.dataStatusMsg.hidden = false;
    el.dataStatusMsg.textContent = msg;
  }

  function showToast(msg, allowUndo) {
    if (state.undoTimer) clearTimeout(state.undoTimer);
    el.toastMessage.textContent = msg;
    el.toastUndoBtn.hidden = !allowUndo;
    el.toastBar.hidden = false;
    state.undoTimer = setTimeout(() => {
      hideToast();
      state.undoSnapshot = null;
    }, 5500);
  }

  function hideToast() {
    el.toastBar.hidden = true;
    if (state.undoTimer) {
      clearTimeout(state.undoTimer);
      state.undoTimer = null;
    }
  }

  function downloadFile(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
})();
