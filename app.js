import { demoCourse, sampleCourses, sampleLearners } from './course-data.js';
import { bindLesson, lessonView } from './learn.js';
import { bindStudio, publishedStudioCourses, studioView } from './studio.js';
import { allLessons, coursePath, isComplete, lessonPath, previewLesson } from './ui.js';
import { applyTheme, bindBackend, bindCatalog, bindCourseSections, bindNotes, courseTopic, mountCookieBanner, notesFor, notesView, openCertificateModal, openCommandPalette, openCookiePreferences, studyGoalTarget, toast } from './experience.js';
import { accountView, backendView, catalogView, courseProgressView, courseView, dashboardHeaderView, enrollmentView, footerView, gradesView, helpView, legalView, lessonShell, libraryView, lockedView, notFoundView, privacyView, refreshLessonProgress, termsView } from './views.js';

const main = document.querySelector('#main');
const header = document.querySelector('#header');
const footer = document.querySelector('#footer');
const storageKey = 'faith-learn-local-v1';
const blankLearner = () => ({
  enrolled: false,
  completed: {},
  attempts: {},
  submissions: {},
  positions: {},
  lastLesson: '',
  lastOpenedAt: 0,
});
const blankAccount = () => ({
  telegram: false,
  lessons: true,
  deadlines: true,
  results: true,
  theme: 'light',
  learnerName: '',
  marketingOptIn: false,
  subscriptionCancelled: false,
  legal: { termsAcceptedAt: '', termsVersion: '', ageConfirmed: false },
  consent: { decided: false, necessary: true, analytics: false, updatedAt: '' },
});
const defaults = () => ({ learners: {}, account: blankAccount(), savedCourses: [] });
const builtInCourses = [demoCourse, ...sampleCourses];
const courseKey = (course) => course.id || 'demo';
let state = defaults();
let notice = '';
let saveError = false;
let refreshCatalog;
let disposeCourseSections;
let studioBinding;
let focusMode = false;
let displayedRoute;
let pointerNavigation;
let coverTransition;
let pageTransition;
let lastInputWasKeyboard = false;
const accordionAnimations = new WeakMap();
const waveDelays = [0, 50, 90, 120, 140];

function rubberband(overshoot, dimension, constant = 0.55) {
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}

try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved && typeof saved === 'object') {
    state = { ...defaults(), ...saved };
    state.account = { ...blankAccount(), ...saved.account };
    state.learners = saved.learners && typeof saved.learners === 'object' && !Array.isArray(saved.learners) ? saved.learners : {};
    state.savedCourses = Array.isArray(saved.savedCourses) ? saved.savedCourses : [];
  }
} catch {
  saveError = true;
}

function persist() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    saveError = false;
  } catch {
    saveError = true;
  }
}

function learner(course, store = state) {
  const record = store.learners[courseKey(course)];
  const merged = { ...blankLearner(), ...record };
  for (const key of ['completed', 'attempts', 'submissions', 'positions']) {
    if (!merged[key] || typeof merged[key] !== 'object' || Array.isArray(merged[key])) merged[key] = {};
  }
  const lastOpened = Number(merged.lastOpenedAt);
  merged.lastOpenedAt = Number.isFinite(lastOpened) && lastOpened > 0 ? lastOpened : 0;
  return merged;
}

function allCourses() {
  return [...builtInCourses, ...publishedStudioCourses(state)];
}

function hasSampleSpace() {
  return builtInCourses.some((course) => !Object.hasOwn(state.learners, courseKey(course)));
}

function update(mutate, {render: rerender = true} = {}) {
  const draft = structuredClone(state);
  mutate(draft);
  state = draft;
  persist();
  if (rerender) render();
  return !saveError;
}

function updateLearner(course, mutate, {render = true, trackCompletion = true} = {}) {
  return update((draft) => {
    const scoped = learner(course, draft);
    const lessons = trackCompletion ? allLessons(course) : [];
    const completedBefore = new Set(lessons.filter(item => isComplete(item,scoped)).map(item => item.id));
    mutate(scoped);
    draft.learners[courseKey(course)] = scoped;
    for (const item of lessons) {
      if (completedBefore.has(item.id) || !isComplete(item,scoped)) continue;
      draft.account.studyEvents ??= [];
      const key = courseKey(course) + '/' + item.id;
      if (!draft.account.studyEvents.some(event => event.key === key)) {
        draft.account.studyEvents.push({key, at:new Date().toISOString()});
      }
    }
  }, {render});
}

function getRoute() {
  if (!location.hash || location.hash === '#main') return { page: 'catalog' };
  if (!location.hash.startsWith('#/')) return { page: 'not-found' };
  try {
    const [path, query] = location.hash.slice(2).split('?');
    const [page, entry, parent] = path.split('/').map(decodeURIComponent);
    return { page: page || 'catalog', entry, parent, params: new URLSearchParams(query) };
  } catch {
    return { page: 'not-found' };
  }
}

function navigate(path) {
  const destination = path.startsWith('#') ? path : '#/' + path.replace(/^\/+/, '');
  if (destination === location.hash) render({ focus: true });
  else location.hash = destination;
}

function rememberRoute(index, url = location.href) {
  history.replaceState({ ...history.state, faithLearnRoute: index }, '', url);
  displayedRoute = { url: location.href, index };
}

function readCatalogFilters(params, courses) {
  const topic = params?.get('topic');
  const sort = params?.get('sort');
  return {
    query: params?.get('q') || '',
    topic: courses.some(course => courseTopic(course) === topic) ? topic : '',
    sort: ['shortest', 'title'].includes(sort) ? sort : 'default',
    savedOnly: params?.get('saved') === '1',
    saved: state.savedCourses,
  };
}

function rememberCatalogFilters(filters) {
  const params = new URLSearchParams();
  if (filters.query.trim()) params.set('q', filters.query.trim());
  if (filters.topic) params.set('topic', filters.topic);
  if (filters.savedOnly) params.set('saved', '1');
  if (filters.sort !== 'default') params.set('sort', filters.sort);
  const search = params.toString();
  const hash = '#/catalog' + (search ? '?' + search : '');
  if (hash !== location.hash) rememberRoute(displayedRoute.index, hash);
}

function applyStagger(root, selector) {
  const items = [...root.querySelectorAll(selector)].filter(item => {
    if (item.hidden || item.closest('[data-page-entry], [data-page-support]')) return false;
    const {top, bottom} = item.getBoundingClientRect();
    return bottom > 0 && top < innerHeight;
  });
  let index = 1;
  items.forEach(item => {
    if (item.parentElement.closest('[data-stagger-item]')) return;
    const delay = waveDelays[Math.min(index++, waveDelays.length - 1)];
    item.style.setProperty('--delay', delay + 'ms');
    item.dataset.staggerItem = '';
  });
}

function animatePageMotion() {
  if (lastInputWasKeyboard) return;
  const heading = main.querySelector('h1');
  const lead = main.querySelector('.workspace-page-head, [data-entry-lead]') || heading;
  lead?.setAttribute('data-page-entry', '');
  const support = main.querySelector('[data-entry-support]');
  if (support && !lead?.contains(support) && !support.contains(lead)) {
    support.setAttribute('data-page-support', '');
  }
  applyStagger(
    main,
    '.course-card, .partner-strip, .catalog-stat-band, .upcoming-track-card, .apple-kpi-strip, .study-card, .study-goal, .faith-certificate-card, .note-card, .learning-empty, .assessment-course, .help-topics, .help-contact, .course-format-card, .instructor-showcase-card, .studio-workspace, .studio-outline, body:is([data-route="account"], [data-route="grades"]) .surface'
  );
}

function setPageFocus() {
  const heading = main.querySelector('h1');
  const target = heading || main;
  target.tabIndex = -1;
  target.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function setCourseSaved(course, active) {
  const key = courseKey(course);
  const saved = update(draft => {
    const courses = draft.savedCourses.filter(id => id !== key);
    draft.savedCourses = active ? [...courses, key] : courses;
  }, { render: false });
  main.querySelectorAll('[data-course-save]').forEach(button => {
    if (button.dataset.courseSave !== key) return;
    button.setAttribute('aria-pressed', String(active));
    button.setAttribute('aria-label', (active ? 'إلغاء حفظ ' : 'احفظ ') + course.title);
  });
  refreshCatalog?.(state.savedCourses);
  return saved;
}

function accountFeedback(message) {
  const feedback = main.querySelector('#account-feedback');
  feedback.dataset.tone = saveError ? 'error' : 'success';
  feedback.textContent = message;
}

function revealCurrentLesson(list) {
  const active = list?.querySelector('[aria-current="step"]');
  if (!active || !list.clientHeight) return;
  const row = active.getBoundingClientRect();
  const viewport = list.getBoundingClientRect();
  if (row.bottom > viewport.bottom || row.top < viewport.top) {
    list.scrollTop += row.top - viewport.top - 8;
  }
  return active;
}

function render({ focus = false, entrance = false } = {}) {
  studioBinding?.close();
  studioBinding = undefined;
  disposeCourseSections?.();
  const route = getRoute();
  const courses = allCourses();
  const courseId = ['course', 'progress'].includes(route.page) ? route.entry : route.parent;
  const course = courseId ? courses.find((item) => item.id === courseId) : demoCourse;
  const currentLearner = course && learner(course);
  const lessons = course ? allLessons(course) : [];
  const item = lessons.find((lesson) => lesson.id === route.entry);
  const canOpen = item && (currentLearner.enrolled || item === previewLesson(course));
  const enrolledCourses = () => courses.filter(course => state.learners[courseKey(course)]?.enrolled)
    .map(course => ({course, state: learner(course)}));
  const activeNav = route.page === 'learn' && currentLearner && !currentLearner.enrolled ? 'course' : route.page;
  document.body.classList.add('dashboard-shell');
  document.body.classList.toggle('library-page', route.page === 'library');
  document.body.classList.toggle('focus-mode', route.page === 'learn' && focusMode);
  document.body.dataset.route = route.page;
  if (header.dataset.page !== activeNav) {
    header.innerHTML = dashboardHeaderView(activeNav);
    header.dataset.page = activeNav;
  }
  applyTheme(state.account.theme);

  let markup;
  let notebook;
  switch (route.page) {
    case 'catalog':
      markup = catalogView(courses, state.savedCourses);
      break;
    case 'course':
      markup = course && lessons.length ? courseView(course, currentLearner, state.savedCourses) : notFoundView();
      break;
    case 'progress':
      markup = course && lessons.length
        ? currentLearner.enrolled ? courseProgressView(course, currentLearner) : courseView(course, currentLearner, state.savedCourses)
        : notFoundView();
      break;
    case 'library': {
      const entries = enrolledCourses();
      markup = libraryView(entries, {
        filter: route.entry === 'completed' || route.entry === 'in-progress' ? route.entry : null,
        account: state.account,
        saved: state.savedCourses,
        recommended: courses.filter(course => !learner(course).enrolled).slice(0,3),
      });
      break;
    }
    case 'notes':
      notebook = notesFor(courses.map(course => ({course,state:learner(course)})));
      markup = notesView(notebook);
      break;
    case 'grades':
      markup = gradesView(enrolledCourses());
      break;
    case 'studio':
      markup = studioView(state, demoCourse);
      break;
    case 'backend':
      markup = backendView(state, courses);
      break;
    case 'account':
      markup = accountView(state.account, hasSampleSpace());
      break;
    case 'help':
      markup = helpView();
      break;
    case 'privacy':
      markup = privacyView();
      break;
    case 'terms':
      markup = termsView();
      break;
    case 'legal':
      markup = legalView();
      break;
    case 'enroll':
      markup = course && lessons.length ? enrollmentView(course, item || lessons[0], currentLearner, state.account) : notFoundView();
      break;
    case 'learn':
      markup = item ? lessonShell(course, currentLearner, item,
        canOpen
          ? lessonView({ course, lesson: item, state: currentLearner })
          : lockedView(course, item)) : notFoundView();
      break;
    default:
      markup = notFoundView();
  }

  main.innerHTML = (saveError ?
    '<p class="container notice" role="status">تعذّر الوصول إلى تخزين المتصفح. يبقى تقدمك في الصفحة الحالية لحد ما تغلقها.</p>' : '') + markup;
  const heading = main.querySelector('h1');
  document.title = heading ? heading.textContent.trim() + ' · تعلّم مع فيث' : 'تعلّم مع فيث';
  refreshCatalog = route.page === 'catalog' ? bindCatalog(main.querySelector('.explore-page'), courses,
    readCatalogFilters(route.params, courses), rememberCatalogFilters) : undefined;
  disposeCourseSections = bindCourseSections(main);
  if (notebook) bindNotes(main, notebook);
  if (route.page === 'learn') revealCurrentLesson(main.querySelector('.workspace-side-list'));
  if (route.page === 'learn' && canOpen) {
    if (currentLearner.enrolled && focus && route.params?.get('panel') !== 'notes') {
      updateLearner(course, (draft) => {
        draft.lastLesson = item.id;
        draft.lastOpenedAt = Date.now();
      }, { render: false, trackCompletion: false });
    }
    bindLesson(main, {
      course, lesson: item, navigate, panel: route.params?.get('panel'),
      time: route.params?.get('t'),
      resumeAt: currentLearner.enrolled && route.params?.get('resume') === '1' ? currentLearner.positions?.[item.id] : null,
      getState: () => learner(course),
      update: (mutate, options) => updateLearner(course, mutate, options),
      refreshProgress: learnerState => refreshLessonProgress(main, course, learnerState),
    });
  }
  if (route.page === 'studio') studioBinding = bindStudio(main, { getState: () => state, update, demoCourse });
  if (route.page === 'backend') bindBackend(main, { getState: () => state, courses });
  main.querySelector('[data-focus-mode]')?.setAttribute('aria-pressed',String(focusMode));
  if (route.page === 'account' && notice) {
    accountFeedback(saveError ? 'تعذّر حفظ التغيير في هذا المتصفح.' : notice);
    notice = '';
  }
  if (focus) {
    setPageFocus();
  }
  if (entrance) {
    animatePageMotion();
  }
}

function openWithCover(source) {
  const url = location.href;
  const root = document.documentElement;
  let destination;
  root.setAttribute('data-cover-transition', '');
  source.style.viewTransitionName = 'faith-course-cover';
  const clear = () => {
    source.style.removeProperty('view-transition-name');
    destination?.style.removeProperty('view-transition-name');
    root.removeAttribute('data-cover-transition');
    coverTransition = null;
  };
  try {
    const transition = document.startViewTransition(() => {
      if (location.href !== url) return;
      render({focus:true, entrance:false});
      destination = main.querySelector('.course-hero img[data-course-cover]');
      if (destination?.src === source.src) destination.style.viewTransitionName = 'faith-course-cover';
    });
    coverTransition = { transition, clear };
    transition.ready.catch(() => {});
    transition.finished.then(() => {
      if (coverTransition?.transition === transition) clear();
    }, () => {
      if (coverTransition?.transition === transition) clear();
    });
  } catch {
    clear();
    render({focus:true, entrance:true});
  }
}

function slideSidebarHighlight(previousTop) {
  const rail = header.querySelector('.dashboard-primary');
  const active = rail?.querySelector('a[aria-current]');
  if (!active) return;
  const row = active.getBoundingClientRect();
  const bounds = rail.getBoundingClientRect();
  const top = row.top - bounds.top;
  const offset = previousTop - top;
  if (Math.abs(offset) < 1) return;

  const highlight = document.createElement('span');
  highlight.className = 'sidebar-highlight';
  highlight.setAttribute('aria-hidden', 'true');
  highlight.style.cssText = `
    inset-block-start: ${top}px;
    left: ${row.left - bounds.left}px;
    inline-size: ${row.width}px;
    block-size: ${row.height}px;
    --sidebar-highlight-offset: ${offset}px;
  `;
  highlight.addEventListener('animationend', () => {
    rail.removeAttribute('data-sliding-highlight');
    highlight.remove();
  }, {once:true});
  rail.setAttribute('data-sliding-highlight', '');
  rail.append(highlight);
}

window.addEventListener('hashchange', () => {
  const navigation = pointerNavigation;
  pointerNavigation = null;
  if (location.href === displayedRoute.url) return;
  const nextIndex = history.state?.faithLearnRoute ?? displayedRoute.index + 1;
  if (studioBinding?.hasPendingChanges() && !window.confirm('تريد تترك التعديلات الحالية وتطلع من الاستوديو؟')) {
    const stepsBack = displayedRoute.index - nextIndex;
    if (stepsBack) history.go(stepsBack);
    else history.replaceState(history.state, '', displayedRoute.url);
    return;
  }
  rememberRoute(nextIndex);
  if (coverTransition) {
    coverTransition.transition.skipTransition();
    coverTransition.clear();
  }
  if (pageTransition) {
    pageTransition.skipTransition();
    pageTransition = null;
  }
  const switchingLibraryFilter = header.dataset.page === 'library' && getRoute().page === 'library';
  const entrance = navigation?.hash === location.hash;
  const animate = entrance && !lastInputWasKeyboard;
  const desktopRail = animate && matchMedia('(min-width: 1020px)').matches
    ? header.querySelector('.dashboard-primary')
    : null;
  const sidebarDestination = [...(desktopRail?.querySelectorAll('a:not([aria-current])') ?? [])]
    .some(link => link.hash === location.hash);
  const previousHighlight = sidebarDestination
    ? desktopRail.querySelector('.sidebar-highlight') || desktopRail.querySelector('a[aria-current]')
    : null;
  const previousTop = previousHighlight
    ? previousHighlight.getBoundingClientRect().top - desktopRail.getBoundingClientRect().top
    : undefined;
  const supportsViewTransition = animate &&
      previousTop === undefined &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches &&
      typeof document.startViewTransition === 'function';
  if (supportsViewTransition && navigation.cover?.isConnected && navigation.cover.naturalWidth) {
    openWithCover(navigation.cover);
    return;
  }
  const url = location.href;
  const applyRoute = (fallbackMotion = false) => {
    if (location.href !== url) return;
    render({focus: !switchingLibraryFilter, entrance: animate && !switchingLibraryFilter});
    if (switchingLibraryFilter) {
      main.querySelector('.study-filters [aria-current]')?.focus({preventScroll:true});
    }
    if (fallbackMotion && switchingLibraryFilter) {
      main.querySelector('.study-enrollments, .study-filter-empty')?.setAttribute('data-route-entry', '');
    }
    if (previousTop !== undefined) slideSidebarHighlight(previousTop);
  };
  if (supportsViewTransition) {
    try {
      const transition = document.startViewTransition(applyRoute);
      pageTransition = transition;
      const clear = () => {
        if (pageTransition === transition) pageTransition = null;
      };
      transition.ready.catch(() => {});
      transition.finished.then(clear, clear);
      return;
    } catch {
      // Render directly when the browser cannot start a transition.
    }
  }
  applyRoute(animate);
});

document.addEventListener('keydown', () => {
  lastInputWasKeyboard = true;
}, { capture: true });

document.addEventListener('pointerdown', () => {
  lastInputWasKeyboard = false;
}, { capture: true });

// Smooth Measured-Height Accordion Animation (animate/RECIPES.md: 200ms var(--ease-out))
function recordConsentToServer(payload) {
  fetch('/api/backend/consent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }).catch(() => {});
}

function saveCookieConsent(nextConsent) {
  update(draft => {
    draft.account.consent = nextConsent;
  }, { render: header.dataset.page === 'account' });
  recordConsentToServer({
    termsVersion: state.account.legal?.termsVersion || '2026-11-19',
    privacyVersion: '2026-11-19',
    termsAccepted: Boolean(state.account.legal?.termsAcceptedAt),
    marketingOptIn: Boolean(state.account.marketingOptIn),
    analyticsConsent: Boolean(nextConsent.analytics),
    parentalConsent: Boolean(state.account.legal?.ageConfirmed),
  });
  toast(nextConsent.analytics ? 'تم حفظ تفضيلات الكوكيز.' : 'تم تفعيل التخزين الضروري فقط وحظر المتعقّبات.', { tone: 'success' });
}

document.addEventListener('click', (event) => {
  if (event.target.closest('[data-open-cookie-prefs]')) {
    openCookiePreferences(() => state.account.consent, saveCookieConsent);
  }
});

main.addEventListener('click', (event) => {
  if (event.detail === 0) return; // Never animate keyboard-triggered toggles
  const summary = event.target.closest('summary');
  if (!summary || event.target.closest('a, button')) return;
  const details = summary.parentElement;
  if (!(details instanceof HTMLDetailsElement) || details.classList.contains('dashboard-menu') || typeof details.animate !== 'function') return;
  event.preventDefault();
  accordionAnimations.get(details)?.cancel();
  const startHeight = details.offsetHeight;
  const isClosing = details.open;
  if (!isClosing) details.open = true;
  const endHeight = isClosing ? summary.offsetHeight : details.offsetHeight;
  details.style.overflow = 'hidden';
  const anim = details.animate(
    [{ height: startHeight + 'px' }, { height: endHeight + 'px' }],
    { duration: 200, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
  );
  accordionAnimations.set(details, anim);
  const cleanup = (finishClose) => {
    if (finishClose && isClosing) details.open = false;
    details.style.height = '';
    details.style.overflow = '';
    if (accordionAnimations.get(details) === anim) accordionAnimations.delete(details);
  };
  anim.onfinish = () => cleanup(true);
  anim.oncancel = () => cleanup(false);
});

// Momentum & Rubber-Band Drag-to-Dismiss on #outline-sheet (apple-design & emil-design-eng)
let sheetDrag = null;
main.addEventListener('pointerdown', (event) => {
  if (sheetDrag) return;
  if (event.button && event.button !== 0) return;
  const head = event.target.closest('#outline-sheet .dialog-head');
  if (!head || event.target.closest('button')) return;
  const dialog = head.closest('#outline-sheet');
  if (!dialog?.open) return;
  const now = performance.now();
  sheetDrag = { id: event.pointerId, startY: event.clientY, startTime: now, lastY: event.clientY, lastTime: now, velY: 0, dialog, dy: 0 };
  try { head.setPointerCapture?.(event.pointerId); } catch {}
});
main.addEventListener('pointermove', (event) => {
  if (!sheetDrag || event.pointerId !== sheetDrag.id) return;
  const now = performance.now();
  const dt = now - sheetDrag.lastTime;
  if (dt > 16) {
    sheetDrag.velY = (event.clientY - sheetDrag.lastY) / dt;
    sheetDrag.lastY = event.clientY;
    sheetDrag.lastTime = now;
  }
  const raw = event.clientY - sheetDrag.startY;
  const dy = raw < 0 ? -rubberband(Math.abs(raw), 240, 0.55) : raw;
  sheetDrag.dy = dy;
  sheetDrag.dialog.style.transform = `translateY(${dy.toFixed(1)}px)`;
});
const finishSheetDrag = (event) => {
  if (!sheetDrag || event.pointerId !== sheetDrag.id) return;
  const { dialog, dy, startTime, lastY, lastTime, velY } = sheetDrag;
  sheetDrag = null;
  const now = performance.now();
  const dt = now - lastTime;
  const instVelocity = dt > 4 ? (event.clientY - lastY) / dt : velY;
  const avgVelocity = dy / Math.max(1, now - startTime);
  const releaseVelocity = Math.abs(instVelocity) > Math.abs(avgVelocity) ? instVelocity : avgVelocity;
  const projected = dy + ((releaseVelocity * 1000) / 1000) * 0.992 / (1 - 0.992) * 0.18;
  dialog.style.transform = '';
  if (event.type !== 'pointercancel' && (dy > 72 || projected > 110 || (dy > 18 && releaseVelocity > 0.11))) {
    dialog.close();
  } else if (typeof dialog.animate === 'function' && Math.abs(dy) > 1) {
    dialog.animate(
      [{ transform: `translateY(${dy.toFixed(1)}px)` }, { transform: 'translateY(0)' }],
      { duration: 240, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
    );
  }
};
main.addEventListener('pointerup', finishSheetDrag);
main.addEventListener('pointercancel', finishSheetDrag);
document.addEventListener('click', event => {
  pointerNavigation = null;
  if (event.defaultPrevented || event.detail === 0 || event.button !== 0 ||
      event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const link = event.target.closest('a[href^="#/"]');
  if (!link || link.hasAttribute('target') || link.hash === location.hash) return;
  const cover = link.closest('[data-course-card], .explore-feature')?.querySelector('img[data-course-cover]');
  pointerNavigation = { hash: link.hash, cover };
});
function toggleTheme() {
  const next = state.account.theme === 'dark' ? 'light' : 'dark';
  update(draft => { draft.account.theme = next; }, { render: false });
  applyTheme(next);
  toast(next === 'dark' ? 'تم تفعيل الوضع الليلي.' : 'تم تفعيل الوضع الفاتح.', { tone: 'success' });
}

header.addEventListener('click', (event) => {
  if (event.target.closest('[data-open-command]')) {
    launchCommandPalette(false);
    return;
  }
  const menuLink = event.target.closest('.dashboard-menu nav a');
  if (menuLink) {
    const menu = menuLink.closest('.dashboard-menu');
    menu.open = false;
    if (menuLink.hash === location.hash) menu.querySelector('summary').focus({preventScroll:true});
  }
});
document.addEventListener('pointerdown', (event) => {
  const menu = header.querySelector('.dashboard-menu[open]');
  if (menu && !menu.contains(event.target)) menu.open = false;
});
document.addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && event.code === 'KeyK') {
    event.preventDefault();
    launchCommandPalette(true);
    return;
  }
  const menu = header.querySelector('.dashboard-menu[open]');
  if (event.key !== 'Escape' || !menu) return;
  menu.open = false;
  if (menu.contains(document.activeElement)) menu.querySelector('summary').focus();
});

function buildCommandItems() {
  const courses = allCourses();
  const quick = [
    { group: 'التنقل السريع', kind: 'book', title: 'كورساتي', subtitle: 'لوحة المتابعة اليومية', href: '#/library', keywords: 'dashboard library' },
    { group: 'التنقل السريع', kind: 'search', title: 'استكشف الكورسات', subtitle: 'تصفح جميع المسارات', href: '#/catalog', keywords: 'catalog explore' },
    { group: 'التنقل السريع', kind: 'note', title: 'ملاحظاتي', subtitle: 'جميع الملاحظات والعلامات الزمنية', href: '#/notes', keywords: 'notes' },
    { group: 'التنقل السريع', kind: 'chart', title: 'التقييمات', subtitle: 'الاختبارات والواجبات', href: '#/grades', keywords: 'grades quiz assignment' },
    { group: 'التنقل السريع', kind: 'settings', title: 'استوديو فيث', subtitle: 'إدارة ونشر الدروس', href: '#/studio', keywords: 'studio edit' },
    { group: 'التنقل السريع', kind: 'terminal', title: 'سحابة فيث · لوحة الباك إند', subtitle: 'مزامنة السحابة، فحص API، وتوثيق الشهادات', href: '#/backend', keywords: 'backend cloud api sync verify' },
    { group: 'التنقل السريع', kind: 'bell', title: 'الحساب والخصوصية', subtitle: 'إدارة بياناتك، الموافقات، وإلغاء الاشتراك', href: '#/account', keywords: 'account settings privacy export delete unsubscribe theme dark light mode المظهر الوضع الليلي الوضع الفاتح' },
    { group: 'التنقل السريع', kind: 'lock', title: 'سياسة الخصوصية', subtitle: 'البيانات والاحتفاظ ومنع تدريب AI', href: '#/privacy', keywords: 'privacy gdpr data retention children' },
    { group: 'التنقل السريع', kind: 'file', title: 'شروط الاستخدام والاسترداد', subtitle: 'الشروط، ١٤ يوماً للاسترداد، DMCA', href: '#/terms', keywords: 'terms refund cancel dmca uptime' },
    { group: 'التنقل السريع', kind: 'check', title: 'التراخيص والامتثال', subtitle: 'المعالجون الفرعيون، الخطوط، وتدقيق المتعقّبات', href: '#/legal', keywords: 'legal licenses subprocessors dpa audit' },
    { group: 'التنقل السريع', kind: 'file', title: 'مركز المساعدة', subtitle: 'الأسئلة الشائعة والتواصل', href: '#/help', keywords: 'help support' },
  ];
  const courseItems = courses.map(c => ({
    group: 'الكورسات',
    kind: 'book',
    title: c.title,
    subtitle: courseTopic(c) + (c.level ? ' · ' + c.level : ''),
    href: coursePath(c),
    keywords: c.subtitle || c.summary || '',
  }));
  const lessonItems = courses.flatMap(c => allLessons(c).map(l => ({
    group: 'الدروس والأنشطة',
    kind: l.type === 'video' ? 'play' : l.type === 'quiz' ? 'check' : l.type === 'assignment' ? 'task' : 'file',
    title: l.title,
    subtitle: c.title,
    href: lessonPath(l, c.id),
    keywords: c.title,
  })));
  const noteItems = courses.flatMap(c => {
    const notes = learner(c).notes || {};
    return allLessons(c).flatMap(l => {
      const val = notes[l.id];
      if (typeof val !== 'string' || !val.trim()) return [];
      return [{
        group: 'ملاحظاتي',
        kind: 'note',
        title: l.title,
        subtitle: val.trim().slice(0, 60),
        href: lessonPath(l, c.id) + '?panel=notes',
        keywords: val,
      }];
    });
  });
  return [...quick, ...courseItems, ...lessonItems, ...noteItems];
}

function launchCommandPalette(viaKeyboard) {
  openCommandPalette(buildCommandItems, item => {
    if (item?.href) navigate(item.href);
  }, { viaKeyboard });
}
document.querySelector('.skip-link').addEventListener('click', (event) => {
  event.preventDefault();
  main.focus();
});

main.addEventListener('click', (event) => {
  if (event.target.closest('[data-open-command]')) {
    launchCommandPalette(false);
    return;
  }
  if (event.target.closest('[data-open-certificate]')) {
    openCertificateModal(state.account, (name) => {
      update(draft => { draft.account.learnerName = name; }, { render: false });
    });
    return;
  }
  const save = event.target.closest('[data-course-save]');
  if (save) {
    const key = save.dataset.courseSave;
    const course = allCourses().find(course => courseKey(course) === key);
    if (!course) return;
    const active = !state.savedCourses.includes(key);
    const saved = setCourseSaved(course, active);
    if (save.closest('[data-course-card]')?.hidden) main.querySelector('[data-saved-filter]')?.focus({preventScroll: true});
    if (!saved) toast('تعذّر حفظ التغيير في المتصفح.', { tone: 'error' });
    else if (active) toast('انضاف الكورس إلى المحفوظة.', { tone: 'success' });
    else {
      toast('انشال الكورس من المحفوظة.', {
        action: {
          label: 'تراجع',
          run: () => {
            const restored = setCourseSaved(course, true);
            toast(restored ? 'رجع الكورس إلى المحفوظة.' : 'تعذّرت استعادة الكورس في المحفوظة.',
              { tone: restored ? 'success' : 'error' });
          }
        }
      });
    }
    return;
  }
  if (event.target.closest('[data-focus-mode]')) {
    focusMode = !focusMode;
    document.body.classList.toggle('focus-mode',focusMode);
    event.target.closest('button').setAttribute('aria-pressed',String(focusMode));
    return;
  }
  const trigger = event.target.closest('button[data-action]');
  if (!trigger) return;
  switch (trigger.dataset.action) {
    case 'toggle-theme':
      toggleTheme();
      break;
    case 'outline': {
      const dialog = main.querySelector('#outline-sheet');
      if (!dialog || dialog.open) break;
      dialog.addEventListener('close', () => {
        if (trigger.isConnected) trigger.focus({preventScroll: true});
      }, {once: true});
      dialog.showModal();
      revealCurrentLesson(dialog.querySelector('.outline-sheet-body'))?.focus({preventScroll: true});
      break;
    }
    case 'enroll': {
      const { entry, parent } = getRoute();
      const course = parent ? allCourses().find((item) => item.id === parent) : demoCourse;
      if (!course) break;
      const lessons = allLessons(course);
      const target = lessons.find((item) => item.id === entry) || lessons[0];
      const saved = updateLearner(course, (draft) => { draft.enrolled = true; draft.lastLesson = target.id; },
        { render: false, trackCompletion: false });
      navigate(lessonPath(target, course.id));
      toast(saved ? 'تم تسجيلك بالكورس.' : 'التسجيل لهالجلسة. تعذّر حفظه بالمتصفح.',
        { tone: saved ? 'success' : 'warning' });
      break;
    }
    case 'load-samples':
      if (hasSampleSpace()) {
        const saved = update((draft) => {
          for (const [id, record] of Object.entries(sampleLearners())) {
            if (!Object.hasOwn(draft.learners, id)) draft.learners[id] = record;
          }
        }, { render: false });
        navigate('#/library');
        toast(saved ? 'أضفنا بيانات تجريبية للكورسات اللي بعدك ما بديت بيها.' : 'البيانات التجريبية متاحة لهالجلسة.',
          { tone: saved ? 'success' : 'warning' });
      }
      break;
    case 'connect':
    case 'disconnect': {
      const enabled = trigger.dataset.action === 'connect';
      notice = enabled ? 'تم تفعيل ربط تليجرام.' : 'تم إلغاء ربط تليجرام.';
      update((draft) => { draft.account.telegram = enabled; });
      main.querySelector(enabled ? '#account-settings button' : '[data-action="connect"]')?.focus();
      break;
    }
    case 'unsubscribe-marketing': {
      update((draft) => { draft.account.marketingOptIn = false; });
      recordConsentToServer({
        termsVersion: state.account.legal?.termsVersion || '2026-11-19',
        privacyVersion: '2026-11-19',
        termsAccepted: Boolean(state.account.legal?.termsAcceptedAt),
        marketingOptIn: false,
        analyticsConsent: Boolean(state.account.consent?.analytics),
        parentalConsent: Boolean(state.account.legal?.ageConfirmed),
      });
      toast('تم إلغاء اشتراكك من جميع الرسائل التسويقية بنجاح.', { tone: 'success' });
      break;
    }
    case 'cancel-subscription': {
      update((draft) => { draft.account.subscriptionCancelled = true; });
      toast('تم تأكيد إلغاء أي تجديد للاشتراك بنقرة واحدة.', { tone: 'success' });
      break;
    }
    case 'export-data': {
      const payload = {
        exportedAt: new Date().toISOString(),
        platform: 'FAITH Learn',
        retentionDays: 90,
        aiTrainingOptIn: false,
        account: state.account,
        savedCourses: state.savedCourses,
        learners: state.learners,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'faith-learn-my-data.json';
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast('تم تحميل نسخة كاملة من بياناتك (JSON).', { tone: 'success' });
      break;
    }
    case 'delete-all-data': {
      fetch('/api/backend/data', { method: 'DELETE' }).catch(() => {});
      state = { learners: {}, account: blankAccount(), savedCourses: [] };
      try { localStorage.removeItem(storageKey); } catch {}
      notice = 'تم حذف جميع بياناتك محلياً ومن السحابة نهائياً.';
      render({ focus: true });
      toast('تم حذف جميع بياناتك نهائياً.', { tone: 'success' });
      break;
    }
    case 'reset':
      state = defaults();
      persist();
      notice = 'تمت إعادة ضبط البيانات.';
      render({focus:true});
      break;
  }
});

main.addEventListener('change', event => {
  if (event.target.id !== 'weekly-goal') return;
  const goal = Number(event.target.value);
  if (![1,3,5,7].includes(goal)) return;
  const saved = update(draft => { draft.account.weeklyGoal = goal; }, {render:false});
  const panel = event.target.closest('.study-goal');
  const meter = panel.querySelector('progress');
  const done = Number(panel.dataset.studyDone);
  meter.max = goal;
  meter.value = Math.min(done, goal);
  panel.classList.toggle('is-goal-met', done >= goal);
  panel.querySelector('.goal-count span').textContent = studyGoalTarget(goal);
  toast(saved ? 'تم تحديث هدفك الأسبوعي.' : 'تعذّر حفظ الهدف في المتصفح.',
    { tone: saved ? 'success' : 'error' });
});

main.addEventListener('submit', (event) => {
  if (event.target.id === 'enroll-consent-form') {
    event.preventDefault();
    const form = event.target;
    const data = new FormData(form);
    const err = form.querySelector('#enroll-consent-error');
    if (!data.has('acceptTerms') || !data.has('ageConfirm')) {
      if (err) {
        err.hidden = false;
        err.textContent = 'يرجى قبول شروط الاستخدام وسياسة الخصوصية وتأكيد العمر أو موافقة وليّ الأمر أولاً.';
      }
      return;
    }
    if (err) err.hidden = true;
    const { entry, parent } = getRoute();
    const course = parent ? allCourses().find((item) => item.id === parent) : demoCourse;
    if (!course) return;
    const lessons = allLessons(course);
    const target = lessons.find((item) => item.id === entry) || lessons[0];
    const acceptedAt = new Date().toISOString();
    const marketingOptIn = data.has('marketingOptIn');
    const saved = update((draft) => {
      const scoped = learner(course, draft);
      scoped.enrolled = true;
      scoped.lastLesson = target.id;
      draft.learners[courseKey(course)] = scoped;
      draft.account.marketingOptIn = marketingOptIn;
      draft.account.legal = {
        termsAcceptedAt: acceptedAt,
        termsVersion: '2026-11-19',
        privacyVersion: '2026-11-19',
        ageConfirmed: true,
      };
    }, { render: false });
    recordConsentToServer({
      termsVersion: '2026-11-19',
      privacyVersion: '2026-11-19',
      termsAccepted: true,
      marketingOptIn,
      analyticsConsent: Boolean(state.account.consent?.analytics),
      parentalConsent: true,
    });
    navigate(lessonPath(target, course.id));
    toast(saved ? 'تم تسجيلك وتوثيق قبول الشروط بنجاح.' : 'التسجيل لهالجلسة. تعذّر حفظه بالمتصفح.',
      { tone: saved ? 'success' : 'warning' });
    return;
  }
  if (event.target.id === 'marketing-consent-form') {
    event.preventDefault();
    const data = new FormData(event.target);
    const marketingOptIn = data.has('marketingOptIn');
    update((draft) => { draft.account.marketingOptIn = marketingOptIn; }, { render: false });
    recordConsentToServer({
      termsVersion: state.account.legal?.termsVersion || '2026-11-19',
      privacyVersion: '2026-11-19',
      termsAccepted: Boolean(state.account.legal?.termsAcceptedAt),
      marketingOptIn,
      analyticsConsent: Boolean(state.account.consent?.analytics),
      parentalConsent: Boolean(state.account.legal?.ageConfirmed),
    });
    toast(marketingOptIn ? 'تم تفعيل النشرات التعليمية والتسويقية.' : 'تم إيقاف الرسائل التسويقية.', { tone: 'success' });
    return;
  }
  if (event.target.id !== 'account-settings') return;
  event.preventDefault();
  const data = new FormData(event.target);
  update((draft) => {
    for (const field of ['lessons','deadlines','results']) draft.account[field] = data.has(field);
  }, {render:false});
  accountFeedback(saveError ? 'تعذّر حفظ الإعدادات في المتصفح.' : 'تم حفظ الإعدادات.');
});

main.addEventListener('click', (event) => {
  const dialog = event.target.closest('#outline-sheet');
  if (!dialog?.open) return;
  if (event.target.closest('a')) {
    dialog.close();
  } else if (event.target === dialog) {
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  }
});

footer.innerHTML = footerView();
mountCookieBanner(() => state.account.consent, saveCookieConsent);
rememberRoute(history.state?.faithLearnRoute ?? 0);
let lastHeaderHeight;
new ResizeObserver(([entry]) => {
  const height = Math.round(entry.borderBoxSize?.[0]?.blockSize ?? entry.target.offsetHeight);
  if (lastHeaderHeight === height) return;
  lastHeaderHeight = height;
  document.documentElement.style.setProperty('--header-height', height + 'px');
}).observe(header);
render({focus:true,entrance:true});
