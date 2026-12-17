(() => {
  'use strict';

  const STORAGE_KEY = 'glycotrace_pwa_entries_v1';
  const MEAL_HISTORY_KEY = 'glycotrace_past_meals_v1';
  const EXERCISE_HISTORY_KEY = 'glycotrace_recent_exercises_v1';
  const CUSTOM_FACTORS_KEY = 'glycotrace_custom_factors_v1';
  const CUSTOM_STATES_KEY = 'glycotrace_custom_states_v1';
  const FIBER_ENTRIES_KEY = 'glycotrace_fiber_entries_v1';
  const FIBER_GOAL_KEY = 'glycotrace_fiber_target';
  const LEGACY_FIBER_GOAL_KEY = 'glycotrace_fiber_goal_v1';
  const HOURLY_SET_TARGET_KEY = 'glycotrace_hourly_set_target';
  const HISTORY_TAB_KEY = 'glycotrace_history_tab_v1';
  const PERSONAL_FIBER_KEY = 'glycotrace_personal_fiber_v1';
  const CHART_PREFS_KEY = 'glycotrace_chart_prefs_v1';
  const VALID_CHART_RANGES = ['7', '14', '30', '90', 'all'];
  const VALID_HISTORY_TABS = ['all', 'glucose', 'fiber', 'exercise'];
  const CHART_OVERLAY_KEYS = [
    'daytime',
    'fasting',
    'rollingAvg',
    'exercise',
    'food',
    'bedtimeSnack',
    'otcMeds',
    'states',
    'other',
  ];
  const DEFAULT_FIBER_GOAL_G = 30;
  const DEFAULT_HOURLY_SET_TARGET = 8;
  const ICON_EDIT_SVG =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>';
  const ICON_DELETE_SVG =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>';
  const BUILTIN_CONTEXTS = [
    'Before Meal',
    'After Meal',
    'Before Exercise',
    'After Exercise',
    'Fasting',
    'Before Bed',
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
  const FASTING_AUTO_WINDOW_MS = 24 * 60 * 60 * 1000;
  const FACTOR_AUTO_WINDOW_MS = 6 * 60 * 60 * 1000;
  const MEAL_UNITS = ['serving', 'cup', 'oz', 'g', 'tbsp', 'piece'];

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

  function createEmptyMealItem(overrides = {}) {
    return {
      id: `mi-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      qty: overrides.qty !== undefined ? String(overrides.qty) : '1',
      unit: overrides.unit ? normalizeFiberUnit(overrides.unit) : 'serving',
      food: overrides.food || '',
      fiber: overrides.fiber !== undefined && overrides.fiber !== null ? String(overrides.fiber) : '',
      qtyManual: Boolean(overrides.qtyManual),
      unitManual: Boolean(overrides.unitManual),
      unitFromAutocomplete: overrides.unitFromAutocomplete || '',
      fiberManual: Boolean(overrides.fiberManual),
    };
  }

  const state = {
    entries: loadEntries(),
    fiberEntries: [],
    fiberGoalG: DEFAULT_FIBER_GOAL_G,
    hourlySetTarget: DEFAULT_HOURLY_SET_TARGET,
    personalFiberDict: {},
    mealHistory: [],
    exerciseHistory: [],
    customFactors: [],
    customStates: [],
    logMode: 'meal', // 'reading' | 'meal' | 'bedtimeSnack' | 'activity'
    selectedContext: 'Meal',
    selectedStates: [],
    autoOpenedFactor: 'food',
    timingManualOverride: false,
    eventTimeManualOverride: false,
    mealItems: [createEmptyMealItem()],
    editingLegacyFiberId: '',
    activeFactors: {
      food: true,
      bedtimeSnack: false,
      exercise: false,
      otcMeds: false,
      other: false,
    },
    exerciseType: 'Cardio',
    exerciseIntensity: 'Moderate',
    chartRange: '7', // '7' | '14' | '30' | '90' | 'all'
    chartContext: 'all',
    chartOverlays: {
      daytime: true,
      fasting: true,
      rollingAvg: true,
      exercise: true,
      food: true,
      bedtimeSnack: true,
      otcMeds: true,
      states: true,
      other: true,
    },
    chartMealScope: 'linked', // 'linked' | 'all'
    inspectedId: null,
    inspectedFactor: null,
    inlineEditEntryId: null,
    inlineEditDraft: null,
    pendingDeleteId: null,
    selectedFiberDayKey: '',
    showEarlierFiberDays: false,
    inlineFiberEditKey: null,
    inlineFiberDraft: null,
    pendingFiberDeleteKey: null,
    historyTab: 'all', // 'all' | 'glucose' | 'fiber' | 'exercise'
    searchQuery: '',
    printSort: 'asc',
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
    kpiSetsCard: document.getElementById('kpi-sets-card'),
    kpiSetsEditBtn: document.getElementById('kpi-sets-edit-btn'),
    kpiSetsValue: document.getElementById('kpi-sets-value'),
    kpiSetsTarget: document.getElementById('kpi-sets-target'),
    kpiSetsInlineWrap: document.getElementById('kpi-sets-inline-wrap'),
    kpiSetsFill: document.getElementById('kpi-sets-fill'),
    kpiSetsMeta: document.getElementById('kpi-sets-meta'),
    kpiSetsGoalInput: document.getElementById('kpi-sets-goal-input'),
    kpiSetsGoalSave: document.getElementById('kpi-sets-goal-save'),
    kpiSetsGoalCancel: document.getElementById('kpi-sets-goal-cancel'),
    kpiFiberCard: document.getElementById('kpi-fiber-card'),
    kpiFiberEditBtn: document.getElementById('kpi-fiber-edit-btn'),
    kpiFiberValue: document.getElementById('kpi-fiber-value'),
    kpiFiberTarget: document.getElementById('kpi-fiber-target'),
    kpiFiberInlineWrap: document.getElementById('kpi-fiber-inline-wrap'),
    kpiFiberFill: document.getElementById('kpi-fiber-fill'),
    kpiFiberMeta: document.getElementById('kpi-fiber-meta'),
    kpiFiberGoalInput: document.getElementById('kpi-fiber-goal-input'),
    kpiFiberGoalSave: document.getElementById('kpi-fiber-goal-save'),
    kpiFiberGoalCancel: document.getElementById('kpi-fiber-goal-cancel'),
    entryForm: document.getElementById('entry-form'),
    logModeBtns: document.querySelectorAll('.log-mode-btn'),
    quickAddSetBtn: document.getElementById('quick-add-set-btn'),
    editingId: document.getElementById('editing-id'),
    saveEntryBtn: document.getElementById('save-entry-btn'),
    quickGlucoseRow: document.getElementById('quick-glucose-row'),
    glucoseInput: document.getElementById('glucose-input'),
    timestampGroup: document.getElementById('timestamp-group'),
    timestampInput: document.getElementById('timestamp-input'),
    timestampInlineError: document.getElementById('timestamp-inline-error'),
    setNowBtn: document.getElementById('set-now-btn'),
    readingContextGroup: document.getElementById('reading-context-group'),
    standaloneEventTimeGroup: document.getElementById('standalone-event-time-group'),
    standaloneEventTimeLabel: document.getElementById('standalone-event-time-label'),
    eventTimestampInput: document.getElementById('event-timestamp-input'),
    eventTimestampInlineError: document.getElementById('event-timestamp-inline-error'),
    setEventNowBtn: document.getElementById('set-event-now-btn'),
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
    mealItemsList: document.getElementById('meal-items-list'),
    addMealItemBtn: document.getElementById('add-meal-item-btn'),
    mealTotalFiber: document.getElementById('meal-total-fiber'),
    detailExercise: document.getElementById('detail-exercise'),
    activityExerciseToggleWrap: document.getElementById('activity-exercise-toggle-wrap'),
    activityIncludeExercise: document.getElementById('activity-include-exercise'),
    exerciseControlsWrap: document.getElementById('exercise-controls-wrap'),
    detailOtcMeds: document.getElementById('detail-otcMeds'),
    activityMedsToggleWrap: document.getElementById('activity-meds-toggle-wrap'),
    activityIncludeMeds: document.getElementById('activity-include-meds'),
    medsControlsWrap: document.getElementById('meds-controls-wrap'),
    detailOther: document.getElementById('detail-other'),
    activityOtherToggleWrap: document.getElementById('activity-other-toggle-wrap'),
    activityIncludeOther: document.getElementById('activity-include-other'),
    otherControlsWrap: document.getElementById('other-controls-wrap'),
    recentExerciseChips: document.getElementById('recent-exercise-chips'),
    exerciseTypeBtns: document.querySelectorAll('.exercise-type-btn'),
    intensityBtns: document.querySelectorAll('.intensity-btn'),
    exerciseDuration: document.getElementById('exercise-duration'),
    presetMinBtns: document.querySelectorAll('.mini-btn[data-mins]'),
    exerciseNote: document.getElementById('exercise-note'),
    medsNote: document.getElementById('meds-note'),
    otherNote: document.getElementById('other-note'),
    statesSection: document.getElementById('states-section'),
    statesOptionalHint: document.getElementById('states-optional-hint'),
    activityStatesToggleWrap: document.getElementById('activity-states-toggle-wrap'),
    activityIncludeStates: document.getElementById('activity-include-states'),
    statesControlsWrap: document.getElementById('states-controls-wrap'),
    stateTagsRow: document.getElementById('state-tags-row'),
    addStateTagBtn: document.getElementById('add-state-tag-btn'),
    addStateTagWrap: document.getElementById('add-state-tag-wrap'),
    newStateTagInput: document.getElementById('new-state-tag-input'),
    confirmAddStateBtn: document.getElementById('confirm-add-state-btn'),
    cancelAddStateBtn: document.getElementById('cancel-add-state-btn'),
    cancelEditBtn: document.getElementById('cancel-edit-btn'),
    formError: document.getElementById('form-error'),
    rangeBtns: document.querySelectorAll('.range-btn'),
    chartContextFilter: document.getElementById('chart-context-filter'),
    overlayBtns: document.querySelectorAll('.overlay-toggle'),
    mealScopeToggle: document.querySelector('.meal-scope-toggle'),
    mealScopeLinkedBtn: document.getElementById('meal-scope-linked-btn'),
    mealScopeAllBtn: document.getElementById('meal-scope-all-btn'),
    chartContainer: document.getElementById('chart-container'),
    correlationSvg: document.getElementById('correlation-svg'),
    chartInspector: document.getElementById('chart-inspector'),
    historyFiberPanel: document.getElementById('history-fiber-panel'),
    fiberGoalInput: document.getElementById('fiber-goal-input'),
    fiberTodayTotal: document.getElementById('fiber-today-total'),
    fiberTodayGoalMeta: document.getElementById('fiber-today-goal-meta'),
    fiberTodayRemaining: document.getElementById('fiber-today-remaining'),
    fiberProgressFill: document.getElementById('fiber-progress-fill'),
    fiberDayHeading: document.getElementById('fiber-day-heading'),
    fiberTodayCount: document.getElementById('fiber-today-count'),
    fiberTodayList: document.getElementById('fiber-today-list'),
    fiberWeekSummary: document.getElementById('fiber-week-summary'),
    fiberEarlierDaysWrap: document.getElementById('fiber-earlier-days-wrap'),
    fiberEarlierToggleBtn: document.getElementById('fiber-earlier-toggle-btn'),
    fiberEarlierList: document.getElementById('fiber-earlier-list'),
    recentCountLabel: document.getElementById('recent-count-label'),
    historySubtabBtns: document.querySelectorAll('.history-subtab-btn'),
    historyPrintBtn: document.getElementById('history-print-btn'),
    logSearchInput: document.getElementById('log-search-input'),
    historyExerciseSummary: document.getElementById('history-exercise-summary'),
    recentLogList: document.getElementById('recent-log-list'),
    historyPrintModal: document.getElementById('history-print-modal'),
    historyPrintTitle: document.getElementById('history-print-title'),
    historyPrintMeta: document.getElementById('history-print-meta'),
    historyPrintBody: document.getElementById('history-print-body'),
    printSortAscBtn: document.getElementById('print-sort-asc-btn'),
    printSortDescBtn: document.getElementById('print-sort-desc-btn'),
    printActionBtn: document.getElementById('print-action-btn'),
    closePrintBtn: document.getElementById('close-print-btn'),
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
  loadHourlySetTarget();
  loadHistoryTab();
  initHistories();
  loadCustomFactors();
  loadChartPrefs();
  loadCustomStates();
  renderContextOptions();
  syncChartControlsUI();
  syncHistoryTabsUI();
  renderStateTags();
  clearTimestampInput();
  clearEventTimestampInput();
  renderMealItems();
  setLogMode('meal');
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
      const rawGoal =
        localStorage.getItem(FIBER_GOAL_KEY) ?? localStorage.getItem(LEGACY_FIBER_GOAL_KEY);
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
      localStorage.setItem(LEGACY_FIBER_GOAL_KEY, String(state.fiberGoalG));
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

  function loadHourlySetTarget() {
    try {
      const raw = localStorage.getItem(HOURLY_SET_TARGET_KEY);
      if (raw) {
        const parsed = Number(raw);
        if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 48) {
          state.hourlySetTarget = Math.round(parsed);
        }
      }
    } catch {
      state.hourlySetTarget = DEFAULT_HOURLY_SET_TARGET;
    }
    if (el.kpiSetsGoalInput) {
      el.kpiSetsGoalInput.value = String(state.hourlySetTarget);
    }
  }

  function saveHourlySetTarget() {
    try {
      localStorage.setItem(HOURLY_SET_TARGET_KEY, String(state.hourlySetTarget));
    } catch {
      // Ignore storage quota issues
    }
  }

  function loadHistoryTab() {
    try {
      const raw = localStorage.getItem(HISTORY_TAB_KEY);
      if (raw && VALID_HISTORY_TABS.includes(raw)) {
        state.historyTab = raw;
      }
    } catch {
      state.historyTab = 'all';
    }
  }

  function saveHistoryTab() {
    try {
      localStorage.setItem(HISTORY_TAB_KEY, state.historyTab);
    } catch {
      // Ignore storage quota issues
    }
  }

  function isHourlySetEntry(entry) {
    if (!entry) return false;
    if (entry.type === 'hourly_set' || entry.category === 'hourly_set') return true;
    const ex = entry.factors?.exercise;
    if (ex && (ex.category === 'hourly_set' || ex.type === 'Hourly Movement')) return true;
    return normalizeContextName(entry.context) === 'Hourly Set';
  }

  function normalizeExerciseIntensity(raw) {
    if (raw === 'Low' || raw === 'Light') return 'Low';
    if (raw === 'High' || raw === 'Vigorous') return 'High';
    return 'Moderate';
  }

  function normalizeExerciseType(raw) {
    if (raw === 'Strength') return 'Strength';
    if (raw === 'Hourly Movement' || raw === 'hourly_set' || raw === 'Hourly Set') {
      return 'Hourly Movement';
    }
    if (raw === 'Flexibility' || raw === 'Other') return raw;
    return 'Cardio';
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

    const filterContexts = [
      ...BUILTIN_CONTEXTS,
      'Meal',
      'Activity / Meds',
      ...state.customFactors.map((cf) => cf.name),
    ];
    const uniqueFilterContexts = Array.from(new Set(filterContexts));

    const prevFilter = state.chartContext;
    el.chartContextFilter.innerHTML = [
      '<option value="all">All Contexts</option>',
      ...uniqueFilterContexts.map((ctxName) => {
        const safeName = escapeHtml(ctxName);
        return `<option value="${safeName}">${safeName}</option>`;
      }),
    ].join('');

    if (prevFilter === 'all' || uniqueFilterContexts.includes(prevFilter)) {
      el.chartContextFilter.value = prevFilter;
    } else {
      state.chartContext = 'all';
      el.chartContextFilter.value = 'all';
      saveChartPrefs();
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
    const exType = normalizeExerciseType(ex.type);
    if (exType === 'Hourly Movement' || ex.category === 'hourly_set') return;
    const normalized = {
      type: exType,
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
      const mealCandidates = [];
      if (Array.isArray(f.food?.items) && f.food.items.length > 0) {
        f.food.items.forEach((it) => {
          if (it?.itemName) mealCandidates.push(it.itemName);
        });
      } else if (f.food?.note) {
        mealCandidates.push(f.food.note);
      }
      if (Array.isArray(f.bedtimeSnack?.items) && f.bedtimeSnack.items.length > 0) {
        f.bedtimeSnack.items.forEach((it) => {
          if (it?.itemName) mealCandidates.push(it.itemName);
        });
      } else if (f.bedtimeSnack?.note) {
        mealCandidates.push(f.bedtimeSnack.note);
      }
      mealCandidates.forEach((rawNote) => {
        if (rawNote && rawNote !== 'Meal / snack logged' && rawNote !== 'Meal logged' && rawNote !== 'Bedtime snack') {
          const clean = rawNote.trim();
          if (clean && !seenMeals.has(clean.toLowerCase())) {
            seenMeals.add(clean.toLowerCase());
            state.mealHistory.push(clean);
          }
        }
      });
      if (
        f.exercise &&
        typeof f.exercise.durationMin === 'number' &&
        !isHourlySetEntry(entry) &&
        normalizeExerciseType(f.exercise.type) !== 'Hourly Movement'
      ) {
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
  function bindInlineKpiTargetEditor({
    editBtn,
    targetBtn,
    inlineWrap,
    inputEl,
    saveBtn,
    cancelBtn,
    metaEl,
    getValue,
    min,
    max,
    integerOnly,
    invalidMsg,
    onSave,
  }) {
    if (!editBtn || !inlineWrap || !inputEl) return;

    const openEditor = () => {
      if (targetBtn) targetBtn.hidden = true;
      inlineWrap.hidden = false;
      editBtn.hidden = true;
      editBtn.setAttribute('aria-expanded', 'true');
      if (saveBtn) saveBtn.hidden = false;
      if (cancelBtn) cancelBtn.hidden = false;
      inputEl.classList.remove('is-invalid');
      inputEl.value = String(getValue());
      inputEl.focus();
      if (typeof inputEl.select === 'function') inputEl.select();
    };

    const closeEditor = () => {
      inlineWrap.hidden = true;
      if (targetBtn) targetBtn.hidden = false;
      if (saveBtn) saveBtn.hidden = true;
      if (cancelBtn) cancelBtn.hidden = true;
      editBtn.hidden = false;
      editBtn.setAttribute('aria-expanded', 'false');
      inputEl.classList.remove('is-invalid');
      if (metaEl) metaEl.className = 'summary-sub';
      renderSummary();
    };

    const saveEditor = () => {
      const parsed = Number(inputEl.value);
      if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
        inputEl.classList.add('is-invalid');
        inputEl.focus();
        if (metaEl) {
          metaEl.textContent = invalidMsg;
          metaEl.className = 'summary-sub status-danger';
        }
        return;
      }
      const nextVal = integerOnly ? Math.round(parsed) : roundFiber(parsed);
      onSave(nextVal);
      closeEditor();
    };

    editBtn.addEventListener('click', openEditor);
    if (targetBtn) targetBtn.addEventListener('click', openEditor);
    if (saveBtn) saveBtn.addEventListener('click', saveEditor);
    if (cancelBtn) cancelBtn.addEventListener('click', closeEditor);
    inputEl.addEventListener('input', () => {
      if (inputEl.classList.contains('is-invalid')) {
        inputEl.classList.remove('is-invalid');
        renderSummary();
      }
    });
    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        saveEditor();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closeEditor();
      }
    });
  }

  function bindEvents() {
    bindInlineKpiTargetEditor({
      editBtn: el.kpiSetsEditBtn,
      targetBtn: el.kpiSetsTarget,
      inlineWrap: el.kpiSetsInlineWrap,
      inputEl: el.kpiSetsGoalInput,
      saveBtn: el.kpiSetsGoalSave,
      cancelBtn: el.kpiSetsGoalCancel,
      metaEl: el.kpiSetsMeta,
      getValue: () => state.hourlySetTarget || DEFAULT_HOURLY_SET_TARGET,
      min: 1,
      max: 48,
      integerOnly: true,
      invalidMsg: 'Enter 1–48 sets',
      onSave: (val) => {
        state.hourlySetTarget = val;
        saveHourlySetTarget();
        renderRecentList();
        if (el.historyPrintModal && !el.historyPrintModal.hidden && state.historyTab === 'exercise') {
          renderHistoryPrintView();
        }
      },
    });

    bindInlineKpiTargetEditor({
      editBtn: el.kpiFiberEditBtn,
      targetBtn: el.kpiFiberTarget,
      inlineWrap: el.kpiFiberInlineWrap,
      inputEl: el.kpiFiberGoalInput,
      saveBtn: el.kpiFiberGoalSave,
      cancelBtn: el.kpiFiberGoalCancel,
      metaEl: el.kpiFiberMeta,
      getValue: () => state.fiberGoalG || DEFAULT_FIBER_GOAL_G,
      min: 5,
      max: 150,
      integerOnly: false,
      invalidMsg: 'Enter 5–150 g',
      onSave: (val) => {
        state.fiberGoalG = val;
        saveFiberGoal();
        if (el.fiberGoalInput) el.fiberGoalInput.value = String(state.fiberGoalG);
        renderFiberSection();
        renderChart({ preserveScroll: true });
        if (el.historyPrintModal && !el.historyPrintModal.hidden && state.historyTab === 'fiber') {
          renderHistoryPrintView();
        }
      },
    });

    el.logModeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        setLogMode(btn.dataset.logMode || 'reading');
      });
    });

    if (el.quickAddSetBtn) {
      el.quickAddSetBtn.addEventListener('click', handleQuickAddSet);
    }

    el.setNowBtn.addEventListener('click', setTimestampToNow);
    const onTimestampEdit = () => {
      if (el.timestampInput.value.trim() !== '') {
        clearTimestampInlineError();
      }
      syncAutoContextTiming();
    };
    el.timestampInput.addEventListener('input', onTimestampEdit);
    el.timestampInput.addEventListener('change', onTimestampEdit);

    if (el.setEventNowBtn) {
      el.setEventNowBtn.addEventListener('click', setEventTimestampToNow);
    }
    if (el.eventTimestampInput) {
      const onEventTimestampEdit = () => {
        if (el.eventTimestampInput.value.trim() !== '') {
          clearEventTimestampInlineError();
        }
      };
      el.eventTimestampInput.addEventListener('input', onEventTimestampEdit);
      el.eventTimestampInput.addEventListener('change', onEventTimestampEdit);
    }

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

    if (el.activityIncludeExercise) {
      el.activityIncludeExercise.addEventListener('change', () => {
        if (state.logMode === 'activity') {
          state.activeFactors.exercise = Boolean(el.activityIncludeExercise.checked);
          syncFactorUI();
        }
      });
    }

    if (el.activityIncludeMeds) {
      el.activityIncludeMeds.addEventListener('change', () => {
        if (state.logMode === 'activity') {
          syncFactorUI();
        }
      });
    }

    if (el.activityIncludeOther) {
      el.activityIncludeOther.addEventListener('change', () => {
        if (state.logMode === 'activity') {
          syncFactorUI();
        }
      });
    }

    if (el.activityIncludeStates) {
      el.activityIncludeStates.addEventListener('change', () => {
        if (state.logMode === 'activity') {
          if (!el.activityIncludeStates.checked && el.addStateTagWrap && !el.addStateTagWrap.hidden) {
            closeAddStatePanel();
          }
          syncFactorUI();
        }
      });
    }

    [
      { container: el.detailExercise, headSel: '.factor-card-head', checkbox: el.activityIncludeExercise },
      { container: el.detailOtcMeds, headSel: '.factor-card-head', checkbox: el.activityIncludeMeds },
      { container: el.detailOther, headSel: '.factor-card-head', checkbox: el.activityIncludeOther },
      { container: el.statesSection, headSel: '.states-section-head', checkbox: el.activityIncludeStates },
    ].forEach(({ container, headSel, checkbox }) => {
      if (!container || !checkbox) return;
      const head = container.querySelector(headSel);
      if (!head) return;
      head.addEventListener('click', (e) => {
        if (state.logMode !== 'activity') return;
        if (e.target.closest('label, input, button')) return;
        checkbox.checked = !checkbox.checked;
        checkbox.dispatchEvent(new Event('change', { bubbles: true }));
      });
    });

    if (el.cancelEditBtn) {
      el.cancelEditBtn.addEventListener('click', () => {
        resetForm();
      });
    }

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
      if (state.logMode === 'activity' && el.activityIncludeExercise && !el.activityIncludeExercise.checked) {
        el.activityIncludeExercise.checked = true;
        state.activeFactors.exercise = true;
        syncFactorUI();
      }
      state.exerciseType = normalizeExerciseType(item.type);
      state.exerciseIntensity = normalizeExerciseIntensity(item.intensity);
      el.exerciseDuration.value = String(item.durationMin);
      el.exerciseNote.value = item.note || '';
      syncExerciseTypeUI();
      syncExerciseIntensityUI();
    });

    if (el.addMealItemBtn) {
      el.addMealItemBtn.addEventListener('click', addMealItemRow);
    }

    if (el.mealItemsList) {
      el.mealItemsList.addEventListener('input', handleMealListInput);
      el.mealItemsList.addEventListener('change', handleMealListChange);
      el.mealItemsList.addEventListener('focusin', handleMealListFocusIn);
      el.mealItemsList.addEventListener('focusout', handleMealListFocusOut);
      el.mealItemsList.addEventListener('keydown', handleMealListKeydown);
      el.mealItemsList.addEventListener('mousedown', handleMealListPointerSelect);
      el.mealItemsList.addEventListener('click', handleMealListClick);
    }

    if (el.fiberGoalInput) {
      const updateGoal = () => {
        const parsed = Number(el.fiberGoalInput.value);
        if (Number.isFinite(parsed) && parsed >= 5 && parsed <= 150) {
          state.fiberGoalG = roundFiber(parsed);
          saveFiberGoal();
          renderSummary();
          renderFiberSection();
          renderChart({ preserveScroll: true });
          if (el.historyPrintModal && !el.historyPrintModal.hidden && state.historyTab === 'fiber') {
            renderHistoryPrintView();
          }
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

    if (el.fiberTodayList) {
      el.fiberTodayList.addEventListener('click', handleFiberListAction);
      el.fiberTodayList.addEventListener('input', handleFiberListInput);
      el.fiberTodayList.addEventListener('change', handleFiberListChange);
    }

    const handleFiberDaySelect = (e) => {
      const rowBtn = e.target.closest('[data-fiber-day]');
      if (!rowBtn) return;
      const dayKey = rowBtn.dataset.fiberDay;
      if (!dayKey) return;
      state.selectedFiberDayKey = dayKey;
      state.inlineFiberEditKey = null;
      state.inlineFiberDraft = null;
      state.pendingFiberDeleteKey = null;
      renderFiberSection();
    };

    if (el.fiberWeekSummary) {
      el.fiberWeekSummary.addEventListener('click', handleFiberDaySelect);
    }
    if (el.fiberEarlierList) {
      el.fiberEarlierList.addEventListener('click', handleFiberDaySelect);
    }
    if (el.fiberEarlierToggleBtn) {
      el.fiberEarlierToggleBtn.addEventListener('click', () => {
        state.showEarlierFiberDays = !state.showEarlierFiberDays;
        renderFiberSection();
      });
    }

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.autocomplete-wrap')) {
        closeAllMealAutocompletes();
      }
    });

    el.entryForm.addEventListener('submit', handleFormSubmit);

    el.rangeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextRange = btn.dataset.range || '7';
        state.chartRange = VALID_CHART_RANGES.includes(nextRange) ? nextRange : '7';
        syncChartControlsUI();
        saveChartPrefs();
        state.inspectedId = null;
        state.inspectedFactor = null;
        renderChart();
        renderSummary();
      });
    });

    el.chartContextFilter.addEventListener('change', () => {
      state.chartContext = el.chartContextFilter.value || 'all';
      if (state.chartContext === 'Fasting' && !state.chartOverlays.fasting) {
        setOverlayState('fasting', true);
      } else if (
        state.chartContext !== 'all' &&
        state.chartContext !== 'Fasting' &&
        !state.chartOverlays.daytime
      ) {
        setOverlayState('daytime', true);
      }
      saveChartPrefs();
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
        syncChartControlsUI();
        saveChartPrefs();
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

    const setMealScope = (scope) => {
      state.chartMealScope = scope === 'all' ? 'all' : 'linked';
      syncChartControlsUI();
      saveChartPrefs();
      if (
        state.chartMealScope === 'linked' &&
        state.inspectedId &&
        (state.inspectedFactor === 'food' || state.inspectedFactor === 'bedtimeSnack')
      ) {
        state.inspectedId = null;
        state.inspectedFactor = null;
      }
      renderChart({ preserveScroll: true });
    };
    if (el.mealScopeLinkedBtn) {
      el.mealScopeLinkedBtn.addEventListener('click', () => setMealScope('linked'));
    }
    if (el.mealScopeAllBtn) {
      el.mealScopeAllBtn.addEventListener('click', () => setMealScope('all'));
    }

    document.querySelectorAll('a[href="#chart-section"]').forEach((link) => {
      link.addEventListener('click', () => {
        loadChartPrefs();
        syncChartControlsUI();
        renderChart();
        renderSummary();
      });
    });

    window.addEventListener('hashchange', () => {
      if (window.location.hash === '#chart-section') {
        loadChartPrefs();
        syncChartControlsUI();
        renderChart();
        renderSummary();
      }
    });

    let resizeChartRaf = null;
    window.addEventListener('resize', () => {
      if (resizeChartRaf && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(resizeChartRaf);
      }
      const runResizeRender = () => renderChart({ preserveScroll: true });
      if (typeof requestAnimationFrame === 'function') {
        resizeChartRaf = requestAnimationFrame(runResizeRender);
      } else {
        runResizeRender();
      }
    });

    el.logSearchInput.addEventListener('input', () => {
      state.searchQuery = el.logSearchInput.value.trim().toLowerCase();
      renderRecentList();
    });

    el.historySubtabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextTab = btn.dataset.historyTab || 'all';
        if (!VALID_HISTORY_TABS.includes(nextTab)) return;
        state.historyTab = nextTab;
        state.inlineEditEntryId = null;
        state.inlineEditDraft = null;
        state.pendingDeleteId = null;
        state.inlineFiberEditKey = null;
        state.inlineFiberDraft = null;
        state.pendingFiberDeleteKey = null;
        saveHistoryTab();
        syncHistoryTabsUI();
        renderRecentList();
      });
    });

    if (el.historyPrintBtn) {
      el.historyPrintBtn.addEventListener('click', openHistoryPrintModal);
    }
    if (el.closePrintBtn) {
      el.closePrintBtn.addEventListener('click', closeHistoryPrintModal);
    }
    if (el.printActionBtn) {
      el.printActionBtn.addEventListener('click', () => {
        if (typeof window.print === 'function') {
          window.print();
        }
      });
    }
    if (el.printSortAscBtn) {
      el.printSortAscBtn.addEventListener('click', () => {
        state.printSort = 'asc';
        renderHistoryPrintView();
      });
    }
    if (el.printSortDescBtn) {
      el.printSortDescBtn.addEventListener('click', () => {
        state.printSort = 'desc';
        renderHistoryPrintView();
      });
    }
    if (el.historyPrintModal) {
      el.historyPrintModal.addEventListener('click', (e) => {
        if (e.target === el.historyPrintModal) {
          closeHistoryPrintModal();
        }
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (el.historyPrintModal && !el.historyPrintModal.hidden) {
          closeHistoryPrintModal();
        }
      }
    });

    el.recentLogList.addEventListener('click', handleRecentListClick);
    el.recentLogList.addEventListener('input', handleRecentListInput);
    el.recentLogList.addEventListener('change', handleRecentListChange);

    el.loadSampleBtn.addEventListener('click', handleLoadSampleWeek);
    el.exportJsonBtn.addEventListener('click', handleExportJson);
    el.importJsonInput.addEventListener('change', handleImportJson);
    el.exportCsvBtn.addEventListener('click', handleExportCsv);
    el.clearAllBtn.addEventListener('click', handleClearAll);
    el.toastUndoBtn.addEventListener('click', handleUndo);
  }

  // --- Form Logic ---
  function showTimestampInlineError(msg) {
    if (!el.timestampInlineError) return;
    if (!msg) {
      el.timestampInlineError.hidden = true;
      el.timestampInput?.classList.remove('is-invalid');
    } else {
      el.timestampInlineError.textContent = msg;
      el.timestampInlineError.hidden = false;
      el.timestampInput?.classList.add('is-invalid');
    }
  }

  function clearTimestampInlineError() {
    showTimestampInlineError('');
  }

  function clearTimestampInput() {
    if (el.timestampInput) {
      el.timestampInput.value = '';
    }
    clearTimestampInlineError();
  }

  function setTimestampToNow() {
    el.timestampInput.value = toLocalDateTimeInput(new Date());
    clearTimestampInlineError();
    syncAutoContextTiming();
  }

  function showEventTimestampInlineError(msg) {
    if (!el.eventTimestampInlineError) return;
    if (!msg) {
      el.eventTimestampInlineError.hidden = true;
      el.eventTimestampInput?.classList.remove('is-invalid');
    } else {
      el.eventTimestampInlineError.textContent = msg;
      el.eventTimestampInlineError.hidden = false;
      el.eventTimestampInput?.classList.add('is-invalid');
    }
  }

  function clearEventTimestampInlineError() {
    showEventTimestampInlineError('');
  }

  function clearEventTimestampInput() {
    if (el.eventTimestampInput) {
      el.eventTimestampInput.value = '';
    }
    clearEventTimestampInlineError();
  }

  function setEventTimestampToNow() {
    if (el.eventTimestampInput) {
      el.eventTimestampInput.value = toLocalDateTimeInput(new Date());
    }
    clearEventTimestampInlineError();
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
    } else if (normalizeContextName(entry?.context) === 'Meal' || normalizeContextName(entry?.context) === 'Bedtime Snack') {
      candidates.push(entry.timestamp);
    }
    if (candidates.length === 0) return null;
    return Math.max(...candidates);
  }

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

  function getValidTimestampInputMs() {
    const raw = el.timestampInput?.value?.trim() || '';
    if (!raw) return NaN;
    return new Date(raw).getTime();
  }

  function computeContextAutoTiming(ctx) {
    const readingTs = getValidTimestampInputMs();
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
    const baseTs = getValidTimestampInputMs();
    if (schema.hasEventTime && !state.eventTimeManualOverride && el.bedtimeSnackTime) {
      el.bedtimeSnackTime.value = Number.isFinite(baseTs) ? toTimeInput(new Date(baseTs)) : '';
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

  function setLogMode(mode, options = {}) {
    const validModes = ['reading', 'meal', 'bedtimeSnack', 'activity'];
    const nextMode = validModes.includes(mode) ? mode : 'reading';
    const preserveData = Boolean(options.preserveData);
    state.logMode = nextMode;

    if (!preserveData) {
      state.timingManualOverride = false;
      state.eventTimeManualOverride = false;
      state.autoOpenedFactor = null;
      if (nextMode === 'reading') {
        if (state.selectedContext === 'Meal' || state.selectedContext === 'Activity / Meds') {
          state.selectedContext = '';
        }
        state.activeFactors = {
          food: false,
          bedtimeSnack: false,
          exercise: false,
          otcMeds: false,
          other: false,
        };
        if (state.selectedContext) {
          const sc = getContextSchema(state.selectedContext);
          if (sc?.linkedFactor) {
            state.activeFactors[sc.linkedFactor] = true;
            state.autoOpenedFactor = sc.linkedFactor;
          }
        }
      } else if (nextMode === 'meal') {
        state.selectedContext = 'Meal';
        state.activeFactors = {
          food: true,
          bedtimeSnack: false,
          exercise: false,
          otcMeds: false,
          other: false,
        };
        state.autoOpenedFactor = 'food';
        if (state.mealItems.length === 0) {
          state.mealItems = [createEmptyMealItem()];
        }
      } else if (nextMode === 'bedtimeSnack') {
        state.selectedContext = 'Bedtime Snack';
        state.activeFactors = {
          food: false,
          bedtimeSnack: true,
          exercise: false,
          otcMeds: false,
          other: false,
        };
        state.autoOpenedFactor = 'bedtimeSnack';
        if (state.mealItems.length === 0) {
          state.mealItems = [createEmptyMealItem()];
        }
      } else if (nextMode === 'activity') {
        state.selectedContext = 'Activity / Meds';
        if (el.activityIncludeExercise) el.activityIncludeExercise.checked = false;
        if (el.activityIncludeMeds) el.activityIncludeMeds.checked = false;
        if (el.activityIncludeOther) el.activityIncludeOther.checked = false;
        if (el.activityIncludeStates) el.activityIncludeStates.checked = false;
        state.activeFactors = {
          food: false,
          bedtimeSnack: false,
          exercise: false,
          otcMeds: true,
          other: true,
        };
        state.autoOpenedFactor = null;
      }

      if (el.bedtimeSnackTime) {
        el.bedtimeSnackTime.value = '';
      }
      el.contextTimingInput.value = '';
      el.contextNoteInput.value = '';
    }

    clearTimestampInlineError();
    clearEventTimestampInlineError();
    showFormError('');
    syncLogModeUI();
    syncContextPillsUI();
    syncFactorUI();
  }

  function syncLogModeUI() {
    el.logModeBtns.forEach((btn) => {
      const active = btn.dataset.logMode === state.logMode;
      btn.classList.toggle('is-selected', active);
      btn.setAttribute('aria-selected', String(active));
    });

    const isReading = state.logMode === 'reading';
    if (el.quickGlucoseRow) el.quickGlucoseRow.hidden = !isReading;
    if (el.timestampGroup) el.timestampGroup.hidden = !isReading;
    if (el.readingContextGroup) el.readingContextGroup.hidden = !isReading;
    if (el.standaloneEventTimeGroup) el.standaloneEventTimeGroup.hidden = isReading;
    if (el.standaloneEventTimeLabel && !isReading) {
      el.standaloneEventTimeLabel.textContent =
        state.logMode === 'meal'
          ? 'When was the meal eaten?'
          : state.logMode === 'bedtimeSnack'
            ? 'When was the snack eaten?'
            : 'When did this happen?';
    }

    const isEditing = Boolean(el.editingId?.value?.trim() || state.editingLegacyFiberId);
    if (el.cancelEditBtn) {
      el.cancelEditBtn.hidden = !isEditing;
    }
    document.querySelectorAll('.js-save-entry-btn').forEach((b) => {
      if (state.logMode === 'meal') {
        b.textContent = isEditing ? 'Update Meal' : 'Log Meal';
      } else if (state.logMode === 'bedtimeSnack') {
        b.textContent = isEditing ? 'Update Snack' : 'Log Snack';
      } else if (state.logMode === 'activity') {
        b.textContent = isEditing ? 'Update Activity / Meds' : 'Log Activity / Meds';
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
        const baseTs = getValidTimestampInputMs();
        el.bedtimeSnackTime.value = Number.isFinite(baseTs) ? toTimeInput(new Date(baseTs)) : '';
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

    if (!state.activeFactors.food && !state.activeFactors.bedtimeSnack) {
      state.mealItems = [createEmptyMealItem()];
      renderMealItems();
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
      const active = state.logMode === 'reading' && radio.value === state.selectedContext;
      radio.checked = active;
      opt.classList.toggle('is-selected', active);
    });
    const hasSelection = state.logMode === 'reading' && Boolean(state.selectedContext);
    el.clearContextBtn.hidden = !hasSelection;
    el.addFactorBtn.hidden = hasSelection;
    if (hasSelection && !el.addFactorPanel.hidden) {
      closeAddFactorPanel();
    }
    syncLogModeUI();
    syncContextFollowupUI();
  }

  function syncContextFollowupUI() {
    if (state.logMode === 'activity') {
      el.contextFollowup.hidden = true;
      el.bedtimeSnackTimeWrap.hidden = true;
      el.exerciseNote.placeholder = 'Activity completed (optional, e.g. Walk)';
      return;
    }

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

    const showReadingSnackTime = state.logMode === 'reading' && hasEventTime;
    el.bedtimeSnackTimeWrap.hidden = !showReadingSnackTime;
    if (showReadingSnackTime && el.eventTimeLabel) {
      el.eventTimeLabel.textContent = schema.eventTimeLabel || 'When was the snack eaten?';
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
    const showFoodBox =
      state.logMode !== 'activity' &&
      (state.activeFactors.food || state.activeFactors.bedtimeSnack);
    const schema = getContextSchema(state.selectedContext);
    const isActivityMode = state.logMode === 'activity';
    const showExerciseCard = isActivityMode || state.activeFactors.exercise;
    const showExerciseControls = isActivityMode
      ? Boolean(el.activityIncludeExercise?.checked)
      : state.activeFactors.exercise;
    const showMedsCard = isActivityMode || state.activeFactors.otcMeds;
    const showMedsControls = isActivityMode
      ? Boolean(el.activityIncludeMeds?.checked)
      : state.activeFactors.otcMeds;
    const showOtherCard = isActivityMode || state.activeFactors.other;
    const showOtherControls = isActivityMode
      ? Boolean(el.activityIncludeOther?.checked)
      : state.activeFactors.other;
    const showStatesControls = isActivityMode
      ? Boolean(el.activityIncludeStates?.checked)
      : true;

    el.detailFood.hidden = !showFoodBox;
    if (el.foodNoteLabel) {
      el.foodNoteLabel.textContent = schema?.foodLabel || 'What did you eat? (optional)';
    }
    if (showFoodBox) {
      renderMealItems();
    } else {
      closeAllMealAutocompletes();
    }

    if (el.activityExerciseToggleWrap) el.activityExerciseToggleWrap.hidden = !isActivityMode;
    if (el.exerciseControlsWrap) el.exerciseControlsWrap.hidden = !showExerciseControls;
    if (el.activityMedsToggleWrap) el.activityMedsToggleWrap.hidden = !isActivityMode;
    if (el.medsControlsWrap) el.medsControlsWrap.hidden = !showMedsControls;
    if (el.activityOtherToggleWrap) el.activityOtherToggleWrap.hidden = !isActivityMode;
    if (el.otherControlsWrap) el.otherControlsWrap.hidden = !showOtherControls;

    [el.detailExercise, el.detailOtcMeds, el.detailOther].forEach((card) => {
      const head = card?.querySelector('.factor-card-head');
      if (head) head.classList.toggle('is-collapsible', isActivityMode);
    });

    if (el.statesSection) {
      el.statesSection.classList.toggle('is-activity-collapsible', isActivityMode);
    }
    if (el.statesOptionalHint) {
      el.statesOptionalHint.hidden = isActivityMode;
    }
    if (el.activityStatesToggleWrap) {
      el.activityStatesToggleWrap.hidden = !isActivityMode;
    }
    if (el.statesControlsWrap) {
      el.statesControlsWrap.hidden = !showStatesControls;
    }
    if (el.addStateTagBtn) {
      el.addStateTagBtn.hidden = isActivityMode && !showStatesControls;
    }

    el.detailExercise.hidden = !showExerciseCard;
    el.detailOtcMeds.hidden = !showMedsCard;
    el.detailOther.hidden = !showOtherCard;
    el.factorDetails.hidden = !showExerciseCard && !showMedsCard && !showOtherCard;

    if (showExerciseControls) {
      renderRecentExerciseChips();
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

  // --- Multi-Item Meal Builder ---
  function closeAllMealAutocompletes() {
    if (!el.mealItemsList) return;
    el.mealItemsList.querySelectorAll('.meal-row-autocomplete').forEach((dd) => {
      dd.hidden = true;
    });
  }

  function updateMealTotalFiberDisplay() {
    if (!el.mealTotalFiber) return;
    let total = 0;
    let hasAnyFiber = false;
    state.mealItems.forEach((item) => {
      const raw = String(item.fiber ?? '').trim();
      if (raw !== '') {
        const val = Number(raw);
        if (Number.isFinite(val) && val >= 0) {
          total += val;
          hasAnyFiber = true;
        }
      }
    });
    if (hasAnyFiber && (state.mealItems.length > 1 || total > 0)) {
      el.mealTotalFiber.textContent = `Total fiber: ${roundFiber(total)} g`;
      el.mealTotalFiber.hidden = false;
    } else {
      el.mealTotalFiber.textContent = '';
      el.mealTotalFiber.hidden = true;
    }
  }

  function renderMealItems() {
    if (!el.mealItemsList) return;
    if (state.mealItems.length === 0) {
      state.mealItems = [createEmptyMealItem()];
    }
    const schema = getContextSchema(state.selectedContext);
    const placeholder = schema?.foodPlaceholder || 'Food item (e.g. Oatmeal, apple)';
    const showRemove = state.mealItems.length > 1;

    el.mealItemsList.innerHTML = state.mealItems
      .map((item, idx) => {
        const unitOptions = MEAL_UNITS.map((u) => {
          const selected = u === item.unit ? ' selected' : '';
          return `<option value="${u}"${selected}>${u}</option>`;
        }).join('');
        return `
          <div class="meal-item-row" data-meal-row-id="${escapeHtml(item.id)}" data-meal-row-idx="${idx}">
            <input
              type="number"
              inputmode="decimal"
              min="0.01"
              max="1000"
              step="any"
              value="${escapeHtml(item.qty)}"
              aria-label="Quantity for item ${idx + 1}"
              class="text-input mono-input meal-item-qty"
              data-meal-field="qty"
            />
            <select
              aria-label="Unit for item ${idx + 1}"
              class="select-input meal-item-unit"
              data-meal-field="unit"
            >${unitOptions}</select>
            <div class="autocomplete-wrap meal-item-food-wrap">
              <input
                type="text"
                maxlength="100"
                autocomplete="off"
                value="${escapeHtml(item.food)}"
                placeholder="${escapeHtml(idx === 0 ? placeholder : 'Another food item')}"
                aria-label="Food item ${idx + 1}"
                class="text-input meal-item-food"
                data-meal-field="food"
                aria-autocomplete="list"
              />
              <div class="autocomplete-dropdown meal-row-autocomplete" role="listbox" hidden></div>
            </div>
            <div class="input-with-unit meal-item-fiber-wrap">
              <input
                type="number"
                inputmode="decimal"
                min="0"
                max="200"
                step="0.1"
                value="${escapeHtml(item.fiber)}"
                placeholder="Fiber"
                aria-label="Fiber in grams for item ${idx + 1}"
                class="text-input mono-input"
                data-meal-field="fiber"
              />
              <span class="input-suffix">g</span>
            </div>
            <button
              type="button"
              class="meal-item-remove-btn"
              data-meal-action="remove"
              aria-label="Remove food item ${idx + 1}"
              title="Remove food"
              ${showRemove ? '' : 'hidden'}
            >&times;</button>
          </div>
        `;
      })
      .join('');

    updateMealTotalFiberDisplay();
  }

  function addMealItemRow() {
    const newItem = createEmptyMealItem();
    state.mealItems.push(newItem);
    renderMealItems();
    const rowEl = el.mealItemsList?.querySelector(`[data-meal-row-id="${newItem.id}"]`);
    const foodEl = rowEl?.querySelector('[data-meal-field="food"]');
    if (foodEl) foodEl.focus();
  }

  function getMealRowContext(target) {
    const rowEl = target?.closest?.('[data-meal-row-id]');
    if (!rowEl) return null;
    const id = rowEl.dataset.mealRowId;
    const item = state.mealItems.find((it) => it.id === id);
    if (!item) return null;
    return {
      rowEl,
      item,
      qtyEl: rowEl.querySelector('[data-meal-field="qty"]'),
      unitEl: rowEl.querySelector('[data-meal-field="unit"]'),
      foodEl: rowEl.querySelector('[data-meal-field="food"]'),
      fiberEl: rowEl.querySelector('[data-meal-field="fiber"]'),
      dropdownEl: rowEl.querySelector('.meal-row-autocomplete'),
    };
  }

  function recalculateMealRowFiber(ctx) {
    if (!ctx || !ctx.item || !ctx.fiberEl) return;
    const { item, qtyEl, unitEl, fiberEl } = ctx;
    const rawText = item.food;
    const parsed = parseLeadingFoodInput(rawText);
    const lookupText = parsed.hasLeadingQty ? parsed.itemName : String(rawText || '').trim();
    const parsedQty = Number(String(item.qty || '').trim());
    const effectiveQty =
      !item.qtyManual && parsed.hasLeadingQty
        ? parsed.quantity
        : Number.isFinite(parsedQty) && parsedQty > 0
          ? parsedQty
          : 1;
    const lockFromAutocomplete =
      Boolean(item.unitFromAutocomplete) &&
      normalizeFoodLookupKey(lookupText) === item.unitFromAutocomplete;
    const unitPinned = item.unitManual || lockFromAutocomplete || parsed.hasLeadingUnit;
    const requestedUnit = unitPinned
      ? (parsed.hasLeadingUnit && !item.unitManual && !lockFromAutocomplete
          ? parsed.unit
          : normalizeFiberUnit(item.unit))
      : null;

    autoFillFiberFromFood(
      lookupText,
      fiberEl,
      item.fiberManual,
      effectiveQty,
      requestedUnit,
      (matchedUnit) => {
        if (!unitPinned) {
          const nextUnit = matchedUnit ? normalizeFiberUnit(matchedUnit) : 'serving';
          item.unit = nextUnit;
          if (unitEl) unitEl.value = nextUnit;
        }
      },
    );
    if (!item.fiberManual) {
      item.fiber = fiberEl.value;
    }
    if (qtyEl && !item.qtyManual && parsed.hasLeadingQty) {
      item.qty = String(parsed.quantity);
      qtyEl.value = item.qty;
    }
    updateMealTotalFiberDisplay();
  }

  function handleMealListInput(e) {
    const field = e.target?.dataset?.mealField;
    if (!field) return;
    const ctx = getMealRowContext(e.target);
    if (!ctx) return;
    const { item, qtyEl, unitEl, foodEl, dropdownEl } = ctx;

    if (field === 'qty') {
      item.qty = e.target.value;
      item.qtyManual = true;
      recalculateMealRowFiber(ctx);
      return;
    }

    if (field === 'fiber') {
      item.fiber = e.target.value;
      item.fiberManual = true;
      updateMealTotalFiberDisplay();
      return;
    }

    if (field === 'food') {
      item.food = e.target.value;
      const parsed = parseLeadingFoodInput(item.food);
      if (!item.qtyManual && qtyEl) {
        item.qty = parsed.hasLeadingQty ? String(parsed.quantity) : '1';
        qtyEl.value = item.qty;
      }
      if (
        item.unitFromAutocomplete &&
        normalizeFoodLookupKey(parsed.itemName) !== item.unitFromAutocomplete
      ) {
        item.unitFromAutocomplete = '';
      }
      if (!item.unitManual && !item.unitFromAutocomplete && unitEl) {
        if (parsed.hasLeadingUnit && parsed.unit) {
          item.unit = parsed.unit;
          unitEl.value = parsed.unit;
        } else if (!parsed.itemName) {
          item.unit = 'serving';
          unitEl.value = 'serving';
        }
      }
      renderFoodAutocomplete(foodEl, dropdownEl);
      recalculateMealRowFiber(ctx);
    }
  }

  function handleMealListChange(e) {
    const field = e.target?.dataset?.mealField;
    if (!field) return;
    const ctx = getMealRowContext(e.target);
    if (!ctx) return;

    if (field === 'unit') {
      ctx.item.unit = normalizeFiberUnit(e.target.value);
      ctx.item.unitManual = true;
      ctx.item.unitFromAutocomplete = '';
      recalculateMealRowFiber(ctx);
    } else if (field === 'qty') {
      ctx.item.qty = e.target.value;
      ctx.item.qtyManual = true;
      recalculateMealRowFiber(ctx);
    }
  }

  function handleMealListFocusIn(e) {
    if (e.target?.dataset?.mealField !== 'food') return;
    const ctx = getMealRowContext(e.target);
    if (!ctx) return;
    closeAllMealAutocompletes();
    renderFoodAutocomplete(ctx.foodEl, ctx.dropdownEl);
  }

  function handleMealListFocusOut(e) {
    if (e.target?.dataset?.mealField !== 'food') return;
    const ctx = getMealRowContext(e.target);
    if (!ctx) return;
    const { item, qtyEl, unitEl, foodEl } = ctx;
    const parsed = parseLeadingFoodInput(item.food);
    const curQty = Number(item.qty || '1');
    const curUnit = normalizeFiberUnit(item.unit);
    if (
      parsed.hasLeadingQty &&
      (!item.qtyManual || curQty === parsed.quantity) &&
      (!parsed.hasLeadingUnit || !item.unitManual || curUnit === parsed.unit)
    ) {
      item.qty = String(parsed.quantity);
      if (qtyEl) qtyEl.value = item.qty;
      if (parsed.hasLeadingUnit && parsed.unit) {
        item.unit = parsed.unit;
        if (unitEl) unitEl.value = parsed.unit;
      }
      item.food = parsed.itemName;
      if (foodEl) foodEl.value = parsed.itemName;
    }
  }

  function handleMealListKeydown(e) {
    if (e.key === 'Escape' && e.target?.dataset?.mealField === 'food') {
      const ctx = getMealRowContext(e.target);
      if (ctx?.dropdownEl) ctx.dropdownEl.hidden = true;
    }
  }

  function handleMealListPointerSelect(e) {
    const autoBtn = e.target.closest('.autocomplete-item');
    if (!autoBtn) return;
    if (e.type === 'mousedown') e.preventDefault();
    const ctx = getMealRowContext(autoBtn);
    if (!ctx) return;
    const { item, qtyEl, unitEl, foodEl, fiberEl, dropdownEl } = ctx;
    const pickedItemName = autoBtn.dataset.itemName || autoBtn.dataset.meal || '';
    const pickedUnit = autoBtn.dataset.unit ? normalizeFiberUnit(autoBtn.dataset.unit) : 'serving';
    const parsedCurrent = parseLeadingFoodInput(item.food);
    if (!item.qtyManual && parsedCurrent.hasLeadingQty) {
      item.qty = String(parsedCurrent.quantity);
      if (qtyEl) qtyEl.value = item.qty;
    }
    const parsedQty = Number(item.qty);
    const qty = Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : 1;
    item.unit = pickedUnit;
    if (unitEl) unitEl.value = pickedUnit;
    item.unitManual = false;
    item.unitFromAutocomplete = normalizeFoodLookupKey(pickedItemName);
    item.food = pickedItemName;
    if (foodEl) foodEl.value = pickedItemName;
    if (dropdownEl) dropdownEl.hidden = true;
    item.fiberManual = false;

    const pickedRate = Number(autoBtn.dataset.fiberPerUnit ?? autoBtn.dataset.fiber);
    if (fiberEl) {
      if (Number.isFinite(pickedRate) && pickedRate >= 0) {
        fiberEl.value = String(roundFiber(qty * pickedRate));
        item.fiber = fiberEl.value;
      } else {
        autoFillFiberFromFood(pickedItemName, fiberEl, false, qty, pickedUnit);
        item.fiber = fiberEl.value;
      }
    }
    updateMealTotalFiberDisplay();
  }

  function handleMealListClick(e) {
    if (e.target.closest('.autocomplete-item')) {
      handleMealListPointerSelect(e);
      return;
    }
    const removeBtn = e.target.closest('[data-meal-action="remove"]');
    if (!removeBtn) return;
    const ctx = getMealRowContext(removeBtn);
    if (!ctx) return;
    if (state.mealItems.length <= 1) {
      state.mealItems = [createEmptyMealItem()];
    } else {
      state.mealItems = state.mealItems.filter((it) => it.id !== ctx.item.id);
    }
    renderMealItems();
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

  function collectMealItemsForSubmit() {
    const built = [];
    for (let i = 0; i < state.mealItems.length; i += 1) {
      const row = state.mealItems[i];
      const rawFood = String(row.food || '').replace(/\s+/g, ' ').trim();
      const rawFiber = String(row.fiber ?? '').trim();
      if (!rawFood && !rawFiber) continue;

      const parsedFood = parseLeadingFoodInput(rawFood);
      const rawQty = String(row.qty ?? '').trim();
      const parsedQty = rawQty === '' ? NaN : Number(rawQty);
      let quantity = Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : 1;
      let unit = normalizeFiberUnit(row.unit);
      let itemName = rawFood || 'Food item';

      if (parsedFood.hasLeadingQty) {
        if (!row.qtyManual || (Number.isFinite(parsedQty) && parsedQty === parsedFood.quantity)) {
          quantity = parsedFood.quantity;
        }
        itemName = parsedFood.itemName;
        if (parsedFood.hasLeadingUnit && parsedFood.unit && (!row.unitManual || unit === parsedFood.unit)) {
          unit = parsedFood.unit;
        }
      }
      if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 1000) {
        return { error: 'Food quantity must be greater than 0.' };
      }
      quantity = Math.round(quantity * 1000) / 1000;
      unit = normalizeFiberUnit(unit);
      itemName = itemName.replace(/\s+/g, ' ').trim() || 'Food item';

      let fiberG = null;
      if (rawFiber !== '') {
        const val = Number(rawFiber);
        if (!Number.isFinite(val) || val < 0 || val > 200) {
          return { error: 'Fiber must be between 0 and 200 g.' };
        }
        fiberG = roundFiber(val);
      }

      const foodName = formatFiberDisplayName(quantity, unit, itemName);
      built.push({
        quantity,
        unit,
        itemName,
        foodName,
        ...(fiberG !== null ? { fiberG } : {}),
      });
    }

    const fiberItems = built.filter((it) => typeof it.fiberG === 'number');
    const totalFiberG = fiberItems.length > 0
      ? roundFiber(fiberItems.reduce((sum, it) => sum + it.fiberG, 0))
      : null;

    return {
      items: built,
      note: built.map((it) => it.foodName).join(', '),
      totalFiberG,
    };
  }

  function handleQuickAddSet() {
    const nowTs = Date.now();
    state.undoSnapshot = [...state.entries];
    const setEntry = {
      id: `gt-set-${nowTs}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: nowTs,
      type: 'hourly_set',
      category: 'hourly_set',
      glucoseMgDl: null,
      context: 'Hourly Set',
      contextDetails: null,
      factors: {
        exercise: {
          type: 'Hourly Movement',
          intensity: 'Moderate',
          durationMin: 5,
          note: 'Hourly movement set',
          category: 'hourly_set',
          occurredAt: nowTs,
        },
      },
      states: [],
    };
    state.entries.unshift(setEntry);
    saveEntries();
    renderAll();

    const todayKey = getLocalDayKey(nowTs);
    const todaySetsCount = state.entries.filter(
      (entry) => getLocalDayKey(entry.timestamp) === todayKey && isHourlySetEntry(entry),
    ).length;
    const target = state.hourlySetTarget || DEFAULT_HOURLY_SET_TARGET;
    showToast(`+1 Set logged (${todaySetsCount}/${target})`, true);
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    showFormError('');
    clearTimestampInlineError();
    clearEventTimestampInlineError();

    const isReadingMode = state.logMode === 'reading';
    const isMealMode = state.logMode === 'meal';
    const isSnackMode = state.logMode === 'bedtimeSnack';
    const isActivityMode = state.logMode === 'activity';

    let ts = NaN;
    if (isReadingMode) {
      const rawTimestamp = el.timestampInput.value.trim();
      ts = rawTimestamp ? new Date(rawTimestamp).getTime() : NaN;
      if (!rawTimestamp || !Number.isFinite(ts)) {
        showTimestampInlineError('Please set a time or tap Now');
        el.timestampInput.focus();
        return;
      }
    } else {
      const rawEventTimestamp = el.eventTimestampInput ? el.eventTimestampInput.value.trim() : '';
      ts = rawEventTimestamp ? new Date(rawEventTimestamp).getTime() : NaN;
      if (!rawEventTimestamp || !Number.isFinite(ts)) {
        showEventTimestampInlineError('Please set a time or tap Now');
        el.eventTimestampInput?.focus();
        return;
      }
    }

    const rawGlucose = isReadingMode ? el.glucoseInput.value.trim() : '';
    let glucoseMgDl = null;
    if (rawGlucose !== '') {
      const parsed = Number(rawGlucose);
      if (!Number.isFinite(parsed) || parsed < 20 || parsed > 600) {
        showFormError('Blood sugar must be between 20 and 600 mg/dL (or leave blank to log factors only).');
        return;
      }
      glucoseMgDl = Math.round(parsed);
    }

    const effectiveContext = isMealMode
      ? 'Meal'
      : isSnackMode
        ? 'Bedtime Snack'
        : isActivityMode
          ? 'Activity / Meds'
          : state.selectedContext;

    const schema = isReadingMode || isMealMode || isSnackMode ? getContextSchema(effectiveContext) : null;

    let contextDetails = null;
    let offsetMinutes = null;
    if (schema && !isActivityMode) {
      const hasTiming = Boolean(schema.timingLabel);
      let timingValue = null;
      if (hasTiming) {
        const rawTiming = el.contextTimingInput.value.trim();
        if (rawTiming !== '') {
          const parsedTiming = Number(rawTiming);
          if (!Number.isFinite(parsedTiming) || parsedTiming < 0 || parsedTiming > 720) {
            showFormError(`Enter a valid ${schema.timingUnit} value for ${effectiveContext}.`);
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

    const factors = {};
    let entryTimestamp = ts;

    if (!isActivityMode && (state.activeFactors.food || state.activeFactors.bedtimeSnack)) {
      const mealData = collectMealItemsForSubmit();
      if (mealData.error) {
        showFormError(mealData.error);
        return;
      }

      if (state.activeFactors.food) {
        const mealName = mealData.note || (isMealMode ? 'Meal logged' : 'Meal / snack logged');
        let foodOccurredAt = ts;
        let foodTime = null;
        if (isMealMode) {
          foodTime = toTimeInput(new Date(ts));
          foodOccurredAt = ts;
          entryTimestamp = ts;
        } else if (schema?.linkedFactor === 'food' && offsetMinutes !== null) {
          foodOccurredAt = ts - offsetMinutes * 60000;
        }
        factors.food = {
          note: mealName,
          occurredAt: foodOccurredAt,
          ...(foodTime ? { time: foodTime } : {}),
          ...(mealData.items.length > 0 ? { items: mealData.items } : {}),
          ...(mealData.totalFiberG !== null ? { fiberG: mealData.totalFiberG } : {}),
        };
      }

      if (state.activeFactors.bedtimeSnack) {
        const snackTime = isSnackMode
          ? toTimeInput(new Date(ts))
          : el.bedtimeSnackTime.value.trim() || toTimeInput(new Date(ts));
        const snackTimestamp = isSnackMode ? ts : resolveBedtimeSnackTimestamp(ts, snackTime);
        if (isSnackMode) {
          entryTimestamp = ts;
        }
        factors.bedtimeSnack = {
          time: snackTime,
          timestamp: snackTimestamp,
          occurredAt: snackTimestamp,
          note: mealData.note || 'Bedtime snack',
          ...(mealData.items.length > 0 ? { items: mealData.items } : {}),
          ...(mealData.totalFiberG !== null ? { fiberG: mealData.totalFiberG } : {}),
        };
      }

      mealData.items.forEach((it) => {
        if (typeof it.fiberG === 'number') {
          learnPersonalFoodFiber(it.itemName, it.fiberG, it.quantity, it.unit);
        }
        if (it.itemName && it.itemName !== 'Food item') {
          recordMealHistory(it.itemName);
        }
      });
    }

    const includeExercise = isActivityMode
      ? Boolean(el.activityIncludeExercise?.checked)
      : state.activeFactors.exercise;
    if (includeExercise) {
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

    const rawMedsNote = el.medsNote.value.trim();
    const includeMeds = isActivityMode
      ? Boolean(el.activityIncludeMeds?.checked)
      : state.activeFactors.otcMeds;
    if (includeMeds) {
      const medsOccurredAt =
        schema?.linkedFactor === 'otcMeds' && offsetMinutes !== null
          ? ts - offsetMinutes * 60000
          : ts;
      factors.otcMeds = {
        note: rawMedsNote || 'Medication taken',
        occurredAt: medsOccurredAt,
      };
    }

    const rawOtherNote = el.otherNote.value.trim();
    const includeOther = isActivityMode
      ? Boolean(el.activityIncludeOther?.checked)
      : state.activeFactors.other;
    if (includeOther) {
      factors.other = {
        note: rawOtherNote || 'Note logged',
        occurredAt: ts,
      };
    }

    if (schema?.isCustom && !factors.other) {
      const customNote = !el.contextNoteWrap.hidden ? el.contextNoteInput.value.trim() : '';
      factors.other = {
        note: customNote ? `${effectiveContext} — ${customNote}` : effectiveContext,
        occurredAt: ts,
      };
    }

    const states =
      isActivityMode && !el.activityIncludeStates?.checked ? [] : [...state.selectedStates];
    const hasFactor = Object.keys(factors).length > 0;
    if (isActivityMode && !hasFactor && states.length === 0) {
      showFormError('Log exercise, medication, a note, or at least one state / symptom.');
      return;
    }
    if (glucoseMgDl === null && !hasFactor && !effectiveContext && states.length === 0) {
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
              context: effectiveContext,
              contextDetails,
              factors,
              states,
            }
          : item,
      );
      showToast(
        isMealMode
          ? 'Meal updated.'
          : isSnackMode
            ? 'Bedtime snack updated.'
            : isActivityMode
              ? 'Activity / Meds updated.'
              : 'Entry updated.',
        false,
      );
    } else {
      const newEntry = {
        id: `gt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: entryTimestamp,
        glucoseMgDl,
        context: effectiveContext,
        contextDetails,
        factors,
        states,
      };
      state.entries.unshift(newEntry);
      if (state.editingLegacyFiberId) {
        state.fiberEntries = state.fiberEntries.filter((f) => f.id !== state.editingLegacyFiberId);
        saveFiberEntries();
      }
      showToast(
        isMealMode
          ? 'Meal logged.'
          : isSnackMode
            ? 'Bedtime snack logged.'
            : isActivityMode
              ? 'Activity / Meds logged.'
              : 'Entry saved locally.',
        false,
      );
    }

    saveEntries();
    resetForm();
    renderAll();
  }

  function resetForm() {
    el.editingId.value = '';
    state.editingLegacyFiberId = '';
    el.glucoseInput.value = '';
    clearTimestampInput();
    clearEventTimestampInput();
    state.logMode = 'meal';
    state.selectedContext = 'Meal';
    state.selectedStates = [];
    state.autoOpenedFactor = 'food';
    state.timingManualOverride = false;
    state.eventTimeManualOverride = false;
    state.mealItems = [createEmptyMealItem()];
    el.contextTimingInput.value = '';
    el.contextNoteInput.value = '';
    el.bedtimeSnackTime.value = '';
    state.activeFactors = {
      food: true,
      bedtimeSnack: false,
      exercise: false,
      otcMeds: false,
      other: false,
    };
    if (el.activityIncludeExercise) el.activityIncludeExercise.checked = false;
    if (el.activityIncludeMeds) el.activityIncludeMeds.checked = false;
    if (el.activityIncludeOther) el.activityIncludeOther.checked = false;
    if (el.activityIncludeStates) el.activityIncludeStates.checked = false;
    state.exerciseType = 'Cardio';
    state.exerciseIntensity = 'Moderate';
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
    showFormError('');
    renderMealItems();
    syncLogModeUI();
    syncContextPillsUI();
    syncFactorUI();
    syncExerciseTypeUI();
    syncExerciseIntensityUI();
  }

  function buildMealItemsFromFactor(factor, fallbackPlaceholder) {
    if (!factor) return [createEmptyMealItem()];
    if (Array.isArray(factor.items) && factor.items.length > 0) {
      return factor.items.map((it) =>
        createEmptyMealItem({
          qty: it.quantity ?? 1,
          unit: it.unit || 'serving',
          food: it.itemName || it.foodName || '',
          fiber: typeof it.fiberG === 'number' && Number.isFinite(it.fiberG) ? it.fiberG : '',
          qtyManual: true,
          unitManual: true,
          fiberManual: typeof it.fiberG === 'number' && Number.isFinite(it.fiberG),
        }),
      );
    }
    const rawNote =
      factor.note && factor.note !== fallbackPlaceholder && factor.note !== 'Meal / snack logged'
        ? factor.note
        : '';
    const parsed = parseLeadingFoodInput(rawNote);
    const hasFiber = typeof factor.fiberG === 'number' && Number.isFinite(factor.fiberG);
    if (!rawNote && !hasFiber) {
      return [createEmptyMealItem()];
    }
    return [
      createEmptyMealItem({
        qty: parsed.hasLeadingQty ? parsed.quantity : 1,
        unit: parsed.hasLeadingUnit && parsed.unit ? parsed.unit : 'serving',
        food: parsed.hasLeadingQty ? parsed.itemName : rawNote,
        fiber: hasFiber ? factor.fiberG : '',
        qtyManual: parsed.hasLeadingQty,
        unitManual: parsed.hasLeadingUnit,
        fiberManual: hasFiber,
      }),
    ];
  }

  function startEditLegacyFiberInLog(fiberId) {
    const rawItem = state.fiberEntries.find((f) => f.id === fiberId);
    if (!rawItem) return;
    const item = normalizeFiberEntry(rawItem);
    resetForm();
    state.editingLegacyFiberId = item.id;
    clearTimestampInput();
    if (el.eventTimestampInput) {
      el.eventTimestampInput.value = toLocalDateTimeInput(new Date(item.timestamp));
    }
    clearEventTimestampInlineError();
    state.mealItems = [
      createEmptyMealItem({
        qty: item.quantity,
        unit: item.unit,
        food: item.itemName,
        fiber: item.fiberG,
        qtyManual: true,
        unitManual: true,
        fiberManual: true,
      }),
    ];
    setLogMode('meal', { preserveData: true });
    state.selectedContext = 'Meal';
    state.activeFactors = {
      food: true,
      bedtimeSnack: false,
      exercise: false,
      otcMeds: false,
      other: false,
    };
    el.bedtimeSnackTime.value = '';
    state.eventTimeManualOverride = false;
    renderMealItems();
    syncLogModeUI();
    syncContextPillsUI();
    syncFactorUI();
    document.getElementById('log-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function startEditEntry(id) {
    const entry = state.entries.find((item) => item.id === id);
    if (!entry) return;

    state.editingLegacyFiberId = '';
    el.editingId.value = entry.id;
    el.glucoseInput.value = entry.glucoseMgDl !== null && entry.glucoseMgDl !== undefined
      ? String(entry.glucoseMgDl)
      : '';
    clearTimestampInlineError();
    clearEventTimestampInlineError();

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
      else if (f.other || migratedStates.length > 0) normalizedCtx = 'Activity / Meds';
    }

    const hasGlucose = typeof entry.glucoseMgDl === 'number';
    let targetMode = 'reading';
    if (!hasGlucose) {
      if (normalizedCtx === 'Meal') targetMode = 'meal';
      else if (normalizedCtx === 'Bedtime Snack') targetMode = 'bedtimeSnack';
      else if (
        normalizedCtx === 'Activity / Meds' ||
        (!f.food && !f.bedtimeSnack && (f.exercise || f.otcMeds || f.other || migratedStates.length > 0))
      ) {
        targetMode = 'activity';
      }
    }

    state.logMode = targetMode;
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
      targetMode === 'reading' &&
      normalizedCtx &&
      normalizedCtx !== 'Meal' &&
      normalizedCtx !== 'Activity / Meds' &&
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
      otcMeds: Boolean(f.otcMeds) || state.autoOpenedFactor === 'otcMeds' || targetMode === 'activity',
      other:
        targetMode === 'activity' ||
        state.autoOpenedFactor === 'other' ||
        (Boolean(f.other) && !editSchema?.isCustom && normalizeContextName(entry.context) !== 'Stress'),
    };
    if (el.activityIncludeExercise) {
      el.activityIncludeExercise.checked = Boolean(f.exercise);
    }
    if (el.activityIncludeMeds) {
      el.activityIncludeMeds.checked = Boolean(f.otcMeds);
    }
    if (el.activityIncludeOther) {
      el.activityIncludeOther.checked = Boolean(f.other);
    }
    if (el.activityIncludeStates) {
      el.activityIncludeStates.checked = migratedStates.length > 0;
    }

    if (f.bedtimeSnack || state.activeFactors.bedtimeSnack) {
      state.mealItems = buildMealItemsFromFactor(f.bedtimeSnack, 'Bedtime snack');
    } else if (f.food || state.activeFactors.food) {
      state.mealItems = buildMealItemsFromFactor(f.food, 'Meal logged');
    } else {
      state.mealItems = [createEmptyMealItem()];
    }

    if (targetMode === 'reading') {
      el.timestampInput.value = toLocalDateTimeInput(new Date(entry.timestamp));
      if (el.eventTimestampInput) el.eventTimestampInput.value = '';
      if (state.activeFactors.bedtimeSnack) {
        const snackTs = getFactorOccurredAt(entry, 'bedtimeSnack') ?? entry.timestamp;
        el.bedtimeSnackTime.value = f.bedtimeSnack?.time || toTimeInput(new Date(snackTs));
        state.eventTimeManualOverride = true;
      } else {
        el.bedtimeSnackTime.value = '';
        state.eventTimeManualOverride = false;
      }
    } else {
      const eventTs =
        targetMode === 'meal'
          ? getFactorOccurredAt(entry, 'food') ?? entry.timestamp
          : targetMode === 'bedtimeSnack'
            ? getFactorOccurredAt(entry, 'bedtimeSnack') ?? entry.timestamp
            : entry.timestamp;
      el.timestampInput.value = '';
      if (el.eventTimestampInput) {
        el.eventTimestampInput.value = toLocalDateTimeInput(new Date(eventTs));
      }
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
    syncLogModeUI();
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

  function loadChartPrefs() {
    try {
      const raw = localStorage.getItem(CHART_PREFS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;
      if (typeof parsed.chartRange === 'string' && VALID_CHART_RANGES.includes(parsed.chartRange)) {
        state.chartRange = parsed.chartRange;
      }
      if (typeof parsed.chartContext === 'string' && parsed.chartContext.trim()) {
        state.chartContext = parsed.chartContext.trim();
      }
      if (parsed.chartOverlays && typeof parsed.chartOverlays === 'object') {
        CHART_OVERLAY_KEYS.forEach((key) => {
          if (typeof parsed.chartOverlays[key] === 'boolean') {
            state.chartOverlays[key] = parsed.chartOverlays[key];
          }
        });
      }
      if (parsed.chartMealScope === 'all' || parsed.chartMealScope === 'linked') {
        state.chartMealScope = parsed.chartMealScope;
      }
    } catch {
      // Ignore malformed stored chart preferences
    }
  }

  function saveChartPrefs() {
    try {
      const payload = {
        chartRange: state.chartRange,
        chartContext: state.chartContext,
        chartOverlays: { ...state.chartOverlays },
        chartMealScope: state.chartMealScope,
      };
      localStorage.setItem(CHART_PREFS_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }

  function syncChartControlsUI() {
    el.rangeBtns.forEach((btn) => {
      const isSelected = (btn.dataset.range || '7') === state.chartRange;
      btn.classList.toggle('is-selected', isSelected);
      btn.setAttribute('aria-pressed', String(isSelected));
    });

    if (el.chartContextFilter) {
      const hasOption = Array.from(el.chartContextFilter.options).some(
        (opt) => opt.value === state.chartContext,
      );
      if (hasOption) {
        el.chartContextFilter.value = state.chartContext;
      } else {
        state.chartContext = 'all';
        el.chartContextFilter.value = 'all';
      }
    }

    el.overlayBtns.forEach((btn) => {
      const key = btn.dataset.overlay;
      if (!key) return;
      const isActive = Boolean(state.chartOverlays[key]);
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });

    const isAllMeals = state.chartMealScope === 'all';
    if (el.mealScopeLinkedBtn) {
      el.mealScopeLinkedBtn.classList.toggle('is-selected', !isAllMeals);
      el.mealScopeLinkedBtn.setAttribute('aria-pressed', String(!isAllMeals));
    }
    if (el.mealScopeAllBtn) {
      el.mealScopeAllBtn.classList.toggle('is-selected', isAllMeals);
      el.mealScopeAllBtn.setAttribute('aria-pressed', String(isAllMeals));
    }
    if (el.mealScopeToggle) {
      const anyMealOverlay = Boolean(state.chartOverlays.food || state.chartOverlays.bedtimeSnack);
      el.mealScopeToggle.classList.toggle('is-muted', !anyMealOverlay);
    }
  }

  function scrollChartToRecent() {
    const container = el.chartContainer;
    if (!container) return;
    const applyScroll = () => {
      const maxLeft = Math.max(0, (container.scrollWidth || 0) - (container.clientWidth || 0));
      container.scrollLeft = maxLeft;
    };
    applyScroll();
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(applyScroll);
    }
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

    if (targetMode === 'none') {
      el.kpiAvgVal.textContent = '—';
      el.kpiAvgMeta.textContent = 'Glucose hidden';
    } else if (glucoseEntries.length > 0) {
      const avg = Math.round(
        glucoseEntries.reduce((acc, e) => acc + e.glucoseMgDl, 0) / glucoseEntries.length,
      );
      el.kpiAvgVal.textContent = String(avg);
      el.kpiAvgMeta.textContent =
        targetMode === 'fasting' && state.chartContext === 'all'
          ? `${glucoseEntries.length} fasting`
          : targetMode === 'daytime' && state.chartContext === 'all'
            ? `${glucoseEntries.length} daytime`
            : `${glucoseEntries.length} readings`;
    } else {
      el.kpiAvgVal.textContent = '—';
      el.kpiAvgMeta.textContent = isSingleRange
        ? `Target ${activeRange.label}`
        : 'Context targets';
    }

    const todayKey = getLocalDayKey(Date.now());

    // Hourly Sets KPI
    const todaySetsCount = state.entries.filter(
      (entry) => getLocalDayKey(entry.timestamp) === todayKey && isHourlySetEntry(entry),
    ).length;
    const setTarget = state.hourlySetTarget || DEFAULT_HOURLY_SET_TARGET;
    const setsPct = setTarget > 0 ? Math.min(100, Math.round((todaySetsCount / setTarget) * 100)) : 0;
    const setsDiff = setTarget - todaySetsCount;

    if (el.kpiSetsValue) el.kpiSetsValue.textContent = String(todaySetsCount);
    if (el.kpiSetsTarget) el.kpiSetsTarget.textContent = String(setTarget);
    if (el.kpiSetsFill) {
      el.kpiSetsFill.style.width = `${setsPct}%`;
      el.kpiSetsFill.classList.toggle('is-goal-met', todaySetsCount >= setTarget);
    }
    if (el.kpiSetsMeta && !el.kpiSetsGoalInput?.classList.contains('is-invalid')) {
      el.kpiSetsMeta.className = 'summary-sub';
      el.kpiSetsMeta.textContent =
        setsDiff > 0
          ? `${setsDiff} left today`
          : setsDiff === 0
            ? 'Goal reached'
            : `+${-setsDiff} over goal`;
    }
    if (el.kpiSetsGoalInput && (!el.kpiSetsInlineWrap || el.kpiSetsInlineWrap.hidden)) {
      el.kpiSetsGoalInput.value = String(setTarget);
    }

    // Today's Fiber KPI
    const todayFiberTotal = roundFiber(
      getUnifiedFiberItems()
        .filter((item) => getLocalDayKey(item.timestamp) === todayKey)
        .reduce((sum, item) => sum + item.fiberG, 0),
    );
    const goal = state.fiberGoalG || DEFAULT_FIBER_GOAL_G;
    const fiberPct = goal > 0 ? Math.min(100, Math.round((todayFiberTotal / goal) * 100)) : 0;
    const fiberDiff = roundFiber(goal - todayFiberTotal);

    if (el.kpiFiberValue) el.kpiFiberValue.textContent = `${todayFiberTotal}g`;
    if (el.kpiFiberTarget) el.kpiFiberTarget.textContent = `${goal}g`;
    if (el.kpiFiberFill) {
      el.kpiFiberFill.style.width = `${fiberPct}%`;
      el.kpiFiberFill.classList.toggle('is-goal-met', todayFiberTotal >= goal);
    }
    if (el.kpiFiberMeta && !el.kpiFiberGoalInput?.classList.contains('is-invalid')) {
      el.kpiFiberMeta.className = 'summary-sub';
      el.kpiFiberMeta.textContent =
        fiberDiff > 0
          ? `${fiberDiff}g left today`
          : fiberDiff === 0
            ? 'Goal reached'
            : `+${roundFiber(-fiberDiff)}g over goal`;
    }
    if (el.kpiFiberGoalInput && (!el.kpiFiberInlineWrap || el.kpiFiberInlineWrap.hidden)) {
      el.kpiFiberGoalInput.value = String(goal);
    }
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

  function getFastingDrivers(entry) {
    if (!entry || !Number.isFinite(entry.timestamp)) return null;
    const readingTs = entry.timestamp;
    const window24Start = readingTs - FASTING_AUTO_WINDOW_MS;
    const window16Start = readingTs - 16 * 60 * 60 * 1000;

    let priorFood = null;
    const priorExercises = [];
    const overnightStates = [];
    const seenOvernightStates = new Set(getEntryStates(entry).map((s) => s.toLowerCase()));

    state.entries.forEach((other) => {
      if (other.id === entry.id) return;
      const f = other.factors || {};

      if (f.bedtimeSnack) {
        const occ = getFactorOccurredAt(other, 'bedtimeSnack');
        if (Number.isFinite(occ) && occ >= window24Start && occ < readingTs) {
          if (!priorFood || occ > priorFood.ts) {
            priorFood = {
              sourceEntryId: other.id,
              factorKey: 'bedtimeSnack',
              ts: occ,
              hoursFasted: roundFiber((readingTs - occ) / 3600000),
              label:
                f.bedtimeSnack.note && f.bedtimeSnack.note !== 'Bedtime snack'
                  ? f.bedtimeSnack.note
                  : 'Bedtime snack',
              fiberG:
                typeof f.bedtimeSnack.fiberG === 'number' && Number.isFinite(f.bedtimeSnack.fiberG)
                  ? roundFiber(f.bedtimeSnack.fiberG)
                  : null,
            };
          }
        }
      }

      if (f.food) {
        const occ = getFactorOccurredAt(other, 'food');
        if (Number.isFinite(occ) && occ >= window24Start && occ < readingTs) {
          if (!priorFood || occ > priorFood.ts) {
            priorFood = {
              sourceEntryId: other.id,
              factorKey: 'food',
              ts: occ,
              hoursFasted: roundFiber((readingTs - occ) / 3600000),
              label:
                f.food.note && f.food.note !== 'Meal logged' && f.food.note !== 'Meal / snack logged'
                  ? f.food.note
                  : 'Meal',
              fiberG:
                typeof f.food.fiberG === 'number' && Number.isFinite(f.food.fiberG)
                  ? roundFiber(f.food.fiberG)
                  : null,
            };
          }
        }
      }

      if (f.exercise) {
        const exOcc = getFactorOccurredAt(other, 'exercise');
        if (Number.isFinite(exOcc) && exOcc >= window24Start && exOcc < readingTs) {
          priorExercises.push({
            sourceEntryId: other.id,
            ts: exOcc,
            type: normalizeExerciseType(f.exercise.type),
            intensity: normalizeExerciseIntensity(f.exercise.intensity),
            durationMin: f.exercise.durationMin,
            note: f.exercise.note || '',
          });
        }
      }

      if (other.timestamp >= window16Start && other.timestamp <= readingTs) {
        getEntryStates(other).forEach((tag) => {
          const lower = tag.toLowerCase();
          if (!seenOvernightStates.has(lower)) {
            seenOvernightStates.add(lower);
            overnightStates.push({ tag, sourceEntryId: other.id });
          }
        });
      }
    });

    state.fiberEntries.forEach((rawF) => {
      const f = normalizeFiberEntry(rawF);
      if (f.timestamp >= window24Start && f.timestamp < readingTs) {
        if (!priorFood || f.timestamp > priorFood.ts) {
          priorFood = {
            sourceEntryId: f.id,
            factorKey: 'food',
            ts: f.timestamp,
            hoursFasted: roundFiber((readingTs - f.timestamp) / 3600000),
            label: f.foodName,
            fiberG: roundFiber(f.fiberG),
          };
        }
      }
    });

    priorExercises.sort((a, b) => b.ts - a.ts);

    const unifiedFiber = getUnifiedFiberItems();
    const priorFiber24hG = roundFiber(
      unifiedFiber
        .filter((it) => it.timestamp >= window24Start && it.timestamp < readingTs)
        .reduce((sum, it) => sum + it.fiberG, 0),
    );

    const readingStates = getEntryStates(entry);
    const allStates = [
      ...readingStates,
      ...overnightStates.map((s) => `${s.tag} (overnight)`),
    ];

    return {
      priorFood,
      priorFiber24hG,
      priorExercises,
      readingStates,
      overnightStates,
      allStates,
    };
  }

  // --- SVG Correlation Timeline Chart ---
  function getDailyFiberTotalsMap() {
    const totals = new Map();
    const allItems = getUnifiedFiberItems();
    allItems.forEach((item) => {
      const key = getLocalDayKey(item.timestamp);
      const prev = totals.get(key) || { total: 0, count: 0, items: [] };
      prev.total = roundFiber(prev.total + item.fiberG);
      prev.count += 1;
      prev.items.push(item);
      totals.set(key, prev);
    });
    return totals;
  }

  function getLinkedMealMarkerKeys(glucosePoints) {
    const linkedKeys = new Set();
    const allMealCandidates = [
      ...state.entries,
      ...state.fiberEntries.map(fiberEntryToChartItem),
    ];

    glucosePoints.forEach((gEntry) => {
      const f = gEntry.factors || {};
      if (f.food) linkedKeys.add(`${gEntry.id}::food`);
      if (f.bedtimeSnack) linkedKeys.add(`${gEntry.id}::bedtimeSnack`);

      if (isFastingEntry(gEntry)) {
        const drivers = getFastingDrivers(gEntry);
        if (drivers?.priorFood) {
          linkedKeys.add(`${drivers.priorFood.sourceEntryId}::${drivers.priorFood.factorKey}`);
        }
      }

      if (normalizeContextName(gEntry.context) === 'After Meal') {
        let latestTs = null;
        let latestKey = null;
        allMealCandidates.forEach((candidate) => {
          if (candidate.id === gEntry.id) return;
          const occ = getEntryMealEventTimestamp(candidate);
          if (!Number.isFinite(occ) || occ >= gEntry.timestamp) return;
          if (gEntry.timestamp - occ > FACTOR_AUTO_WINDOW_MS) return;
          if (latestTs === null || occ > latestTs) {
            latestTs = occ;
            latestKey = candidate.factors?.bedtimeSnack && !candidate.factors?.food
              ? `${candidate.id}::bedtimeSnack`
              : `${candidate.id}::food`;
          }
        });
        if (latestKey) linkedKeys.add(latestKey);
      }
    });

    return linkedKeys;
  }

  function renderChart(options = {}) {
    const preserveScroll = Boolean(options?.preserveScroll);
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

    const containerW = Math.max(300, Math.round(el.chartContainer?.clientWidth || 0));
    const plotH = 276;
    const padTop = 36;
    const laneTopOffset = 28;
    const laneHeight = 26;
    const xAxisSpace = 34;
    const padBottom = Math.max(76, laneTopOffset + activeLanes.length * laneHeight + xAxisSpace);
    const height = padTop + plotH + padBottom;

    if (entries.length === 0) {
      const emptyPad = { top: padTop, right: 20, bottom: padBottom, left: 48 };
      const emptyW = containerW;
      const emptyPlotW = Math.max(180, emptyW - emptyPad.left - emptyPad.right);
      svg.setAttribute('viewBox', `0 0 ${emptyW} ${height}`);
      svg.setAttribute('width', String(emptyW));
      svg.setAttribute('height', String(height));
      svg.style.width = `${emptyW}px`;
      svg.style.height = `${height}px`;
      svg.innerHTML = `
        <rect x="${emptyPad.left}" y="${emptyPad.top}" width="${emptyPlotW}" height="${plotH}" rx="8" fill="#f8fafc" stroke="#cbd5e1" stroke-dasharray="4 4" />
        <text x="${emptyW / 2}" y="${emptyPad.top + plotH / 2}" text-anchor="middle" fill="#64748b" font-size="13">
          No entries match the active filters.
        </text>
      `;
      renderInspector(null, null, null);
      return;
    }

    const glucosePoints = entries.filter(isVisibleGlucoseEntry);
    const linkedMealOnly = state.chartMealScope !== 'all';
    const linkedMealKeys = linkedMealOnly ? getLinkedMealMarkerKeys(glucosePoints) : null;
    const isLaneVisibleForEntry = (entry, laneKey) => {
      if (!linkedMealOnly || (laneKey !== 'food' && laneKey !== 'bedtimeSnack')) {
        return true;
      }
      return linkedMealKeys.has(`${entry.id}::${laneKey}`);
    };

    const plottedTimestamps = [];
    entries.forEach((entry) => {
      const f = entry.factors || {};
      const entryStates = getEntryStates(entry);
      const visibleEntryLanes = activeLanes.filter((lane) => {
        const hasMatch = lane.key === 'states' ? entryStates.length > 0 : Boolean(f[lane.key]);
        return hasMatch && isLaneVisibleForEntry(entry, lane.key);
      });
      if (isVisibleGlucoseEntry(entry) || visibleEntryLanes.length > 0) {
        plottedTimestamps.push(entry.timestamp);
      }
      visibleEntryLanes.forEach((lane) => {
        const occ = getFactorOccurredAt(entry, lane.key);
        if (Number.isFinite(occ)) plottedTimestamps.push(occ);
      });
    });

    if (plottedTimestamps.length === 0) {
      entries.forEach((entry) => plottedTimestamps.push(entry.timestamp));
    }

    const xMin = Math.min(...plottedTimestamps);
    const xMax = Math.max(xMin + 3600000, ...plottedTimestamps);
    const actualSpanDays = Math.max(1, (xMax - xMin) / 86400000);
    const pxPerDay = 98;
    const minPlotW = Math.min(12000, Math.max(220, Math.round(actualSpanDays * pxPerDay)));
    const padLeft = 84;
    const isHorizScrollable = padLeft + minPlotW + 44 > containerW;
    const padRight = isHorizScrollable ? 90 : 44;
    const width = Math.max(containerW, padLeft + minPlotW + padRight);
    const pad = {
      top: padTop,
      right: padRight,
      bottom: padBottom,
      left: padLeft,
    };
    const plotW = width - pad.left - pad.right;

    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.setAttribute('width', String(width));
    svg.setAttribute('height', String(height));
    svg.style.width = `${width}px`;
    svg.style.height = `${height}px`;

    const { range: chartTarget } = getActiveChartTargetMode();
    const fastingPoints = glucosePoints.filter(isFastingEntry);
    const daytimePoints = glucosePoints.filter((e) => !isFastingEntry(e));
    const minVal = glucosePoints.reduce((m, e) => Math.min(m, e.glucoseMgDl), 55);
    const maxVal = glucosePoints.reduce(
      (m, e) => Math.max(m, e.glucoseMgDl),
      chartTarget.isFasting ? 150 : 210,
    );
    const yMin = Math.max(30, Math.floor((minVal - 10) / 10) * 10);
    const yMax = Math.max(chartTarget.isFasting ? 160 : 220, Math.ceil((maxVal + 15) / 20) * 20);

    const toX = (ts) => pad.left + ((ts - xMin) / (xMax - xMin)) * plotW;
    const toY = (val) => pad.top + (1 - (val - yMin) / (yMax - yMin)) * plotH;

    const parts = [];

    // Target Range Shaded Band (70–99 for Fasting filter, 70–180 otherwise)
    const yHigh = toY(chartTarget.high);
    const yLow = toY(chartTarget.low);
    parts.push(
      `<rect x="${pad.left}" y="${yHigh}" width="${plotW}" height="${Math.max(0, yLow - yHigh)}" fill="#10b981" fill-opacity="0.09" />`,
    );

    // Vertical Day Gridlines & X-Axis Time Labels
    const xLabelY = height - 10;
    const calendarDays = [];
    {
      const startDay = new Date(xMin);
      startDay.setHours(0, 0, 0, 0);
      const endMidnight = new Date(xMax);
      endMidnight.setHours(0, 0, 0, 0);
      for (
        let cur = new Date(startDay.getTime());
        cur.getTime() <= endMidnight.getTime() + 86400000;
        cur.setDate(cur.getDate() + 1)
      ) {
        const noonDate = new Date(cur.getTime());
        noonDate.setHours(12, 0, 0, 0);
        if (noonDate.getTime() >= xMin - 43200000 && noonDate.getTime() <= xMax + 43200000) {
          calendarDays.push({
            dayStartTs: cur.getTime(),
            noonTs: noonDate.getTime(),
            dayKey: getLocalDayKey(noonDate.getTime()),
            label: cur.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
          });
        }
      }
    }

    if (actualSpanDays <= 95) {
      let lastLabelX = -999;
      calendarDays.forEach((dInfo) => {
        if (dInfo.dayStartTs > xMin && dInfo.dayStartTs < xMax) {
          const gx = toX(dInfo.dayStartTs);
          parts.push(
            `<line x1="${gx.toFixed(1)}" y1="${pad.top}" x2="${gx.toFixed(1)}" y2="${pad.top + plotH}" stroke="#f1f5f9" stroke-width="1" />`,
          );
        }
        const rawX = toX(Math.max(xMin, Math.min(xMax, dInfo.noonTs)));
        const labelX = Math.max(pad.left + 22, Math.min(pad.left + plotW - 22, rawX));
        if (labelX - lastLabelX >= 68) {
          parts.push(
            `<text x="${labelX.toFixed(1)}" y="${xLabelY}" text-anchor="middle" fill="#475569" font-size="11.5" font-weight="600" font-family="ui-monospace, monospace">${dInfo.label}</text>`,
          );
          lastLabelX = labelX;
        }
      });
    } else {
      const tickCount = Math.min(24, Math.max(4, Math.floor(plotW / 120)));
      for (let i = 0; i <= tickCount; i++) {
        const ts = xMin + ((xMax - xMin) * i) / tickCount;
        const x = toX(ts);
        if (i > 0 && i < tickCount) {
          parts.push(
            `<line x1="${x.toFixed(1)}" y1="${pad.top}" x2="${x.toFixed(1)}" y2="${pad.top + plotH}" stroke="#f1f5f9" stroke-width="1" />`,
          );
        }
        const label = new Date(ts).toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
        });
        const anchor = i === 0 ? 'start' : i === tickCount ? 'end' : 'middle';
        parts.push(
          `<text x="${x.toFixed(1)}" y="${xLabelY}" text-anchor="${anchor}" fill="#475569" font-size="11.5" font-weight="600" font-family="ui-monospace, monospace">${label}</text>`,
        );
      }
    }

    // Horizontal Gridlines & Left/Right Y-Axis Labels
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
        `<text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" fill="#475569" font-size="12" font-weight="600" font-family="ui-monospace, monospace">${tick}</text>`,
      );
      parts.push(
        `<text x="${pad.left + plotW + 8}" y="${y + 4}" text-anchor="start" fill="#475569" font-size="12" font-weight="600" font-family="ui-monospace, monospace">${tick}</text>`,
      );
    });

    // Factor Track Lanes beneath main chart
    const laneTop = pad.top + plotH + laneTopOffset;
    activeLanes.forEach((lane, idx) => {
      const cy = laneTop + idx * laneHeight;
      parts.push(
        `<line x1="${pad.left}" y1="${cy}" x2="${pad.left + plotW}" y2="${cy}" stroke="#f1f5f9" stroke-width="12" stroke-linecap="round" />`,
      );
      parts.push(
        `<text x="${pad.left - 8}" y="${cy + 4}" text-anchor="end" fill="${lane.color}" font-size="11.5" font-weight="700">${lane.label}</text>`,
      );
      if (isHorizScrollable) {
        parts.push(
          `<text x="${pad.left + plotW + 8}" y="${cy + 4}" text-anchor="start" fill="${lane.color}" font-size="11.5" font-weight="700">${lane.label}</text>`,
        );
      }
    });

    const inspectedEntry = entries.find((e) => e.id === state.inspectedId) || null;
    const inspectedFactor =
      inspectedEntry && state.inspectedFactor && activeLanes.some((l) => l.key === state.inspectedFactor)
        ? state.inspectedFactor
        : null;

    // Collect upstream driver marker keys when a Fasting reading is inspected
    const highlightedDriverKeys = new Set();
    let inspectedFastingDrivers = null;
    if (inspectedEntry && !inspectedFactor && isFastingEntry(inspectedEntry)) {
      inspectedFastingDrivers = getFastingDrivers(inspectedEntry);
      if (inspectedFastingDrivers?.priorFood) {
        highlightedDriverKeys.add(
          `${inspectedFastingDrivers.priorFood.sourceEntryId}::${inspectedFastingDrivers.priorFood.factorKey}`,
        );
      }
      inspectedFastingDrivers?.priorExercises?.forEach((ex) => {
        highlightedDriverKeys.add(`${ex.sourceEntryId}::exercise`);
      });
      inspectedFastingDrivers?.overnightStates?.forEach((st) => {
        highlightedDriverKeys.add(`${st.sourceEntryId}::states`);
      });
      if (inspectedFastingDrivers?.readingStates?.length > 0) {
        highlightedDriverKeys.add(`${inspectedEntry.id}::states`);
      }
    }

    // Fasting Driver Connectors (link morning Fasting readings back to prior evening Meal/Bedtime Snack)
    const laneYByKey = new Map(activeLanes.map((lane, idx) => [lane.key, laneTop + idx * laneHeight]));
    const fastingDriverOverlays = [];
    fastingPoints.forEach((fEntry) => {
      const drivers =
        inspectedEntry?.id === fEntry.id && inspectedFastingDrivers
          ? inspectedFastingDrivers
          : getFastingDrivers(fEntry);
      if (!drivers?.priorFood) return;
      const pf = drivers.priorFood;
      if (pf.ts < xMin || pf.ts > xMax) return;
      const fx = toX(fEntry.timestamp);
      const fy = toY(fEntry.glucoseMgDl);
      const px = toX(pf.ts);
      const py = laneYByKey.get(pf.factorKey) ?? pad.top + plotH;
      const isInspectedFasting = inspectedEntry?.id === fEntry.id && !inspectedFactor;
      const midX = (px + fx) / 2;
      const ctrlY = Math.min(fy + 28, pad.top + plotH - 8);

      parts.push(
        `<path d="M ${px.toFixed(1)} ${py.toFixed(1)} Q ${midX.toFixed(1)} ${ctrlY.toFixed(1)} ${fx.toFixed(1)} ${fy.toFixed(1)}" fill="none" stroke="#0284c7" stroke-opacity="${isInspectedFasting ? '0.92' : '0.35'}" stroke-width="${isInspectedFasting ? '2.25' : '1.35'}" stroke-dasharray="4 3" pointer-events="none" />`,
      );
      fastingDriverOverlays.push({
        fx,
        fy,
        label: `${pf.hoursFasted}h`,
        isInspectedFasting,
      });
    });

    // Correlation Drop-Lines & Factor Markers (plotted at each factor's occurredAt)
    const connectorBusY = pad.top + plotH + 8;
    const markerItems = [];
    entries.forEach((entry) => {
      const f = entry.factors || {};
      const entryStates = getEntryStates(entry);
      const rx = toX(entry.timestamp);
      const hasVisibleReading = isVisibleGlucoseEntry(entry);
      const topY = hasVisibleReading ? toY(entry.glucoseMgDl) : pad.top + plotH;

      const matchedLanes = activeLanes.filter((lane) => {
        const hasMatch = lane.key === 'states' ? entryStates.length > 0 : Boolean(f[lane.key]);
        return hasMatch && isLaneVisibleForEntry(entry, lane.key);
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
        const isDriverHighlight = highlightedDriverKeys.has(`${entry.id}::${lane.key}`);

        const connStroke = isMarkerInspected
          ? lane.color
          : isDriverHighlight
            ? '#0284c7'
            : isEntryInspected
              ? '#64748b'
              : '#cbd5e1';
        const connWidth = isMarkerInspected || isDriverHighlight ? '1.8' : isEntryInspected ? '1.4' : '1';

        if (!hasVisibleReading || Math.abs(fx - rx) < 0.75) {
          parts.push(
            `<line x1="${fx.toFixed(1)}" y1="${topY.toFixed(1)}" x2="${fx.toFixed(1)}" y2="${cy.toFixed(1)}" stroke="${connStroke}" stroke-width="${connWidth}" stroke-dasharray="2 3" />`,
          );
        } else {
          parts.push(
            `<path d="M ${rx.toFixed(1)} ${topY.toFixed(1)} V ${connectorBusY.toFixed(1)} H ${fx.toFixed(1)} V ${cy.toFixed(1)}" fill="none" stroke="${connStroke}" stroke-width="${connWidth}" stroke-dasharray="2 3" />`,
          );
        }

        markerItems.push({ entry, lane, fx, cy, isMarkerInspected, isDriverHighlight });
      });
    });

    markerItems.forEach(({ entry, lane, fx, cy, isMarkerInspected, isDriverHighlight }) => {
      let shape = '';
      if (lane.key === 'exercise') {
        shape = `<polygon points="${fx},${cy - 6} ${fx + 6},${cy} ${fx},${cy + 6} ${fx - 6},${cy}" fill="${lane.color}" />`;
      } else if (lane.key === 'food') {
        shape = `<polygon points="${fx},${cy - 6} ${fx + 6},${cy + 5} ${fx - 6},${cy + 5}" fill="${lane.color}" />`;
      } else if (lane.key === 'bedtimeSnack') {
        shape = `<polygon points="${fx - 6},${cy - 5} ${fx + 6},${cy - 5} ${fx},${cy + 6}" fill="${lane.color}" />`;
      } else if (lane.key === 'otcMeds') {
        shape = `<rect x="${fx - 5}" y="${cy - 5}" width="10" height="10" rx="2" fill="${lane.color}" />`;
      } else if (lane.key === 'states') {
        shape = `<rect x="${fx - 6}" y="${cy - 3.5}" width="12" height="7" rx="3.5" fill="${lane.color}" />`;
      } else {
        shape = `<circle cx="${fx}" cy="${cy}" r="5" fill="${lane.color}" />`;
      }

      const markerHalo = isMarkerInspected
        ? `<circle cx="${fx}" cy="${cy}" r="9.5" fill="none" stroke="#0f172a" stroke-width="1.75" />`
        : isDriverHighlight
          ? `<circle cx="${fx}" cy="${cy}" r="9" fill="none" stroke="#0284c7" stroke-width="1.75" />`
          : '';

      parts.push(`
        <g class="chart-hit-target" data-entry-id="${entry.id}" data-factor-key="${lane.key}" style="cursor:pointer;">
          ${markerHalo}
          ${shape}
          <circle cx="${fx}" cy="${cy}" r="16" fill="transparent" />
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
        `<path d="${pathD}" fill="none" stroke="#0f172a" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />`,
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
        `<path d="${fastingPathD}" fill="none" stroke="#0284c7" stroke-width="2.5" stroke-dasharray="6 4" stroke-linejoin="round" stroke-linecap="round" />`,
      );
    }

    // Rolling Glucose Average / Baseline Line
    const rollingByEntryId = new Map();
    const rollingWindowDays = actualSpanDays > 21 ? 7 : 3;
    const rollingWindowMs = rollingWindowDays * 86400000;
    let pendingRollingLabel = null;
    if (state.chartOverlays.rollingAvg && glucosePoints.length >= 2) {
      const rollingPoints = glucosePoints.map((pt, idx) => {
        let sum = 0;
        let cnt = 0;
        for (let j = idx; j >= 0; j -= 1) {
          const prev = glucosePoints[j];
          if (pt.timestamp - prev.timestamp > rollingWindowMs) break;
          sum += prev.glucoseMgDl;
          cnt += 1;
        }
        const avgVal = cnt > 0 ? sum / cnt : pt.glucoseMgDl;
        rollingByEntryId.set(pt.id, { avg: Math.round(avgVal), days: rollingWindowDays });
        return { ts: pt.timestamp, val: avgVal };
      });
      const rollingPathD = rollingPoints
        .map(
          (rp, i) =>
            `${i === 0 ? 'M' : 'L'} ${toX(rp.ts).toFixed(1)} ${toY(rp.val).toFixed(1)}`,
        )
        .join(' ');
      parts.push(
        `<path d="${rollingPathD}" fill="none" stroke="#ea580c" stroke-width="2.75" stroke-opacity="0.88" stroke-linejoin="round" stroke-linecap="round" pointer-events="none" />`,
      );
      const lastRp = rollingPoints[rollingPoints.length - 1];
      pendingRollingLabel = {
        cx: Math.max(pad.left + 30, Math.min(pad.left + plotW - 30, toX(lastRp.ts))),
        anchorY: toY(lastRp.val),
        text: `${rollingWindowDays}d ${Math.round(lastRp.val)}`,
      };
    }

    // Blood Sugar Point Markers (plotted at entry.timestamp / readingTimestamp)
    glucosePoints.forEach((entry) => {
      const x = toX(entry.timestamp);
      const y = toY(entry.glucoseMgDl);
      const st = getGlucoseStatus(entry.glucoseMgDl, entry.context);
      const isInspected = state.inspectedId === entry.id && !state.inspectedFactor;
      const isFasting = isFastingEntry(entry);
      const fastingHalo = isFasting
        ? `<circle cx="${x}" cy="${y}" r="${isInspected ? 11 : 8.5}" fill="none" stroke="#0284c7" stroke-width="1.75" />`
        : '';
      parts.push(`
        <g class="chart-hit-target" data-entry-id="${entry.id}" data-factor-key="" style="cursor:pointer;">
          ${fastingHalo}
          <circle cx="${x}" cy="${y}" r="${isInspected ? 8 : 5.5}" fill="${st.color}" stroke="#ffffff" stroke-width="2" />
          <circle cx="${x}" cy="${y}" r="18" fill="transparent" />
        </g>
      `);
    });

    // Crisp Fasting Duration Callout Badges & Trend Pill (collision-avoided with generous vertical clearance)
    const occupiedLabelBoxes = [];
    const boxesOverlap = (a, b, padX = 6, padY = 4) =>
      a.left - padX < b.right &&
      a.right + padX > b.left &&
      a.top - padY < b.bottom &&
      a.bottom + padY > b.top;

    const orderedBadges = [...fastingDriverOverlays].sort(
      (a, b) => Number(b.isInspectedFasting) - Number(a.isInspectedFasting) || a.fx - b.fx,
    );
    orderedBadges.forEach(({ fx, fy, label, isInspectedFasting }) => {
      const labelW = Math.max(36, label.length * 7 + 12);
      const labelH = 18;
      const boxLeft = Math.max(pad.left + 2, Math.min(pad.left + plotW - labelW - 2, fx - labelW / 2));
      const aboveTop = Math.max(4, fy - 33);
      const belowTop = fy + 15;
      const aboveBox = { left: boxLeft, right: boxLeft + labelW, top: aboveTop, bottom: aboveTop + labelH };
      const belowBox = { left: boxLeft, right: boxLeft + labelW, top: belowTop, bottom: belowTop + labelH };

      let chosenBox = null;
      if (!occupiedLabelBoxes.some((b) => boxesOverlap(aboveBox, b))) {
        chosenBox = aboveBox;
      } else if (
        belowBox.bottom <= pad.top + plotH - 4 &&
        !occupiedLabelBoxes.some((b) => boxesOverlap(belowBox, b))
      ) {
        chosenBox = belowBox;
      } else if (isInspectedFasting) {
        chosenBox = aboveBox;
      }
      if (!chosenBox) return;

      occupiedLabelBoxes.push(chosenBox);
      const textX = chosenBox.left + labelW / 2;
      const textY = chosenBox.top + 12.5;
      parts.push(
        `<rect x="${chosenBox.left.toFixed(1)}" y="${chosenBox.top.toFixed(1)}" width="${labelW}" height="${labelH}" rx="4" fill="${isInspectedFasting ? '#e0f2fe' : '#f0f9ff'}" stroke="${isInspectedFasting ? '#0284c7' : '#7dd3fc'}" stroke-width="${isInspectedFasting ? '1.3' : '1'}" pointer-events="none" />`,
      );
      parts.push(
        `<text x="${textX.toFixed(1)}" y="${textY.toFixed(1)}" text-anchor="middle" fill="#0369a1" font-size="11" font-weight="700" font-family="ui-monospace, monospace" pointer-events="none">${escapeHtml(label)}</text>`,
      );
    });

    if (pendingRollingLabel) {
      const pillW = 54;
      const pillH = 16;
      const left = pendingRollingLabel.cx - pillW / 2;
      const topAbove = Math.max(4, pendingRollingLabel.anchorY - 26);
      const topBelow = Math.min(pad.top + plotH - pillH - 4, pendingRollingLabel.anchorY + 10);
      const aboveBox = { left, right: left + pillW, top: topAbove, bottom: topAbove + pillH };
      const belowBox = { left, right: left + pillW, top: topBelow, bottom: topBelow + pillH };
      const chosen = !occupiedLabelBoxes.some((b) => boxesOverlap(aboveBox, b))
        ? aboveBox
        : !occupiedLabelBoxes.some((b) => boxesOverlap(belowBox, b))
          ? belowBox
          : aboveBox;
      parts.push(
        `<rect x="${chosen.left.toFixed(1)}" y="${chosen.top.toFixed(1)}" width="${pillW}" height="${pillH}" rx="4" fill="#fff7ed" stroke="#fdba74" stroke-width="1" pointer-events="none" />`,
      );
      parts.push(
        `<text x="${(chosen.left + pillW / 2).toFixed(1)}" y="${(chosen.top + 11.5).toFixed(1)}" text-anchor="middle" fill="#c2410c" font-size="10" font-weight="700" font-family="ui-monospace, monospace" pointer-events="none">${escapeHtml(pendingRollingLabel.text)}</text>`,
      );
    }

    // Inspected vertical crosshair
    if (inspectedEntry) {
      const crosshairTs = inspectedFactor
        ? getFactorOccurredAt(inspectedEntry, inspectedFactor) ?? inspectedEntry.timestamp
        : inspectedEntry.timestamp;
      const ix = toX(crosshairTs);
      parts.push(
        `<line x1="${ix}" y1="${pad.top}" x2="${ix}" y2="${pad.top + plotH}" stroke="#0f172a" stroke-width="1.25" stroke-dasharray="3 3" pointer-events="none" />`,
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
        renderChart({ preserveScroll: true });
      };
      node.addEventListener('pointerenter', inspectHandler);
      node.addEventListener('click', inspectHandler);
    });

    if (!preserveScroll) {
      scrollChartToRecent();
    }

    const inspectedBaseline = inspectedEntry ? rollingByEntryId.get(inspectedEntry.id) || null : null;
    renderInspector(inspectedEntry, inspectedFactor, inspectedBaseline);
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

  function renderInspector(entry, factorKey, baselineInfo = null) {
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
    const normCtx = normalizeContextName(entry.context);
    const isStandaloneMealEntry = normCtx === 'Meal' && typeof entry.glucoseMgDl !== 'number';
    const isStandaloneSnackEntry = normCtx === 'Bedtime Snack' && typeof entry.glucoseMgDl !== 'number';
    const isStandaloneActivityEntry = normCtx === 'Activity / Meds' && typeof entry.glucoseMgDl !== 'number';

    const glucoseHtml =
      typeof entry.glucoseMgDl === 'number'
        ? (() => {
            const st = getGlucoseStatus(entry.glucoseMgDl, entry.context);
            return `<strong class="tabular">${entry.glucoseMgDl} mg/dL</strong> <span class="${st.cls}">${st.glyph} ${st.label}</span> <span class="log-range-hint tabular">(${st.range.label})</span>`;
          })()
        : isStandaloneMealEntry
          ? `<strong>Meal</strong>`
          : isStandaloneSnackEntry
            ? `<strong>Bedtime Snack</strong>`
            : isStandaloneActivityEntry
              ? `<strong>Activity / Meds</strong>`
              : `<strong>Factor Log</strong>`;

    const baselineHtml =
      baselineInfo && typeof entry.glucoseMgDl === 'number'
        ? `<span class="meta-sep">·</span><span class="tabular">${baselineInfo.days}d Baseline: <strong>${baselineInfo.avg} mg/dL</strong></span>`
        : '';

    const contextLabel =
      isStandaloneMealEntry || isStandaloneSnackEntry || isStandaloneActivityEntry
        ? (entry.contextDetails?.summary || '')
        : formatContextDisplay(entry);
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

    let fastingDriversHtml = '';
    if (typeof entry.glucoseMgDl === 'number' && isFastingEntry(entry)) {
      const drivers = getFastingDrivers(entry);
      if (drivers) {
        const driverParts = [];
        if (drivers.priorFood) {
          const pf = drivers.priorFood;
          const prefix = pf.factorKey === 'bedtimeSnack' ? 'Last snack' : 'Last meal';
          const fiberTxt = pf.fiberG !== null ? ` (${pf.fiberG}g fiber)` : '';
          driverParts.push(
            `<span><strong>${prefix}:</strong> ${escapeHtml(pf.label)}${escapeHtml(fiberTxt)} at ${escapeHtml(formatShortTime(pf.ts))} · <span class="tabular">${pf.hoursFasted}h fast</span></span>`,
          );
        }
        driverParts.push(
          `<span><strong>24h Fiber:</strong> <span class="tabular">${drivers.priorFiber24hG} g</span></span>`,
        );
        if (drivers.priorExercises.length > 0) {
          const ex = drivers.priorExercises[0];
          const exNote = ex.note ? ` (${ex.note})` : '';
          driverParts.push(
            `<span><strong>24h Exercise:</strong> ${escapeHtml(`${ex.type} · ${ex.intensity} · ${ex.durationMin}m${exNote}`)}</span>`,
          );
        }
        if (drivers.overnightStates.length > 0) {
          driverParts.push(
            `<span><strong>Overnight States:</strong> ${escapeHtml(drivers.overnightStates.map((s) => s.tag).join(', '))}</span>`,
          );
        }
        fastingDriversHtml = `
          <div class="inspector-fasting-drivers">
            <span class="fasting-driver-badge">Fasting Drivers</span>
            ${driverParts.join('<span class="meta-sep">·</span>')}
          </div>
        `;
      }
    }

    el.chartInspector.innerHTML = `
      <div class="inspector-details">
        ${glucoseHtml}
        ${baselineHtml}
        ${contextHtml}
        ${factorHtml}
        ${statesHtml}
      </div>
      <span class="tabular">${timeStr}</span>
      ${fastingDriversHtml}
    `;
  }

  function formatContextDisplay(entry) {
    if (!entry.context) return '';
    const ctx = normalizeContextName(entry.context);
    const summary = entry.contextDetails?.summary;
    if (ctx === 'Stress') return summary || '';
    return summary ? `${ctx} (${summary})` : ctx;
  }

  // --- History Inline Editing & Deletion ---
  function formatCardDateTime(ts) {
    return new Date(ts).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  function isExerciseRelatedEntry(entry) {
    if (!entry) return false;
    return (
      isHourlySetEntry(entry) ||
      Boolean(entry.factors?.exercise) ||
      normalizeContextName(entry.context) === 'After Exercise'
    );
  }

  function getEntryExerciseTimestamp(entry) {
    if (!entry) return 0;
    if (isHourlySetEntry(entry)) return entry.timestamp;
    if (entry.factors?.exercise) {
      return getFactorOccurredAt(entry, 'exercise') ?? entry.timestamp;
    }
    if (normalizeContextName(entry.context) === 'After Exercise') {
      const cd = entry.contextDetails;
      if (cd?.timingUnit === 'min' && Number.isFinite(cd?.timingValue)) {
        return entry.timestamp - cd.timingValue * 60000;
      }
    }
    return entry.timestamp;
  }

  function createInlineEditDraft(entry, exerciseOnly = false) {
    const f = entry.factors || {};
    const normCtx = normalizeContextName(entry.context);
    const isStandaloneMealEntry = normCtx === 'Meal' && typeof entry.glucoseMgDl !== 'number';
    const isStandaloneSnackEntry = normCtx === 'Bedtime Snack' && typeof entry.glucoseMgDl !== 'number';
    const displayTs = isStandaloneMealEntry
      ? (getFactorOccurredAt(entry, 'food') ?? entry.timestamp)
      : isStandaloneSnackEntry
        ? (getFactorOccurredAt(entry, 'bedtimeSnack') ?? entry.timestamp)
        : entry.timestamp;

    const isSnackEntry = Boolean(f.bedtimeSnack) || normCtx === 'Bedtime Snack';
    const mealFactor = isSnackEntry ? f.bedtimeSnack : f.food;
    const hasMealSection = Boolean(f.food || f.bedtimeSnack);
    const mealItems = buildMealItemsFromFactor(
      mealFactor,
      isSnackEntry ? 'Bedtime snack' : 'Meal logged',
    );

    const cd = entry.contextDetails || {};
    const timingVal = cd.timingValue !== null && cd.timingValue !== undefined ? String(cd.timingValue) : '';
    const snackTs = isSnackEntry ? (getFactorOccurredAt(entry, 'bedtimeSnack') ?? displayTs) : displayTs;
    const exTs = getEntryExerciseTimestamp(entry);

    return {
      id: entry.id,
      exerciseOnly: Boolean(exerciseOnly),
      timestampStr: toLocalDateTimeInput(new Date(displayTs)),
      exerciseTimestampStr: toLocalDateTimeInput(new Date(exTs)),
      glucoseStr: typeof entry.glucoseMgDl === 'number' ? String(entry.glucoseMgDl) : '',
      context: normCtx || '',
      contextTimingStr: timingVal,
      contextNote: cd.note || '',
      hasMeal: hasMealSection,
      mealKind: isSnackEntry ? 'bedtimeSnack' : 'food',
      snackTimeStr: isSnackEntry ? (f.bedtimeSnack?.time || toTimeInput(new Date(snackTs))) : '',
      mealItems,
      hasExercise: Boolean(f.exercise) || Boolean(exerciseOnly),
      exerciseType: normalizeExerciseType(f.exercise?.type),
      exerciseIntensity: normalizeExerciseIntensity(f.exercise?.intensity),
      exerciseDurationStr: f.exercise?.durationMin ? String(f.exercise.durationMin) : '30',
      exerciseNote: f.exercise?.note || '',
      hasMeds: Boolean(f.otcMeds),
      medsNote: f.otcMeds?.note || '',
      hasOther: Boolean(f.other),
      otherNote: f.other?.note || '',
      states: getEntryStates(entry),
      error: '',
    };
  }

  function startInlineEdit(entryId) {
    const entry = state.entries.find((item) => item.id === entryId);
    if (!entry) return;
    state.pendingDeleteId = null;
    state.inlineEditEntryId = entry.id;
    state.inlineEditDraft = createInlineEditDraft(entry, state.historyTab === 'exercise');
    renderRecentList();
  }

  function cancelInlineEdit() {
    state.inlineEditEntryId = null;
    state.inlineEditDraft = null;
    renderRecentList();
  }

  function buildInlineContextOptions(selectedCtx) {
    const all = [
      '',
      ...BUILTIN_CONTEXTS,
      'Meal',
      'Activity / Meds',
      ...state.customFactors.map((cf) => cf.name),
    ];
    if (selectedCtx && !all.includes(selectedCtx)) all.push(selectedCtx);
    return Array.from(new Set(all))
      .map((ctx) => {
        const label = ctx || 'None (Factor only)';
        const selected = ctx === selectedCtx ? ' selected' : '';
        return `<option value="${escapeHtml(ctx)}"${selected}>${escapeHtml(label)}</option>`;
      })
      .join('');
  }

  function deleteExerciseInHistory(id) {
    const entry = state.entries.find((item) => item.id === id);
    if (!entry) return;

    if (typeof entry.glucoseMgDl === 'number') {
      state.undoSnapshot = [...state.entries];
      const nextFactors = { ...(entry.factors || {}) };
      delete nextFactors.exercise;
      const isAfterExerciseCtx = normalizeContextName(entry.context) === 'After Exercise';
      state.entries = state.entries.map((item) =>
        item.id === id
          ? {
              ...item,
              context: isAfterExerciseCtx ? '' : item.context,
              contextDetails: isAfterExerciseCtx ? null : item.contextDetails,
              factors: nextFactors,
            }
          : item,
      );
      if (state.inspectedId === id) {
        state.inspectedId = null;
        state.inspectedFactor = null;
      }
      syncHistoriesFromEntries();
      saveEntries();
      renderAll();
      syncAutoContextTiming();
      showToast('Exercise removed from reading.', true);
      return;
    }

    deleteEntry(id);
  }

  function saveInlineEdit() {
    const draft = state.inlineEditDraft;
    if (!draft) return;
    const orig = state.entries.find((e) => e.id === draft.id);
    if (!orig) {
      cancelInlineEdit();
      return;
    }

    if (draft.exerciseOnly) {
      const parsedExTs = new Date(draft.exerciseTimestampStr).getTime();
      if (!draft.exerciseTimestampStr || !Number.isFinite(parsedExTs)) {
        draft.error = 'Please set a valid exercise date and time.';
        renderRecentList();
        return;
      }

      const isSet = isHourlySetEntry(orig) && typeof orig.glucoseMgDl !== 'number';
      if (isSet) {
        const cleanNote = String(draft.exerciseNote || '').trim() || 'Hourly movement set';
        state.entries = state.entries.map((item) =>
          item.id === draft.id
            ? {
                ...item,
                timestamp: parsedExTs,
                factors: {
                  ...(item.factors || {}),
                  exercise: {
                    ...(item.factors?.exercise || {}),
                    type: 'Hourly Movement',
                    intensity: 'Moderate',
                    durationMin: item.factors?.exercise?.durationMin || 5,
                    note: cleanNote,
                    category: 'hourly_set',
                    occurredAt: parsedExTs,
                  },
                },
              }
            : item,
        );
      } else {
        const dur = Number(draft.exerciseDurationStr);
        if (!Number.isFinite(dur) || dur < 1 || dur > 600) {
          draft.error = 'Exercise duration must be between 1 and 600 minutes.';
          renderRecentList();
          return;
        }
        const updatedExercise = {
          type: normalizeExerciseType(draft.exerciseType),
          intensity: normalizeExerciseIntensity(draft.exerciseIntensity),
          durationMin: Math.round(dur),
          note: String(draft.exerciseNote || '').trim(),
          occurredAt: parsedExTs,
        };
        const isStandaloneExOnly =
          typeof orig.glucoseMgDl !== 'number' &&
          normalizeContextName(orig.context) === 'Activity / Meds' &&
          !orig.factors?.food &&
          !orig.factors?.bedtimeSnack &&
          !orig.factors?.otcMeds &&
          !orig.factors?.other &&
          getEntryStates(orig).length === 0;
        state.entries = state.entries.map((item) =>
          item.id === draft.id
            ? {
                ...item,
                timestamp: isStandaloneExOnly ? parsedExTs : item.timestamp,
                factors: {
                  ...(item.factors || {}),
                  exercise: updatedExercise,
                },
              }
            : item,
        );
      }

      state.inlineEditEntryId = null;
      state.inlineEditDraft = null;
      syncHistoriesFromEntries();
      saveEntries();
      renderAll();
      syncAutoContextTiming();
      showToast('Exercise updated.', false);
      return;
    }

    const parsedTs = new Date(draft.timestampStr).getTime();
    if (!draft.timestampStr || !Number.isFinite(parsedTs)) {
      draft.error = 'Please set a valid date and time.';
      renderRecentList();
      return;
    }

    let glucoseMgDl = null;
    const trimmedG = String(draft.glucoseStr ?? '').trim();
    if (trimmedG !== '') {
      const gVal = Number(trimmedG);
      if (!Number.isFinite(gVal) || gVal < 20 || gVal > 600) {
        draft.error = 'Blood sugar must be between 20 and 600 mg/dL.';
        renderRecentList();
        return;
      }
      glucoseMgDl = Math.round(gVal);
    }

    const effectiveContext = normalizeContextName(draft.context);
    const schema = getContextSchema(effectiveContext);

    let contextDetails = null;
    let contextTimingMin = null;
    if (schema?.timingUnit) {
      const rawTiming = String(draft.contextTimingStr ?? '').trim();
      if (rawTiming !== '') {
        const tNum = Number(rawTiming);
        const maxVal = schema.timingUnit === 'hrs' ? 72 : 720;
        if (!Number.isFinite(tNum) || tNum < 0 || tNum > maxVal) {
          draft.error = `Timing must be between 0 and ${maxVal} ${schema.timingUnit}.`;
          renderRecentList();
          return;
        }
        const cleanVal = Math.round(tNum * 10) / 10;
        if (schema.timingUnit === 'min') contextTimingMin = cleanVal;
        contextDetails = {
          timingValue: cleanVal,
          timingUnit: schema.timingUnit,
          summary: schema.formatTiming(cleanVal),
        };
      }
    }
    const cleanContextNote = String(draft.contextNote || '').trim();
    if (cleanContextNote && schema?.formatNote) {
      contextDetails = {
        ...(contextDetails || {}),
        note: cleanContextNote,
        summary: [contextDetails?.summary, schema.formatNote(cleanContextNote)]
          .filter(Boolean)
          .join(' · '),
      };
    } else if (cleanContextNote && schema?.isCustom) {
      contextDetails = {
        ...(contextDetails || {}),
        note: cleanContextNote,
        summary: cleanContextNote,
      };
    }

    const factors = {};
    if (draft.hasMeal) {
      const builtItems = [];
      for (let i = 0; i < draft.mealItems.length; i += 1) {
        const row = draft.mealItems[i];
        const rawFood = String(row.food || '').replace(/\s+/g, ' ').trim();
        const rawFiber = String(row.fiber ?? '').trim();
        if (!rawFood && !rawFiber) continue;
        const parsedQty = Number(row.qty || '1');
        if (!Number.isFinite(parsedQty) || parsedQty <= 0 || parsedQty > 1000) {
          draft.error = 'Food quantity must be greater than 0.';
          renderRecentList();
          return;
        }
        const quantity = Math.round(parsedQty * 1000) / 1000;
        const unit = normalizeFiberUnit(row.unit);
        const itemName = rawFood || 'Food item';
        let fiberG = null;
        if (rawFiber !== '') {
          const fVal = Number(rawFiber);
          if (!Number.isFinite(fVal) || fVal < 0 || fVal > 200) {
            draft.error = 'Fiber must be between 0 and 200 g.';
            renderRecentList();
            return;
          }
          fiberG = roundFiber(fVal);
        }
        if (rawFood && fiberG !== null) {
          learnPersonalFoodFiber(itemName, fiberG, quantity, unit);
        }
        builtItems.push({
          quantity,
          unit,
          itemName,
          foodName: formatFiberDisplayName(quantity, unit, itemName),
          ...(fiberG !== null ? { fiberG } : {}),
        });
      }

      const isSnack = draft.mealKind === 'bedtimeSnack' || effectiveContext === 'Bedtime Snack';
      if (isSnack) {
        const snackOccurredAt =
          glucoseMgDl !== null && draft.snackTimeStr
            ? resolveSameDayOrPreviousTs(parsedTs, draft.snackTimeStr)
            : parsedTs;
        const totalFiber = builtItems.some((it) => typeof it.fiberG === 'number')
          ? roundFiber(builtItems.reduce((s, it) => s + (it.fiberG || 0), 0))
          : null;
        factors.bedtimeSnack = {
          note: builtItems.map((it) => it.foodName).join(', ') || 'Bedtime snack',
          occurredAt: snackOccurredAt,
          ...(draft.snackTimeStr ? { time: draft.snackTimeStr } : {}),
          ...(totalFiber !== null ? { fiberG: totalFiber } : {}),
          ...(builtItems.length > 0 ? { items: builtItems } : {}),
        };
      } else {
        const foodOccurredAt =
          glucoseMgDl !== null && schema?.linkedFactor === 'food' && contextTimingMin !== null
            ? parsedTs - contextTimingMin * 60000
            : parsedTs;
        const totalFiber = builtItems.some((it) => typeof it.fiberG === 'number')
          ? roundFiber(builtItems.reduce((s, it) => s + (it.fiberG || 0), 0))
          : null;
        factors.food = {
          note: builtItems.map((it) => it.foodName).join(', ') || 'Meal logged',
          occurredAt: foodOccurredAt,
          ...(totalFiber !== null ? { fiberG: totalFiber } : {}),
          ...(builtItems.length > 0 ? { items: builtItems } : {}),
        };
      }
    }

    if (draft.hasExercise) {
      const dur = Number(draft.exerciseDurationStr);
      if (!Number.isFinite(dur) || dur < 1 || dur > 600) {
        draft.error = 'Exercise duration must be between 1 and 600 minutes.';
        renderRecentList();
        return;
      }
      const exOccurredAt =
        glucoseMgDl !== null && schema?.linkedFactor === 'exercise' && contextTimingMin !== null
          ? parsedTs - contextTimingMin * 60000
          : parsedTs;
      factors.exercise = {
        type: normalizeExerciseType(draft.exerciseType),
        intensity: normalizeExerciseIntensity(draft.exerciseIntensity),
        durationMin: Math.round(dur),
        note: String(draft.exerciseNote || '').trim(),
        occurredAt: exOccurredAt,
      };
    }

    if (draft.hasMeds) {
      const medOccurredAt =
        glucoseMgDl !== null && schema?.linkedFactor === 'otcMeds' && contextTimingMin !== null
          ? parsedTs - contextTimingMin * 60000
          : parsedTs;
      factors.otcMeds = {
        note: String(draft.medsNote || '').trim() || 'Medication taken',
        occurredAt: medOccurredAt,
      };
    }

    if (draft.hasOther) {
      factors.other = {
        note: String(draft.otherNote || '').trim() || 'Note logged',
        occurredAt: parsedTs,
      };
    }

    const states = Array.isArray(draft.states) ? [...draft.states] : [];
    if (glucoseMgDl === null && Object.keys(factors).length === 0 && !effectiveContext && states.length === 0) {
      draft.error = 'Keep a blood sugar reading or at least one context, factor, or state.';
      renderRecentList();
      return;
    }

    state.entries = state.entries.map((item) =>
      item.id === draft.id
        ? {
            ...item,
            timestamp: parsedTs,
            glucoseMgDl,
            context: effectiveContext,
            contextDetails,
            factors,
            states,
          }
        : item,
    );
    state.inlineEditEntryId = null;
    state.inlineEditDraft = null;
    syncHistoriesFromEntries();
    saveEntries();
    renderAll();
    syncAutoContextTiming();
    showToast('Entry updated.', false);
  }

  function handleRecentListInput(e) {
    const draft = state.inlineEditDraft;
    if (!draft) return;
    const field = e.target?.dataset?.inlineField;
    if (field) {
      draft[field] = e.target.value;
      draft.error = '';
      return;
    }
    const mealField = e.target?.dataset?.inlineMealField;
    if (mealField) {
      const idx = Number(e.target.dataset.rowIdx);
      const row = draft.mealItems[idx];
      if (!row) return;
      row[mealField] = e.target.value;
      draft.error = '';
      if (mealField === 'fiber') {
        row.fiberManual = true;
      } else if (mealField === 'qty') {
        row.qtyManual = true;
      } else if (mealField === 'food' && !row.fiberManual) {
        const fiberInput = el.recentLogList.querySelector(
          `[data-inline-meal-field="fiber"][data-row-idx="${idx}"]`,
        );
        const qtyVal = Number(row.qty) > 0 ? Number(row.qty) : 1;
        autoFillFiberFromFood(row.food, fiberInput, false, qtyVal, normalizeFiberUnit(row.unit));
        if (fiberInput) row.fiber = fiberInput.value;
      }
    }
  }

  function handleRecentListChange(e) {
    const draft = state.inlineEditDraft;
    if (!draft) return;
    const field = e.target?.dataset?.inlineField;
    if (field === 'hasMeal' || field === 'hasExercise' || field === 'hasMeds' || field === 'hasOther') {
      draft[field] = Boolean(e.target.checked);
      if (field === 'hasMeal' && draft.hasMeal && draft.mealItems.length === 0) {
        draft.mealItems = [createEmptyMealItem()];
      }
      renderRecentList();
      return;
    }
    if (field === 'context') {
      draft.context = normalizeContextName(e.target.value);
      if (draft.context === 'Bedtime Snack') draft.mealKind = 'bedtimeSnack';
      else if (draft.context === 'Meal') draft.mealKind = 'food';
      renderRecentList();
      return;
    }
    if (field) {
      draft[field] = e.target.value;
      return;
    }
    const mealField = e.target?.dataset?.inlineMealField;
    if (mealField) {
      const idx = Number(e.target.dataset.rowIdx);
      const row = draft.mealItems[idx];
      if (!row) return;
      row[mealField] = mealField === 'unit' ? normalizeFiberUnit(e.target.value) : e.target.value;
      if (mealField === 'unit') row.unitManual = true;
      if ((mealField === 'unit' || mealField === 'qty') && !row.fiberManual) {
        const fiberInput = el.recentLogList.querySelector(
          `[data-inline-meal-field="fiber"][data-row-idx="${idx}"]`,
        );
        const qtyVal = Number(row.qty) > 0 ? Number(row.qty) : 1;
        autoFillFiberFromFood(row.food, fiberInput, false, qtyVal, normalizeFiberUnit(row.unit));
        if (fiberInput) row.fiber = fiberInput.value;
      }
    }
  }

  function handleRecentListClick(e) {
    const actionEl = e.target.closest('[data-action], [data-inline-action]');
    if (!actionEl) return;
    const action = actionEl.dataset.action;
    const inlineAction = actionEl.dataset.inlineAction;

    if (action === 'edit') {
      startInlineEdit(actionEl.dataset.id);
      return;
    }
    if (action === 'cancel-inline-edit') {
      cancelInlineEdit();
      return;
    }
    if (action === 'save-inline-edit') {
      saveInlineEdit();
      return;
    }
    if (action === 'delete') {
      state.inlineEditEntryId = null;
      state.inlineEditDraft = null;
      state.pendingDeleteId = actionEl.dataset.id || null;
      renderRecentList();
      return;
    }
    if (action === 'cancel-delete') {
      state.pendingDeleteId = null;
      renderRecentList();
      return;
    }
    if (action === 'confirm-delete') {
      const targetId = actionEl.dataset.id;
      state.pendingDeleteId = null;
      if (state.historyTab === 'exercise') {
        deleteExerciseInHistory(targetId);
      } else {
        deleteEntry(targetId);
      }
      return;
    }

    if (!state.inlineEditDraft) return;
    if (inlineAction === 'add-meal-row') {
      state.inlineEditDraft.mealItems.push(createEmptyMealItem());
      renderRecentList();
      return;
    }
    if (inlineAction === 'remove-meal-row') {
      const idx = Number(actionEl.dataset.rowIdx);
      if (state.inlineEditDraft.mealItems.length <= 1) {
        state.inlineEditDraft.mealItems = [createEmptyMealItem()];
      } else {
        state.inlineEditDraft.mealItems = state.inlineEditDraft.mealItems.filter((_, i) => i !== idx);
      }
      renderRecentList();
      return;
    }
    if (inlineAction === 'toggle-state') {
      const tag = actionEl.dataset.stateTag;
      if (!tag) return;
      const lower = tag.toLowerCase();
      const exists = state.inlineEditDraft.states.some((t) => t.toLowerCase() === lower);
      if (exists) {
        state.inlineEditDraft.states = state.inlineEditDraft.states.filter(
          (t) => t.toLowerCase() !== lower,
        );
      } else {
        state.inlineEditDraft.states.push(tag);
      }
      renderRecentList();
    }
  }

  function renderInlineEditCard(entry) {
    const draft = state.inlineEditDraft;
    if (draft.exerciseOnly) {
      const isSetOnly = isHourlySetEntry(entry) && typeof entry.glucoseMgDl !== 'number';
      const exTypeOptions = ['Cardio', 'Strength', 'Flexibility', 'Other']
        .map((t) => `<option value="${t}"${draft.exerciseType === t ? ' selected' : ''}>${t}</option>`)
        .join('');
      const exIntOptions = ['Low', 'Moderate', 'High']
        .map((i) => `<option value="${i}"${draft.exerciseIntensity === i ? ' selected' : ''}>${i}</option>`)
        .join('');
      return `
        <article class="log-item is-editing" data-entry-id="${escapeHtml(entry.id)}">
          <div class="inline-edit-panel">
            <div class="inline-edit-grid">
              ${!isSetOnly ? `
                <label class="inline-edit-field">
                  <span class="inline-edit-label">Type</span>
                  <select class="select-input text-input-sm" data-inline-field="exerciseType">${exTypeOptions}</select>
                </label>
                <label class="inline-edit-field">
                  <span class="inline-edit-label">Intensity</span>
                  <select class="select-input text-input-sm" data-inline-field="exerciseIntensity">${exIntOptions}</select>
                </label>
                <label class="inline-edit-field">
                  <span class="inline-edit-label">Duration (min)</span>
                  <input type="number" min="1" max="600" class="text-input text-input-sm mono-input" value="${escapeHtml(draft.exerciseDurationStr)}" data-inline-field="exerciseDurationStr" />
                </label>
              ` : ''}
              <label class="inline-edit-field">
                <span class="inline-edit-label">Exercise Time</span>
                <input type="datetime-local" class="text-input text-input-sm mono-input" value="${escapeHtml(draft.exerciseTimestampStr)}" data-inline-field="exerciseTimestampStr" />
              </label>
              <label class="inline-edit-field inline-edit-field-wide">
                <span class="inline-edit-label">Note</span>
                <input type="text" class="text-input text-input-sm" value="${escapeHtml(draft.exerciseNote)}" placeholder="Optional note" data-inline-field="exerciseNote" />
              </label>
            </div>
            ${draft.error ? `<div class="inline-edit-error" role="alert">${escapeHtml(draft.error)}</div>` : ''}
            <div class="inline-edit-actions">
              <button type="button" class="btn btn-secondary btn-xs btn-xs-icon" data-action="cancel-inline-edit" data-id="${escapeHtml(entry.id)}" aria-label="Cancel editing" title="Cancel">&#10005;</button>
              <button type="button" class="btn btn-primary btn-xs btn-xs-icon" data-action="save-inline-edit" data-id="${escapeHtml(entry.id)}" aria-label="Save changes" title="Save">&#10003;</button>
            </div>
          </div>
        </article>
      `;
    }

    const schema = getContextSchema(normalizeContextName(draft.context));
    const showTiming = Boolean(schema?.timingUnit);
    const showNote = Boolean(schema?.noteLabel);
    const allStates = Array.from(new Set([...BUILTIN_STATE_TAGS, ...state.customStates, ...draft.states]));

    const mealRowsHtml = draft.mealItems
      .map((row, idx) => {
        const unitOptions = MEAL_UNITS.map(
          (u) => `<option value="${u}"${row.unit === u ? ' selected' : ''}>${u}</option>`,
        ).join('');
        return `
          <div class="inline-edit-meal-row">
            <input type="number" step="any" min="0.01" class="text-input text-input-sm mono-input" value="${escapeHtml(row.qty)}" data-inline-meal-field="qty" data-row-idx="${idx}" aria-label="Quantity" />
            <select class="select-input text-input-sm" data-inline-meal-field="unit" data-row-idx="${idx}" aria-label="Unit">${unitOptions}</select>
            <input type="text" class="text-input text-input-sm" value="${escapeHtml(row.food)}" placeholder="Food item" data-inline-meal-field="food" data-row-idx="${idx}" aria-label="Food item" />
            <input type="number" step="0.1" min="0" max="200" class="text-input text-input-sm mono-input" value="${escapeHtml(row.fiber)}" placeholder="Fiber g" data-inline-meal-field="fiber" data-row-idx="${idx}" aria-label="Fiber grams" />
            <button type="button" class="btn btn-secondary btn-xs btn-remove-inline" data-inline-action="remove-meal-row" data-row-idx="${idx}" aria-label="Remove item">&times;</button>
          </div>
        `;
      })
      .join('');

    const statesChipsHtml = allStates
      .map((tag) => {
        const isSel = draft.states.some((s) => s.toLowerCase() === tag.toLowerCase());
        return `<button type="button" class="inline-state-chip${isSel ? ' is-selected' : ''}" data-inline-action="toggle-state" data-state-tag="${escapeHtml(tag)}">${escapeHtml(tag)}</button>`;
      })
      .join('');

    const exTypeOptions = ['Cardio', 'Strength', 'Hourly Movement', 'Flexibility', 'Other']
      .map((t) => `<option value="${t}"${draft.exerciseType === t ? ' selected' : ''}>${t}</option>`)
      .join('');
    const exIntOptions = ['Low', 'Moderate', 'High']
      .map((i) => `<option value="${i}"${draft.exerciseIntensity === i ? ' selected' : ''}>${i}</option>`)
      .join('');

    return `
      <article class="log-item is-editing" data-entry-id="${escapeHtml(entry.id)}">
        <div class="inline-edit-panel">
          <div class="inline-edit-grid">
            <label class="inline-edit-field">
              <span class="inline-edit-label">Date &amp; Time</span>
              <input type="datetime-local" class="text-input text-input-sm mono-input" value="${escapeHtml(draft.timestampStr)}" data-inline-field="timestampStr" />
            </label>
            <label class="inline-edit-field">
              <span class="inline-edit-label">Blood Sugar (mg/dL)</span>
              <input type="number" min="20" max="600" step="1" class="text-input text-input-sm mono-input" value="${escapeHtml(draft.glucoseStr)}" placeholder="Optional" data-inline-field="glucoseStr" />
            </label>
            <label class="inline-edit-field">
              <span class="inline-edit-label">Context</span>
              <select class="select-input text-input-sm" data-inline-field="context">${buildInlineContextOptions(draft.context)}</select>
            </label>
            ${showTiming ? `
              <label class="inline-edit-field">
                <span class="inline-edit-label">${schema.timingUnit === 'hrs' ? 'Hours fasted' : 'Offset (min)'}</span>
                <input type="number" min="0" step="any" class="text-input text-input-sm mono-input" value="${escapeHtml(draft.contextTimingStr)}" data-inline-field="contextTimingStr" />
              </label>
            ` : ''}
            ${showNote ? `
              <label class="inline-edit-field inline-edit-field-wide">
                <span class="inline-edit-label">${escapeHtml(schema.noteLabel)}</span>
                <input type="text" class="text-input text-input-sm" value="${escapeHtml(draft.contextNote)}" data-inline-field="contextNote" />
              </label>
            ` : ''}
          </div>

          <div class="inline-edit-section">
            <div class="inline-edit-section-head">
              <label class="inline-edit-check">
                <input type="checkbox" data-inline-field="hasMeal"${draft.hasMeal ? ' checked' : ''} />
                <span>${draft.mealKind === 'bedtimeSnack' ? 'Bedtime Snack' : 'Meal / Food'}</span>
              </label>
              ${draft.hasMeal && draft.mealKind === 'bedtimeSnack' ? `
                <input type="time" class="text-input text-input-sm mono-input" style="width:116px;" value="${escapeHtml(draft.snackTimeStr)}" data-inline-field="snackTimeStr" aria-label="Snack time" />
              ` : ''}
              ${draft.hasMeal ? `<button type="button" class="btn btn-secondary btn-xs" data-inline-action="add-meal-row">+ Food</button>` : ''}
            </div>
            ${draft.hasMeal ? `<div class="inline-edit-meal-rows">${mealRowsHtml}</div>` : ''}
          </div>

          <div class="inline-edit-section">
            <div class="inline-edit-section-head">
              <label class="inline-edit-check">
                <input type="checkbox" data-inline-field="hasExercise"${draft.hasExercise ? ' checked' : ''} />
                <span>Exercise</span>
              </label>
            </div>
            ${draft.hasExercise ? `
              <div class="inline-edit-grid">
                <label class="inline-edit-field">
                  <span class="inline-edit-label">Type</span>
                  <select class="select-input text-input-sm" data-inline-field="exerciseType">${exTypeOptions}</select>
                </label>
                <label class="inline-edit-field">
                  <span class="inline-edit-label">Intensity</span>
                  <select class="select-input text-input-sm" data-inline-field="exerciseIntensity">${exIntOptions}</select>
                </label>
                <label class="inline-edit-field">
                  <span class="inline-edit-label">Minutes</span>
                  <input type="number" min="1" max="600" class="text-input text-input-sm mono-input" value="${escapeHtml(draft.exerciseDurationStr)}" data-inline-field="exerciseDurationStr" />
                </label>
                <label class="inline-edit-field">
                  <span class="inline-edit-label">Note</span>
                  <input type="text" class="text-input text-input-sm" value="${escapeHtml(draft.exerciseNote)}" data-inline-field="exerciseNote" />
                </label>
              </div>
            ` : ''}
          </div>

          <div class="inline-edit-section">
            <div class="inline-edit-section-head">
              <label class="inline-edit-check">
                <input type="checkbox" data-inline-field="hasMeds"${draft.hasMeds ? ' checked' : ''} />
                <span>OTC / Medication</span>
              </label>
            </div>
            ${draft.hasMeds ? `<input type="text" class="text-input text-input-sm" value="${escapeHtml(draft.medsNote)}" placeholder="Medication note" data-inline-field="medsNote" />` : ''}
          </div>

          <div class="inline-edit-section">
            <div class="inline-edit-section-head">
              <label class="inline-edit-check">
                <input type="checkbox" data-inline-field="hasOther"${draft.hasOther ? ' checked' : ''} />
                <span>Other Note</span>
              </label>
            </div>
            ${draft.hasOther ? `<input type="text" class="text-input text-input-sm" value="${escapeHtml(draft.otherNote)}" placeholder="Note" data-inline-field="otherNote" />` : ''}
          </div>

          <div class="inline-edit-section">
            <span class="inline-edit-label">States / Symptoms</span>
            <div class="inline-edit-states">${statesChipsHtml}</div>
          </div>

          ${draft.error ? `<div class="inline-edit-error" role="alert">${escapeHtml(draft.error)}</div>` : ''}

          <div class="inline-edit-actions">
            <button type="button" class="btn btn-secondary btn-xs btn-xs-icon" data-action="cancel-inline-edit" data-id="${escapeHtml(entry.id)}" aria-label="Cancel editing" title="Cancel">&#10005;</button>
            <button type="button" class="btn btn-primary btn-xs btn-xs-icon" data-action="save-inline-edit" data-id="${escapeHtml(entry.id)}" aria-label="Save changes" title="Save">&#10003;</button>
          </div>
        </div>
      </article>
    `;
  }

  function getHistoryTabLabel(tabKey) {
    if (tabKey === 'glucose') return 'Blood Sugar';
    if (tabKey === 'fiber') return 'Fiber';
    if (tabKey === 'exercise') return 'Exercise';
    return 'All';
  }

  function syncHistoryTabsUI() {
    el.historySubtabBtns.forEach((btn) => {
      const isSelected = (btn.dataset.historyTab || 'all') === state.historyTab;
      btn.classList.toggle('is-selected', isSelected);
      btn.setAttribute('aria-selected', String(isSelected));
    });
    if (el.historyPrintBtn) {
      const label = getHistoryTabLabel(state.historyTab);
      el.historyPrintBtn.setAttribute('aria-label', `Print ${label} history`);
    }
  }

  function getEntryTotalFiber(entry) {
    const f = entry?.factors || {};
    let total = 0;
    ['food', 'bedtimeSnack'].forEach((key) => {
      const factor = f[key];
      if (!factor) return;
      if (typeof factor.fiberG === 'number' && Number.isFinite(factor.fiberG) && factor.fiberG > 0) {
        total += factor.fiberG;
      } else if (Array.isArray(factor.items)) {
        factor.items.forEach((it) => {
          if (typeof it?.fiberG === 'number' && Number.isFinite(it.fiberG) && it.fiberG > 0) {
            total += it.fiberG;
          }
        });
      }
    });
    return roundFiber(total);
  }

  function getEntryExerciseColorKind(entry) {
    if (isHourlySetEntry(entry)) return 'hourly';
    const ex = entry?.factors?.exercise;
    if (ex) {
      const exType = normalizeExerciseType(ex.type);
      if (exType === 'Hourly Movement') return 'hourly';
      if (exType === 'Strength') return 'strength';
      return 'cardio';
    }
    if (normalizeContextName(entry?.context) === 'After Exercise') return 'cardio';
    return null;
  }

  function getDailyExerciseSummaryList() {
    const byDay = new Map();
    const target = state.hourlySetTarget || DEFAULT_HOURLY_SET_TARGET;

    state.entries.forEach((entry) => {
      if (!isExerciseRelatedEntry(entry)) return;
      const isSet = isHourlySetEntry(entry);
      const exTs = getEntryExerciseTimestamp(entry);
      const dayKey = getLocalDayKey(exTs);
      const rec = byDay.get(dayKey) || { dayKey, setsCount: 0, workoutCount: 0, workoutMin: 0 };
      if (isSet) {
        rec.setsCount += 1;
      } else {
        rec.workoutCount += 1;
        rec.workoutMin += Math.round(Number(entry.factors?.exercise?.durationMin) || 0);
      }
      byDay.set(dayKey, rec);
    });

    return Array.from(byDay.values()).map((rec) => ({
      ...rec,
      target,
      metGoal: rec.setsCount >= target,
    }));
  }

  function formatExerciseDailySummaryLine(rec) {
    const dateStr = formatPrintDate(new Date(`${rec.dayKey}T12:00:00`).getTime());
    const setsPart = `${rec.setsCount} / ${rec.target} sets`;
    const workoutPart =
      rec.workoutCount > 0
        ? ` · ${rec.workoutCount} workout${rec.workoutCount === 1 ? '' : 's'}${rec.workoutMin > 0 ? ` (${rec.workoutMin}m)` : ''}`
        : '';
    return { dateStr, text: `${dateStr} — ${setsPart}${workoutPart}`, metGoal: rec.metGoal };
  }

  function renderCardActionButtons(entryId) {
    const isPendingDelete = state.pendingDeleteId === entryId;
    if (isPendingDelete) {
      return `
        <div class="inline-delete-confirm">
          <span class="inline-delete-prompt">Delete?</span>
          <button type="button" class="btn btn-danger-outline btn-xs btn-xs-icon" data-action="confirm-delete" data-id="${escapeHtml(entryId)}" aria-label="Confirm delete" title="Confirm">
            &#10003;
          </button>
          <button type="button" class="btn btn-secondary btn-xs btn-xs-icon" data-action="cancel-delete" data-id="${escapeHtml(entryId)}" aria-label="Cancel delete" title="Cancel">
            &#10005;
          </button>
        </div>
      `;
    }
    return `
      <button type="button" class="btn btn-secondary btn-xs btn-xs-icon" data-action="edit" data-id="${escapeHtml(entryId)}" aria-label="Edit entry" title="Edit">
        ${ICON_EDIT_SVG}
      </button>
      <button type="button" class="btn btn-danger-outline btn-xs btn-xs-icon" data-action="delete" data-id="${escapeHtml(entryId)}" aria-label="Delete entry" title="Delete">
        ${ICON_DELETE_SVG}
      </button>
    `;
  }

  // --- Recent Log List (History) ---
  function renderRecentList() {
    syncHistoryTabsUI();
    const tab = state.historyTab || 'all';
    const q = state.searchQuery;

    if (tab === 'fiber') {
      if (el.historyExerciseSummary) {
        el.historyExerciseSummary.hidden = true;
        el.historyExerciseSummary.innerHTML = '';
      }
      if (el.recentLogList) {
        el.recentLogList.hidden = true;
        el.recentLogList.innerHTML = '';
      }
      if (el.historyFiberPanel) {
        el.historyFiberPanel.hidden = false;
      }
      renderFiberSection();
      return;
    }

    if (el.historyFiberPanel) {
      el.historyFiberPanel.hidden = true;
    }
    if (el.recentLogList) {
      el.recentLogList.hidden = false;
    }

    if (el.historyExerciseSummary) {
      if (tab === 'exercise') {
        const dailySummaries = getDailyExerciseSummaryList().sort((a, b) =>
          b.dayKey.localeCompare(a.dayKey),
        );
        if (dailySummaries.length > 0) {
          el.historyExerciseSummary.hidden = false;
          el.historyExerciseSummary.innerHTML = `
            <div class="history-exercise-summary-title">Daily Hourly Sets Summary</div>
            ${dailySummaries
              .map((rec) => {
                const info = formatExerciseDailySummaryLine(rec);
                const statusHtml = info.metGoal
                  ? '<span class="print-goal-status is-met" aria-label="Met goal">&#10003;</span>'
                  : '<span class="print-goal-status is-missed" aria-label="Missed goal">&#10005;</span>';
                return `
                  <div class="history-ex-summary-row tabular">
                    <span class="history-ex-summary-line">${escapeHtml(info.text)} ${statusHtml}</span>
                  </div>
                `;
              })
              .join('')}
          `;
        } else {
          el.historyExerciseSummary.hidden = true;
          el.historyExerciseSummary.innerHTML = '';
        }
      } else {
        el.historyExerciseSummary.hidden = true;
        el.historyExerciseSummary.innerHTML = '';
      }
    }

    const sorted =
      tab === 'exercise'
        ? [...state.entries]
            .filter(isExerciseRelatedEntry)
            .sort((a, b) => getEntryExerciseTimestamp(b) - getEntryExerciseTimestamp(a))
        : [...state.entries]
            .filter((entry) => (tab === 'glucose' ? typeof entry.glucoseMgDl === 'number' : true))
            .sort((a, b) => b.timestamp - a.timestamp);

    const filtered = sorted.filter((entry) => {
      if (!q) return true;
      if (tab === 'exercise') {
        const ex = entry.factors?.exercise;
        const exText = isHourlySetEntry(entry)
          ? `hourly set ${ex?.note || ''}`
          : ex
            ? `${normalizeExerciseType(ex.type)} ${normalizeExerciseIntensity(ex.intensity)} ${ex.durationMin} min ${ex.note || ''}`
            : 'cardio after exercise';
        const dateStr = formatCardDateTime(getEntryExerciseTimestamp(entry)).toLowerCase();
        return exText.toLowerCase().includes(q) || dateStr.includes(q);
      }
      const gStr = entry.glucoseMgDl !== null && entry.glucoseMgDl !== undefined ? String(entry.glucoseMgDl) : '';
      const ctx = formatContextDisplay(entry).toLowerCase();
      const factorsStr = formatFactorParts(entry.factors, entry.timestamp, entry).join(' ').toLowerCase();
      const statesStr = getEntryStates(entry).join(' ').toLowerCase();
      const dateStr = formatCardDateTime(entry.timestamp).toLowerCase();
      return gStr.includes(q) || ctx.includes(q) || factorsStr.includes(q) || statesStr.includes(q) || dateStr.includes(q);
    });

    const tabName = getHistoryTabLabel(tab);
    el.recentCountLabel.textContent =
      tab === 'all'
        ? `${filtered.length} of ${state.entries.length} stored entries`
        : `${filtered.length} ${tabName.toLowerCase()} ${filtered.length === 1 ? 'entry' : 'entries'}`;

    if (filtered.length === 0) {
      const emptyMsg =
        state.entries.length === 0
          ? 'No entries recorded yet. Use Quick Log above or Load Sample Week below.'
          : q
            ? 'No entries match your search filter.'
            : `No ${tabName.toLowerCase()} entries recorded yet.`;
      el.recentLogList.innerHTML = `<div class="log-empty">${emptyMsg}</div>`;
      return;
    }

    el.recentLogList.innerHTML = filtered
      .map((entry) => {
        if (state.inlineEditEntryId === entry.id && state.inlineEditDraft) {
          return renderInlineEditCard(entry);
        }

        const actionsHtml = renderCardActionButtons(entry.id);

        if (tab === 'exercise') {
          const isHourly = isHourlySetEntry(entry);
          const exKind = getEntryExerciseColorKind(entry);
          const exRowClass = exKind ? ` log-ex-${exKind}` : '';
          const exTs = getEntryExerciseTimestamp(entry);
          const dateTimeStr = formatCardDateTime(exTs);

          if (isHourly) {
            const noteText =
              entry.factors?.exercise?.note && entry.factors.exercise.note !== 'Hourly movement set'
                ? entry.factors.exercise.note
                : 'Hourly movement set';
            return `
              <article class="log-item${exRowClass}" data-entry-id="${escapeHtml(entry.id)}">
                <div class="log-item-line1">
                  <div class="log-item-primary">
                    <span class="ex-type-badge is-hourly">Hourly Set</span>
                  </div>
                  <div class="log-item-line1-right">${actionsHtml}</div>
                </div>
                <div class="log-item-line2 tabular">${escapeHtml(dateTimeStr)}</div>
                <div class="log-item-line3">${escapeHtml(noteText)}</div>
              </article>
            `;
          }

          const ex = entry.factors?.exercise;
          const exType = ex ? normalizeExerciseType(ex.type) : 'Cardio';
          const badgeCls =
            exType === 'Strength'
              ? 'is-strength'
              : exType === 'Hourly Movement'
                ? 'is-hourly'
                : 'is-cardio';
          const primaryLabel = ex?.note ? ex.note : 'Workout';
          const line3Text = ex
            ? (() => {
                const exInt = normalizeExerciseIntensity(ex.intensity);
                const noteSuffix = ex.note ? ` — ${ex.note}` : '';
                return `Exercise: ${exType} · ${exInt} · ${ex.durationMin} min${noteSuffix}`;
              })()
            : `${exType} · After exercise`;

          return `
            <article class="log-item${exRowClass}" data-entry-id="${escapeHtml(entry.id)}">
              <div class="log-item-line1">
                <div class="log-item-primary">
                  <span class="log-factor-only">${escapeHtml(primaryLabel)}</span>
                  <span class="ex-type-badge ${badgeCls}">${escapeHtml(exType)}</span>
                </div>
                <div class="log-item-line1-right">${actionsHtml}</div>
              </div>
              <div class="log-item-line2 tabular">${escapeHtml(dateTimeStr)}</div>
              <div class="log-item-line3">${escapeHtml(line3Text)}</div>
            </article>
          `;
        }

        const normCtx = normalizeContextName(entry.context);
        const isHourly = isHourlySetEntry(entry);
        const isStandaloneMealEntry = normCtx === 'Meal' && typeof entry.glucoseMgDl !== 'number';
        const isStandaloneSnackEntry = normCtx === 'Bedtime Snack' && typeof entry.glucoseMgDl !== 'number';
        const isStandaloneActivityEntry = normCtx === 'Activity / Meds' && typeof entry.glucoseMgDl !== 'number';
        const displayTs = isStandaloneMealEntry
          ? (getFactorOccurredAt(entry, 'food') ?? entry.timestamp)
          : isStandaloneSnackEntry
            ? (getFactorOccurredAt(entry, 'bedtimeSnack') ?? entry.timestamp)
            : entry.timestamp;
        const dateTimeStr = formatCardDateTime(displayTs);

        const exKind = getEntryExerciseColorKind(entry);
        const exRowClass = exKind ? ` log-ex-${exKind}` : '';
        const exBadgeHtml = isHourly
          ? '<span class="ex-type-badge is-hourly">Hourly Set</span>'
          : entry.factors?.exercise
            ? (() => {
                const exType = normalizeExerciseType(entry.factors.exercise.type);
                const cls = exType === 'Strength' ? 'is-strength' : 'is-cardio';
                return `<span class="ex-type-badge ${cls}">${escapeHtml(exType)}</span>`;
              })()
            : '';

        let line1LeftHtml = '';
        if (typeof entry.glucoseMgDl === 'number') {
          const st = getGlucoseStatus(entry.glucoseMgDl, entry.context);
          line1LeftHtml = `
            <span class="log-glucose">${entry.glucoseMgDl} mg/dL</span>
            <span class="${st.cls}" aria-label="${escapeHtml(st.label)}" title="${escapeHtml(st.label)}">${st.glyph}</span>
            <span class="log-range-hint tabular">(${st.range.label})</span>
            ${exBadgeHtml}
          `;
        } else if (isHourly) {
          line1LeftHtml = exBadgeHtml;
        } else if (isStandaloneMealEntry) {
          line1LeftHtml = '<span class="log-factor-only log-meal-label">Meal</span>';
        } else if (isStandaloneSnackEntry) {
          line1LeftHtml = '<span class="log-factor-only log-snack-label">Bedtime Snack</span>';
        } else if (isStandaloneActivityEntry) {
          line1LeftHtml = `<span class="log-factor-only log-activity-label">Activity / Meds</span>${exBadgeHtml}`;
        } else {
          line1LeftHtml = `<span class="log-factor-only">Factor Only</span>${exBadgeHtml}`;
        }

        let contextLabel =
          isHourly || isStandaloneMealEntry || isStandaloneSnackEntry || isStandaloneActivityEntry
            ? (entry.contextDetails?.summary || '')
            : formatContextDisplay(entry);
        if (isFastingEntry(entry) && !entry.contextDetails?.summary) {
          const hrs = getFastingDurationHours(entry);
          if (hrs !== null) {
            contextLabel = `${contextLabel} (${hrs}h fasted)`;
          }
        }

        const detailParts = [];
        if (contextLabel) detailParts.push(contextLabel);
        const factorParts = isHourly ? [] : formatFactorParts(entry.factors, entry.timestamp, entry);
        detailParts.push(...factorParts);
        const entryStates = getEntryStates(entry);
        if (entryStates.length > 0) {
          detailParts.push(`States: ${entryStates.join(', ')}`);
        }

        let line3Text = detailParts.join(' · ');
        if (!line3Text) {
          if (isHourly) line3Text = 'Hourly movement set';
          else if (isStandaloneMealEntry) line3Text = 'Meal log';
          else if (isStandaloneSnackEntry) line3Text = 'Bedtime snack';
          else if (typeof entry.glucoseMgDl === 'number') line3Text = 'General reading';
          else line3Text = 'Logged factor';
        }

        return `
          <article class="log-item${exRowClass}" data-entry-id="${escapeHtml(entry.id)}">
            <div class="log-item-line1">
              <div class="log-item-primary">${line1LeftHtml}</div>
              <div class="log-item-line1-right">${actionsHtml}</div>
            </div>
            <div class="log-item-line2 tabular">${escapeHtml(dateTimeStr)}</div>
            <div class="log-item-line3">${escapeHtml(line3Text)}</div>
          </article>
        `;
      })
      .join('');
  }

  function getFastingDurationHours(entry) {
    if (!entry) return null;
    const cd = entry.contextDetails;
    if (
      cd?.timingUnit === 'hrs' &&
      typeof cd?.timingValue === 'number' &&
      Number.isFinite(cd.timingValue) &&
      cd.timingValue >= 0
    ) {
      return roundFiber(cd.timingValue);
    }
    if (typeof cd?.summary === 'string') {
      const match = cd.summary.match(/(\d+(?:\.\d+)?)\s*h\s*fasted/i);
      if (match) {
        const parsed = Number(match[1]);
        if (Number.isFinite(parsed) && parsed >= 0) return roundFiber(parsed);
      }
    }
    if (!Number.isFinite(entry.timestamp)) return null;
    const priorFoodTs = getLatestEventTimestampBefore(
      entry.timestamp,
      entry.id,
      getEntryFoodTimestamp,
      FASTING_AUTO_WINDOW_MS,
      getStandaloneFiberTimestamps(),
    );
    if (priorFoodTs !== null) {
      const hours = roundFiber((entry.timestamp - priorFoodTs) / 3600000);
      if (Number.isFinite(hours) && hours >= 0 && hours <= 720) {
        return hours;
      }
    }
    return null;
  }

  function formatPrintDate(ts) {
    return new Date(ts).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  function renderHistoryPrintView() {
    if (!el.historyPrintTitle || !el.historyPrintMeta || !el.historyPrintBody) return;
    const tab = state.historyTab || 'all';
    const isDesc = state.printSort === 'desc';

    if (el.printSortAscBtn) {
      el.printSortAscBtn.classList.toggle('is-selected', !isDesc);
      el.printSortAscBtn.setAttribute('aria-pressed', String(!isDesc));
    }
    if (el.printSortDescBtn) {
      el.printSortDescBtn.classList.toggle('is-selected', isDesc);
      el.printSortDescBtn.setAttribute('aria-pressed', String(isDesc));
    }

    if (tab === 'fiber') {
      el.historyPrintTitle.textContent = 'GlycoTrace — Daily Fiber History';
      const totalsMap = getDailyFiberTotalsMap();
      const goal = state.fiberGoalG || DEFAULT_FIBER_GOAL_G;
      const daysChrono = Array.from(totalsMap.entries())
        .map(([dayKey, rec]) => ({ dayKey, total: roundFiber(rec.total) }))
        .sort((a, b) => a.dayKey.localeCompare(b.dayKey));

      if (daysChrono.length === 0) {
        el.historyPrintMeta.textContent = 'No fiber items logged yet.';
        el.historyPrintBody.innerHTML =
          '<ul class="print-fiber-list"><li class="print-fasting-empty">Log meals or fiber items to print or save a daily fiber summary.</li></ul>';
        if (el.printActionBtn) el.printActionBtn.disabled = true;
        return;
      }

      if (el.printActionBtn) el.printActionBtn.disabled = false;
      const firstDate = formatPrintDate(new Date(`${daysChrono[0].dayKey}T12:00:00`).getTime());
      const lastDate = formatPrintDate(
        new Date(`${daysChrono[daysChrono.length - 1].dayKey}T12:00:00`).getTime(),
      );
      const dateRange = firstDate === lastDate ? firstDate : `${firstDate} – ${lastDate}`;
      const hitCount = daysChrono.filter((d) => d.total >= goal).length;
      const missedCount = daysChrono.length - hitCount;
      const dayLabel = `${daysChrono.length} day${daysChrono.length === 1 ? '' : 's'}`;
      el.historyPrintMeta.textContent = `${dateRange} · ${dayLabel} · ${hitCount} hit, ${missedCount} missed (Goal: ${goal}g)`;

      const ordered = isDesc ? [...daysChrono].reverse() : daysChrono;
      el.historyPrintBody.innerHTML = `<ul class="print-fiber-list">${ordered
        .map(({ dayKey, total }) => {
          const dateStr = formatPrintDate(new Date(`${dayKey}T12:00:00`).getTime());
          const metGoal = total >= goal;
          const statusHtml = metGoal
            ? '<span class="print-fiber-status is-met" aria-label="Met goal">&#10003;</span>'
            : '<span class="print-fiber-status is-missed" aria-label="Missed goal">&#10005;</span>';
          return `<li class="print-fiber-item tabular">${escapeHtml(dateStr)} &mdash; <strong>${total.toFixed(1)}g</strong> / ${goal}g ${statusHtml}</li>`;
        })
        .join('')}</ul>`;
      return;
    }

    if (tab === 'glucose') {
      el.historyPrintTitle.textContent = 'GlycoTrace — Blood Sugar History';
      const readingsChrono = state.entries
        .filter((e) => typeof e.glucoseMgDl === 'number')
        .sort((a, b) => a.timestamp - b.timestamp);

      if (readingsChrono.length === 0) {
        el.historyPrintMeta.textContent = 'No blood sugar readings recorded yet.';
        el.historyPrintBody.innerHTML =
          '<ul class="print-fasting-list"><li class="print-fasting-empty">Log blood sugar readings to print or save a PDF summary.</li></ul>';
        if (el.printActionBtn) el.printActionBtn.disabled = true;
        return;
      }

      if (el.printActionBtn) el.printActionBtn.disabled = false;
      const firstDate = formatPrintDate(readingsChrono[0].timestamp);
      const lastDate = formatPrintDate(readingsChrono[readingsChrono.length - 1].timestamp);
      const dateRange = firstDate === lastDate ? firstDate : `${firstDate} – ${lastDate}`;
      const avg = Math.round(
        readingsChrono.reduce((sum, e) => sum + e.glucoseMgDl, 0) / readingsChrono.length,
      );
      const countLabel = `${readingsChrono.length} reading${readingsChrono.length === 1 ? '' : 's'}`;
      el.historyPrintMeta.textContent = `${dateRange} · ${countLabel} · Avg: ${avg} mg/dL`;

      const ordered = isDesc ? [...readingsChrono].reverse() : readingsChrono;
      el.historyPrintBody.innerHTML = `<ul class="print-fasting-list">${ordered
        .map((entry) => {
          const dateStr = formatPrintDate(entry.timestamp);
          const timeStr = formatShortTime(entry.timestamp);
          const normCtx = normalizeContextName(entry.context);
          const hrs = normCtx === 'Fasting' ? getFastingDurationHours(entry) : null;
          const ctxTxt = normCtx
            ? normCtx === 'Fasting' && hrs !== null
              ? ` · Fasting (${hrs}h)`
              : ` · ${normCtx}`
            : '';
          return `<li class="print-fasting-item tabular">${escapeHtml(dateStr)} ${escapeHtml(timeStr)} &mdash; <strong>${entry.glucoseMgDl} mg/dL</strong><span class="print-fasting-dur">${escapeHtml(ctxTxt)}</span></li>`;
        })
        .join('')}</ul>`;
      return;
    }

    if (tab === 'exercise') {
      el.historyPrintTitle.textContent = 'GlycoTrace — Exercise & Hourly Sets';
      const exChrono = state.entries
        .filter(isExerciseRelatedEntry)
        .sort((a, b) => getEntryExerciseTimestamp(a) - getEntryExerciseTimestamp(b));

      if (exChrono.length === 0) {
        el.historyPrintMeta.textContent = 'No exercise or hourly sets logged yet.';
        el.historyPrintBody.innerHTML =
          '<ul class="print-list"><li class="print-fasting-empty">Log workouts or tap +1 Set to print or save an exercise summary.</li></ul>';
        if (el.printActionBtn) el.printActionBtn.disabled = true;
        return;
      }

      if (el.printActionBtn) el.printActionBtn.disabled = false;
      const dailyList = getDailyExerciseSummaryList().sort((a, b) =>
        isDesc ? b.dayKey.localeCompare(a.dayKey) : a.dayKey.localeCompare(b.dayKey),
      );
      const totalSets = dailyList.reduce((sum, d) => sum + d.setsCount, 0);
      const totalWorkouts = dailyList.reduce((sum, d) => sum + d.workoutCount, 0);
      const hitDays = dailyList.filter((d) => d.metGoal).length;
      const target = state.hourlySetTarget || DEFAULT_HOURLY_SET_TARGET;
      el.historyPrintMeta.textContent = `${dailyList.length} day${dailyList.length === 1 ? '' : 's'} · ${totalSets} hourly sets (${hitDays} hit ${target}-set goal) · ${totalWorkouts} workout${totalWorkouts === 1 ? '' : 's'}`;

      const dailyHtml = `
        <div class="print-section-subhead">Daily Hourly Set Goal Completion</div>
        <ul class="print-list is-two-col">
          ${dailyList
            .map((rec) => {
              const info = formatExerciseDailySummaryLine(rec);
              const statusHtml = info.metGoal
                ? '<span class="print-goal-status is-met" aria-label="Met goal">&#10003;</span>'
                : '<span class="print-goal-status is-missed" aria-label="Missed goal">&#10005;</span>';
              return `<li class="print-row-item tabular">${escapeHtml(info.text)} ${statusHtml}</li>`;
            })
            .join('')}
        </ul>
      `;

      const orderedEx = isDesc ? [...exChrono].reverse() : exChrono;
      const itemsHtml = `
        <div class="print-section-subhead">Logged Activity &amp; Sets</div>
        <ul class="print-list">
          ${orderedEx
            .map((entry) => {
              const isSet = isHourlySetEntry(entry);
              const exTs = getEntryExerciseTimestamp(entry);
              const dateStr = formatPrintDate(exTs);
              const timeStr = formatShortTime(exTs);
              if (isSet) {
                const noteTxt =
                  entry.factors?.exercise?.note && entry.factors.exercise.note !== 'Hourly movement set'
                    ? ` — ${entry.factors.exercise.note}`
                    : '';
                return `<li class="print-row-item tabular">${escapeHtml(dateStr)} ${escapeHtml(timeStr)} &mdash; <span class="ex-type-badge is-hourly">Hourly Set</span>${escapeHtml(noteTxt)}</li>`;
              }
              const ex = entry.factors?.exercise;
              if (!ex) {
                return `<li class="print-row-item tabular">${escapeHtml(dateStr)} ${escapeHtml(timeStr)} &mdash; <span class="ex-type-badge is-cardio">Cardio</span> Cardio &middot; After exercise</li>`;
              }
              const exType = normalizeExerciseType(ex.type);
              const badgeCls =
                exType === 'Strength'
                  ? 'is-strength'
                  : exType === 'Hourly Movement'
                    ? 'is-hourly'
                    : 'is-cardio';
              const exInt = normalizeExerciseIntensity(ex.intensity);
              const noteTxt = ex.note ? ` — ${ex.note}` : '';
              return `<li class="print-row-item tabular">${escapeHtml(dateStr)} ${escapeHtml(timeStr)} &mdash; <span class="ex-type-badge ${badgeCls}">${escapeHtml(exType)}</span> ${escapeHtml(exInt)} &middot; ${ex.durationMin}m${escapeHtml(noteTxt)}</li>`;
            })
            .join('')}
        </ul>
      `;

      el.historyPrintBody.innerHTML = dailyHtml + itemsHtml;
      return;
    }

    // Default: 'all'
    el.historyPrintTitle.textContent = 'GlycoTrace — Full History';
    const allChrono = [...state.entries].sort((a, b) => a.timestamp - b.timestamp);
    if (allChrono.length === 0) {
      el.historyPrintMeta.textContent = 'No entries recorded yet.';
      el.historyPrintBody.innerHTML =
        '<ul class="print-list"><li class="print-fasting-empty">Log entries to print or save a PDF summary.</li></ul>';
      if (el.printActionBtn) el.printActionBtn.disabled = true;
      return;
    }

    if (el.printActionBtn) el.printActionBtn.disabled = false;
    const firstDate = formatPrintDate(allChrono[0].timestamp);
    const lastDate = formatPrintDate(allChrono[allChrono.length - 1].timestamp);
    const dateRange = firstDate === lastDate ? firstDate : `${firstDate} – ${lastDate}`;
    el.historyPrintMeta.textContent = `${dateRange} · ${allChrono.length} stored ${allChrono.length === 1 ? 'entry' : 'entries'}`;

    const orderedAll = isDesc ? [...allChrono].reverse() : allChrono;
    el.historyPrintBody.innerHTML = `<ul class="print-list">${orderedAll
      .map((entry) => {
        const dateStr = formatPrintDate(entry.timestamp);
        const timeStr = formatShortTime(entry.timestamp);
        const headline =
          typeof entry.glucoseMgDl === 'number'
            ? `<strong>${entry.glucoseMgDl} mg/dL</strong>`
            : isHourlySetEntry(entry)
              ? '<strong>Hourly Set</strong>'
              : `<strong>${escapeHtml(normalizeContextName(entry.context) || 'Entry')}</strong>`;
        const ctx =
          typeof entry.glucoseMgDl === 'number' && entry.context
            ? ` (${formatContextDisplay(entry)})`
            : '';
        const parts = isHourlySetEntry(entry)
          ? []
          : formatFactorParts(entry.factors, entry.timestamp, entry);
        const states = getEntryStates(entry);
        if (states.length > 0) parts.push(`States: ${states.join(', ')}`);
        const detailTxt = parts.length > 0 ? ` — ${parts.join(' · ')}` : '';
        return `<li class="print-row-item tabular">${escapeHtml(dateStr)} ${escapeHtml(timeStr)} &mdash; ${headline}<span class="print-row-muted">${escapeHtml(ctx)}${escapeHtml(detailTxt)}</span></li>`;
      })
      .join('')}</ul>`;
  }

  function openHistoryPrintModal() {
    if (!el.historyPrintModal) return;
    renderHistoryPrintView();
    el.historyPrintModal.hidden = false;
    if (el.closePrintBtn && typeof el.closePrintBtn.focus === 'function') {
      el.closePrintBtn.focus();
    }
  }

  function closeHistoryPrintModal() {
    if (!el.historyPrintModal) return;
    el.historyPrintModal.hidden = true;
    if (el.historyPrintBtn && typeof el.historyPrintBtn.focus === 'function') {
      el.historyPrintBtn.focus();
    }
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

  // --- Dedicated Fiber Counter Dashboard (History > Fiber) ---
  function getFiberItemKey(item) {
    return `${item.sourceType}::${item.id}::${item.itemIdx}`;
  }

  function startInlineFiberEdit(fiberKey) {
    const item = getUnifiedFiberItems().find((it) => getFiberItemKey(it) === fiberKey);
    if (!item) return;
    state.pendingFiberDeleteKey = null;
    state.inlineFiberEditKey = fiberKey;
    state.inlineFiberDraft = {
      key: fiberKey,
      id: item.id,
      itemIdx: item.itemIdx,
      sourceType: item.sourceType,
      qty: String(item.quantity ?? 1),
      unit: normalizeFiberUnit(item.unit),
      food: item.itemName || item.foodName || '',
      fiber: item.fiberG !== null && item.fiberG !== undefined ? String(item.fiberG) : '',
      timestampStr: toLocalDateTimeInput(new Date(item.timestamp)),
      fiberManual: true,
      error: '',
    };
    renderFiberSection();
  }

  function cancelInlineFiberEdit() {
    state.inlineFiberEditKey = null;
    state.inlineFiberDraft = null;
    renderFiberSection();
  }

  function saveInlineFiberEdit() {
    const draft = state.inlineFiberDraft;
    if (!draft) return;

    const parsedTs = new Date(draft.timestampStr).getTime();
    if (!draft.timestampStr || !Number.isFinite(parsedTs)) {
      draft.error = 'Please enter a valid date and time.';
      renderFiberSection();
      return;
    }

    const parsedQty = Number(draft.qty || '1');
    if (!Number.isFinite(parsedQty) || parsedQty <= 0 || parsedQty > 1000) {
      draft.error = 'Quantity must be greater than 0.';
      renderFiberSection();
      return;
    }
    const quantity = Math.round(parsedQty * 1000) / 1000;
    const unit = normalizeFiberUnit(draft.unit);
    const cleanItemName = String(draft.food || '').replace(/\s+/g, ' ').trim();
    if (!cleanItemName) {
      draft.error = 'Food name is required.';
      renderFiberSection();
      return;
    }

    const parsedFiber = Number(draft.fiber);
    if (String(draft.fiber ?? '').trim() === '' || !Number.isFinite(parsedFiber) || parsedFiber < 0 || parsedFiber > 200) {
      draft.error = 'Fiber must be between 0 and 200 g.';
      renderFiberSection();
      return;
    }
    const fiberG = roundFiber(parsedFiber);
    const displayName = formatFiberDisplayName(quantity, unit, cleanItemName);

    learnPersonalFoodFiber(cleanItemName, fiberG, quantity, unit);

    if (draft.sourceType === 'standalone') {
      state.fiberEntries = state.fiberEntries.map((rawF) => {
        if (rawF.id !== draft.id) return rawF;
        return normalizeFiberEntry({
          ...rawF,
          timestamp: parsedTs,
          quantity,
          unit,
          itemName: cleanItemName,
          foodName: displayName,
          fiberG,
        });
      });
      saveFiberEntries();
    } else if (draft.sourceType === 'glucose-food-item' || draft.sourceType === 'glucose-snack-item') {
      const factorKey = draft.sourceType === 'glucose-snack-item' ? 'bedtimeSnack' : 'food';
      state.entries = state.entries.map((entry) => {
        if (entry.id !== draft.id || !entry.factors?.[factorKey]) return entry;
        const factor = entry.factors[factorKey];
        const items = Array.isArray(factor.items) ? [...factor.items] : [];
        if (draft.itemIdx < 0 || draft.itemIdx >= items.length) return entry;
        items[draft.itemIdx] = {
          ...items[draft.itemIdx],
          quantity,
          unit,
          itemName: cleanItemName,
          foodName: displayName,
          fiberG,
        };
        const totalFiber = items.some((it) => typeof it.fiberG === 'number')
          ? roundFiber(items.reduce((sum, it) => sum + (typeof it.fiberG === 'number' ? it.fiberG : 0), 0))
          : 0;
        const nextFactor = {
          ...factor,
          items,
          note: items.map((it) => it.foodName).join(', '),
          fiberG: totalFiber,
          occurredAt: parsedTs,
        };
        if (factorKey === 'bedtimeSnack') {
          nextFactor.time = toTimeInput(new Date(parsedTs));
        }
        const normCtx = normalizeContextName(entry.context);
        const isStandaloneMeal =
          typeof entry.glucoseMgDl !== 'number' &&
          ((factorKey === 'food' && normCtx === 'Meal') ||
            (factorKey === 'bedtimeSnack' && normCtx === 'Bedtime Snack'));
        return {
          ...entry,
          timestamp: isStandaloneMeal ? parsedTs : entry.timestamp,
          factors: {
            ...entry.factors,
            [factorKey]: nextFactor,
          },
        };
      });
      syncHistoriesFromEntries();
      saveEntries();
    } else if (draft.sourceType === 'glucose-food' || draft.sourceType === 'glucose-snack') {
      const factorKey = draft.sourceType === 'glucose-snack' ? 'bedtimeSnack' : 'food';
      state.entries = state.entries.map((entry) => {
        if (entry.id !== draft.id || !entry.factors?.[factorKey]) return entry;
        const factor = entry.factors[factorKey];
        const nextItems = [
          {
            quantity,
            unit,
            itemName: cleanItemName,
            foodName: displayName,
            fiberG,
          },
        ];
        const nextFactor = {
          ...factor,
          note: displayName,
          fiberG,
          items: nextItems,
          occurredAt: parsedTs,
        };
        if (factorKey === 'bedtimeSnack') {
          nextFactor.time = toTimeInput(new Date(parsedTs));
        }
        const normCtx = normalizeContextName(entry.context);
        const isStandaloneMeal =
          typeof entry.glucoseMgDl !== 'number' &&
          ((factorKey === 'food' && normCtx === 'Meal') ||
            (factorKey === 'bedtimeSnack' && normCtx === 'Bedtime Snack'));
        return {
          ...entry,
          timestamp: isStandaloneMeal ? parsedTs : entry.timestamp,
          factors: {
            ...entry.factors,
            [factorKey]: nextFactor,
          },
        };
      });
      syncHistoriesFromEntries();
      saveEntries();
    }

    state.selectedFiberDayKey = getLocalDayKey(parsedTs);
    state.inlineFiberEditKey = null;
    state.inlineFiberDraft = null;
    renderAll();
    syncAutoContextTiming();
    showToast('Fiber item updated.', false);
  }

  function deleteFiberItemByKey(fiberKey) {
    const item = getUnifiedFiberItems().find((it) => getFiberItemKey(it) === fiberKey);
    if (!item) return;

    state.undoSnapshot = {
      entries: JSON.parse(JSON.stringify(state.entries)),
      fiberEntries: JSON.parse(JSON.stringify(state.fiberEntries)),
    };

    if (item.sourceType === 'standalone') {
      state.fiberEntries = state.fiberEntries.filter((f) => f.id !== item.id);
      if (state.inspectedId === item.id) {
        state.inspectedId = null;
        state.inspectedFactor = null;
      }
      saveFiberEntries();
      renderAll();
      syncAutoContextTiming();
      showToast('Fiber item deleted.', true);
    } else if (item.sourceType === 'glucose-food-item' || item.sourceType === 'glucose-snack-item') {
      const factorKey = item.sourceType === 'glucose-snack-item' ? 'bedtimeSnack' : 'food';
      state.entries = state.entries
        .map((entry) => {
          if (entry.id !== item.id || !entry.factors?.[factorKey]) return entry;
          const factor = entry.factors[factorKey];
          const items = Array.isArray(factor.items)
            ? factor.items.filter((_, idx) => idx !== item.itemIdx)
            : [];
          if (items.length === 0) {
            const nextFactors = { ...entry.factors };
            delete nextFactors[factorKey];
            const hasRemaining =
              typeof entry.glucoseMgDl === 'number' ||
              Object.keys(nextFactors).length > 0 ||
              getEntryStates(entry).length > 0;
            return hasRemaining ? { ...entry, factors: nextFactors } : null;
          }
          const fiberSum = items.reduce(
            (sum, it) => sum + (typeof it.fiberG === 'number' ? it.fiberG : 0),
            0,
          );
          const hasAnyFiber = items.some((it) => typeof it.fiberG === 'number');
          const nextFactor = {
            ...factor,
            items,
            note: items.map((it) => it.foodName).join(', '),
          };
          if (hasAnyFiber) {
            nextFactor.fiberG = roundFiber(fiberSum);
          } else {
            delete nextFactor.fiberG;
          }
          return {
            ...entry,
            factors: {
              ...entry.factors,
              [factorKey]: nextFactor,
            },
          };
        })
        .filter(Boolean);
      syncHistoriesFromEntries();
      saveEntries();
      renderAll();
      syncAutoContextTiming();
      showToast('Removed food item.', true);
    } else if (item.sourceType === 'glucose-food' || item.sourceType === 'glucose-snack') {
      const factorKey = item.sourceType === 'glucose-snack' ? 'bedtimeSnack' : 'food';
      state.entries = state.entries.map((entry) => {
        if (entry.id !== item.id || !entry.factors?.[factorKey]) return entry;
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
      syncHistoriesFromEntries();
      saveEntries();
      renderAll();
      syncAutoContextTiming();
      showToast('Removed fiber from meal entry.', true);
    }
  }

  function renderFiberInlineEditCard(item) {
    const draft = state.inlineFiberDraft;
    const fiberKey = getFiberItemKey(item);
    const unitOptions = MEAL_UNITS.map(
      (u) => `<option value="${u}"${draft.unit === u ? ' selected' : ''}>${u}</option>`,
    ).join('');

    return `
      <article class="log-item is-editing" data-fiber-key="${escapeHtml(fiberKey)}">
        <div class="inline-edit-panel">
          <div class="inline-edit-meal-row">
            <input type="number" step="any" min="0.01" class="text-input text-input-sm mono-input" value="${escapeHtml(draft.qty)}" data-inline-fiber-field="qty" aria-label="Quantity" />
            <select class="select-input text-input-sm" data-inline-fiber-field="unit" aria-label="Unit">${unitOptions}</select>
            <input type="text" class="text-input text-input-sm" value="${escapeHtml(draft.food)}" placeholder="Food item" data-inline-fiber-field="food" aria-label="Food item" />
            <input type="number" step="0.1" min="0" max="200" class="text-input text-input-sm mono-input" value="${escapeHtml(draft.fiber)}" placeholder="Fiber g" data-inline-fiber-field="fiber" aria-label="Fiber grams" />
          </div>
          <div class="inline-edit-grid">
            <label class="inline-edit-field">
              <span class="inline-edit-label">Date &amp; Time</span>
              <input type="datetime-local" class="text-input text-input-sm mono-input" value="${escapeHtml(draft.timestampStr)}" data-inline-fiber-field="timestampStr" />
            </label>
          </div>
          ${draft.error ? `<div class="inline-edit-error" role="alert">${escapeHtml(draft.error)}</div>` : ''}
          <div class="inline-edit-actions">
            <button type="button" class="btn btn-secondary btn-xs btn-xs-icon" data-fiber-action="cancel-fiber-inline-edit" aria-label="Cancel editing" title="Cancel">&#10005;</button>
            <button type="button" class="btn btn-primary btn-xs btn-xs-icon" data-fiber-action="save-fiber-inline-edit" aria-label="Save changes" title="Save">&#10003;</button>
          </div>
        </div>
      </article>
    `;
  }

  function handleFiberListAction(e) {
    const actionBtn = e.target.closest('[data-fiber-action]');
    if (!actionBtn) return;
    const action = actionBtn.dataset.fiberAction;
    const fiberKey = actionBtn.dataset.fiberKey || '';

    if (action === 'edit') {
      if (fiberKey) startInlineFiberEdit(fiberKey);
      return;
    }
    if (action === 'cancel-fiber-inline-edit') {
      cancelInlineFiberEdit();
      return;
    }
    if (action === 'save-fiber-inline-edit') {
      saveInlineFiberEdit();
      return;
    }
    if (action === 'delete') {
      state.inlineFiberEditKey = null;
      state.inlineFiberDraft = null;
      state.pendingFiberDeleteKey = fiberKey || null;
      renderFiberSection();
      return;
    }
    if (action === 'cancel-fiber-delete') {
      state.pendingFiberDeleteKey = null;
      renderFiberSection();
      return;
    }
    if (action === 'confirm-fiber-delete') {
      state.pendingFiberDeleteKey = null;
      if (fiberKey) {
        deleteFiberItemByKey(fiberKey);
      }
    }
  }

  function handleFiberListInput(e) {
    const draft = state.inlineFiberDraft;
    if (!draft) return;
    const field = e.target?.dataset?.inlineFiberField;
    if (!field) return;
    draft[field] = e.target.value;
    draft.error = '';

    if (field === 'fiber') {
      draft.fiberManual = true;
    } else if (field === 'food') {
      draft.fiberManual = false;
      const fiberInput = el.fiberTodayList?.querySelector('[data-inline-fiber-field="fiber"]');
      const qtyVal = Number(draft.qty) > 0 ? Number(draft.qty) : 1;
      autoFillFiberFromFood(draft.food, fiberInput, false, qtyVal, normalizeFiberUnit(draft.unit));
      if (fiberInput) draft.fiber = fiberInput.value;
    } else if (field === 'qty' && !draft.fiberManual) {
      const fiberInput = el.fiberTodayList?.querySelector('[data-inline-fiber-field="fiber"]');
      const qtyVal = Number(draft.qty) > 0 ? Number(draft.qty) : 1;
      autoFillFiberFromFood(draft.food, fiberInput, false, qtyVal, normalizeFiberUnit(draft.unit));
      if (fiberInput) draft.fiber = fiberInput.value;
    }
  }

  function handleFiberListChange(e) {
    const draft = state.inlineFiberDraft;
    if (!draft) return;
    const field = e.target?.dataset?.inlineFiberField;
    if (!field) return;
    draft[field] = field === 'unit' ? normalizeFiberUnit(e.target.value) : e.target.value;
    draft.error = '';
    if ((field === 'unit' || field === 'qty') && !draft.fiberManual) {
      const fiberInput = el.fiberTodayList?.querySelector('[data-inline-fiber-field="fiber"]');
      const qtyVal = Number(draft.qty) > 0 ? Number(draft.qty) : 1;
      autoFillFiberFromFood(draft.food, fiberInput, false, qtyVal, normalizeFiberUnit(draft.unit));
      if (fiberInput) draft.fiber = fiberInput.value;
    }
  }

  function getLocalDayKey(ts) {
    const d = new Date(ts);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function getUnifiedFiberItems() {
    const items = [];

    const resolveStructuredItem = (it) => {
      const rawName = String(it?.itemName || it?.foodName || '').replace(/\s+/g, ' ').trim();
      const parsed = parseLeadingFoodInput(rawName);
      const qty =
        Number.isFinite(Number(it?.quantity)) && Number(it.quantity) > 0
          ? Math.round(Number(it.quantity) * 1000) / 1000
          : parsed.hasLeadingQty
            ? parsed.quantity
            : 1;
      const unit = it?.unit
        ? normalizeFiberUnit(it.unit)
        : parsed.hasLeadingUnit && parsed.unit
          ? parsed.unit
          : 'serving';
      const itemName = it?.itemName
        ? String(it.itemName).replace(/\s+/g, ' ').trim()
        : parsed.hasLeadingQty || parsed.hasLeadingUnit
          ? parsed.itemName
          : rawName || 'Food item';
      const foodName = it?.foodName || formatFiberDisplayName(qty, unit, itemName);
      return { quantity: qty, unit, itemName, foodName };
    };

    state.fiberEntries.forEach((rawF) => {
      const f = normalizeFiberEntry(rawF);
      items.push({
        id: f.id,
        itemIdx: -1,
        sourceType: 'standalone',
        timestamp: f.timestamp,
        quantity: f.quantity,
        unit: f.unit,
        itemName: f.itemName,
        foodName: f.foodName,
        fiberG: roundFiber(f.fiberG),
        sourceLabel: 'Quick fiber',
      });
    });

    state.entries.forEach((entry) => {
      const f = entry.factors || {};
      if (f.food) {
        const foodTs = getFactorOccurredAt(entry, 'food') ?? entry.timestamp;
        if (Array.isArray(f.food.items) && f.food.items.length > 0) {
          f.food.items.forEach((it, idx) => {
            if (typeof it?.fiberG === 'number' && Number.isFinite(it.fiberG) && it.fiberG > 0) {
              const resolved = resolveStructuredItem(it);
              items.push({
                id: entry.id,
                itemIdx: idx,
                sourceType: 'glucose-food-item',
                timestamp: foodTs,
                quantity: resolved.quantity,
                unit: resolved.unit,
                itemName: resolved.itemName,
                foodName: resolved.foodName,
                fiberG: roundFiber(it.fiberG),
                sourceLabel: 'Meal log',
              });
            }
          });
        } else if (typeof f.food.fiberG === 'number' && Number.isFinite(f.food.fiberG) && f.food.fiberG > 0) {
          const resolved = resolveStructuredItem({ foodName: f.food.note || 'Meal logged' });
          items.push({
            id: entry.id,
            itemIdx: -1,
            sourceType: 'glucose-food',
            timestamp: foodTs,
            quantity: resolved.quantity,
            unit: resolved.unit,
            itemName: resolved.itemName,
            foodName: f.food.note || 'Meal logged',
            fiberG: roundFiber(f.food.fiberG),
            sourceLabel: 'Meal log',
          });
        }
      }
      if (f.bedtimeSnack) {
        const snackTs = getFactorOccurredAt(entry, 'bedtimeSnack') ?? entry.timestamp;
        if (Array.isArray(f.bedtimeSnack.items) && f.bedtimeSnack.items.length > 0) {
          f.bedtimeSnack.items.forEach((it, idx) => {
            if (typeof it?.fiberG === 'number' && Number.isFinite(it.fiberG) && it.fiberG > 0) {
              const resolved = resolveStructuredItem(it);
              items.push({
                id: entry.id,
                itemIdx: idx,
                sourceType: 'glucose-snack-item',
                timestamp: snackTs,
                quantity: resolved.quantity,
                unit: resolved.unit,
                itemName: resolved.itemName,
                foodName: resolved.foodName,
                fiberG: roundFiber(it.fiberG),
                sourceLabel: 'Bedtime snack',
              });
            }
          });
        } else if (typeof f.bedtimeSnack.fiberG === 'number' && Number.isFinite(f.bedtimeSnack.fiberG) && f.bedtimeSnack.fiberG > 0) {
          const resolved = resolveStructuredItem({ foodName: f.bedtimeSnack.note || 'Bedtime snack' });
          items.push({
            id: entry.id,
            itemIdx: -1,
            sourceType: 'glucose-snack',
            timestamp: snackTs,
            quantity: resolved.quantity,
            unit: resolved.unit,
            itemName: resolved.itemName,
            foodName: f.bedtimeSnack.note || 'Bedtime snack',
            fiberG: roundFiber(f.bedtimeSnack.fiberG),
            sourceLabel: 'Bedtime snack',
          });
        }
      }
    });

    return items.sort((a, b) => b.timestamp - a.timestamp);
  }

  function renderFiberSection() {
    if (!el.fiberTodayList || !el.fiberWeekSummary) return;

    const allItems = getUnifiedFiberItems();
    const todayDate = new Date();
    todayDate.setHours(12, 0, 0, 0);
    const todayKey = getLocalDayKey(todayDate.getTime());
    const yesterdayDate = new Date(todayDate);
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterdayKey = getLocalDayKey(yesterdayDate.getTime());

    const selectedDayKey = state.selectedFiberDayKey || todayKey;
    state.selectedFiberDayKey = selectedDayKey;

    if (el.fiberDayHeading) {
      if (selectedDayKey === todayKey) {
        el.fiberDayHeading.textContent = "Today's Fiber Items";
      } else if (selectedDayKey === yesterdayKey) {
        el.fiberDayHeading.textContent = "Yesterday's Fiber Items";
      } else {
        const selDate = new Date(`${selectedDayKey}T12:00:00`);
        const label = selDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        el.fiberDayHeading.textContent = `${label}'s Fiber Items`;
      }
    }

    const dayItems = allItems.filter((item) => getLocalDayKey(item.timestamp) === selectedDayKey);
    const dayTotal = roundFiber(dayItems.reduce((sum, item) => sum + item.fiberG, 0));
    const goal = state.fiberGoalG || DEFAULT_FIBER_GOAL_G;
    const pct = goal > 0 ? Math.min(100, Math.round((dayTotal / goal) * 100)) : 0;
    const rawPct = goal > 0 ? Math.round((dayTotal / goal) * 100) : 0;
    const diff = roundFiber(goal - dayTotal);

    if (el.fiberGoalInput && document.activeElement !== el.fiberGoalInput) {
      el.fiberGoalInput.value = String(goal);
    }

    el.fiberTodayTotal.textContent = `${dayTotal} g`;
    el.fiberTodayGoalMeta.textContent = `of ${goal} g goal (${rawPct}%)`;
    el.fiberTodayRemaining.textContent =
      diff > 0 ? `${diff} g remaining` : diff === 0 ? 'Goal reached' : `+${roundFiber(-diff)} g over goal`;
    el.fiberProgressFill.style.width = `${pct}%`;
    el.fiberProgressFill.classList.toggle('is-goal-met', dayTotal >= goal);

    const q = state.searchQuery;
    const filteredDayItems = dayItems.filter((item) => {
      if (!q) return true;
      const dtStr = formatCardDateTime(item.timestamp).toLowerCase();
      return (
        item.foodName.toLowerCase().includes(q) ||
        item.sourceLabel.toLowerCase().includes(q) ||
        dtStr.includes(q)
      );
    });

    el.fiberTodayCount.textContent = `${filteredDayItems.length} ${filteredDayItems.length === 1 ? 'item' : 'items'}`;
    if (state.historyTab === 'fiber' && el.recentCountLabel) {
      el.recentCountLabel.textContent = `${filteredDayItems.length} fiber ${filteredDayItems.length === 1 ? 'item' : 'items'} (${dayTotal} g)`;
    }

    if (filteredDayItems.length === 0) {
      const emptyMsg = q
        ? 'No fiber items match your search filter.'
        : selectedDayKey === todayKey
          ? 'No fiber items logged today yet. Log a Meal or Bedtime Snack in Quick Log to track daily fiber.'
          : 'No fiber items logged on this day.';
      el.fiberTodayList.innerHTML = `<div class="log-empty">${emptyMsg}</div>`;
    } else {
      el.fiberTodayList.innerHTML = filteredDayItems
        .map((item) => {
          const fiberKey = getFiberItemKey(item);
          if (state.inlineFiberEditKey === fiberKey && state.inlineFiberDraft) {
            return renderFiberInlineEditCard(item);
          }

          const dateTimeStr = formatCardDateTime(item.timestamp);
          const isPendingDelete = state.pendingFiberDeleteKey === fiberKey;
          const actionsHtml = isPendingDelete
            ? `
              <div class="inline-delete-confirm">
                <span class="inline-delete-prompt">Delete?</span>
                <button type="button" class="btn btn-danger-outline btn-xs btn-xs-icon" data-fiber-action="confirm-fiber-delete" data-fiber-key="${escapeHtml(fiberKey)}" aria-label="Confirm delete" title="Confirm">&#10003;</button>
                <button type="button" class="btn btn-secondary btn-xs btn-xs-icon" data-fiber-action="cancel-fiber-delete" data-fiber-key="${escapeHtml(fiberKey)}" aria-label="Cancel delete" title="Cancel">&#10005;</button>
              </div>
            `
            : `
              <button type="button" class="btn btn-secondary btn-xs btn-xs-icon" data-fiber-action="edit" data-fiber-key="${escapeHtml(fiberKey)}" aria-label="Edit item" title="Edit">
                ${ICON_EDIT_SVG}
              </button>
              <button type="button" class="btn btn-danger-outline btn-xs btn-xs-icon" data-fiber-action="delete" data-fiber-key="${escapeHtml(fiberKey)}" aria-label="Delete item" title="Delete">
                ${ICON_DELETE_SVG}
              </button>
            `;

          return `
            <article class="log-item" data-fiber-key="${escapeHtml(fiberKey)}">
              <div class="log-item-line1">
                <div class="log-item-primary">
                  <span class="fiber-item-name">${escapeHtml(item.foodName)}</span>
                </div>
                <div class="log-item-line1-right">
                  <span class="fiber-item-grams tabular">${item.fiberG} g</span>
                  ${actionsHtml}
                </div>
              </div>
              <div class="log-item-line2 tabular">${escapeHtml(dateTimeStr)}</div>
              <div class="log-item-line3">${escapeHtml(item.sourceLabel)}</div>
            </article>
          `;
        })
        .join('');
    }

    // 7-Day Daily Totals + Earlier Logged Days
    const totalsByDay = new Map();
    allItems.forEach((item) => {
      const k = getLocalDayKey(item.timestamp);
      totalsByDay.set(k, roundFiber((totalsByDay.get(k) || 0) + item.fiberG));
    });

    const sevenDayKeys = new Set();
    const weekRows = [];
    for (let i = 0; i < 7; i += 1) {
      const d = new Date(todayDate);
      d.setDate(d.getDate() - i);
      const dayKey = getLocalDayKey(d.getTime());
      sevenDayKeys.add(dayKey);
      const total = totalsByDay.get(dayKey) || 0;
      const barPct = goal > 0 ? Math.min(100, Math.round((total / goal) * 100)) : 0;
      const dayLabel =
        i === 0
          ? 'Today'
          : i === 1
            ? 'Yesterday'
            : d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      const isSelected = dayKey === selectedDayKey;
      weekRows.push(`
        <button type="button" class="fiber-week-row${isSelected ? ' is-selected' : ''}" data-fiber-day="${escapeHtml(dayKey)}" aria-pressed="${isSelected ? 'true' : 'false'}">
          <span class="fiber-week-day${i === 0 ? ' is-today' : ''}">${escapeHtml(dayLabel)}</span>
          <div class="fiber-week-track" aria-hidden="true">
            <div class="fiber-week-fill${total >= goal ? ' is-goal-met' : ''}" style="width: ${barPct}%;"></div>
          </div>
          <span class="fiber-week-val tabular">${total} g</span>
        </button>
      `);
    }
    el.fiberWeekSummary.innerHTML = weekRows.join('');

    if (el.fiberEarlierDaysWrap && el.fiberEarlierToggleBtn && el.fiberEarlierList) {
      const earlierDays = Array.from(totalsByDay.entries())
        .filter(([dayKey, total]) => !sevenDayKeys.has(dayKey) && total > 0)
        .sort((a, b) => b[0].localeCompare(a[0]));

      if (earlierDays.length === 0) {
        el.fiberEarlierDaysWrap.hidden = true;
        el.fiberEarlierList.hidden = true;
        el.fiberEarlierList.innerHTML = '';
      } else {
        el.fiberEarlierDaysWrap.hidden = false;
        el.fiberEarlierToggleBtn.textContent = state.showEarlierFiberDays
          ? 'Hide earlier days'
          : `Show earlier days (${earlierDays.length})`;
        el.fiberEarlierToggleBtn.setAttribute('aria-expanded', String(Boolean(state.showEarlierFiberDays)));
        if (state.showEarlierFiberDays) {
          el.fiberEarlierList.hidden = false;
          el.fiberEarlierList.innerHTML = earlierDays
            .map(([dayKey, total]) => {
              const d = new Date(`${dayKey}T12:00:00`);
              const barPct = goal > 0 ? Math.min(100, Math.round((total / goal) * 100)) : 0;
              const dayLabel = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
              const isSelected = dayKey === selectedDayKey;
              return `
                <button type="button" class="fiber-week-row${isSelected ? ' is-selected' : ''}" data-fiber-day="${escapeHtml(dayKey)}" aria-pressed="${isSelected ? 'true' : 'false'}">
                  <span class="fiber-week-day">${escapeHtml(dayLabel)}</span>
                  <div class="fiber-week-track" aria-hidden="true">
                    <div class="fiber-week-fill${total >= goal ? ' is-goal-met' : ''}" style="width: ${barPct}%;"></div>
                  </div>
                  <span class="fiber-week-val tabular">${total} g</span>
                </button>
              `;
            })
            .join('');
        } else {
          el.fiberEarlierList.hidden = true;
          el.fiberEarlierList.innerHTML = '';
        }
      }
    }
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
      {
        d: 6,
        h: 9,
        m: 45,
        g: 146,
        ctx: 'After Meal',
        offsetMin: 105,
        factors: {
          food: {
            note: '1 cup Steel-cut oats, 0.5 cup Blueberries',
            fiberG: 6.8,
            items: [
              { quantity: 1, unit: 'cup', itemName: 'Steel-cut oats', foodName: '1 cup Steel-cut oats', fiberG: 5.0 },
              { quantity: 0.5, unit: 'cup', itemName: 'Blueberries', foodName: '0.5 cup Blueberries', fiberG: 1.8 },
            ],
          },
        },
      },
      { d: 6, h: 17, m: 10, g: 118, ctx: 'Before Exercise', factors: {} },
      { d: 6, h: 18, m: 5, g: 96, ctx: 'After Exercise', offsetMin: 20, factors: { exercise: { type: 'Cardio', intensity: 'Moderate', durationMin: 35, note: 'Neighborhood walk' } } },
      { d: 6, h: 22, m: 15, g: 108, ctx: 'Before Bed', factors: {} },

      { d: 5, h: 7, m: 10, g: 98, ctx: 'Fasting', factors: {} },
      { d: 5, h: 12, m: 30, g: 105, ctx: 'Before Meal', factors: {} },
      { d: 5, h: 14, m: 15, g: 172, ctx: 'After Meal', offsetMin: 105, factors: { food: { note: 'Turkey sourdough sandwich & apple', fiberG: 7.0 } } },
      { d: 5, h: 16, m: 0, g: 164, ctx: '', factors: {}, states: ['Stress'] },
      { d: 5, h: 22, m: 30, g: 114, ctx: 'Before Bed', factors: {} },

      { d: 4, h: 7, m: 20, g: 91, ctx: 'Fasting', factors: {} },
      { d: 4, h: 11, m: 15, g: null, ctx: 'Activity / Meds', offsetMin: 0, factors: { otcMeds: { note: 'Ibuprofen 200mg' } }, states: ['Headache'] },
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
      { d: 2, h: 17, m: 30, g: null, ctx: 'Activity / Meds', offsetMin: 0, factors: { exercise: { type: 'Strength', intensity: 'Low', durationMin: 25, note: 'Mobility & core' } } },
      {
        d: 2,
        h: 21,
        m: 45,
        g: null,
        ctx: 'Bedtime Snack',
        snackTime: '21:30',
        snackNote: '1 piece Apple, 2 tbsp Almond butter',
        snackFiberG: 7.7,
        snackItems: [
          { quantity: 1, unit: 'piece', itemName: 'Apple', foodName: '1 piece Apple', fiberG: 4.4 },
          { quantity: 2, unit: 'tbsp', itemName: 'Almond butter', foodName: '2 tbsp Almond butter', fiberG: 3.3 },
        ],
      },

      { d: 1, h: 7, m: 10, g: 93, ctx: 'Fasting', factors: {} },
      { d: 1, h: 13, m: 10, g: 112, ctx: 'Before Meal', factors: {} },
      { d: 1, h: 15, m: 0, g: 162, ctx: 'After Meal', offsetMin: 110, factors: { food: { note: 'Burrito bowl with black beans', fiberG: 12.0 } } },
      { d: 1, h: 18, m: 0, g: 131, ctx: 'Before Exercise', factors: {} },
      { d: 1, h: 19, m: 0, g: 99, ctx: 'After Exercise', offsetMin: 20, factors: { exercise: { type: 'Strength', intensity: 'Moderate', durationMin: 40, note: 'Upper body weights' } } },
      {
        d: 1,
        h: 20,
        m: 15,
        g: null,
        ctx: 'Meal',
        mealTime: '20:15',
        factors: {
          food: {
            note: '1 cup Lentils, 1 cup Broccoli',
            fiberG: 20.7,
            items: [
              { quantity: 1, unit: 'cup', itemName: 'Lentils', foodName: '1 cup Lentils', fiberG: 15.6 },
              { quantity: 1, unit: 'cup', itemName: 'Broccoli', foodName: '1 cup Broccoli', fiberG: 5.1 },
            ],
          },
        },
      },
      { d: 1, h: 10, m: 30, g: null, ctx: 'Hourly Set', type: 'hourly_set', category: 'hourly_set', factors: { exercise: { type: 'Hourly Movement', intensity: 'Moderate', durationMin: 5, note: 'Hourly movement set', category: 'hourly_set' } } },
      { d: 1, h: 11, m: 30, g: null, ctx: 'Hourly Set', type: 'hourly_set', category: 'hourly_set', factors: { exercise: { type: 'Hourly Movement', intensity: 'Moderate', durationMin: 5, note: 'Hourly movement set', category: 'hourly_set' } } },

      { d: 0, h: 7, m: 15, g: 92, ctx: 'Fasting', factors: {} },
      {
        d: 0,
        h: 10,
        m: 0,
        g: 138,
        ctx: 'After Meal',
        offsetMin: 120,
        factors: {
          food: {
            note: 'Greek yogurt, 1 oz Walnuts, 1 tbsp Chia seeds',
            fiberG: 6.0,
            items: [
              { quantity: 1, unit: 'serving', itemName: 'Greek yogurt', foodName: 'Greek yogurt', fiberG: 0.0 },
              { quantity: 1, unit: 'oz', itemName: 'Walnuts', foodName: '1 oz Walnuts', fiberG: 1.9 },
              { quantity: 1, unit: 'tbsp', itemName: 'Chia seeds', foodName: '1 tbsp Chia seeds', fiberG: 4.1 },
            ],
          },
        },
      },
      { d: 0, h: 12, m: 45, g: 109, ctx: 'Medication', offsetMin: 60, factors: { otcMeds: { note: 'Daily allergy tablet (loratadine)' } } },
      { d: 0, h: 10, m: 30, g: null, ctx: 'Hourly Set', type: 'hourly_set', category: 'hourly_set', factors: { exercise: { type: 'Hourly Movement', intensity: 'Moderate', durationMin: 5, note: 'Hourly movement set', category: 'hourly_set' } } },
      { d: 0, h: 11, m: 30, g: null, ctx: 'Hourly Set', type: 'hourly_set', category: 'hourly_set', factors: { exercise: { type: 'Hourly Movement', intensity: 'Moderate', durationMin: 5, note: 'Hourly movement set', category: 'hourly_set' } } },
    ];

    templates.forEach((t, idx) => {
      const ts = makeTs(t.d, t.h, t.m);
      if (ts <= now) {
        const schema = getContextSchema(t.ctx);
        let factors = {};
        let contextDetails = null;
        let entryTs = ts;

        if (t.snackTime) {
          const snackTs = resolveBedtimeSnackTimestamp(ts, t.snackTime);
          if (t.g === null) entryTs = snackTs;
          factors = {
            bedtimeSnack: {
              time: t.snackTime,
              timestamp: snackTs,
              occurredAt: snackTs,
              note: t.snackNote || 'Bedtime snack',
              ...(Array.isArray(t.snackItems) ? { items: t.snackItems } : {}),
              ...(typeof t.snackFiberG === 'number' ? { fiberG: t.snackFiberG } : {}),
            },
          };
        } else {
          const offsetMin = typeof t.offsetMin === 'number' ? t.offsetMin : 0;
          const factorOccurredAt = ts - offsetMin * 60000;
          if (t.factors?.food) {
            factors.food = {
              ...t.factors.food,
              occurredAt: factorOccurredAt,
              ...(t.mealTime ? { time: t.mealTime } : {}),
            };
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
          id: `sample-${idx}-${entryTs}`,
          timestamp: entryTs,
          ...(t.type ? { type: t.type } : {}),
          ...(t.category ? { category: t.category } : {}),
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
      hourlySetTarget: state.hourlySetTarget,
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

        // Restore daily hourly sets target if included
        if (!Array.isArray(parsed) && typeof parsed?.hourlySetTarget === 'number') {
          const t = Number(parsed.hourlySetTarget);
          if (Number.isFinite(t) && t >= 1 && t <= 48) {
            state.hourlySetTarget = Math.round(t);
            if (el.kpiSetsGoalInput) el.kpiSetsGoalInput.value = String(state.hourlySetTarget);
            saveHourlySetTarget();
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
    state.inspectedFiberDay = null;
    state.inlineEditEntryId = null;
    state.inlineEditDraft = null;
    state.pendingDeleteId = null;
    resetForm();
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
