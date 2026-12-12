(() => {
  'use strict';

  const STORAGE_KEY = 'glycotrace_pwa_entries_v1';
  const MEAL_HISTORY_KEY = 'glycotrace_past_meals_v1';
  const EXERCISE_HISTORY_KEY = 'glycotrace_recent_exercises_v1';
  const CUSTOM_FACTORS_KEY = 'glycotrace_custom_factors_v1';
  const CUSTOM_STATES_KEY = 'glycotrace_custom_states_v1';
  const FIBER_ENTRIES_KEY = 'glycotrace_fiber_entries_v1';
  const FIBER_GOAL_KEY = 'glycotrace_fiber_goal_v1';
  const PERSONAL_FIBER_KEY = 'glycotrace_personal_fiber_v1';
  const DEFAULT_FIBER_GOAL_G = 30;
  const BUILTIN_CONTEXTS = [
    'Before Meal',
    'After Meal',
    'Before Exercise',
    'After Exercise',
    'Fasting',
    'Before Bed',
    'Meal',
    'Bedtime Snack',
    'Medication',
  ];
  const BUILTIN_STATE_TAGS = ['Stress', 'Headache', 'Poor Sleep', 'Illness'];
  const LOW_TARGET = 70;
  const FASTING_HIGH_TARGET = 99;
  const FASTING_IMPAIRED_HIGH = 125;
  const HIGH_TARGET = 180;
  const URGENT_LOW = 54;
  const VERY_HIGH = 250;

  const formatOffset = (v) => (v >= 60 && v % 60 === 0 ? `${v / 60}h` : `${v}m`);

  const CONTEXT_SCHEMAS = {
    'After Meal': {
      title: 'After Meal Notes',
      timingLabel: 'How long after eating did you measure your blood sugar?',
      timingUnit: 'min',
      defaultTiming: 120,
      presets: [
        { label: '30m', val: 30 },
        { label: '1h', val: 60 },
        { label: '2h', val: 120 },
        { label: '3h', val: 180 },
      ],
      linkedFactor: 'food',
      formatTiming: (v) => (v === 0 ? 'right after eating' : `${formatOffset(v)} after eating`),
    },
    'After Exercise': {
      title: 'After Exercise Notes',
      timingLabel: 'How long after exercising did you measure your blood sugar?',
      timingUnit: 'min',
      defaultTiming: 15,
      presets: [
        { label: '0m', val: 0 },
        { label: '15m', val: 15 },
        { label: '30m', val: 30 },
        { label: '1h', val: 60 },
      ],
      linkedFactor: 'exercise',
      exercisePlaceholder: 'Activity completed (optional, e.g. Walk)',
      formatTiming: (v) => (v === 0 ? 'right after exercise' : `${formatOffset(v)} after exercise`),
    },
    Medication: {
      title: 'Medication Notes',
      timingLabel: 'How long after taking the medication did you measure your blood sugar?',
      timingUnit: 'min',
      defaultTiming: 60,
      presets: [
        { label: '30m', val: 30 },
        { label: '1h', val: 60 },
        { label: '2h', val: 120 },
        { label: '4h', val: 240 },
      ],
      linkedFactor: 'otcMeds',
      formatTiming: (v) => (v === 0 ? 'right after med' : `${formatOffset(v)} after med`),
    },
    Meal: {
      title: 'Meal Notes',
      hasEventTime: true,
      eventTimeLabel: 'When was the meal eaten?',
      standaloneMeal: true,
      linkedFactor: 'food',
      foodLabel: 'What did you eat?',
      foodPlaceholder: 'e.g. Oatmeal, salmon bowl, 1.5 cups lentils',
    },
    'Bedtime Snack': {
      title: 'Bedtime Snack Notes',
      hasEventTime: true,
      eventTimeLabel: 'When was the snack eaten?',
      linkedFactor: 'bedtimeSnack',
      foodLabel: 'Type of snack (optional)',
      foodPlaceholder: 'e.g. Apple & almond butter (type for past meals)',
    },
    Fasting: {
      title: 'Fasting Notes',
      timingLabel: 'How long were you fasting?',
      timingUnit: 'hrs',
      defaultTiming: 12,
      presets: [
        { label: '12h', val: 12 },
        { label: '14h', val: 14 },
        { label: '16h', val: 16 },
        { label: '18h', val: 18 },
      ],
      noteLabel: 'Snack the night before? (optional)',
      notePlaceholder: 'e.g. None, or almonds & apple',
      formatTiming: (v) => `${v}h fasted`,
      formatNote: (n) => `Night-before snack: ${n}`,
    },
  };

  function normalizeContextName(ctx) {
    if (ctx === 'After Meals') return 'After Meal';
    if (ctx === 'Before Meals') return 'Before Meal';
    if (ctx === 'After OTC Medication') return 'Medication';
    if (ctx === 'After Stress') return 'Stress';
    return ctx || '';
  }

  function getContextSchema(ctx) {
    if (CONTEXT_SCHEMAS[ctx]) return CONTEXT_SCHEMAS[ctx];
    const custom = state.customFactors.find((cf) => cf.name === ctx);
    if (!custom) return null;
    if (!custom.hasNote) return { isCustom: true, hasNote: false };
    return {
      isCustom: true,
      hasNote: true,
      title: `${custom.name} Notes`,
      noteLabel: 'Note (optional)',
      notePlaceholder: `Add a note for ${custom.name} (optional)...`,
    };
  }

  const state = {
    entries: loadEntries(),
    fiberEntries: [],
    fiberGoalG: DEFAULT_FIBER_GOAL_G,
    personalFiberDict: {},
    mealHistory: [],
    exerciseHistory: [],
    customFactors: [],
    customStates: [],
    selectedContext: '',
    selectedStates: [],
    autoOpenedFactor: null,
    timingManualOverride: false,
    eventTimeManualOverride: false,
    logFiberManualOverride: false,
    fiberPageManualOverride: false,
    fiberQtyManualOverride: false,
    fiberUnitManualOverride: false,
    fiberUnitFromAutocomplete: '',
    activeFactors: {
      food: false,
      bedtimeSnack: false,
      exercise: false,
      otcMeds: false,
      other: false,
    },
    exerciseType: 'Cardio',
    exerciseIntensity: 'Moderate',
    chartRange: '7', // '7' | '14' | '30' | 'all'
    chartContext: 'all',
    chartOverlays: {
      daytime: true,
      fasting: true,
      exercise: true,
      food: true,
      bedtimeSnack: true,
      otcMeds: true,
      states: true,
      other: true,
    },
    inspectedId: null,
    inspectedFactor: null,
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
    kpiTirLabel: document.getElementById('kpi-tir-label'),
    kpiTirVal: document.getElementById('kpi-tir-value'),
    kpiTirMeta: document.getElementById('kpi-tir-meta'),
    kpiFactorsVal: document.getElementById('kpi-factors-value'),
    kpiFactorsMeta: document.getElementById('kpi-factors-meta'),
    entryForm: document.getElementById('entry-form'),
    editingId: document.getElementById('editing-id'),
    saveEntryBtn: document.getElementById('save-entry-btn'),
    quickGlucoseRow: document.getElementById('quick-glucose-row'),
    glucoseInput: document.getElementById('glucose-input'),
    timestampInput: document.getElementById('timestamp-input'),
    setNowBtn: document.getElementById('set-now-btn'),
    contextPills: document.getElementById('context-pills'),
    clearContextBtn: document.getElementById('clear-context-btn'),
    addFactorBtn: document.getElementById('add-factor-btn'),
    addFactorPanel: document.getElementById('add-factor-panel'),
    newFactorName: document.getElementById('new-factor-name'),
    newFactorHasNote: document.getElementById('new-factor-has-note'),
    confirmAddFactorBtn: document.getElementById('confirm-add-factor-btn'),
    cancelAddFactorBtn: document.getElementById('cancel-add-factor-btn'),
    contextFollowup: document.getElementById('context-followup'),
    contextFollowupTitle: document.getElementById('context-followup-title'),
    contextTimingBlock: document.getElementById('context-timing-block'),
    contextTimingLabel: document.getElementById('context-timing-label'),
    contextTimingInput: document.getElementById('context-timing-input'),
    contextTimingUnit: document.getElementById('context-timing-unit'),
    contextTimingPresets: document.getElementById('context-timing-presets'),
    contextNoteWrap: document.getElementById('context-note-wrap'),
    contextNoteLabel: document.getElementById('context-note-label'),
    contextNoteInput: document.getElementById('context-note-input'),
    bedtimeSnackTimeWrap: document.getElementById('bedtime-snack-time-wrap'),
    eventTimeLabel: document.getElementById('event-time-label'),
    bedtimeSnackTime: document.getElementById('bedtime-snack-time'),
    factorDetails: document.getElementById('factor-details'),
    detailFood: document.getElementById('detail-food'),
    foodNoteLabel: document.getElementById('food-note-label'),
    detailExercise: document.getElementById('detail-exercise'),
    detailOtcMeds: document.getElementById('detail-otcMeds'),
    detailOther: document.getElementById('detail-other'),
    foodNote: document.getElementById('food-note'),
    foodFiberInput: document.getElementById('food-fiber-input'),
    mealAutocomplete: document.getElementById('meal-autocomplete'),
    recentExerciseChips: document.getElementById('recent-exercise-chips'),
    exerciseTypeBtns: document.querySelectorAll('.exercise-type-btn'),
    intensityBtns: document.querySelectorAll('.intensity-btn'),
    exerciseDuration: document.getElementById('exercise-duration'),
    presetMinBtns: document.querySelectorAll('.mini-btn[data-mins]'),
    exerciseNote: document.getElementById('exercise-note'),
    medsNote: document.getElementById('meds-note'),
    otherNote: document.getElementById('other-note'),
    stateTagsRow: document.getElementById('state-tags-row'),
    addStateTagBtn: document.getElementById('add-state-tag-btn'),
    addStateTagWrap: document.getElementById('add-state-tag-wrap'),
    newStateTagInput: document.getElementById('new-state-tag-input'),
    confirmAddStateBtn: document.getElementById('confirm-add-state-btn'),
    cancelAddStateBtn: document.getElementById('cancel-add-state-btn'),
    formError: document.getElementById('form-error'),
    rangeBtns: document.querySelectorAll('.range-btn'),
    chartContextFilter: document.getElementById('chart-context-filter'),
    overlayBtns: document.querySelectorAll('.overlay-toggle'),
    correlationSvg: document.getElementById('correlation-svg'),
    chartInspector: document.getElementById('chart-inspector'),
    fiberGoalInput: document.getElementById('fiber-goal-input'),
    fiberTodayTotal: document.getElementById('fiber-today-total'),
    fiberTodayGoalMeta: document.getElementById('fiber-today-goal-meta'),
    fiberTodayRemaining: document.getElementById('fiber-today-remaining'),
    fiberProgressFill: document.getElementById('fiber-progress-fill'),
    fiberForm: document.getElementById('fiber-form'),
    fiberEditingId: document.getElementById('fiber-editing-id'),
    fiberQtyInput: document.getElementById('fiber-qty-input'),
    fiberUnitSelect: document.getElementById('fiber-unit-select'),
    fiberFoodInput: document.getElementById('fiber-food-input'),
    fiberAutocomplete: document.getElementById('fiber-autocomplete'),
    fiberGramsInput: document.getElementById('fiber-grams-input'),
    fiberTimestampInput: document.getElementById('fiber-timestamp-input'),
    fiberSetNowBtn: document.getElementById('fiber-set-now-btn'),
    fiberSaveBtn: document.getElementById('fiber-save-btn'),
    fiberCancelEditBtn: document.getElementById('fiber-cancel-edit-btn'),
    fiberFormError: document.getElementById('fiber-form-error'),
    fiberTodayCount: document.getElementById('fiber-today-count'),
    fiberTodayList: document.getElementById('fiber-today-list'),
    fiberWeekSummary: document.getElementById('fiber-week-summary'),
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
  loadFiberData();
  initHistories();
  loadCustomFactors();
  loadCustomStates();
  renderContextOptions();
  renderStateTags();
  setTimestampToNow();
  setFiberTimestampToNow();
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

  function isValidFiberEntry(item) {
    const rawName = item?.itemName || item?.foodName;
    const hasQty =
      item?.quantity === undefined ||
      (typeof item.quantity === 'number' && Number.isFinite(item.quantity) && item.quantity > 0);
    const hasUnit = item?.unit === undefined || typeof item.unit === 'string';
    return (
      item &&
      typeof item === 'object' &&
      typeof item.id === 'string' &&
      typeof item.timestamp === 'number' &&
      Number.isFinite(item.timestamp) &&
      typeof rawName === 'string' &&
      rawName.trim() !== '' &&
      hasQty &&
      hasUnit &&
      typeof item.fiberG === 'number' &&
      Number.isFinite(item.fiberG) &&
      item.fiberG >= 0
    );
  }

  function roundFiber(val) {
    return Math.round(val * 10) / 10;
  }

  function roundUnitRate(val) {
    return Math.round(val * 10000) / 10000;
  }

  function formatFiberQty(qty) {
    const num = Number(qty);
    if (!Number.isFinite(num) || num <= 0) return '1';
    return String(Math.round(num * 1000) / 1000);
  }

  function normalizeFiberUnit(raw) {
    if (globalThis.GLYCO_FIBER_DICT?.normalizeFiberUnit) {
      return globalThis.GLYCO_FIBER_DICT.normalizeFiberUnit(raw);
    }
    const clean = String(raw || '').trim().toLowerCase();
    return clean || 'serving';
  }

  function formatFiberUnitLabel(qty, unit) {
    if (globalThis.GLYCO_FIBER_DICT?.formatFiberUnit) {
      return globalThis.GLYCO_FIBER_DICT.formatFiberUnit(qty, unit);
    }
    return normalizeFiberUnit(unit);
  }

  function makePersonalDictKey(itemName, unit) {
    if (globalThis.GLYCO_FIBER_DICT?.makePersonalDictKey) {
      return globalThis.GLYCO_FIBER_DICT.makePersonalDictKey(itemName, unit);
    }
    const normKey = normalizeFoodLookupKey(itemName);
    if (!normKey) return '';
    return `${normKey}::${normalizeFiberUnit(unit)}`;
  }

  function formatFiberDisplayName(quantity, unit, itemName) {
    const clean = String(itemName || '').trim();
    const num = Number(quantity);
    const qty = Number.isFinite(num) && num > 0 ? num : 1;
    const normUnit = normalizeFiberUnit(unit);
    if (qty === 1 && normUnit === 'serving') return clean;
    return `${formatFiberQty(qty)} ${formatFiberUnitLabel(qty, normUnit)} ${clean}`;
  }

  function parseLeadingFoodInput(rawText) {
    if (globalThis.GLYCO_FIBER_DICT?.parseLeadingFoodQuantityAndUnit) {
      return globalThis.GLYCO_FIBER_DICT.parseLeadingFoodQuantityAndUnit(rawText);
    }
    if (globalThis.GLYCO_FIBER_DICT?.parseLeadingFoodQuantity) {
      return globalThis.GLYCO_FIBER_DICT.parseLeadingFoodQuantity(rawText);
    }
    const clean = String(rawText || '').replace(/\s+/g, ' ').trim();
    return { hasLeadingQty: false, quantity: 1, hasLeadingUnit: false, unit: null, itemName: clean };
  }

  function normalizeFiberEntry(item) {
    const rawName = String(item?.itemName || item?.foodName || '').replace(/\s+/g, ' ').trim();
    const parsed = parseLeadingFoodInput(rawName);
    let qty = Number(item?.quantity);
    let cleanItemName = rawName;
    if (!Number.isFinite(qty) || qty <= 0) {
      if (parsed.hasLeadingQty) {
        qty = parsed.quantity;
        cleanItemName = parsed.itemName;
      } else {
        qty = 1;
      }
    }
    let unit = item?.unit ? normalizeFiberUnit(item.unit) : null;
    if (!unit) {
      unit = parsed.hasLeadingUnit && parsed.unit ? parsed.unit : 'serving';
    }
    qty = Math.round(qty * 1000) / 1000;
    return {
      id: item.id,
      timestamp: item.timestamp,
      quantity: qty,
      unit,
      itemName: cleanItemName,
      foodName: formatFiberDisplayName(qty, unit, cleanItemName),
      fiberG: roundFiber(item.fiberG),
    };
  }

  function normalizeFoodLookupKey(raw) {
    if (globalThis.GLYCO_FIBER_DICT?.normalizeFoodKey) {
      return globalThis.GLYCO_FIBER_DICT.normalizeFoodKey(raw);
    }
    return String(raw || '').toLowerCase().replace(/\s+/g, ' ').trim();
  }

  function loadFiberData() {
    try {
      const rawEntries = localStorage.getItem(FIBER_ENTRIES_KEY);
      if (rawEntries) {
        const parsed = JSON.parse(rawEntries);
        state.fiberEntries = Array.isArray(parsed)
          ? parsed.filter(isValidFiberEntry).map(normalizeFiberEntry)
          : [];
      }
    } catch {
      state.fiberEntries = [];
    }

    try {
      const rawGoal = localStorage.getItem(FIBER_GOAL_KEY);
      if (rawGoal) {
        const parsedGoal = Number(rawGoal);
        if (Number.isFinite(parsedGoal) && parsedGoal >= 5 && parsedGoal <= 150) {
          state.fiberGoalG = roundFiber(parsedGoal);
        }
      }
    } catch {
      state.fiberGoalG = DEFAULT_FIBER_GOAL_G;
    }

    try {
      const rawDict = localStorage.getItem(PERSONAL_FIBER_KEY);
      if (rawDict) {
        const parsedDict = JSON.parse(rawDict);
        if (parsedDict && typeof parsedDict === 'object' && !Array.isArray(parsedDict)) {
          const clean = {};
          let migrated = false;
          Object.keys(parsedDict).forEach((k) => {
            const item = parsedDict[k];
            const keyParts = k.split('::');
            const fallbackName = keyParts[0] || k;
            const fallbackUnit = keyParts[1] || 'serving';
            const name = String(item?.name || fallbackName).replace(/\s+/g, ' ').trim();
            const unit = normalizeFiberUnit(item?.unit || fallbackUnit);
            const rawPerUnit = Number(item?.fiberPerUnit ?? item?.fiberG);
            const compoundKey = makePersonalDictKey(name, unit);
            if (compoundKey && Number.isFinite(rawPerUnit) && rawPerUnit >= 0 && rawPerUnit <= 200) {
              const fiberPerUnit = roundUnitRate(rawPerUnit);
              if (k !== compoundKey || !item?.unit) migrated = true;
              clean[compoundKey] = {
                name,
                unit,
                fiberPerUnit,
                fiberG: roundFiber(fiberPerUnit),
                updatedAt: Number(item?.updatedAt) || Date.now(),
              };
            }
          });
          state.personalFiberDict = clean;
          if (migrated) savePersonalFiberDict();
        }
      }
    } catch {
      state.personalFiberDict = {};
    }

    if (el.fiberGoalInput) {
      el.fiberGoalInput.value = String(state.fiberGoalG);
    }
  }

  function saveFiberEntries() {
    try {
      localStorage.setItem(FIBER_ENTRIES_KEY, JSON.stringify(state.fiberEntries));
    } catch {
      showDataStatus('Could not write fiber entries to browser localStorage.');
    }
  }

  function saveFiberGoal() {
    try {
      localStorage.setItem(FIBER_GOAL_KEY, String(state.fiberGoalG));
    } catch {
      // Ignore storage quota issues
    }
  }

  function savePersonalFiberDict() {
    try {
      localStorage.setItem(PERSONAL_FIBER_KEY, JSON.stringify(state.personalFiberDict));
    } catch {
      // Ignore storage quota issues
    }
  }

  function learnPersonalFoodFiber(itemName, fiberG, quantity = 1, unit = 'serving') {
    const cleanName = String(itemName || '').replace(/\s+/g, ' ').trim();
    if (!cleanName || cleanName === 'Meal / snack logged' || cleanName === 'Bedtime snack') {
      return;
    }
    const qty = Number(quantity);
    if (!Number.isFinite(fiberG) || fiberG < 0 || fiberG > 200) return;
    if (!Number.isFinite(qty) || qty <= 0) return;
    const normUnit = normalizeFiberUnit(unit);
    const key = makePersonalDictKey(cleanName, normUnit);
    if (!key) return;
    const fiberPerUnit = roundUnitRate(fiberG / qty);
    state.personalFiberDict[key] = {
      name: cleanName,
      unit: normUnit,
      fiberPerUnit,
      fiberG: roundFiber(fiberPerUnit),
      updatedAt: Date.now(),
    };
    savePersonalFiberDict();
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

  function loadCustomFactors() {
    try {
      const raw = localStorage.getItem(CUSTOM_FACTORS_KEY);
      if (!raw) {
        state.customFactors = [];
        return;
      }
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        state.customFactors = parsed
          .filter((item) => item && typeof item.name === 'string' && item.name.trim() !== '')
          .map((item) => ({ name: item.name.trim(), hasNote: item.hasNote !== false }));
      }
    } catch {
      state.customFactors = [];
    }
  }

  function saveCustomFactors() {
    try {
      localStorage.setItem(CUSTOM_FACTORS_KEY, JSON.stringify(state.customFactors));
    } catch {
      // Ignore storage quota issues
    }
  }

  function renderContextOptions() {
    const allContexts = [
      ...BUILTIN_CONTEXTS.map((name) => ({ name, isCustom: false })),
      ...state.customFactors.map((cf) => ({ name: cf.name, isCustom: true })),
    ];

    el.contextPills.innerHTML = allContexts
      .map((item) => {
        const safeName = escapeHtml(item.name);
        const removeBtn = item.isCustom
          ? `<button type="button" class="custom-factor-remove" data-remove-factor="${safeName}" aria-label="Remove ${safeName}" title="Remove ${safeName}">&times;</button>`
          : '';
        return `
          <label class="context-radio-option">
            <input type="radio" name="reading-context" value="${safeName}" />
            <span>${safeName}</span>
            ${removeBtn}
          </label>
        `;
      })
      .join('');

    const prevFilter = state.chartContext;
    el.chartContextFilter.innerHTML = [
      '<option value="all">All Contexts</option>',
      ...allContexts.map((item) => {
        const safeName = escapeHtml(item.name);
        return `<option value="${safeName}">${safeName}</option>`;
      }),
    ].join('');

    if (prevFilter === 'all' || allContexts.some((item) => item.name === prevFilter)) {
      el.chartContextFilter.value = prevFilter;
    } else {
      state.chartContext = 'all';
      el.chartContextFilter.value = 'all';
    }

    syncContextPillsUI();
  }

  function openAddFactorPanel() {
    el.addFactorPanel.hidden = false;
    el.addFactorBtn.setAttribute('aria-expanded', 'true');
    el.newFactorName.value = '';
    el.newFactorHasNote.checked = true;
    setTimeout(() => el.newFactorName.focus(), 30);
  }

  function closeAddFactorPanel() {
    el.addFactorPanel.hidden = true;
    el.addFactorBtn.setAttribute('aria-expanded', 'false');
    el.newFactorName.value = '';
  }

  function confirmAddFactor() {
    const rawName = el.newFactorName.value.trim();
    if (!rawName) {
      showFormError('Enter a name for the new factor.');
      el.newFactorName.focus();
      return;
    }
    const lower = rawName.toLowerCase();
    const existsBuiltin = BUILTIN_CONTEXTS.some((c) => c.toLowerCase() === lower);
    const existsCustom = state.customFactors.find((cf) => cf.name.toLowerCase() === lower);
    if (existsBuiltin || existsCustom) {
      const existingName = existsCustom ? existsCustom.name : BUILTIN_CONTEXTS.find((c) => c.toLowerCase() === lower);
      closeAddFactorPanel();
      selectContext(existingName || rawName, true);
      showFormError('');
      return;
    }

    const newFactor = {
      name: rawName,
      hasNote: Boolean(el.newFactorHasNote.checked),
    };
    state.customFactors.push(newFactor);
    saveCustomFactors();
    closeAddFactorPanel();
    showFormError('');
    renderContextOptions();
    selectContext(newFactor.name, true);
  }

  function removeCustomFactor(name) {
    state.customFactors = state.customFactors.filter((cf) => cf.name !== name);
    saveCustomFactors();
    if (state.selectedContext === name) {
      selectContext('', true);
    }
    renderContextOptions();
    renderChart();
    renderSummary();
  }

  function loadCustomStates() {
    try {
      const raw = localStorage.getItem(CUSTOM_STATES_KEY);
      if (!raw) {
        state.customStates = [];
        return;
      }
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        state.customStates = parsed
          .filter((item) => typeof item === 'string' && item.trim() !== '')
          .map((item) => item.trim());
      }
    } catch {
      state.customStates = [];
    }
  }

  function saveCustomStates() {
    try {
      localStorage.setItem(CUSTOM_STATES_KEY, JSON.stringify(state.customStates));
    } catch {
      // Ignore storage quota issues
    }
  }

  function renderStateTags() {
    const allTags = [
      ...BUILTIN_STATE_TAGS.map((name) => ({ name, isCustom: false })),
      ...state.customStates.map((name) => ({ name, isCustom: true })),
    ];

    const selectedLower = new Set(state.selectedStates.map((s) => s.toLowerCase()));
    el.stateTagsRow.innerHTML = allTags
      .map((item) => {
        const safeName = escapeHtml(item.name);
        const active = selectedLower.has(item.name.toLowerCase());
        const removeBtn = item.isCustom
          ? `<button type="button" class="custom-factor-remove" data-remove-state="${safeName}" aria-label="Remove ${safeName}" title="Remove ${safeName}">&times;</button>`
          : '';
        return `
          <label class="state-checkbox-option${active ? ' is-selected' : ''}">
            <input type="checkbox" value="${safeName}"${active ? ' checked' : ''} />
            <span>${safeName}</span>
            ${removeBtn}
          </label>
        `;
      })
      .join('');
  }

  function toggleStateTag(tagName, forceChecked) {
    const clean = (tagName || '').trim();
    if (!clean) return;
    const lower = clean.toLowerCase();
    const exists = state.selectedStates.some((s) => s.toLowerCase() === lower);
    const shouldSelect = typeof forceChecked === 'boolean' ? forceChecked : !exists;
    if (shouldSelect && !exists) {
      state.selectedStates = [...state.selectedStates, clean];
    } else if (!shouldSelect && exists) {
      state.selectedStates = state.selectedStates.filter((s) => s.toLowerCase() !== lower);
    }
  }

  function openAddStatePanel() {
    el.addStateTagWrap.hidden = false;
    if (el.addStateTagBtn) el.addStateTagBtn.setAttribute('aria-expanded', 'true');
    el.newStateTagInput.value = '';
    setTimeout(() => el.newStateTagInput.focus(), 30);
  }

  function closeAddStatePanel() {
    el.addStateTagWrap.hidden = true;
    if (el.addStateTagBtn) el.addStateTagBtn.setAttribute('aria-expanded', 'false');
    el.newStateTagInput.value = '';
  }

  function confirmAddStateTag() {
    const raw = el.newStateTagInput.value.trim();
    if (!raw) {
      showFormError('Enter a name for the state or symptom tag.');
      el.newStateTagInput.focus();
      return;
    }
    const lower = raw.toLowerCase();
    const existingBuiltin = BUILTIN_STATE_TAGS.find((t) => t.toLowerCase() === lower);
    const existingCustom = state.customStates.find((t) => t.toLowerCase() === lower);
    const targetName = existingBuiltin || existingCustom || raw;

    if (!existingBuiltin && !existingCustom) {
      state.customStates.push(raw);
      saveCustomStates();
    }
    if (!state.selectedStates.some((s) => s.toLowerCase() === lower)) {
      state.selectedStates = [...state.selectedStates, targetName];
    }
    closeAddStatePanel();
    showFormError('');
    renderStateTags();
  }

  function removeCustomStateTag(name) {
    const lower = (name || '').toLowerCase();
    state.customStates = state.customStates.filter((t) => t.toLowerCase() !== lower);
    state.selectedStates = state.selectedStates.filter((t) => t.toLowerCase() !== lower);
    saveCustomStates();
    renderStateTags();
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
    if (!clean || clean === 'Meal / snack logged' || clean === 'Bedtime snack') return;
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
      const mealCandidates = [f.food?.note, f.bedtimeSnack?.note];
      mealCandidates.forEach((rawNote) => {
        if (rawNote && rawNote !== 'Meal / snack logged' && rawNote !== 'Bedtime snack') {
          const clean = rawNote.trim();
          if (clean && !seenMeals.has(clean.toLowerCase())) {
            seenMeals.add(clean.toLowerCase());
            state.mealHistory.push(clean);
          }
        }
      });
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
    el.timestampInput.addEventListener('input', syncAutoContextTiming);
    el.timestampInput.addEventListener('change', syncAutoContextTiming);

    el.contextPills.addEventListener('click', (e) => {
      const removeBtn = e.target.closest('[data-remove-factor]');
      if (!removeBtn) return;
      e.preventDefault();
      e.stopPropagation();
      removeCustomFactor(removeBtn.dataset.removeFactor || '');
    });

    el.contextPills.addEventListener('change', (e) => {
      const radio = e.target.closest('input[name="reading-context"]');
      if (!radio) return;
      selectContext(radio.value || '', true);
    });

    el.clearContextBtn.addEventListener('click', () => {
      selectContext('', true);
    });

    el.addFactorBtn.addEventListener('click', () => {
      if (el.addFactorPanel.hidden) {
        openAddFactorPanel();
      } else {
        closeAddFactorPanel();
      }
    });

    el.cancelAddFactorBtn.addEventListener('click', () => {
      closeAddFactorPanel();
      showFormError('');
    });

    el.confirmAddFactorBtn.addEventListener('click', confirmAddFactor);

    el.newFactorName.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        confirmAddFactor();
      } else if (e.key === 'Escape') {
        closeAddFactorPanel();
      }
    });

    if (el.addStateTagBtn) {
      el.addStateTagBtn.addEventListener('click', () => {
        if (el.addStateTagWrap.hidden) {
          openAddStatePanel();
        } else {
          closeAddStatePanel();
        }
      });
    }

    el.stateTagsRow.addEventListener('click', (e) => {
      const removeBtn = e.target.closest('[data-remove-state]');
      if (!removeBtn) return;
      e.preventDefault();
      e.stopPropagation();
      removeCustomStateTag(removeBtn.dataset.removeState || '');
    });

    el.stateTagsRow.addEventListener('change', (e) => {
      const checkbox = e.target.closest('input[type="checkbox"]');
      if (!checkbox) return;
      toggleStateTag(checkbox.value || '', checkbox.checked);
      const option = checkbox.closest('.state-checkbox-option');
      if (option) option.classList.toggle('is-selected', checkbox.checked);
    });

    el.confirmAddStateBtn.addEventListener('click', confirmAddStateTag);
    el.cancelAddStateBtn.addEventListener('click', () => {
      closeAddStatePanel();
      showFormError('');
    });
    el.newStateTagInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        confirmAddStateTag();
      } else if (e.key === 'Escape') {
        closeAddStatePanel();
      }
    });

    el.contextTimingInput.addEventListener('input', () => {
      state.timingManualOverride = true;
    });

    if (el.bedtimeSnackTime) {
      el.bedtimeSnackTime.addEventListener('input', () => {
        state.eventTimeManualOverride = true;
      });
      el.bedtimeSnackTime.addEventListener('change', () => {
        state.eventTimeManualOverride = true;
      });
    }

    el.contextTimingPresets.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-timing-val]');
      if (!btn) return;
      el.contextTimingInput.value = btn.dataset.timingVal || '';
      state.timingManualOverride = true;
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

    el.foodNote.addEventListener('input', () => {
      renderFoodAutocomplete(el.foodNote, el.mealAutocomplete);
      const parsed = parseLeadingFoodInput(el.foodNote.value);
      autoFillFiberFromFood(
        parsed.hasLeadingQty ? parsed.itemName : el.foodNote.value,
        el.foodFiberInput,
        state.logFiberManualOverride,
        parsed.hasLeadingQty ? parsed.quantity : undefined,
        parsed.hasLeadingUnit ? parsed.unit : undefined,
      );
    });
    el.foodNote.addEventListener('focus', () => {
      renderFoodAutocomplete(el.foodNote, el.mealAutocomplete);
    });
    el.foodNote.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        el.mealAutocomplete.hidden = true;
      }
    });

    if (el.foodFiberInput) {
      el.foodFiberInput.addEventListener('input', () => {
        state.logFiberManualOverride = true;
      });
    }

    const pickMealItem = (e) => {
      const item = e.target.closest('.autocomplete-item');
      if (!item) return;
      if (e.type === 'mousedown') e.preventDefault();
      const pickedName = item.dataset.meal || '';
      const pickedItemName = item.dataset.itemName || pickedName;
      const pickedUnit = item.dataset.unit ? normalizeFiberUnit(item.dataset.unit) : null;
      const parsedTyped = parseLeadingFoodInput(el.foodNote.value);
      const qty = parsedTyped.hasLeadingQty ? parsedTyped.quantity : 1;
      const effectiveUnit = parsedTyped.hasLeadingUnit && parsedTyped.unit ? parsedTyped.unit : pickedUnit;
      const pickedRate = Number(item.dataset.fiberPerUnit ?? item.dataset.fiber);
      if (parsedTyped.hasLeadingQty && effectiveUnit) {
        el.foodNote.value = `${formatFiberQty(qty)} ${formatFiberUnitLabel(qty, effectiveUnit)} ${pickedItemName}`;
      } else if (effectiveUnit && effectiveUnit !== 'serving') {
        el.foodNote.value = `${formatFiberQty(qty)} ${formatFiberUnitLabel(qty, effectiveUnit)} ${pickedItemName}`;
      } else {
        el.foodNote.value = qty !== 1 ? `${formatFiberQty(qty)} ${pickedItemName}` : pickedName;
      }
      el.mealAutocomplete.hidden = true;
      state.logFiberManualOverride = false;
      if (el.foodFiberInput) {
        if (
          (!parsedTyped.hasLeadingUnit || !pickedUnit || parsedTyped.unit === pickedUnit) &&
          Number.isFinite(pickedRate) &&
          pickedRate >= 0
        ) {
          el.foodFiberInput.value = String(roundFiber(qty * pickedRate));
        } else {
          autoFillFiberFromFood(pickedItemName, el.foodFiberInput, false, qty, effectiveUnit);
        }
      }
    };
    el.mealAutocomplete.addEventListener('mousedown', pickMealItem);
    el.mealAutocomplete.addEventListener('click', pickMealItem);

    if (el.fiberQtyInput) {
      const onQtyChange = () => {
        state.fiberQtyManualOverride = true;
        recalculateFiberPageGrams();
      };
      el.fiberQtyInput.addEventListener('input', onQtyChange);
      el.fiberQtyInput.addEventListener('change', onQtyChange);
    }

    if (el.fiberUnitSelect) {
      el.fiberUnitSelect.addEventListener('change', () => {
        state.fiberUnitManualOverride = true;
        state.fiberUnitFromAutocomplete = '';
        recalculateFiberPageGrams();
      });
    }

    if (el.fiberFoodInput && el.fiberAutocomplete) {
      el.fiberFoodInput.addEventListener('input', () => {
        const parsed = parseLeadingFoodInput(el.fiberFoodInput.value);
        if (!state.fiberQtyManualOverride && el.fiberQtyInput) {
          el.fiberQtyInput.value = parsed.hasLeadingQty ? String(parsed.quantity) : '1';
        }
        if (
          state.fiberUnitFromAutocomplete &&
          normalizeFoodLookupKey(parsed.itemName) !== state.fiberUnitFromAutocomplete
        ) {
          state.fiberUnitFromAutocomplete = '';
        }
        if (!state.fiberUnitManualOverride && !state.fiberUnitFromAutocomplete && el.fiberUnitSelect) {
          if (parsed.hasLeadingUnit && parsed.unit) {
            el.fiberUnitSelect.value = parsed.unit;
          } else if (!parsed.itemName) {
            el.fiberUnitSelect.value = 'serving';
          }
        }
        renderFoodAutocomplete(el.fiberFoodInput, el.fiberAutocomplete);
        recalculateFiberPageGrams();
      });
      el.fiberFoodInput.addEventListener('blur', () => {
        const parsed = parseLeadingFoodInput(el.fiberFoodInput.value);
        const curQty = el.fiberQtyInput ? Number(el.fiberQtyInput.value) : 1;
        const curUnit = getFiberPageUnit();
        if (
          parsed.hasLeadingQty &&
          (!state.fiberQtyManualOverride || curQty === parsed.quantity) &&
          (!parsed.hasLeadingUnit || !state.fiberUnitManualOverride || curUnit === parsed.unit)
        ) {
          if (el.fiberQtyInput) el.fiberQtyInput.value = String(parsed.quantity);
          if (parsed.hasLeadingUnit && parsed.unit && el.fiberUnitSelect) {
            el.fiberUnitSelect.value = parsed.unit;
          }
          el.fiberFoodInput.value = parsed.itemName;
        }
      });
      el.fiberFoodInput.addEventListener('focus', () => {
        renderFoodAutocomplete(el.fiberFoodInput, el.fiberAutocomplete);
      });
      el.fiberFoodInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          el.fiberAutocomplete.hidden = true;
        }
      });

      const pickFiberItem = (e) => {
        const item = e.target.closest('.autocomplete-item');
        if (!item) return;
        if (e.type === 'mousedown') e.preventDefault();
        const pickedItemName = item.dataset.itemName || item.dataset.meal || '';
        const pickedUnit = item.dataset.unit ? normalizeFiberUnit(item.dataset.unit) : 'serving';
        const parsedCurrent = parseLeadingFoodInput(el.fiberFoodInput.value);
        if (!state.fiberQtyManualOverride && el.fiberQtyInput && parsedCurrent.hasLeadingQty) {
          el.fiberQtyInput.value = String(parsedCurrent.quantity);
        }
        const qty = getFiberPageQuantity();
        if (el.fiberUnitSelect) {
          el.fiberUnitSelect.value = pickedUnit;
        }
        state.fiberUnitManualOverride = false;
        state.fiberUnitFromAutocomplete = normalizeFoodLookupKey(pickedItemName);
        const pickedRate = Number(item.dataset.fiberPerUnit ?? item.dataset.fiber);
        el.fiberFoodInput.value = pickedItemName;
        el.fiberAutocomplete.hidden = true;
        state.fiberPageManualOverride = false;
        if (el.fiberGramsInput) {
          if (Number.isFinite(pickedRate) && pickedRate >= 0) {
            el.fiberGramsInput.value = String(roundFiber(qty * pickedRate));
          } else {
            autoFillFiberFromFood(pickedItemName, el.fiberGramsInput, false, qty, pickedUnit);
          }
        }
      };
      el.fiberAutocomplete.addEventListener('mousedown', pickFiberItem);
      el.fiberAutocomplete.addEventListener('click', pickFiberItem);
    }

    if (el.fiberGramsInput) {
      el.fiberGramsInput.addEventListener('input', () => {
        state.fiberPageManualOverride = true;
      });
    }

    if (el.fiberGoalInput) {
      const updateGoal = () => {
        const parsed = Number(el.fiberGoalInput.value);
        if (Number.isFinite(parsed) && parsed >= 5 && parsed <= 150) {
          state.fiberGoalG = roundFiber(parsed);
          saveFiberGoal();
          renderFiberSection();
        }
      };
      el.fiberGoalInput.addEventListener('input', updateGoal);
      el.fiberGoalInput.addEventListener('change', () => {
        const parsed = Number(el.fiberGoalInput.value);
        if (!Number.isFinite(parsed) || parsed < 5 || parsed > 150) {
          el.fiberGoalInput.value = String(state.fiberGoalG);
        } else {
          updateGoal();
        }
      });
    }

    if (el.fiberSetNowBtn) {
      el.fiberSetNowBtn.addEventListener('click', setFiberTimestampToNow);
    }
    if (el.fiberForm) {
      el.fiberForm.addEventListener('submit', handleFiberFormSubmit);
    }
    if (el.fiberCancelEditBtn) {
      el.fiberCancelEditBtn.addEventListener('click', resetFiberForm);
    }
    if (el.fiberTodayList) {
      el.fiberTodayList.addEventListener('click', handleFiberListAction);
    }

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.autocomplete-wrap')) {
        el.mealAutocomplete.hidden = true;
        if (el.fiberAutocomplete) el.fiberAutocomplete.hidden = true;
      }
    });

    el.entryForm.addEventListener('submit', handleFormSubmit);

    el.rangeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.chartRange = btn.dataset.range || '7';
        el.rangeBtns.forEach((b) =>
          b.classList.toggle('is-selected', b === btn),
        );
        state.inspectedId = null;
        state.inspectedFactor = null;
        renderChart();
        renderSummary();
      });
    });

    el.chartContextFilter.addEventListener('change', () => {
      state.chartContext = el.chartContextFilter.value;
      if (state.chartContext === 'Fasting' && !state.chartOverlays.fasting) {
        setOverlayState('fasting', true);
      } else if (
        state.chartContext !== 'all' &&
        state.chartContext !== 'Fasting' &&
        !state.chartOverlays.daytime
      ) {
        setOverlayState('daytime', true);
      }
      state.inspectedId = null;
      state.inspectedFactor = null;
      renderChart();
      renderSummary();
    });

    el.overlayBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.overlay;
        if (!key) return;
        const next = !state.chartOverlays[key];
        setOverlayState(key, next);
        if (key === 'daytime' || key === 'fasting') {
          if (state.inspectedId && !state.inspectedFactor) {
            const inspected = state.entries.find((item) => item.id === state.inspectedId);
            if (inspected && typeof inspected.glucoseMgDl === 'number' && !isVisibleGlucoseEntry(inspected)) {
              state.inspectedId = null;
              state.inspectedFactor = null;
            }
          }
          renderSummary();
        } else if (!next && state.inspectedFactor === key) {
          state.inspectedId = null;
          state.inspectedFactor = null;
        }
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
    syncAutoContextTiming();
  }

  function toLocalDateTimeInput(date) {
    const pad = (n) => String(n).padStart(2, '0');
    return (
      `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
      `T${pad(date.getHours())}:${pad(date.getMinutes())}`
    );
  }

  function toTimeInput(date) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  function resolveBedtimeSnackTimestamp(entryTs, timeStr) {
    if (!timeStr || !/^\d{2}:\d{2}$/.test(timeStr)) return entryTs;
    const [hh, mm] = timeStr.split(':').map(Number);
    const d = new Date(entryTs);
    d.setHours(hh, mm, 0, 0);
    let snackTs = d.getTime();
    if (snackTs > entryTs) {
      snackTs -= 24 * 60 * 60 * 1000;
    }
    return snackTs;
  }

  function resolveMealTimestamp(entryTs, timeStr) {
    if (!timeStr || !/^\d{2}:\d{2}$/.test(timeStr)) return entryTs;
    const [hh, mm] = timeStr.split(':').map(Number);
    const d = new Date(entryTs);
    d.setHours(hh, mm, 0, 0);
    let mealTs = d.getTime();
    // Roll back one day only for clear evening-before-midnight entries logged past midnight
    if (mealTs - entryTs > 6 * 60 * 60 * 1000) {
      mealTs -= 24 * 60 * 60 * 1000;
    }
    return mealTs;
  }

  function formatTimeDisplay(hhmm) {
    if (!hhmm || !/^\d{2}:\d{2}$/.test(hhmm)) return hhmm || '';
    const [hh, mm] = hhmm.split(':').map(Number);
    const d = new Date();
    d.setHours(hh, mm, 0, 0);
    return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  }

  function formatEventDateTime(ts) {
    return new Date(ts).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  function formatShortTime(ts) {
    return new Date(ts).toLocaleTimeString(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  function getFactorOccurredAt(entry, factorKey) {
    if (!entry || !Number.isFinite(entry.timestamp)) return null;
    if (factorKey === 'states') return entry.timestamp;
    const f = entry.factors || {};
    const factor = f[factorKey];
    if (!factor) return null;
    if (Number.isFinite(factor.occurredAt)) {
      return factor.occurredAt;
    }
    if (factorKey === 'bedtimeSnack' && Number.isFinite(factor.timestamp)) {
      return factor.timestamp;
    }
    const schema = getContextSchema(normalizeContextName(entry.context));
    if (
      schema &&
      schema.linkedFactor === factorKey &&
      schema.timingUnit === 'min' &&
      Number.isFinite(entry.contextDetails?.timingValue)
    ) {
      return entry.timestamp - entry.contextDetails.timingValue * 60000;
    }
    return entry.timestamp;
  }

  function getEntryFoodTimestamp(entry) {
    if (!entry || !Number.isFinite(entry.timestamp)) return null;
    const f = entry.factors || {};
    const candidates = [];
    if (f.bedtimeSnack) {
      const snackTs = getFactorOccurredAt(entry, 'bedtimeSnack');
      if (Number.isFinite(snackTs)) candidates.push(snackTs);
    }
    if (f.food) {
      const foodTs = getFactorOccurredAt(entry, 'food');
      if (Number.isFinite(foodTs)) candidates.push(foodTs);
    } else if (normalizeContextName(entry?.context) === 'After Meal') {
      const cd = entry?.contextDetails;
      if (cd?.timingUnit === 'min' && Number.isFinite(cd?.timingValue)) {
        candidates.push(entry.timestamp - cd.timingValue * 60000);
      } else {
        candidates.push(entry.timestamp);
      }
    } else if (normalizeContextName(entry?.context) === 'Meal') {
      candidates.push(entry.timestamp);
    }
    if (candidates.length === 0) return null;
    return Math.max(...candidates);
  }

  const FASTING_AUTO_WINDOW_MS = 24 * 60 * 60 * 1000;
  const FACTOR_AUTO_WINDOW_MS = 6 * 60 * 60 * 1000;

  function getEntryMealEventTimestamp(entry) {
    if (!entry || !Number.isFinite(entry.timestamp)) return null;
    const f = entry.factors || {};
    const candidates = [];
    if (f.food) {
      const foodTs = getFactorOccurredAt(entry, 'food');
      if (Number.isFinite(foodTs)) candidates.push(foodTs);
    }
    const ctx = normalizeContextName(entry.context);
    if (ctx === 'After Meal') {
      const cd = entry.contextDetails;
      if (cd?.timingUnit === 'min' && Number.isFinite(cd?.timingValue)) {
        candidates.push(entry.timestamp - cd.timingValue * 60000);
      } else {
        candidates.push(entry.timestamp);
      }
    } else if (ctx === 'Before Meal' || ctx === 'Meal') {
      candidates.push(entry.timestamp);
    }
    if (candidates.length === 0) return null;
    return Math.max(...candidates);
  }

  function getEntryExerciseEventTimestamp(entry) {
    if (!entry || !Number.isFinite(entry.timestamp)) return null;
    const f = entry.factors || {};
    const candidates = [];
    if (f.exercise) {
      const exTs = getFactorOccurredAt(entry, 'exercise');
      if (Number.isFinite(exTs)) candidates.push(exTs);
    }
    const ctx = normalizeContextName(entry.context);
    if (ctx === 'After Exercise') {
      const cd = entry.contextDetails;
      if (cd?.timingUnit === 'min' && Number.isFinite(cd?.timingValue)) {
        candidates.push(entry.timestamp - cd.timingValue * 60000);
      } else {
        candidates.push(entry.timestamp);
      }
    } else if (ctx === 'Before Exercise') {
      candidates.push(entry.timestamp);
    }
    if (candidates.length === 0) return null;
    return Math.max(...candidates);
  }

  function getEntryMedsEventTimestamp(entry) {
    if (!entry || !Number.isFinite(entry.timestamp)) return null;
    const f = entry.factors || {};
    const candidates = [];
    if (f.otcMeds) {
      const medsTs = getFactorOccurredAt(entry, 'otcMeds');
      if (Number.isFinite(medsTs)) candidates.push(medsTs);
    }
    if (normalizeContextName(entry.context) === 'Medication') {
      const cd = entry.contextDetails;
      if (cd?.timingUnit === 'min' && Number.isFinite(cd?.timingValue)) {
        candidates.push(entry.timestamp - cd.timingValue * 60000);
      } else {
        candidates.push(entry.timestamp);
      }
    }
    if (candidates.length === 0) return null;
    return Math.max(...candidates);
  }

  function getLatestEventTimestampBefore(readingTs, excludeId, extractor, maxWindowMs, extraTimestamps) {
    if (!Number.isFinite(readingTs)) return null;
    let latestTs = null;
    for (const entry of state.entries) {
      if (excludeId && entry.id === excludeId) continue;
      const evTs = extractor(entry);
      if (!Number.isFinite(evTs) || evTs >= readingTs) continue;
      if (Number.isFinite(maxWindowMs) && readingTs - evTs > maxWindowMs) continue;
      if (latestTs === null || evTs > latestTs) {
        latestTs = evTs;
      }
    }
    if (Array.isArray(extraTimestamps)) {
      for (const evTs of extraTimestamps) {
        if (!Number.isFinite(evTs) || evTs >= readingTs) continue;
        if (Number.isFinite(maxWindowMs) && readingTs - evTs > maxWindowMs) continue;
        if (latestTs === null || evTs > latestTs) {
          latestTs = evTs;
        }
      }
    }
    return latestTs;
  }

  function getStandaloneFiberTimestamps() {
    return state.fiberEntries.map((f) => f.timestamp);
  }

  function computeContextAutoTiming(ctx) {
    const readingTs = new Date(el.timestampInput.value).getTime();
    if (!Number.isFinite(readingTs)) return null;
    const editingId = el.editingId.value.trim();

    if (ctx === 'Fasting') {
      const priorFoodTs = getLatestEventTimestampBefore(
        readingTs,
        editingId,
        getEntryFoodTimestamp,
        FASTING_AUTO_WINDOW_MS,
        getStandaloneFiberTimestamps(),
      );
      if (priorFoodTs === null) return null;
      const hours = Math.round(((readingTs - priorFoodTs) / 3600000) * 10) / 10;
      return Number.isFinite(hours) && hours >= 0 && hours <= 720 ? hours : null;
    }

    if (ctx === 'After Meal') {
      const priorMealTs = getLatestEventTimestampBefore(
        readingTs,
        editingId,
        getEntryMealEventTimestamp,
        FACTOR_AUTO_WINDOW_MS,
        getStandaloneFiberTimestamps(),
      );
      if (priorMealTs === null) return null;
      const mins = Math.round((readingTs - priorMealTs) / 60000);
      return Number.isFinite(mins) && mins >= 0 && mins <= 720 ? mins : null;
    }

    if (ctx === 'After Exercise') {
      const priorExTs = getLatestEventTimestampBefore(
        readingTs,
        editingId,
        getEntryExerciseEventTimestamp,
        FACTOR_AUTO_WINDOW_MS,
      );
      if (priorExTs === null) return null;
      const mins = Math.round((readingTs - priorExTs) / 60000);
      return Number.isFinite(mins) && mins >= 0 && mins <= 720 ? mins : null;
    }

    if (ctx === 'Medication') {
      const priorMedsTs = getLatestEventTimestampBefore(
        readingTs,
        editingId,
        getEntryMedsEventTimestamp,
        FACTOR_AUTO_WINDOW_MS,
      );
      if (priorMedsTs === null) return null;
      const mins = Math.round((readingTs - priorMedsTs) / 60000);
      return Number.isFinite(mins) && mins >= 0 && mins <= 720 ? mins : null;
    }

    return null;
  }

  function syncAutoContextTiming() {
    if (!state.selectedContext) return;
    const schema = getContextSchema(state.selectedContext);
    if (!schema) return;
    if (schema.hasEventTime && !state.eventTimeManualOverride && el.bedtimeSnackTime) {
      const baseTs = new Date(el.timestampInput.value).getTime();
      const baseDate = Number.isFinite(baseTs) ? new Date(baseTs) : new Date();
      el.bedtimeSnackTime.value = toTimeInput(baseDate);
    }
    if (!schema.timingLabel || state.timingManualOverride) return;
    const autoVal = computeContextAutoTiming(state.selectedContext);
    el.contextTimingInput.value =
      autoVal !== null
        ? String(autoVal)
        : schema.defaultTiming !== undefined
          ? String(schema.defaultTiming)
          : '';
  }

  function syncStandaloneMealModeUI() {
    const schema = getContextSchema(state.selectedContext);
    const isStandaloneMeal = Boolean(schema?.standaloneMeal);
    const isEditing = Boolean(el.editingId?.value?.trim());
    if (el.quickGlucoseRow) {
      el.quickGlucoseRow.hidden = isStandaloneMeal;
    }
    document.querySelectorAll('.js-save-entry-btn').forEach((b) => {
      if (isStandaloneMeal) {
        b.textContent = isEditing ? 'Update Meal' : 'Log Meal';
      } else {
        b.textContent = isEditing ? 'Update Entry' : 'Save Entry';
      }
    });
  }

  function selectContext(nextCtx, autoLinkFactor) {
    if (autoLinkFactor && state.autoOpenedFactor) {
      state.activeFactors[state.autoOpenedFactor] = false;
      state.autoOpenedFactor = null;
    }

    state.selectedContext = nextCtx;
    state.timingManualOverride = false;
    state.eventTimeManualOverride = false;
    state.logFiberManualOverride = false;
    const schema = getContextSchema(nextCtx);

    if (schema) {
      if (schema.timingLabel) {
        const autoVal = computeContextAutoTiming(nextCtx);
        el.contextTimingInput.value =
          autoVal !== null
            ? String(autoVal)
            : schema.defaultTiming !== undefined
              ? String(schema.defaultTiming)
              : '';
      } else {
        el.contextTimingInput.value = '';
      }
      if (schema.hasEventTime) {
        const baseTs = new Date(el.timestampInput.value).getTime();
        const baseDate = Number.isFinite(baseTs) ? new Date(baseTs) : new Date();
        el.bedtimeSnackTime.value = toTimeInput(baseDate);
      } else {
        el.bedtimeSnackTime.value = '';
      }
      el.contextNoteInput.value = '';
      if (autoLinkFactor && schema.linkedFactor) {
        state.activeFactors[schema.linkedFactor] = true;
        state.autoOpenedFactor = schema.linkedFactor;
      }
    } else {
      el.contextTimingInput.value = '';
      el.contextNoteInput.value = '';
      el.bedtimeSnackTime.value = '';
    }

    if (el.foodFiberInput && (!nextCtx || !schema?.linkedFactor || (schema.linkedFactor !== 'food' && schema.linkedFactor !== 'bedtimeSnack'))) {
      if (!state.activeFactors.food && !state.activeFactors.bedtimeSnack) {
        el.foodFiberInput.value = '';
      }
    }

    showFormError('');
    syncContextPillsUI();
    syncFactorUI();
  }

  function syncContextPillsUI() {
    const options = el.contextPills.querySelectorAll('.context-radio-option');
    options.forEach((opt) => {
      const radio = opt.querySelector('input[type="radio"]');
      if (!radio) return;
      const active = radio.value === state.selectedContext;
      radio.checked = active;
      opt.classList.toggle('is-selected', active);
    });
    const hasSelection = Boolean(state.selectedContext);
    el.clearContextBtn.hidden = !hasSelection;
    el.addFactorBtn.hidden = hasSelection;
    if (hasSelection && !el.addFactorPanel.hidden) {
      closeAddFactorPanel();
    }
    syncStandaloneMealModeUI();
    syncContextFollowupUI();
  }

  function syncContextFollowupUI() {
    const schema = getContextSchema(state.selectedContext);
    const hasTiming = Boolean(schema && schema.timingLabel);
    const hasNote = Boolean(schema && schema.notePlaceholder);
    const hasEventTime = Boolean(schema && schema.hasEventTime);

    if (!schema || (!hasTiming && !hasNote && !hasEventTime)) {
      el.contextFollowup.hidden = true;
      el.bedtimeSnackTimeWrap.hidden = true;
      el.exerciseNote.placeholder = 'Activity completed (optional, e.g. Walk)';
      return;
    }

    el.contextFollowup.hidden = false;
    el.contextFollowupTitle.textContent = schema.title || 'Notes';

    if (hasTiming) {
      el.contextTimingBlock.hidden = false;
      el.contextTimingLabel.textContent = schema.timingLabel;
      el.contextTimingUnit.textContent = schema.timingUnit;
      el.contextTimingInput.step = schema.timingUnit === 'hrs' ? '0.1' : '1';
      el.contextTimingInput.inputMode = schema.timingUnit === 'hrs' ? 'decimal' : 'numeric';
      el.contextTimingPresets.innerHTML = schema.presets
        .map(
          (p) =>
            `<button type="button" class="mini-btn" data-timing-val="${p.val}">${p.label}</button>`,
        )
        .join('');
    } else {
      el.contextTimingBlock.hidden = true;
      el.contextTimingPresets.innerHTML = '';
    }

    el.bedtimeSnackTimeWrap.hidden = !hasEventTime;
    if (hasEventTime && el.eventTimeLabel) {
      el.eventTimeLabel.textContent = schema.eventTimeLabel || 'When was this eaten?';
    }

    if (hasNote) {
      el.contextNoteWrap.hidden = false;
      el.contextNoteLabel.textContent = schema.noteLabel || 'Optional note';
      el.contextNoteInput.placeholder = schema.notePlaceholder;
    } else {
      el.contextNoteWrap.hidden = true;
    }

    el.exerciseNote.placeholder = schema.exercisePlaceholder || 'Activity completed (optional, e.g. Walk)';
  }

  function syncFactorUI() {
    const showFoodBox = state.activeFactors.food || state.activeFactors.bedtimeSnack;
    const schema = getContextSchema(state.selectedContext);
    el.factorDetails.hidden = !state.activeFactors.exercise;
    el.detailFood.hidden = !showFoodBox;
    el.foodNoteLabel.textContent = schema?.foodLabel || 'What did you eat? (optional)';
    el.foodNote.placeholder = schema?.foodPlaceholder || 'Meal or snack (type for past meals)';
    el.detailExercise.hidden = !state.activeFactors.exercise;
    el.detailOtcMeds.hidden = !state.activeFactors.otcMeds;
    el.detailOther.hidden = !state.activeFactors.other;
    if (state.activeFactors.exercise) {
      renderRecentExerciseChips();
    }
    if (!showFoodBox) {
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

  function renderFoodAutocomplete(inputEl, dropdownEl) {
    if (!inputEl || !dropdownEl) return;
    const rawQuery = inputEl.value.trim();
    const parsedQuery = parseLeadingFoodInput(rawQuery);
    const effectiveQuery = parsedQuery.hasLeadingQty ? parsedQuery.itemName : rawQuery;
    let suggestions = [];
    if (globalThis.GLYCO_FIBER_DICT?.getFoodSuggestions) {
      suggestions = globalThis.GLYCO_FIBER_DICT.getFoodSuggestions(
        effectiveQuery,
        state.personalFiberDict,
        state.mealHistory,
        8,
      );
    } else {
      const q = effectiveQuery.toLowerCase();
      suggestions = state.mealHistory
        .filter((meal) => !q || (meal.toLowerCase().includes(q) && meal.toLowerCase() !== q))
        .slice(0, 8)
        .map((name) => ({ name, itemName: name, unit: 'serving', fiberG: null, fiberPerUnit: null, source: 'history' }));
    }

    if (suggestions.length === 0) {
      dropdownEl.hidden = true;
      dropdownEl.innerHTML = '';
      return;
    }

    dropdownEl.innerHTML = suggestions
      .map((item) => {
        const itemName = item.itemName || item.name;
        const unit = normalizeFiberUnit(item.unit);
        const rawRate = item.fiberPerUnit !== null && item.fiberPerUnit !== undefined
          ? item.fiberPerUnit
          : item.fiberG;
        const hasRate = rawRate !== null && rawRate !== undefined && Number.isFinite(Number(rawRate));
        const rateAttr = hasRate ? String(rawRate) : '';
        const fiberAttr = item.fiberG !== null && item.fiberG !== undefined ? String(item.fiberG) : '';
        const metaParts = [];
        if (hasRate) {
          const numRate = Number(rawRate);
          const displayRate = numRate > 0 && numRate < 0.1
            ? Math.round(numRate * 100) / 100
            : roundFiber(numRate);
          const unitSuffix = unit && unit !== 'serving'
            ? `/${unit}`
            : (item.source === 'personal' ? '/serving' : '');
          metaParts.push(`${displayRate} g${unitSuffix}`);
        }
        if (item.source === 'personal') {
          metaParts.push('saved');
        }
        const metaHtml = metaParts.length > 0
          ? `<span class="autocomplete-item-meta">${escapeHtml(metaParts.join(' · '))}</span>`
          : '';
        return `<button type="button" class="autocomplete-item" role="option" data-meal="${escapeHtml(item.name)}" data-item-name="${escapeHtml(itemName)}" data-unit="${escapeHtml(unit)}" data-fiber="${escapeHtml(fiberAttr)}" data-fiber-per-unit="${escapeHtml(rateAttr)}"><span class="autocomplete-item-name">${escapeHtml(item.name)}</span>${metaHtml}</button>`;
      })
      .join('');
    dropdownEl.hidden = false;
  }

  function getFiberPageQuantity() {
    if (!el.fiberQtyInput) return 1;
    const val = Number(el.fiberQtyInput.value.trim());
    if (!Number.isFinite(val) || val <= 0) return 1;
    return val;
  }

  function getFiberPageUnit() {
    if (!el.fiberUnitSelect) return 'serving';
    return normalizeFiberUnit(el.fiberUnitSelect.value);
  }

  function recalculateFiberPageGrams() {
    if (!el.fiberFoodInput || !el.fiberGramsInput) return;
    const rawText = el.fiberFoodInput.value;
    const parsed = parseLeadingFoodInput(rawText);
    const lookupText = parsed.hasLeadingQty ? parsed.itemName : String(rawText || '').trim();
    const qty = !state.fiberQtyManualOverride && parsed.hasLeadingQty
      ? parsed.quantity
      : getFiberPageQuantity();
    const lockFromAutocomplete =
      Boolean(state.fiberUnitFromAutocomplete) &&
      normalizeFoodLookupKey(lookupText) === state.fiberUnitFromAutocomplete;
    const unitPinned = state.fiberUnitManualOverride || lockFromAutocomplete || parsed.hasLeadingUnit;
    const requestedUnit = unitPinned
      ? (parsed.hasLeadingUnit && !state.fiberUnitManualOverride && !lockFromAutocomplete
          ? parsed.unit
          : getFiberPageUnit())
      : null;

    autoFillFiberFromFood(
      lookupText,
      el.fiberGramsInput,
      state.fiberPageManualOverride,
      qty,
      requestedUnit,
      (matchedUnit) => {
        if (!unitPinned && el.fiberUnitSelect) {
          el.fiberUnitSelect.value = matchedUnit ? normalizeFiberUnit(matchedUnit) : 'serving';
        }
      },
    );
  }

  function autoFillFiberFromFood(rawText, fiberInputEl, isManualOverride, explicitQty, explicitUnit, onMatchedUnit) {
    if (!fiberInputEl || isManualOverride) return;
    const text = String(rawText || '').trim();
    if (!text) {
      fiberInputEl.value = '';
      if (typeof onMatchedUnit === 'function') onMatchedUnit(null);
      return;
    }
    if (!globalThis.GLYCO_FIBER_DICT?.estimateFiberFromText) return;
    const parsed = parseLeadingFoodInput(text);
    const qty = Number.isFinite(explicitQty) && explicitQty > 0
      ? explicitQty
      : (parsed.hasLeadingQty ? parsed.quantity : 1);
    const lookupText = Number.isFinite(explicitQty) && explicitQty > 0
      ? (parsed.hasLeadingQty ? parsed.itemName : text)
      : (parsed.hasLeadingQty ? parsed.itemName : text);
    const requestedUnit = explicitUnit !== undefined
      ? explicitUnit
      : (parsed.hasLeadingUnit ? parsed.unit : null);

    const est = globalThis.GLYCO_FIBER_DICT.estimateFiberFromText(
      lookupText,
      state.personalFiberDict,
      requestedUnit,
    );
    if (typeof onMatchedUnit === 'function') {
      onMatchedUnit(est.matchedUnit || null);
    }
    const unitRate = est.fiberPerUnit ?? est.fiberG;
    fiberInputEl.value = unitRate !== null && unitRate !== undefined
      ? String(roundFiber(qty * unitRate))
      : '';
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

    const schema = getContextSchema(state.selectedContext);
    const isStandaloneMeal = Boolean(schema?.standaloneMeal);
    const rawGlucose = isStandaloneMeal ? '' : el.glucoseInput.value.trim();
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

    let contextDetails = null;
    let offsetMinutes = null;
    if (schema) {
      const hasTiming = Boolean(schema.timingLabel);
      let timingValue = null;
      if (hasTiming) {
        const rawTiming = el.contextTimingInput.value.trim();
        if (rawTiming !== '') {
          const parsedTiming = Number(rawTiming);
          if (!Number.isFinite(parsedTiming) || parsedTiming < 0 || parsedTiming > 720) {
            showFormError(`Enter a valid ${schema.timingUnit} value for ${state.selectedContext}.`);
            return;
          }
          timingValue =
            schema.timingUnit === 'hrs'
              ? Math.round(parsedTiming * 10) / 10
              : Math.round(parsedTiming);
          if (schema.timingUnit === 'min') {
            offsetMinutes = timingValue;
          }
        }
      }
      const note = !el.contextNoteWrap.hidden ? el.contextNoteInput.value.trim() : '';
      const parts = [];
      if (hasTiming && timingValue !== null) parts.push(schema.formatTiming(timingValue));
      if (note) parts.push(schema.formatNote ? schema.formatNote(note) : note);
      if (parts.length > 0) {
        contextDetails = {
          timingValue,
          timingUnit: schema.timingUnit || undefined,
          note: note || undefined,
          summary: parts.join(' · '),
        };
      }
    }

    let parsedFoodFiber = null;
    if ((state.activeFactors.food || state.activeFactors.bedtimeSnack) && el.foodFiberInput) {
      const rawFiber = el.foodFiberInput.value.trim();
      if (rawFiber !== '') {
        const val = Number(rawFiber);
        if (!Number.isFinite(val) || val < 0 || val > 200) {
          showFormError('Fiber must be between 0 and 200 g.');
          return;
        }
        parsedFoodFiber = roundFiber(val);
      }
    }

    const factors = {};
    let entryTimestamp = ts;
    if (state.activeFactors.food) {
      const rawFoodNote = el.foodNote.value.trim();
      const mealName = rawFoodNote || (isStandaloneMeal ? 'Meal logged' : 'Meal / snack logged');
      let foodOccurredAt = ts;
      let foodTime = null;
      if (isStandaloneMeal) {
        foodTime = el.bedtimeSnackTime.value.trim() || toTimeInput(new Date(ts));
        foodOccurredAt = resolveMealTimestamp(ts, foodTime);
        entryTimestamp = foodOccurredAt;
      } else if (schema?.linkedFactor === 'food' && offsetMinutes !== null) {
        foodOccurredAt = ts - offsetMinutes * 60000;
      }
      factors.food = {
        note: mealName,
        occurredAt: foodOccurredAt,
        ...(foodTime ? { time: foodTime } : {}),
      };
      if (parsedFoodFiber !== null) {
        factors.food.fiberG = parsedFoodFiber;
        if (rawFoodNote) {
          const parsedMeal = parseLeadingFoodInput(mealName);
          learnPersonalFoodFiber(
            parsedMeal.hasLeadingQty ? parsedMeal.itemName : mealName,
            parsedFoodFiber,
            parsedMeal.hasLeadingQty ? parsedMeal.quantity : 1,
            parsedMeal.hasLeadingUnit && parsedMeal.unit ? parsedMeal.unit : 'serving',
          );
        }
      }
      if (rawFoodNote) {
        const parsedHist = parseLeadingFoodInput(mealName);
        recordMealHistory(parsedHist.hasLeadingQty ? parsedHist.itemName : mealName);
      }
    }

    if (state.activeFactors.bedtimeSnack) {
      const snackTime = el.bedtimeSnackTime.value.trim() || toTimeInput(new Date(ts));
      const snackTimestamp = resolveBedtimeSnackTimestamp(ts, snackTime);
      const snackName = el.foodNote.value.trim();
      factors.bedtimeSnack = {
        time: snackTime,
        timestamp: snackTimestamp,
        occurredAt: snackTimestamp,
        note: snackName || 'Bedtime snack',
      };
      if (parsedFoodFiber !== null) {
        factors.bedtimeSnack.fiberG = parsedFoodFiber;
        if (snackName) {
          const parsedSnack = parseLeadingFoodInput(snackName);
          learnPersonalFoodFiber(
            parsedSnack.hasLeadingQty ? parsedSnack.itemName : snackName,
            parsedFoodFiber,
            parsedSnack.hasLeadingQty ? parsedSnack.quantity : 1,
            parsedSnack.hasLeadingUnit && parsedSnack.unit ? parsedSnack.unit : 'serving',
          );
        }
      }
      if (snackName) {
        const parsedHist = parseLeadingFoodInput(snackName);
        recordMealHistory(parsedHist.hasLeadingQty ? parsedHist.itemName : snackName);
      }
    }

    if (state.activeFactors.exercise) {
      const dur = Number(el.exerciseDuration.value);
      if (!Number.isFinite(dur) || dur <= 0 || dur > 600) {
        showFormError('Exercise duration must be between 1 and 600 minutes.');
        return;
      }
      const exerciseOccurredAt =
        schema?.linkedFactor === 'exercise' && offsetMinutes !== null
          ? ts - offsetMinutes * 60000
          : ts;
      factors.exercise = {
        type: state.exerciseType,
        intensity: state.exerciseIntensity,
        durationMin: Math.round(dur),
        note: el.exerciseNote.value.trim() || '',
        occurredAt: exerciseOccurredAt,
      };
      recordExerciseHistory(factors.exercise);
    }

    if (state.activeFactors.otcMeds) {
      const medsOccurredAt =
        schema?.linkedFactor === 'otcMeds' && offsetMinutes !== null
          ? ts - offsetMinutes * 60000
          : ts;
      factors.otcMeds = {
        note: el.medsNote.value.trim() || 'Medication taken',
        occurredAt: medsOccurredAt,
      };
    }

    if (state.activeFactors.other) {
      factors.other = {
        note: el.otherNote.value.trim() || 'Note logged',
        occurredAt: ts,
      };
    }

    if (schema?.isCustom && !factors.other) {
      const customNote = !el.contextNoteWrap.hidden ? el.contextNoteInput.value.trim() : '';
      factors.other = {
        note: customNote ? `${state.selectedContext} — ${customNote}` : state.selectedContext,
        occurredAt: ts,
      };
    }

    const states = [...state.selectedStates];
    const hasFactor = Object.keys(factors).length > 0;
    if (glucoseMgDl === null && !hasFactor && !state.selectedContext && states.length === 0) {
      showFormError('Enter a blood sugar reading or select at least one context, factor, or state tag.');
      return;
    }

    const editingId = el.editingId.value.trim();
    if (editingId) {
      state.entries = state.entries.map((item) =>
        item.id === editingId
          ? {
              ...item,
              timestamp: entryTimestamp,
              glucoseMgDl,
              context: state.selectedContext,
              contextDetails,
              factors,
              states,
            }
          : item,
      );
      showToast(isStandaloneMeal ? 'Meal updated.' : 'Entry updated.', false);
    } else {
      const newEntry = {
        id: `gt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: entryTimestamp,
        glucoseMgDl,
        context: state.selectedContext,
        contextDetails,
        factors,
        states,
      };
      state.entries.unshift(newEntry);
      showToast(isStandaloneMeal ? 'Meal logged.' : 'Entry saved locally.', false);
    }

    saveEntries();
    resetForm();
    renderAll();
    syncAutoContextTiming();
  }

  function resetForm() {
    el.editingId.value = '';
    el.glucoseInput.value = '';
    setTimestampToNow();
    state.selectedContext = '';
    state.selectedStates = [];
    state.autoOpenedFactor = null;
    state.timingManualOverride = false;
    state.eventTimeManualOverride = false;
    state.logFiberManualOverride = false;
    el.contextTimingInput.value = '';
    el.contextNoteInput.value = '';
    el.bedtimeSnackTime.value = '';
    state.activeFactors = {
      food: false,
      bedtimeSnack: false,
      exercise: false,
      otcMeds: false,
      other: false,
    };
    state.exerciseType = 'Cardio';
    state.exerciseIntensity = 'Moderate';
    el.foodNote.value = '';
    if (el.foodFiberInput) el.foodFiberInput.value = '';
    el.mealAutocomplete.hidden = true;
    el.exerciseDuration.value = '30';
    el.exerciseNote.value = '';
    el.medsNote.value = '';
    el.otherNote.value = '';
    if (!el.addStateTagWrap.hidden) {
      closeAddStatePanel();
    } else {
      renderStateTags();
    }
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

    const f = entry.factors || {};
    let normalizedCtx = normalizeContextName(entry.context);
    const migratedStates = getEntryStates(entry);
    if (normalizedCtx === 'Stress') {
      normalizedCtx = '';
    }
    if (!normalizedCtx) {
      if (f.bedtimeSnack) normalizedCtx = 'Bedtime Snack';
      else if (f.exercise) normalizedCtx = 'After Exercise';
      else if (f.food) normalizedCtx = typeof entry.glucoseMgDl === 'number' ? 'After Meal' : 'Meal';
      else if (f.otcMeds) normalizedCtx = 'Medication';
    }
    state.selectedContext = normalizedCtx;
    state.selectedStates = migratedStates;
    migratedStates.forEach((tag) => {
      const lower = tag.toLowerCase();
      if (
        !BUILTIN_STATE_TAGS.some((b) => b.toLowerCase() === lower) &&
        !state.customStates.some((c) => c.toLowerCase() === lower)
      ) {
        state.customStates.push(tag);
        saveCustomStates();
      }
    });
    renderStateTags();

    if (
      normalizedCtx &&
      !BUILTIN_CONTEXTS.includes(normalizedCtx) &&
      !state.customFactors.some((cf) => cf.name === normalizedCtx)
    ) {
      state.customFactors.push({
        name: normalizedCtx,
        hasNote: Boolean(entry.contextDetails?.note),
      });
      saveCustomFactors();
      renderContextOptions();
    }
    const editSchema = getContextSchema(state.selectedContext);
    state.autoOpenedFactor = editSchema?.linkedFactor || null;

    const cd = entry.contextDetails || {};

    state.activeFactors = {
      food: Boolean(f.food) || state.autoOpenedFactor === 'food',
      bedtimeSnack: Boolean(f.bedtimeSnack) || state.autoOpenedFactor === 'bedtimeSnack',
      exercise: Boolean(f.exercise) || state.autoOpenedFactor === 'exercise',
      otcMeds: Boolean(f.otcMeds) || state.autoOpenedFactor === 'otcMeds',
      other: state.autoOpenedFactor === 'other' || (Boolean(f.other) && !editSchema?.isCustom && normalizeContextName(entry.context) !== 'Stress'),
    };

    el.foodNote.value = f.bedtimeSnack
      ? (f.bedtimeSnack.note === 'Bedtime snack' ? '' : f.bedtimeSnack.note || '')
      : (f.food?.note === 'Meal logged' ? '' : f.food?.note || '');
    const existingFiber = f.bedtimeSnack?.fiberG ?? f.food?.fiberG;
    if (el.foodFiberInput) {
      el.foodFiberInput.value =
        typeof existingFiber === 'number' && Number.isFinite(existingFiber)
          ? String(existingFiber)
          : '';
    }
    state.logFiberManualOverride =
      typeof existingFiber === 'number' && Number.isFinite(existingFiber);
    if (state.activeFactors.bedtimeSnack) {
      el.bedtimeSnackTime.value = f.bedtimeSnack?.time || toTimeInput(new Date(entry.timestamp));
      state.eventTimeManualOverride = true;
    } else if (editSchema?.standaloneMeal) {
      const mealTs = getFactorOccurredAt(entry, 'food') ?? entry.timestamp;
      el.bedtimeSnackTime.value = f.food?.time || toTimeInput(new Date(mealTs));
      state.eventTimeManualOverride = true;
    } else {
      el.bedtimeSnackTime.value = '';
      state.eventTimeManualOverride = false;
    }

    state.exerciseType = normalizeExerciseType(f.exercise?.type);
    state.exerciseIntensity = normalizeExerciseIntensity(f.exercise?.intensity);
    el.exerciseDuration.value = f.exercise?.durationMin ? String(f.exercise.durationMin) : '30';
    el.exerciseNote.value = f.exercise?.note || '';

    el.medsNote.value = f.otcMeds?.note || '';
    el.otherNote.value = f.other?.note || '';

    el.saveEntryBtn.textContent = 'Update';
    showFormError('');
    syncContextPillsUI();

    const hasSavedTiming = cd.timingValue !== null && cd.timingValue !== undefined;
    let restoredTiming = hasSavedTiming ? String(cd.timingValue) : '';
    if (
      !hasSavedTiming &&
      editSchema?.timingUnit === 'min' &&
      editSchema.linkedFactor &&
      Number.isFinite(f[editSchema.linkedFactor]?.occurredAt)
    ) {
      const derivedMin = Math.round((entry.timestamp - f[editSchema.linkedFactor].occurredAt) / 60000);
      if (derivedMin >= 0 && derivedMin <= 720) {
        restoredTiming = String(derivedMin);
      }
    }
    state.timingManualOverride = restoredTiming !== '';
    el.contextTimingInput.value = restoredTiming;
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
    if (state.inspectedId === id) {
      state.inspectedId = null;
      state.inspectedFactor = null;
    }
    saveEntries();
    renderAll();
    showToast('Entry deleted.', true);
  }

  // --- Filtering & Analytics ---
  function fiberEntryToChartItem(f) {
    return {
      id: f.id,
      isStandaloneFiber: true,
      timestamp: f.timestamp,
      glucoseMgDl: null,
      context: '',
      factors: {
        food: {
          note: f.foodName,
          fiberG: roundFiber(f.fiberG),
          occurredAt: f.timestamp,
        },
      },
      states: [],
    };
  }

  function getFilteredChartEntries() {
    const combined = [
      ...state.entries,
      ...state.fiberEntries.map(fiberEntryToChartItem),
    ].sort((a, b) => a.timestamp - b.timestamp);
    if (combined.length === 0) return [];

    const latestTs = Math.max(Date.now(), combined[combined.length - 1].timestamp);
    let minTs = 0;
    if (state.chartRange !== 'all') {
      const days = Number(state.chartRange);
      minTs = latestTs - days * 24 * 60 * 60 * 1000;
    }

    return combined.filter((item) => {
      if (item.timestamp < minTs) return false;
      if (
        state.chartContext !== 'all' &&
        normalizeContextName(item.context) !== state.chartContext
      ) {
        return false;
      }
      return true;
    });
  }

  function setOverlayState(key, isActive) {
    state.chartOverlays[key] = isActive;
    el.overlayBtns.forEach((btn) => {
      if (btn.dataset.overlay === key) {
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-pressed', String(isActive));
      }
    });
  }

  function isFastingEntry(entry) {
    return normalizeContextName(entry?.context) === 'Fasting';
  }

  function isVisibleGlucoseEntry(entry) {
    if (!entry || typeof entry.glucoseMgDl !== 'number') return false;
    return isFastingEntry(entry)
      ? state.chartOverlays.fasting
      : state.chartOverlays.daytime;
  }

  function getActiveChartTargetMode() {
    if (state.chartContext === 'Fasting') {
      return { mode: 'fasting', range: getTargetRangeForContext('Fasting') };
    }
    if (state.chartContext !== 'all') {
      return { mode: 'daytime', range: getTargetRangeForContext(state.chartContext) };
    }
    if (state.chartOverlays.fasting && !state.chartOverlays.daytime) {
      return { mode: 'fasting', range: getTargetRangeForContext('Fasting') };
    }
    if (state.chartOverlays.daytime && !state.chartOverlays.fasting) {
      return { mode: 'daytime', range: getTargetRangeForContext('After Meal') };
    }
    if (!state.chartOverlays.daytime && !state.chartOverlays.fasting) {
      return { mode: 'none', range: getTargetRangeForContext('all') };
    }
    return { mode: 'all', range: getTargetRangeForContext('all') };
  }

  function getTargetRangeForContext(ctx) {
    const normalized = normalizeContextName(ctx);
    if (normalized === 'Fasting') {
      return {
        low: LOW_TARGET,
        high: FASTING_HIGH_TARGET,
        label: `${LOW_TARGET}–${FASTING_HIGH_TARGET}`,
        isFasting: true,
      };
    }
    return {
      low: LOW_TARGET,
      high: HIGH_TARGET,
      label: `${LOW_TARGET}–${HIGH_TARGET}`,
      isFasting: false,
    };
  }

  function getGlucoseStatus(val, ctx) {
    const range = getTargetRangeForContext(ctx);
    if (val < URGENT_LOW) {
      return { label: 'Urgent Low', glyph: '▼', cls: 'status-danger', color: '#dc2626', range };
    }
    if (val < range.low) {
      return { label: 'Low', glyph: '▽', cls: 'status-warn', color: '#d97706', range };
    }
    if (val <= range.high) {
      return { label: 'In Range', glyph: '●', cls: 'status-in-range', color: '#15803d', range };
    }
    if (range.isFasting) {
      if (val <= FASTING_IMPAIRED_HIGH) {
        return { label: 'Elevated', glyph: '△', cls: 'status-warn', color: '#d97706', range };
      }
      if (val <= VERY_HIGH) {
        return { label: 'High', glyph: '▲', cls: 'status-danger', color: '#dc2626', range };
      }
      return { label: 'Very High', glyph: '▲', cls: 'status-danger', color: '#dc2626', range };
    }
    if (val <= VERY_HIGH) {
      return { label: 'Elevated', glyph: '△', cls: 'status-warn', color: '#d97706', range };
    }
    return { label: 'Very High', glyph: '▲', cls: 'status-danger', color: '#dc2626', range };
  }

  // --- Render All ---
  function renderAll() {
    renderSummary();
    renderChart();
    renderFiberSection();
    renderRecentList();
  }

  function renderSummary() {
    const sortedDesc = [...state.entries].sort((a, b) => b.timestamp - a.timestamp);
    const latestWithGlucose = sortedDesc.find(
      (item) => typeof item.glucoseMgDl === 'number',
    );

    if (latestWithGlucose) {
      const st = getGlucoseStatus(latestWithGlucose.glucoseMgDl, latestWithGlucose.context);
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
    const glucoseEntries = windowEntries.filter(isVisibleGlucoseEntry);
    const { mode: targetMode, range: activeRange } = getActiveChartTargetMode();
    const isSingleRange = targetMode === 'fasting' || targetMode === 'daytime';

    if (el.kpiTirLabel) {
      el.kpiTirLabel.textContent = isSingleRange
        ? `In Range (${activeRange.label})`
        : 'In Range';
    }

    if (targetMode === 'none') {
      el.kpiAvgVal.textContent = '—';
      el.kpiAvgMeta.textContent = 'Glucose hidden';
      el.kpiTirVal.textContent = '—';
      el.kpiTirMeta.textContent = 'Enable Daytime or Fasting';
    } else if (glucoseEntries.length > 0) {
      const avg = Math.round(
        glucoseEntries.reduce((acc, e) => acc + e.glucoseMgDl, 0) / glucoseEntries.length,
      );
      const inRangeCount = glucoseEntries.filter((e) => {
        const range = getTargetRangeForContext(e.context);
        return e.glucoseMgDl >= range.low && e.glucoseMgDl <= range.high;
      }).length;
      const tirPct = Math.round((inRangeCount / glucoseEntries.length) * 100);

      el.kpiAvgVal.textContent = String(avg);
      el.kpiAvgMeta.textContent =
        targetMode === 'fasting' && state.chartContext === 'all'
          ? `${glucoseEntries.length} fasting`
          : targetMode === 'daytime' && state.chartContext === 'all'
            ? `${glucoseEntries.length} daytime`
            : `${glucoseEntries.length} readings`;
      el.kpiTirVal.textContent = String(tirPct);
      el.kpiTirMeta.textContent = isSingleRange
        ? `${inRangeCount}/${glucoseEntries.length} in ${activeRange.label}`
        : `${inRangeCount}/${glucoseEntries.length} in target`;
    } else {
      el.kpiAvgVal.textContent = '—';
      el.kpiAvgMeta.textContent = isSingleRange
        ? `Target ${activeRange.label}`
        : 'Context targets';
      el.kpiTirVal.textContent = '—';
      el.kpiTirMeta.textContent = isSingleRange
        ? `0 in ${activeRange.label}`
        : '0 readings in range';
    }

    const factorCount = windowEntries.reduce((acc, e) => {
      const f = e.factors || {};
      const stateCount = getEntryStates(e).length;
      return (
        acc +
        (f.food ? 1 : 0) +
        (f.bedtimeSnack ? 1 : 0) +
        (f.exercise ? 1 : 0) +
        (f.otcMeds ? 1 : 0) +
        (f.other ? 1 : 0) +
        stateCount
      );
    }, 0);
    el.kpiFactorsVal.textContent = String(factorCount);
    el.kpiFactorsMeta.textContent =
      state.chartRange === 'all' ? 'All entries' : `${state.chartRange}d window`;
  }

  function getEntryStates(entry) {
    const raw = Array.isArray(entry?.states) ? entry.states : [];
    const list = [];
    const seen = new Set();
    raw.forEach((tag) => {
      if (typeof tag !== 'string') return;
      const clean = tag.trim();
      if (!clean) return;
      const lower = clean.toLowerCase();
      if (!seen.has(lower)) {
        seen.add(lower);
        list.push(clean);
      }
    });
    if (normalizeContextName(entry?.context) === 'Stress' && !seen.has('stress')) {
      list.push('Stress');
    }
    return list;
  }

  // --- SVG Correlation Timeline Chart ---
  function renderChart() {
    const svg = el.correlationSvg;
    const entries = getFilteredChartEntries();
    const activeLanes = [
      { key: 'exercise', label: 'Exercise', color: '#0d9488' },
      { key: 'food', label: 'Food', color: '#d97706' },
      { key: 'bedtimeSnack', label: 'Bedtime Snack', color: '#db2777' },
      { key: 'otcMeds', label: 'OTC Meds', color: '#2563eb' },
      { key: 'states', label: 'States', color: '#7c3aed' },
      { key: 'other', label: 'Other', color: '#64748b' },
    ].filter((lane) => state.chartOverlays[lane.key]);

    const width = 760;
    const laneTopOffset = 14;
    const laneHeight = 14;
    const xAxisSpace = 22;
    const pad = {
      top: 20,
      right: 20,
      bottom: Math.max(40, laneTopOffset + activeLanes.length * laneHeight + xAxisSpace),
      left: 78,
    };
    const plotW = width - pad.left - pad.right;
    const plotH = 234;
    const height = pad.top + plotH + pad.bottom;

    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);

    if (entries.length === 0) {
      svg.innerHTML = `
        <rect x="${pad.left}" y="${pad.top}" width="${plotW}" height="${plotH}" rx="8" fill="#f8fafc" stroke="#cbd5e1" stroke-dasharray="4 4" />
        <text x="${width / 2}" y="${pad.top + plotH / 2}" text-anchor="middle" fill="#64748b" font-size="13">
          No entries match the active filters. Log a reading or tap Load Sample Week below.
        </text>
      `;
      renderInspector(null, null);
      return;
    }

    const { range: chartTarget } = getActiveChartTargetMode();
    const glucosePoints = entries.filter(isVisibleGlucoseEntry);
    const fastingPoints = glucosePoints.filter(isFastingEntry);
    const daytimePoints = glucosePoints.filter((e) => !isFastingEntry(e));
    const minVal = glucosePoints.reduce((m, e) => Math.min(m, e.glucoseMgDl), 55);
    const maxVal = glucosePoints.reduce(
      (m, e) => Math.max(m, e.glucoseMgDl),
      chartTarget.isFasting ? 150 : 210,
    );
    const yMin = Math.max(30, Math.floor((minVal - 10) / 10) * 10);
    const yMax = Math.max(chartTarget.isFasting ? 160 : 220, Math.ceil((maxVal + 15) / 20) * 20);

    const plottedTimestamps = [];
    entries.forEach((entry) => {
      plottedTimestamps.push(entry.timestamp);
      const f = entry.factors || {};
      const entryStates = getEntryStates(entry);
      activeLanes.forEach((lane) => {
        const hasMatch = lane.key === 'states' ? entryStates.length > 0 : Boolean(f[lane.key]);
        if (!hasMatch) return;
        const occ = getFactorOccurredAt(entry, lane.key);
        if (Number.isFinite(occ)) plottedTimestamps.push(occ);
      });
    });

    const xMin = Math.min(...plottedTimestamps);
    const xMax = Math.max(xMin + 3600000, ...plottedTimestamps);

    const toX = (ts) => pad.left + ((ts - xMin) / (xMax - xMin)) * plotW;
    const toY = (val) => pad.top + (1 - (val - yMin) / (yMax - yMin)) * plotH;

    const parts = [];

    // Target Range Shaded Band (70–99 for Fasting filter, 70–180 otherwise)
    const yHigh = toY(chartTarget.high);
    const yLow = toY(chartTarget.low);
    parts.push(
      `<rect x="${pad.left}" y="${yHigh}" width="${plotW}" height="${Math.max(0, yLow - yHigh)}" fill="#10b981" fill-opacity="0.09" />`,
    );

    // Horizontal Gridlines
    const baseTicks = chartTarget.isFasting
      ? [40, 70, 99, 140, 180, 220, 260, 300]
      : [40, 70, 100, 140, 180, 220, 260, 300];
    const yTicks = baseTicks.filter((t) => t >= yMin && t <= yMax);
    yTicks.forEach((tick) => {
      const y = toY(tick);
      const isThresh = tick === chartTarget.low || tick === chartTarget.high;
      parts.push(
        `<line x1="${pad.left}" y1="${y}" x2="${pad.left + plotW}" y2="${y}" stroke="${isThresh ? '#94a3b8' : '#e2e8f0'}" stroke-width="1" ${isThresh ? 'stroke-dasharray="4 4"' : ''} />`,
      );
      parts.push(
        `<text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" fill="#64748b" font-size="11" font-family="ui-monospace, monospace">${tick}</text>`,
      );
    });

    // Factor Track Lanes beneath main chart
    const laneTop = pad.top + plotH + laneTopOffset;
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

    // Correlation Drop-Lines & Factor Markers (plotted at each factor's occurredAt)
    const connectorBusY = pad.top + plotH + 4;
    const markerItems = [];
    entries.forEach((entry) => {
      const f = entry.factors || {};
      const entryStates = getEntryStates(entry);
      const rx = toX(entry.timestamp);
      const hasVisibleReading = isVisibleGlucoseEntry(entry);
      const topY = hasVisibleReading ? toY(entry.glucoseMgDl) : pad.top + plotH;

      const matchedLanes = activeLanes.filter((lane) => {
        if (lane.key === 'states') return entryStates.length > 0;
        return Boolean(f[lane.key]);
      });
      if (matchedLanes.length === 0) return;

      matchedLanes.forEach((lane) => {
        const laneIdx = activeLanes.indexOf(lane);
        const cy = laneTop + laneIdx * laneHeight;
        const occurredAt = getFactorOccurredAt(entry, lane.key) ?? entry.timestamp;
        const fx = toX(occurredAt);
        const isEntryInspected =
          state.inspectedId === entry.id &&
          (state.inspectedFactor === lane.key || state.inspectedFactor === null);
        const isMarkerInspected =
          state.inspectedId === entry.id && state.inspectedFactor === lane.key;

        const connStroke = isMarkerInspected
          ? lane.color
          : isEntryInspected
            ? '#64748b'
            : '#cbd5e1';
        const connWidth = isMarkerInspected ? '1.6' : isEntryInspected ? '1.3' : '1';

        if (!hasVisibleReading || Math.abs(fx - rx) < 0.75) {
          parts.push(
            `<line x1="${fx.toFixed(1)}" y1="${topY.toFixed(1)}" x2="${fx.toFixed(1)}" y2="${cy.toFixed(1)}" stroke="${connStroke}" stroke-width="${connWidth}" stroke-dasharray="2 3" />`,
          );
        } else {
          parts.push(
            `<path d="M ${rx.toFixed(1)} ${topY.toFixed(1)} V ${connectorBusY.toFixed(1)} H ${fx.toFixed(1)} V ${cy.toFixed(1)}" fill="none" stroke="${connStroke}" stroke-width="${connWidth}" stroke-dasharray="2 3" />`,
          );
        }

        markerItems.push({ entry, lane, fx, cy, isMarkerInspected });
      });
    });

    markerItems.forEach(({ entry, lane, fx, cy, isMarkerInspected }) => {
      let shape = '';
      if (lane.key === 'exercise') {
        shape = `<polygon points="${fx},${cy - 5} ${fx + 5},${cy} ${fx},${cy + 5} ${fx - 5},${cy}" fill="${lane.color}" />`;
      } else if (lane.key === 'food') {
        shape = `<polygon points="${fx},${cy - 5} ${fx + 5},${cy + 4} ${fx - 5},${cy + 4}" fill="${lane.color}" />`;
      } else if (lane.key === 'bedtimeSnack') {
        shape = `<polygon points="${fx - 5},${cy - 4} ${fx + 5},${cy - 4} ${fx},${cy + 5}" fill="${lane.color}" />`;
      } else if (lane.key === 'otcMeds') {
        shape = `<rect x="${fx - 4}" y="${cy - 4}" width="8" height="8" rx="1.5" fill="${lane.color}" />`;
      } else if (lane.key === 'states') {
        shape = `<rect x="${fx - 5}" y="${cy - 3}" width="10" height="6" rx="3" fill="${lane.color}" />`;
      } else {
        shape = `<circle cx="${fx}" cy="${cy}" r="4" fill="${lane.color}" />`;
      }

      const markerHalo = isMarkerInspected
        ? `<circle cx="${fx}" cy="${cy}" r="8" fill="none" stroke="#0f172a" stroke-width="1.5" />`
        : '';

      parts.push(`
        <g class="chart-hit-target" data-entry-id="${entry.id}" data-factor-key="${lane.key}" style="cursor:pointer;">
          ${markerHalo}
          ${shape}
          <circle cx="${fx}" cy="${cy}" r="14" fill="transparent" />
        </g>
      `);
    });

    // Daytime Blood Sugar Curve Line (solid dark slate)
    if (daytimePoints.length >= 2) {
      const pathD = daytimePoints
        .map(
          (p, i) =>
            `${i === 0 ? 'M' : 'L'} ${toX(p.timestamp).toFixed(1)} ${toY(p.glucoseMgDl).toFixed(1)}`,
        )
        .join(' ');
      parts.push(
        `<path d="${pathD}" fill="none" stroke="#0f172a" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />`,
      );
    }

    // Fasting Blood Sugar Curve Line (dashed sky-blue, independent of daytime spikes)
    if (fastingPoints.length >= 2) {
      const fastingPathD = fastingPoints
        .map(
          (p, i) =>
            `${i === 0 ? 'M' : 'L'} ${toX(p.timestamp).toFixed(1)} ${toY(p.glucoseMgDl).toFixed(1)}`,
        )
        .join(' ');
      parts.push(
        `<path d="${fastingPathD}" fill="none" stroke="#0284c7" stroke-width="2" stroke-dasharray="5 3" stroke-linejoin="round" stroke-linecap="round" />`,
      );
    }

    // Blood Sugar Point Markers (plotted at entry.timestamp / readingTimestamp)
    glucosePoints.forEach((entry) => {
      const x = toX(entry.timestamp);
      const y = toY(entry.glucoseMgDl);
      const st = getGlucoseStatus(entry.glucoseMgDl, entry.context);
      const isInspected = state.inspectedId === entry.id && !state.inspectedFactor;
      const isFasting = isFastingEntry(entry);
      const fastingHalo = isFasting
        ? `<circle cx="${x}" cy="${y}" r="${isInspected ? 9 : 6.6}" fill="none" stroke="#0284c7" stroke-width="1.5" />`
        : '';
      parts.push(`
        <g class="chart-hit-target" data-entry-id="${entry.id}" data-factor-key="" style="cursor:pointer;">
          ${fastingHalo}
          <circle cx="${x}" cy="${y}" r="${isInspected ? 6.5 : 4.2}" fill="${st.color}" stroke="#ffffff" stroke-width="1.75" />
          <circle cx="${x}" cy="${y}" r="16" fill="transparent" />
        </g>
      `);
    });

    // Inspected vertical crosshair
    const inspectedEntry = entries.find((e) => e.id === state.inspectedId) || null;
    const inspectedFactor =
      inspectedEntry && state.inspectedFactor && activeLanes.some((l) => l.key === state.inspectedFactor)
        ? state.inspectedFactor
        : null;
    if (inspectedEntry) {
      const crosshairTs = inspectedFactor
        ? getFactorOccurredAt(inspectedEntry, inspectedFactor) ?? inspectedEntry.timestamp
        : inspectedEntry.timestamp;
      const ix = toX(crosshairTs);
      parts.push(
        `<line x1="${ix}" y1="${pad.top}" x2="${ix}" y2="${pad.top + plotH}" stroke="#0f172a" stroke-width="1" stroke-dasharray="3 3" pointer-events="none" />`,
      );
    }

    svg.innerHTML = parts.join('');

    svg.querySelectorAll('.chart-hit-target').forEach((node) => {
      const inspectHandler = () => {
        const id = node.getAttribute('data-entry-id');
        const factorKey = node.getAttribute('data-factor-key') || null;
        if (!id || (state.inspectedId === id && state.inspectedFactor === factorKey)) return;
        state.inspectedId = id;
        state.inspectedFactor = factorKey;
        renderChart();
      };
      node.addEventListener('pointerenter', inspectHandler);
      node.addEventListener('click', inspectHandler);
    });

    renderInspector(inspectedEntry, inspectedFactor);
  }

  function formatSingleFactorDetail(entry, factorKey) {
    const f = entry.factors || {};
    if (factorKey === 'food' && f.food) {
      const fiberSuffix =
        typeof f.food.fiberG === 'number' && (f.food.fiberG > 0 || entry.isStandaloneFiber)
          ? ` · ${roundFiber(f.food.fiberG)} g fiber`
          : '';
      const isMealOnly = normalizeContextName(entry.context) === 'Meal' && typeof entry.glucoseMgDl !== 'number';
      return { label: isMealOnly ? 'Meal' : 'Food', detail: `${f.food.note}${fiberSuffix}` };
    }
    if (factorKey === 'bedtimeSnack' && f.bedtimeSnack) {
      const noteText =
        f.bedtimeSnack.note && f.bedtimeSnack.note !== 'Bedtime snack'
          ? f.bedtimeSnack.note
          : 'Snack eaten';
      const fiberSuffix =
        typeof f.bedtimeSnack.fiberG === 'number' && f.bedtimeSnack.fiberG > 0
          ? ` · ${roundFiber(f.bedtimeSnack.fiberG)} g fiber`
          : '';
      return { label: 'Bedtime Snack', detail: `${noteText}${fiberSuffix}` };
    }
    if (factorKey === 'exercise' && f.exercise) {
      const exType = normalizeExerciseType(f.exercise.type);
      const exInt = normalizeExerciseIntensity(f.exercise.intensity);
      const note = f.exercise.note ? ` — ${f.exercise.note}` : '';
      return {
        label: 'Exercise',
        detail: `${exType} · ${exInt} · ${f.exercise.durationMin} min${note}`,
      };
    }
    if (factorKey === 'otcMeds' && f.otcMeds) {
      return { label: 'OTC Meds', detail: f.otcMeds.note };
    }
    if (factorKey === 'states') {
      const entryStates = getEntryStates(entry);
      return {
        label: 'States / Symptoms',
        detail: entryStates.join(', '),
      };
    }
    if (factorKey === 'other' && f.other) {
      return { label: 'Other', detail: f.other.note };
    }
    return null;
  }

  function renderInspector(entry, factorKey) {
    if (!entry) {
      el.chartInspector.innerHTML = `
        <span class="inspector-placeholder">
          Tap or hover any reading point or factor marker on the timeline to inspect details.
        </span>
      `;
      return;
    }

    if (factorKey) {
      const factorInfo = formatSingleFactorDetail(entry, factorKey);
      if (factorInfo) {
        const eventTs = getFactorOccurredAt(entry, factorKey) ?? entry.timestamp;
        const eventTimeStr = formatEventDateTime(eventTs);
        const readingTimeStr = formatShortTime(entry.timestamp);
        const linkedReadingHtml =
          typeof entry.glucoseMgDl === 'number'
            ? (() => {
                const st = getGlucoseStatus(entry.glucoseMgDl, entry.context);
                return `<span class="meta-sep">·</span><span>Reading: <strong class="tabular">${entry.glucoseMgDl} mg/dL</strong> <span class="${st.cls}">${st.glyph} ${st.label}</span> at ${readingTimeStr}</span>`;
              })()
            : entry.isStandaloneFiber
              ? `<span class="meta-sep">·</span><span>Fiber Counter</span>`
              : Math.abs(eventTs - entry.timestamp) >= 60000
                ? `<span class="meta-sep">·</span><span>Logged at ${readingTimeStr}</span>`
                : '';
        const entryStates = factorKey !== 'states' ? getEntryStates(entry) : [];
        const statesHtml =
          entryStates.length > 0
            ? `<span class="meta-sep">·</span><span>States: ${escapeHtml(entryStates.join(', '))}</span>`
            : '';

        el.chartInspector.innerHTML = `
          <div class="inspector-details">
            <strong>${escapeHtml(factorInfo.label)}</strong>
            <span class="meta-sep">·</span>
            <span>${escapeHtml(factorInfo.detail)}</span>
            ${linkedReadingHtml}
            ${statesHtml}
          </div>
          <span class="tabular">Event: ${eventTimeStr}</span>
        `;
        return;
      }
    }

    const timeStr = formatEventDateTime(entry.timestamp);

    const isStandaloneMealEntry =
      normalizeContextName(entry.context) === 'Meal' && typeof entry.glucoseMgDl !== 'number';
    const glucoseHtml =
      typeof entry.glucoseMgDl === 'number'
        ? (() => {
            const st = getGlucoseStatus(entry.glucoseMgDl, entry.context);
            return `<strong class="tabular">${entry.glucoseMgDl} mg/dL</strong> <span class="${st.cls}">${st.glyph} ${st.label}</span> <span class="log-range-hint tabular">(${st.range.label})</span>`;
          })()
        : isStandaloneMealEntry
          ? `<strong>Meal</strong>`
          : `<strong>Factor Log</strong>`;

    const contextLabel = isStandaloneMealEntry ? (entry.contextDetails?.summary || '') : formatContextDisplay(entry);
    const contextHtml = contextLabel
      ? `<span class="meta-sep">·</span><span>${escapeHtml(contextLabel)}</span>`
      : '';

    const factorSummaries = formatFactorParts(entry.factors, entry.timestamp, entry).join(' · ');
    const factorHtml = factorSummaries
      ? `<span class="meta-sep">·</span><span>${escapeHtml(factorSummaries)}</span>`
      : '';

    const entryStates = getEntryStates(entry);
    const statesHtml =
      entryStates.length > 0
        ? `<span class="meta-sep">·</span><span>States: ${escapeHtml(entryStates.join(', '))}</span>`
        : '';

    el.chartInspector.innerHTML = `
      <div class="inspector-details">
        ${glucoseHtml}
        ${contextHtml}
        ${factorHtml}
        ${statesHtml}
      </div>
      <span class="tabular">${timeStr}</span>
    `;
  }

  function formatContextDisplay(entry) {
    if (!entry.context) return '';
    const ctx = normalizeContextName(entry.context);
    const summary = entry.contextDetails?.summary;
    if (ctx === 'Stress') return summary || '';
    return summary ? `${ctx} (${summary})` : ctx;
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
      const statesStr = getEntryStates(entry).join(' ').toLowerCase();
      const dateStr = new Date(entry.timestamp).toLocaleString().toLowerCase();
      return gStr.includes(q) || ctx.includes(q) || factorsStr.includes(q) || statesStr.includes(q) || dateStr.includes(q);
    });

    el.recentCountLabel.textContent = `${filtered.length} of ${state.entries.length} stored entries`;

    if (filtered.length === 0) {
      el.recentLogList.innerHTML = `
        <div class="log-empty">
          ${state.entries.length === 0
            ? 'No entries recorded yet. Use Quick Log above or Load Sample Week below.'
            : 'No entries match your search filter.'}
        </div>
      `;
      return;
    }

    el.recentLogList.innerHTML = filtered
      .map((entry) => {
        const isStandaloneMealEntry =
          normalizeContextName(entry.context) === 'Meal' && typeof entry.glucoseMgDl !== 'number';
        const displayTs = isStandaloneMealEntry
          ? (getFactorOccurredAt(entry, 'food') ?? entry.timestamp)
          : entry.timestamp;
        const timeStr = new Date(displayTs).toLocaleString(undefined, {
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        });

        const topValueHtml =
          typeof entry.glucoseMgDl === 'number'
            ? (() => {
                const st = getGlucoseStatus(entry.glucoseMgDl, entry.context);
                return `
                  <span class="log-glucose">${entry.glucoseMgDl} mg/dL</span>
                  <span class="${st.cls}">${st.glyph} ${st.label}</span>
                  <span class="log-range-hint tabular">(${st.range.label})</span>
                `;
              })()
            : isStandaloneMealEntry
              ? `<span class="log-factor-only log-meal-label">Meal</span>`
              : `<span class="log-factor-only">Factor Only</span>`;

        const contextLabel = isStandaloneMealEntry
          ? (entry.contextDetails?.summary || '')
          : formatContextDisplay(entry);
        const contextPart = contextLabel
          ? `<span class="meta-sep">·</span><span class="log-meta-text">${escapeHtml(contextLabel)}</span>`
          : '';

        const factorParts = formatFactorParts(entry.factors, entry.timestamp, entry);
        const entryStates = getEntryStates(entry);
        if (entryStates.length > 0) {
          factorParts.push(`States: ${entryStates.join(', ')}`);
        }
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

  function formatFactorParts(factors, entryTimestamp, entryObj) {
    if (!factors) return [];
    const list = [];
    const getOccurredTimeSuffix = (key) => {
      const occ = entryObj ? getFactorOccurredAt(entryObj, key) : factors[key]?.occurredAt;
      if (
        Number.isFinite(occ) &&
        Number.isFinite(entryTimestamp) &&
        Math.abs(occ - entryTimestamp) >= 60000
      ) {
        return ` (${formatShortTime(occ)})`;
      }
      return '';
    };
    if (factors.food) {
      const fiberNote =
        typeof factors.food.fiberG === 'number' && factors.food.fiberG > 0
          ? ` (${roundFiber(factors.food.fiberG)}g fiber)`
          : '';
      list.push(`Food${getOccurredTimeSuffix('food')}: ${factors.food.note}${fiberNote}`);
    }
    if (factors.bedtimeSnack) {
      const occ = entryObj
        ? getFactorOccurredAt(entryObj, 'bedtimeSnack')
        : factors.bedtimeSnack.occurredAt ?? factors.bedtimeSnack.timestamp;
      const timeLabel = factors.bedtimeSnack.time
        ? formatTimeDisplay(factors.bedtimeSnack.time)
        : Number.isFinite(occ)
          ? formatShortTime(occ)
          : '';
      const noteText =
        factors.bedtimeSnack.note && factors.bedtimeSnack.note !== 'Bedtime snack'
          ? factors.bedtimeSnack.note
          : '';
      const fiberNote =
        typeof factors.bedtimeSnack.fiberG === 'number' && factors.bedtimeSnack.fiberG > 0
          ? ` (${roundFiber(factors.bedtimeSnack.fiberG)}g fiber)`
          : '';
      const detail = [timeLabel, noteText].filter(Boolean).join(' — ');
      list.push(detail ? `Bedtime Snack: ${detail}${fiberNote}` : `Bedtime Snack${fiberNote}`);
    }
    if (factors.exercise) {
      const exType = normalizeExerciseType(factors.exercise.type);
      const exInt = normalizeExerciseIntensity(factors.exercise.intensity);
      const note = factors.exercise.note ? ` — ${factors.exercise.note}` : '';
      list.push(
        `Exercise${getOccurredTimeSuffix('exercise')}: ${exType} · ${exInt} · ${factors.exercise.durationMin} min${note}`,
      );
    }
    if (factors.otcMeds) {
      list.push(`OTC Meds${getOccurredTimeSuffix('otcMeds')}: ${factors.otcMeds.note}`);
    }
    if (factors.other) {
      list.push(`Other: ${factors.other.note}`);
    }
    return list;
  }

  // --- Dedicated Fiber Counter ---
  function setFiberTimestampToNow() {
    if (el.fiberTimestampInput) {
      el.fiberTimestampInput.value = toLocalDateTimeInput(new Date());
    }
  }

  function showFiberFormError(msg) {
    if (!el.fiberFormError) return;
    if (!msg) {
      el.fiberFormError.hidden = true;
      el.fiberFormError.textContent = '';
    } else {
      el.fiberFormError.hidden = false;
      el.fiberFormError.textContent = msg;
    }
  }

  function resetFiberForm() {
    if (!el.fiberForm) return;
    el.fiberEditingId.value = '';
    if (el.fiberQtyInput) el.fiberQtyInput.value = '1';
    if (el.fiberUnitSelect) el.fiberUnitSelect.value = 'serving';
    el.fiberFoodInput.value = '';
    el.fiberGramsInput.value = '';
    if (el.fiberAutocomplete) el.fiberAutocomplete.hidden = true;
    state.fiberPageManualOverride = false;
    state.fiberQtyManualOverride = false;
    state.fiberUnitManualOverride = false;
    state.fiberUnitFromAutocomplete = '';
    setFiberTimestampToNow();
    el.fiberSaveBtn.textContent = 'Log Fiber';
    el.fiberCancelEditBtn.hidden = true;
    showFiberFormError('');
  }

  function handleFiberFormSubmit(e) {
    e.preventDefault();
    showFiberFormError('');

    const rawFoodInput = el.fiberFoodInput.value.replace(/\s+/g, ' ').trim();
    if (!rawFoodInput) {
      showFiberFormError('Enter a food or meal name.');
      return;
    }

    const rawQtyStr = el.fiberQtyInput ? el.fiberQtyInput.value.trim() : '1';
    const parsedInputQty = rawQtyStr === '' ? NaN : Number(rawQtyStr);
    const parsedFood = parseLeadingFoodInput(rawFoodInput);

    let quantity = parsedInputQty;
    let unit = getFiberPageUnit();
    let itemName = rawFoodInput;
    if (parsedFood.hasLeadingQty) {
      if (
        !state.fiberQtyManualOverride ||
        (Number.isFinite(parsedInputQty) && parsedInputQty === parsedFood.quantity)
      ) {
        quantity = parsedFood.quantity;
      }
      itemName = parsedFood.itemName;
      if (
        parsedFood.hasLeadingUnit &&
        parsedFood.unit &&
        (!state.fiberUnitManualOverride || unit === parsedFood.unit)
      ) {
        unit = parsedFood.unit;
      }
    }

    if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 1000) {
      showFiberFormError('Enter a valid quantity greater than 0.');
      return;
    }
    quantity = Math.round(quantity * 1000) / 1000;
    unit = normalizeFiberUnit(unit);
    itemName = itemName.replace(/\s+/g, ' ').trim();
    if (!itemName) {
      showFiberFormError('Enter a food or meal name.');
      return;
    }

    const rawGrams = el.fiberGramsInput.value.trim();
    const parsedGrams = rawGrams === '' ? NaN : Number(rawGrams);
    if (!Number.isFinite(parsedGrams) || parsedGrams < 0 || parsedGrams > 200) {
      showFiberFormError('Enter a valid fiber amount between 0 and 200 g.');
      return;
    }
    const fiberG = roundFiber(parsedGrams);

    const ts = new Date(el.fiberTimestampInput.value).getTime();
    if (!Number.isFinite(ts)) {
      showFiberFormError('Please select a valid date and time.');
      return;
    }

    const foodName = formatFiberDisplayName(quantity, unit, itemName);

    const editingId = el.fiberEditingId.value.trim();
    if (editingId) {
      state.fiberEntries = state.fiberEntries.map((item) =>
        item.id === editingId
          ? { ...item, timestamp: ts, quantity, unit, itemName, foodName, fiberG }
          : item,
      );
      showToast('Fiber entry updated.', false);
    } else {
      state.fiberEntries.unshift({
        id: `fib-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: ts,
        quantity,
        unit,
        itemName,
        foodName,
        fiberG,
      });
      showToast('Fiber logged.', false);
    }

    learnPersonalFoodFiber(itemName, fiberG, quantity, unit);
    recordMealHistory(itemName);
    saveFiberEntries();
    resetFiberForm();
    renderAll();
    syncAutoContextTiming();
  }

  function startEditFiberEntry(id) {
    const rawItem = state.fiberEntries.find((f) => f.id === id);
    if (!rawItem || !el.fiberForm) return;
    const item = normalizeFiberEntry(rawItem);
    el.fiberEditingId.value = item.id;
    if (el.fiberQtyInput) el.fiberQtyInput.value = String(item.quantity);
    if (el.fiberUnitSelect) el.fiberUnitSelect.value = item.unit || 'serving';
    el.fiberFoodInput.value = item.itemName;
    el.fiberGramsInput.value = String(item.fiberG);
    el.fiberTimestampInput.value = toLocalDateTimeInput(new Date(item.timestamp));
    state.fiberQtyManualOverride = true;
    state.fiberUnitManualOverride = true;
    state.fiberUnitFromAutocomplete = '';

    const est = globalThis.GLYCO_FIBER_DICT?.estimateFiberFromText?.(
      item.itemName,
      state.personalFiberDict,
      item.unit,
    );
    const estUnitRate = est?.fiberPerUnit ?? est?.fiberG;
    const matchesComputed =
      estUnitRate !== null &&
      estUnitRate !== undefined &&
      Math.abs(roundFiber(item.quantity * estUnitRate) - item.fiberG) <= 0.05;
    state.fiberPageManualOverride = !matchesComputed;

    el.fiberSaveBtn.textContent = 'Update Fiber';
    el.fiberCancelEditBtn.hidden = false;
    showFiberFormError('');
    document.getElementById('fiber-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    el.fiberFoodInput.focus();
  }

  function handleFiberListAction(e) {
    const editBtn = e.target.closest('[data-fiber-action="edit"]');
    if (editBtn) {
      const sourceType = editBtn.dataset.sourceType;
      const entryId = editBtn.dataset.id;
      if (sourceType === 'standalone') {
        startEditFiberEntry(entryId);
      } else if (entryId) {
        startEditEntry(entryId);
      }
      return;
    }

    const delBtn = e.target.closest('[data-fiber-action="delete"]');
    if (!delBtn) return;
    const sourceType = delBtn.dataset.sourceType;
    const entryId = delBtn.dataset.id;
    if (!entryId) return;

    state.undoSnapshot = {
      entries: JSON.parse(JSON.stringify(state.entries)),
      fiberEntries: JSON.parse(JSON.stringify(state.fiberEntries)),
    };

    if (sourceType === 'standalone') {
      state.fiberEntries = state.fiberEntries.filter((f) => f.id !== entryId);
      if (el.fiberEditingId.value === entryId) resetFiberForm();
      if (state.inspectedId === entryId) {
        state.inspectedId = null;
        state.inspectedFactor = null;
      }
      saveFiberEntries();
      renderAll();
      syncAutoContextTiming();
      showToast('Fiber entry deleted.', true);
    } else if (sourceType === 'glucose-food' || sourceType === 'glucose-snack') {
      const factorKey = sourceType === 'glucose-snack' ? 'bedtimeSnack' : 'food';
      state.entries = state.entries.map((entry) => {
        if (entry.id !== entryId || !entry.factors?.[factorKey]) return entry;
        const nextFactor = { ...entry.factors[factorKey] };
        delete nextFactor.fiberG;
        return {
          ...entry,
          factors: {
            ...entry.factors,
            [factorKey]: nextFactor,
          },
        };
      });
      saveEntries();
      renderAll();
      showToast('Removed fiber from meal entry.', true);
    }
  }

  function getLocalDayKey(ts) {
    const d = new Date(ts);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function getUnifiedFiberItems() {
    const items = [];

    state.fiberEntries.forEach((rawF) => {
      const f = normalizeFiberEntry(rawF);
      items.push({
        id: f.id,
        sourceType: 'standalone',
        timestamp: f.timestamp,
        quantity: f.quantity,
        unit: f.unit,
        itemName: f.itemName,
        foodName: f.foodName,
        fiberG: roundFiber(f.fiberG),
        sourceLabel: '',
      });
    });

    state.entries.forEach((entry) => {
      const f = entry.factors || {};
      if (f.food && typeof f.food.fiberG === 'number' && Number.isFinite(f.food.fiberG) && f.food.fiberG > 0) {
        items.push({
          id: entry.id,
          sourceType: 'glucose-food',
          timestamp: getFactorOccurredAt(entry, 'food') ?? entry.timestamp,
          foodName: f.food.note || 'Meal logged',
          fiberG: roundFiber(f.food.fiberG),
          sourceLabel: 'Meal log',
        });
      }
      if (f.bedtimeSnack && typeof f.bedtimeSnack.fiberG === 'number' && Number.isFinite(f.bedtimeSnack.fiberG) && f.bedtimeSnack.fiberG > 0) {
        items.push({
          id: entry.id,
          sourceType: 'glucose-snack',
          timestamp: getFactorOccurredAt(entry, 'bedtimeSnack') ?? entry.timestamp,
          foodName: f.bedtimeSnack.note || 'Bedtime snack',
          fiberG: roundFiber(f.bedtimeSnack.fiberG),
          sourceLabel: 'Bedtime snack',
        });
      }
    });

    return items.sort((a, b) => b.timestamp - a.timestamp);
  }

  function renderFiberSection() {
    if (!el.fiberTodayList || !el.fiberWeekSummary) return;

    const allItems = getUnifiedFiberItems();
    const todayKey = getLocalDayKey(Date.now());
    const todayItems = allItems.filter((item) => getLocalDayKey(item.timestamp) === todayKey);
    const todayTotal = roundFiber(todayItems.reduce((sum, item) => sum + item.fiberG, 0));
    const goal = state.fiberGoalG || DEFAULT_FIBER_GOAL_G;
    const pct = goal > 0 ? Math.min(100, Math.round((todayTotal / goal) * 100)) : 0;
    const rawPct = goal > 0 ? Math.round((todayTotal / goal) * 100) : 0;
    const diff = roundFiber(goal - todayTotal);

    el.fiberTodayTotal.textContent = `${todayTotal} g`;
    el.fiberTodayGoalMeta.textContent = `of ${goal} g goal (${rawPct}%)`;
    el.fiberTodayRemaining.textContent =
      diff > 0 ? `${diff} g left` : diff === 0 ? 'Goal reached' : `+${roundFiber(-diff)} g over goal`;
    el.fiberProgressFill.style.width = `${pct}%`;
    el.fiberProgressFill.classList.toggle('is-goal-met', todayTotal >= goal);
    el.fiberTodayCount.textContent = `${todayItems.length} ${todayItems.length === 1 ? 'item' : 'items'}`;

    if (todayItems.length === 0) {
      el.fiberTodayList.innerHTML = `
        <div class="log-empty">
          No fiber items logged today yet. Add a food above or save a meal with fiber in Quick Log.
        </div>
      `;
    } else {
      el.fiberTodayList.innerHTML = todayItems
        .map((item) => {
          const timeStr = formatShortTime(item.timestamp);
          const metaParts = [timeStr, item.sourceLabel].filter(Boolean).join(' · ');
          return `
            <div class="fiber-item">
              <div class="fiber-item-main">
                <span class="fiber-item-name">${escapeHtml(item.foodName)}</span>
                <span class="fiber-item-meta tabular">${escapeHtml(metaParts)}</span>
              </div>
              <div class="fiber-item-right">
                <span class="fiber-item-grams tabular">${item.fiberG} g</span>
                <div class="fiber-item-actions">
                  <button type="button" class="btn btn-secondary btn-sm" data-fiber-action="edit" data-source-type="${item.sourceType}" data-id="${escapeHtml(item.id)}">
                    Edit
                  </button>
                  <button type="button" class="btn btn-danger-outline btn-sm" data-fiber-action="delete" data-source-type="${item.sourceType}" data-id="${escapeHtml(item.id)}">
                    Delete
                  </button>
                </div>
              </div>
            </div>
          `;
        })
        .join('');
    }

    // 7-Day Daily Totals
    const totalsByDay = new Map();
    allItems.forEach((item) => {
      const k = getLocalDayKey(item.timestamp);
      totalsByDay.set(k, roundFiber((totalsByDay.get(k) || 0) + item.fiberG));
    });

    const weekRows = [];
    for (let i = 0; i < 7; i += 1) {
      const d = new Date();
      d.setHours(12, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const dayKey = getLocalDayKey(d.getTime());
      const total = totalsByDay.get(dayKey) || 0;
      const barPct = goal > 0 ? Math.min(100, Math.round((total / goal) * 100)) : 0;
      const dayLabel =
        i === 0
          ? 'Today'
          : i === 1
            ? 'Yesterday'
            : d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
      weekRows.push(`
        <div class="fiber-week-row">
          <span class="fiber-week-day${i === 0 ? ' is-today' : ''}">${escapeHtml(dayLabel)}</span>
          <div class="fiber-week-track" aria-hidden="true">
            <div class="fiber-week-fill${total >= goal ? ' is-goal-met' : ''}" style="width: ${barPct}%;"></div>
          </div>
          <span class="fiber-week-val tabular">${total} g</span>
        </div>
      `);
    }
    el.fiberWeekSummary.innerHTML = weekRows.join('');
  }

  // --- Data Portability & Sample Data ---
  function handleLoadSampleWeek() {
    state.undoSnapshot = [...state.entries];
    state.entries = buildSampleWeekEntries();
    state.inspectedId = null;
    state.inspectedFactor = null;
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
      { d: 6, h: 8, m: 0, g: null, ctx: 'Before Meal', factors: {} },
      { d: 6, h: 9, m: 45, g: 146, ctx: 'After Meal', offsetMin: 105, factors: { food: { note: 'Steel-cut oats & blueberries', fiberG: 6.5 } } },
      { d: 6, h: 17, m: 10, g: 118, ctx: 'Before Exercise', factors: {} },
      { d: 6, h: 18, m: 5, g: 96, ctx: 'After Exercise', offsetMin: 20, factors: { exercise: { type: 'Cardio', intensity: 'Moderate', durationMin: 35, note: 'Neighborhood walk' } } },
      { d: 6, h: 22, m: 15, g: 108, ctx: 'Before Bed', factors: {} },

      { d: 5, h: 7, m: 10, g: 98, ctx: 'Fasting', factors: {} },
      { d: 5, h: 12, m: 30, g: 105, ctx: 'Before Meal', factors: {} },
      { d: 5, h: 14, m: 15, g: 172, ctx: 'After Meal', offsetMin: 105, factors: { food: { note: 'Turkey sourdough sandwich & apple', fiberG: 7.0 } } },
      { d: 5, h: 16, m: 0, g: 164, ctx: '', factors: {}, states: ['Stress'] },
      { d: 5, h: 22, m: 30, g: 114, ctx: 'Before Bed', factors: {} },

      { d: 4, h: 7, m: 20, g: 91, ctx: 'Fasting', factors: {} },
      { d: 4, h: 11, m: 15, g: null, ctx: 'Medication', offsetMin: 0, factors: { otcMeds: { note: 'Ibuprofen 200mg' } }, states: ['Headache'] },
      { d: 4, h: 13, m: 0, g: 119, ctx: 'Medication', offsetMin: 105, factors: { otcMeds: { note: 'Ibuprofen 200mg' } } },
      { d: 4, h: 15, m: 0, g: 151, ctx: 'After Meal', offsetMin: 120, factors: { food: { note: 'Salmon quinoa bowl', fiberG: 7.5 } } },
      { d: 4, h: 18, m: 30, g: 128, ctx: 'Before Exercise', factors: {} },
      { d: 4, h: 19, m: 30, g: 88, ctx: 'After Exercise', offsetMin: 15, factors: { exercise: { type: 'Cardio', intensity: 'High', durationMin: 45, note: 'Indoor cycling intervals' } } },

      { d: 3, h: 7, m: 0, g: 89, ctx: 'Fasting', factors: {} },
      { d: 3, h: 8, m: 30, g: 102, ctx: 'Before Meal', factors: {} },
      { d: 3, h: 10, m: 15, g: 129, ctx: 'After Meal', offsetMin: 105, factors: { food: { note: 'Two eggs, avocado toast', fiberG: 6.5 } } },
      { d: 3, h: 19, m: 0, g: 116, ctx: 'Before Meal', factors: {} },
      { d: 3, h: 20, m: 50, g: 192, ctx: 'After Meal', offsetMin: 110, factors: { food: { note: 'Pasta primavera', fiberG: 5.5 } } },
      { d: 3, h: 22, m: 45, g: 138, ctx: 'Before Bed', factors: {} },

      { d: 2, h: 7, m: 25, g: 101, ctx: 'Fasting', factors: {}, states: ['Poor Sleep'] },
      { d: 2, h: 12, m: 20, g: 107, ctx: 'Before Meal', factors: {} },
      { d: 2, h: 14, m: 0, g: 124, ctx: 'After Meal', offsetMin: 100, factors: { food: { note: 'Chicken Caesar salad', fiberG: 3.0 } } },
      { d: 2, h: 17, m: 30, g: null, ctx: 'After Exercise', offsetMin: 15, factors: { exercise: { type: 'Strength', intensity: 'Low', durationMin: 25, note: 'Mobility & core' } } },
      { d: 2, h: 21, m: 45, g: 112, ctx: 'Bedtime Snack', snackTime: '21:30', snackNote: 'Apple & almond butter', snackFiberG: 6.0 },

      { d: 1, h: 7, m: 10, g: 93, ctx: 'Fasting', factors: {} },
      { d: 1, h: 13, m: 10, g: 112, ctx: 'Before Meal', factors: {} },
      { d: 1, h: 15, m: 0, g: 162, ctx: 'After Meal', offsetMin: 110, factors: { food: { note: 'Burrito bowl with black beans', fiberG: 12.0 } } },
      { d: 1, h: 18, m: 0, g: 131, ctx: 'Before Exercise', factors: {} },
      { d: 1, h: 19, m: 0, g: 99, ctx: 'After Exercise', offsetMin: 20, factors: { exercise: { type: 'Strength', intensity: 'Moderate', durationMin: 40, note: 'Upper body weights' } } },

      { d: 0, h: 7, m: 15, g: 95, ctx: 'Fasting', factors: {} },
      { d: 0, h: 10, m: 0, g: 138, ctx: 'After Meal', offsetMin: 120, factors: { food: { note: 'Greek yogurt, walnuts, chia', fiberG: 6.0 } } },
      { d: 0, h: 12, m: 45, g: 109, ctx: 'Medication', offsetMin: 60, factors: { otcMeds: { note: 'Daily allergy tablet (loratadine)' } } },
    ];

    templates.forEach((t, idx) => {
      const ts = makeTs(t.d, t.h, t.m);
      if (ts <= now) {
        const schema = getContextSchema(t.ctx);
        let factors = {};
        let contextDetails = null;

        if (t.snackTime) {
          const snackTs = resolveBedtimeSnackTimestamp(ts, t.snackTime);
          factors = {
            bedtimeSnack: {
              time: t.snackTime,
              timestamp: snackTs,
              occurredAt: snackTs,
              note: t.snackNote || 'Bedtime snack',
              ...(typeof t.snackFiberG === 'number' ? { fiberG: t.snackFiberG } : {}),
            },
          };
        } else {
          const offsetMin = typeof t.offsetMin === 'number' ? t.offsetMin : 0;
          const factorOccurredAt = ts - offsetMin * 60000;
          if (t.factors?.food) {
            factors.food = { ...t.factors.food, occurredAt: factorOccurredAt };
          }
          if (t.factors?.exercise) {
            factors.exercise = { ...t.factors.exercise, occurredAt: factorOccurredAt };
          }
          if (t.factors?.otcMeds) {
            factors.otcMeds = { ...t.factors.otcMeds, occurredAt: factorOccurredAt };
          }
          if (t.factors?.other) {
            factors.other = { ...t.factors.other, occurredAt: ts };
          }
          if (schema && schema.timingUnit === 'min' && typeof t.offsetMin === 'number') {
            contextDetails = {
              timingValue: t.offsetMin,
              timingUnit: 'min',
              summary: schema.formatTiming(t.offsetMin),
            };
          }
        }

        entries.push({
          id: `sample-${idx}-${ts}`,
          timestamp: ts,
          glucoseMgDl: t.g,
          context: t.ctx,
          contextDetails,
          factors,
          states: Array.isArray(t.states) ? [...t.states] : [],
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
      fiberEntries: state.fiberEntries,
      fiberDailyGoalG: state.fiberGoalG,
      personalFiberDict: state.personalFiberDict,
    };
    downloadFile(
      JSON.stringify(payload, null, 2),
      `glycotrace-backup-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json',
    );
    showDataStatus(
      `Exported ${state.entries.length} glucose entries and ${state.fiberEntries.length} standalone fiber entries as JSON.`,
    );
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
        state.undoSnapshot = {
          entries: [...state.entries],
          fiberEntries: [...state.fiberEntries],
        };

        // Merge glucose/factor entries by id without duplicates
        const map = new Map(state.entries.map((item) => [item.id, item]));
        valid.forEach((item) => map.set(item.id, item));
        state.entries = Array.from(map.values()).sort((a, b) => b.timestamp - a.timestamp);

        // Merge standalone fiber entries if included
        let importedFiberCount = 0;
        if (!Array.isArray(parsed) && Array.isArray(parsed?.fiberEntries)) {
          const validFiber = parsed.fiberEntries.filter(isValidFiberEntry).map(normalizeFiberEntry);
          const fiberMap = new Map(state.fiberEntries.map((item) => [item.id, item]));
          validFiber.forEach((item) => fiberMap.set(item.id, item));
          state.fiberEntries = Array.from(fiberMap.values()).sort((a, b) => b.timestamp - a.timestamp);
          importedFiberCount = validFiber.length;
          saveFiberEntries();
        }

        // Restore daily fiber goal if included
        if (!Array.isArray(parsed) && typeof parsed?.fiberDailyGoalG === 'number') {
          const g = Number(parsed.fiberDailyGoalG);
          if (Number.isFinite(g) && g >= 5 && g <= 150) {
            state.fiberGoalG = roundFiber(g);
            if (el.fiberGoalInput) el.fiberGoalInput.value = String(state.fiberGoalG);
            saveFiberGoal();
          }
        }

        // Merge personal food-to-fiber dictionary if included
        if (!Array.isArray(parsed) && parsed?.personalFiberDict && typeof parsed.personalFiberDict === 'object') {
          Object.keys(parsed.personalFiberDict).forEach((k) => {
            const item = parsed.personalFiberDict[k];
            const keyParts = k.split('::');
            const fallbackName = keyParts[0] || k;
            const fallbackUnit = keyParts[1] || 'serving';
            const name = String(item?.name || fallbackName).replace(/\s+/g, ' ').trim();
            const unit = normalizeFiberUnit(item?.unit || fallbackUnit);
            const rawPerUnit = Number(item?.fiberPerUnit ?? item?.fiberG);
            const compoundKey = makePersonalDictKey(name, unit);
            if (compoundKey && Number.isFinite(rawPerUnit) && rawPerUnit >= 0 && rawPerUnit <= 200) {
              const incomingTs = Number(item?.updatedAt) || Date.now();
              const existing = state.personalFiberDict[compoundKey];
              if (!existing || incomingTs >= (existing.updatedAt || 0)) {
                const fiberPerUnit = roundUnitRate(rawPerUnit);
                state.personalFiberDict[compoundKey] = {
                  name,
                  unit,
                  fiberPerUnit,
                  fiberG: roundFiber(fiberPerUnit),
                  updatedAt: incomingTs,
                };
              }
            }
          });
          savePersonalFiberDict();
        }

        syncHistoriesFromEntries();
        saveEntries();
        renderAll();
        syncAutoContextTiming();
        if (state.activeFactors.exercise) renderRecentExerciseChips();
        const extraFiberNote = importedFiberCount > 0 ? ` and ${importedFiberCount} fiber entries` : '';
        showDataStatus(`Imported ${valid.length} entries${extraFiberNote} from ${file.name}.`);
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
      'Food Fiber (g)',
      'Food Occurred At (ISO)',
      'Bedtime Snack Time',
      'Bedtime Snack Note',
      'Bedtime Snack Fiber (g)',
      'Bedtime Snack Occurred At (ISO)',
      'Exercise Type',
      'Exercise Intensity',
      'Exercise Duration (min)',
      'Exercise Note',
      'Exercise Occurred At (ISO)',
      'OTC Meds',
      'OTC Meds Occurred At (ISO)',
      'States / Symptoms',
      'Other Factor',
    ];

    const sorted = [...state.entries].sort((a, b) => b.timestamp - a.timestamp);
    const isoOrBlank = (ts) => (Number.isFinite(ts) ? new Date(ts).toISOString() : '');
    const rows = sorted.map((entry) => {
      const f = entry.factors || {};
      const status =
        typeof entry.glucoseMgDl === 'number'
          ? getGlucoseStatus(entry.glucoseMgDl, entry.context).label
          : normalizeContextName(entry.context) === 'Meal'
            ? 'Meal'
            : 'Factor Only';
      const statesStr = getEntryStates(entry).join(', ');
      const cells = [
        new Date(entry.timestamp).toISOString(),
        typeof entry.glucoseMgDl === 'number' ? entry.glucoseMgDl : '',
        status,
        entry.context || '',
        entry.contextDetails?.summary || '',
        f.food?.note || '',
        typeof f.food?.fiberG === 'number' ? f.food.fiberG : '',
        f.food ? isoOrBlank(getFactorOccurredAt(entry, 'food')) : '',
        f.bedtimeSnack?.time || '',
        f.bedtimeSnack?.note || '',
        typeof f.bedtimeSnack?.fiberG === 'number' ? f.bedtimeSnack.fiberG : '',
        f.bedtimeSnack ? isoOrBlank(getFactorOccurredAt(entry, 'bedtimeSnack')) : '',
        f.exercise ? normalizeExerciseType(f.exercise.type) : '',
        f.exercise ? normalizeExerciseIntensity(f.exercise.intensity) : '',
        f.exercise?.durationMin ?? '',
        f.exercise?.note || '',
        f.exercise ? isoOrBlank(getFactorOccurredAt(entry, 'exercise')) : '',
        f.otcMeds?.note || '',
        f.otcMeds ? isoOrBlank(getFactorOccurredAt(entry, 'otcMeds')) : '',
        statesStr,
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
    if (state.entries.length === 0 && state.fiberEntries.length === 0) {
      showDataStatus('Log is already empty.');
      return;
    }
    state.undoSnapshot = {
      entries: [...state.entries],
      fiberEntries: [...state.fiberEntries],
    };
    state.entries = [];
    state.fiberEntries = [];
    state.inspectedId = null;
    state.inspectedFactor = null;
    resetForm();
    resetFiberForm();
    saveEntries();
    saveFiberEntries();
    renderAll();
    showDataStatus('Cleared all local entries.');
    showToast('Cleared all entries.', true);
  }

  function handleUndo() {
    if (!state.undoSnapshot) return;
    if (Array.isArray(state.undoSnapshot)) {
      state.entries = state.undoSnapshot;
    } else {
      if (Array.isArray(state.undoSnapshot.entries)) {
        state.entries = state.undoSnapshot.entries;
      }
      if (Array.isArray(state.undoSnapshot.fiberEntries)) {
        state.fiberEntries = state.undoSnapshot.fiberEntries;
        saveFiberEntries();
      }
    }
    state.undoSnapshot = null;
    saveEntries();
    renderAll();
    syncAutoContextTiming();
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
