import { allLessons, esc, icon, lessonPath, minutes, normalizeSearch, number, text } from './ui.js';

export const courseKey = (course) => course.id || 'demo';
export const courseTopic = (course) => course.topic || (course.id ? 'تقنية' : 'البرمجة');
export const courseCount = (count) => count === 1 ? 'كورس واحد' : count === 2 ? 'كورسان' : number(count) + (count > 10 ? ' كورس' : ' كورسات');

export function saveControl(course, saved = []) {
  const active = saved.includes(courseKey(course));
  return `<button class="save-course" type="button" data-course-save="${esc(courseKey(course))}" aria-pressed="${active}" aria-label="${active ? 'إلغاء حفظ' : 'احفظ'} ${esc(course.title)}">${icon('bookmark')}</button>`;
}

export const studyGoalTarget = goal => goal === 1 ? 'من درس واحد' : 'من ' + number(goal) + ' دروس';

export const studyDayCount = days => days === 1 ? 'يوم واحد' : days === 2 ? 'يومان' : `${number(days)} ${days >= 3 && days <= 10 ? 'أيام' : 'يوم'}`;

const dateOffset = (date, days) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

export function studyActivity(studyEvents, now = new Date()) {
  const today = dateOffset(now, 0);
  const completedByDay = new Map();
  for (const event of Array.isArray(studyEvents) ? studyEvents : []) {
    const at = Date.parse(event?.at);
    if (!Number.isFinite(at) || at > now.getTime()) continue;
    const day = new Date(at).toDateString();
    completedByDay.set(day, (completedByDay.get(day) || 0) + 1);
  }
  const firstDay = dateOffset(today, -((today.getDay() + 1) % 7));
  const week = Array.from({ length: 7 }, (_, index) => dateOffset(firstDay, index));
  const completed = date => completedByDay.get(date.toDateString()) || 0;
  let streak = 0;
  for (let date = completed(today) ? today : dateOffset(today, -1); completed(date); date = dateOffset(date, -1)) {
    streak++;
  }
  return { today, week, completed, streak };
}

export function studyGoal(account, { today, week, completed, streak }) {
  const goal = [1,3,5,7].includes(Number(account.weeklyGoal)) ? Number(account.weeklyGoal) : 3;
  const done = week.reduce((total, date) => total + completed(date), 0);
  const days = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
  const learningDays = week.filter(date => completed(date) > 0).length;
  const heatCells = Array.from({ length: 28 }, (_, idx) => {
    const date = dateOffset(today, idx - 27);
    const count = completed(date);
    return `<span class="heatmap-cell" data-heat="${Math.min(count, 3)}" title="${date.toLocaleDateString('ar-IQ')} · دروس مكتملة ${number(count)}"></span>`;
  }).join('');
  return `<section class="study-goal${done >= goal ? ' is-goal-met' : ''}" aria-labelledby="goal-title" data-study-done="${done}">
    <div class="section-heading"><h2 id="goal-title">سجل التعلّم الأسبوعي</h2></div>
    <div class="history-metric-row">
      <div class="goal-count"><strong>${number(done)}</strong><span>${studyGoalTarget(goal)}</span></div>
      <div class="history-hours-badge"><span>أيام التعلّم</span><strong>${number(learningDays)}</strong></div>
    </div>
    <progress value="${Math.min(done, goal)}" max="${goal}" aria-label="التقدّم نحو الهدف الأسبوعي"></progress>
    <div class="study-week">${week.map((date, index) => {
      const day = days[index];
      const count = completed(date);
      const current = date.getTime() === today.getTime();
      return `<span class="study-day${count ? ' is-done' : ''}${current ? ' is-today' : ''}" data-level="${Math.min(count, 3)}" title="${day} · دروس مكتملة ${number(count)}">
        <b class="history-bars" aria-hidden="true"><u></u><u></u><u></u></b>
        <i>${count ? icon('check') : number(date.getDate())}</i>
        <span>${day}</span>
      </span>`;
    }).join('')}</div>
    <div class="heatmap-block">
      <div class="heatmap-head"><span>خريطة الاستمرارية</span><small class="streak-inline-meta">${icon('flame')}<span>${studyDayCount(streak)}</span></small></div>
      <div class="streak-heatmap" aria-label="خريطة الاستمرارية لـ ٢٨ يوماً">${heatCells}</div>
    </div>
    <label class="goal-setting" for="weekly-goal">عدد الدروس بالأسبوع<select id="weekly-goal">${[1,3,5,7].map(n => `<option value="${n}"${goal === n ? ' selected' : ''}>${number(n)}</option>`).join('')}</select></label>
  </section>`;
}

const notesBatchSize = 24;

export function notesFor(entries) {
  return entries.flatMap(({course, state}) => allLessons(course).flatMap(lesson => {
    const note = state.notes?.[lesson.id];
    return typeof note === 'string' && note.trim() ? [{course, lesson, note}] : [];
  }));
}

function noteText(note, videoPath) {
  if (!videoPath) return esc(note);
  return esc(note).replace(/\[(\d{2,}):([0-5]\d)\]/g, (label, mins, secs) => {
    const time = Number(mins) * 60 + Number(secs);
    if (!Number.isSafeInteger(time)) return label;
    return `<a class="note-time" href="${videoPath}&amp;t=${time}" dir="ltr" aria-label="افتح الفيديو عند ${mins}:${secs}">${mins}:${secs}</a>`;
  });
}

function noteCard({course, lesson, note}) {
  const path = lessonPath(lesson, course.id) + '?panel=notes';
  const cues = lesson.video ? (note.match(/\[(\d{2,}):([0-5]\d)\]/g) || []).length : 0;
  return `<article class="note-card" data-note-course="${esc(courseKey(course))}">
    <header><p class="note-course">${text(course.title)}</p><h2><a href="${path}">${text(lesson.title)} ${icon('diagonal')}</a></h2></header>
    <div class="note-body" dir="auto">${noteText(note, lesson.video && path)}</div>
    <footer class="note-card-footer">
      <span class="note-cue-meta">${cues ? icon('time') + ' ' + number(cues) + (cues === 1 ? ' علامة زمنية' : ' علامات زمنية') : 'ملاحظة نصية'}</span>
      <a class="note-open-link" href="${path}">افتح في الدرس ${icon('left')}</a>
    </footer>
  </article>`;
}

export function notesView(notes) {
  const courses = new Map(notes.map(({course}) => [courseKey(course),course.title]));
  const totalCues = notes.reduce((sum, {lesson, note}) => sum + (lesson.video ? (note.match(/\[(\d{2,}):([0-5]\d)\]/g) || []).length : 0), 0);
  return `<div class="container page-section notes-page">
    <header class="workspace-page-head" data-entry-lead>
      <div><h1>ملاحظاتي</h1>
        ${totalCues ? `<p class="workspace-page-meta"><strong>${number(totalCues)}</strong> علامة زمنية</p>` : ''}
      </div>
      ${notes.length ? `<button type="button" class="button button--secondary" data-export-notes>${icon('download')} نزّل الملاحظات</button>` : ''}
    </header>
    ${notes.length ? `<div class="notes-toolbar" data-entry-support>
      <label class="catalog-search">${icon('search')}<input type="search" id="notes-search" aria-label="ابحث في ملاحظاتك" placeholder="ابحث في ملاحظاتك" autocomplete="off"></label>
      <label class="catalog-sort">الكورس<select id="notes-course"><option value="">كل الكورسات</option>${Array.from(courses, ([id,title]) => `<option value="${esc(id)}">${esc(title)}</option>`).join('')}</select></label>
    </div><p class="muted notes-count" id="notes-count" role="status">عدد الدروس · ${number(notes.length)}</p>
    <div class="notes-grid">${notes.slice(0, notesBatchSize).map(noteCard).join('')}</div>
    <button type="button" class="button button--secondary notes-more" data-more-notes${notes.length > notesBatchSize ? '' : ' hidden'}>اعرض ملاحظات أكثر</button>
    <div class="learning-empty" id="notes-no-results" hidden>${icon('search')}<h2>ماكو ملاحظات تطابق بحثك</h2><button type="button" class="button button--secondary" data-reset-notes>اعرض الكل</button></div>` :
    `<div class="learning-empty">${icon('note')}<h2>أول ملاحظة تبدأ من الدرس</h2><p>تلقاها هنا من تكتبها في تبويب «ملاحظاتي» داخل الدرس.</p><a class="button button--primary" href="#/library">افتح كورساتي ${icon('left')}</a></div>`}
  </div>`;
}

function revealFilteredCard(card, index) {
  if (index >= 5 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  delete card.dataset.staggerItem;
  delete card.dataset.filterReveal;
  card.style.setProperty('--stagger-index', String(index));
  void card.offsetWidth;
  card.dataset.filterReveal = '';
}

export function bindNotes(root, notes) {
  const search = root.querySelector('#notes-search');
  if (!search) return;
  const course = root.querySelector('#notes-course');
  const count = root.querySelector('#notes-count');
  const empty = root.querySelector('#notes-no-results');
  const download = root.querySelector('[data-export-notes]');
  const grid = root.querySelector('.notes-grid');
  const more = root.querySelector('[data-more-notes]');
  const records = notes.map(record => ({
    ...record,
    searchable: normalizeSearch([record.course.title, record.lesson.title, record.note].join(' ')),
  }));
  let shown = records;
  let visibleCount = Math.min(notesBatchSize, shown.length);
  function filter(shouldAnimate = false) {
    const query = normalizeSearch(search.value);
    shown = records.filter(record => (!course.value || courseKey(record.course) === course.value) && record.searchable.includes(query));
    visibleCount = Math.min(notesBatchSize, shown.length);
    grid.innerHTML = shown.slice(0, visibleCount).map(noteCard).join('');
    if (shouldAnimate) [...grid.children].slice(0, 5).forEach(revealFilteredCard);
    const label = `عدد الدروس · ${number(shown.length)}`;
    if (count.textContent !== label) count.textContent = label;
    empty.hidden = shown.length > 0;
    download.disabled = shown.length === 0;
    more.hidden = visibleCount >= shown.length;
  }
  search.addEventListener('input', () => filter());
  course.addEventListener('change', () => filter());
  empty.querySelector('button').addEventListener('click', () => {
    search.value = '';
    course.value = '';
    filter(true);
    search.focus();
  });
  more.addEventListener('click', () => {
    const start = visibleCount;
    const batch = shown.slice(start, start + notesBatchSize);
    grid.insertAdjacentHTML('beforeend', batch.map(noteCard).join(''));
    visibleCount += batch.length;
    more.hidden = visibleCount >= shown.length;
    grid.children[start]?.querySelector('h2 a')?.focus();
  });
  download.addEventListener('click', () => {
    const content = shown.map(({course, lesson, note}) => `${course.title}\n${lesson.title}\n\n${note.trim()}`).join('\n\n──────────\n\n');
    const url = URL.createObjectURL(new Blob(['\ufeff', content], {type:'text/plain;charset=utf-8'}));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'faith-notes.txt';
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
}

const toastIcons = { info: 'info', success: 'check', warning: 'warning', error: 'alert' };
let notification;
let toastTimer;
let toastDeadline;
let toastRemaining;
let toastAction;
let toastOrigin;
let pointerInToast = false;

function pauseToast() {
  if (toastTimer === undefined) return;
  clearTimeout(toastTimer);
  toastTimer = undefined;
  toastRemaining = Math.max(0, toastDeadline - performance.now());
}

function dismissToast() {
  pauseToast();
  const hadFocus = notification.node.contains(document.activeElement);
  notification.node.hidden = true;
  notification.announcement.textContent = '';
  pointerInToast = false;
  toastAction = undefined;
  if (hadFocus) {
    const target = toastOrigin?.isConnected && toastOrigin !== document.body && toastOrigin.getClientRects().length
      ? toastOrigin : document.getElementById('main');
    target?.focus({preventScroll: true});
  }
}

function resumeToast() {
  const { node } = notification;
  if (toastTimer !== undefined || node.hidden || document.hidden || pointerInToast || node.contains(document.activeElement)) return;
  toastDeadline = performance.now() + toastRemaining;
  toastTimer = setTimeout(dismissToast, toastRemaining);
}

function mountToast() {
  const node = document.createElement('div');
  node.id = 'learning-toast';
  node.className = 'learning-toast';
  node.hidden = true;
  node.innerHTML = '<span class="learning-toast-icon" aria-hidden="true"></span><p class="learning-toast-message"></p>' +
    '<button class="learning-toast-action" type="button" hidden></button>' +
    '<button class="learning-toast-close" type="button" aria-label="إغلاق الإشعار">' + icon('close') + '</button>';
  document.body.append(node);
  const action = node.querySelector('.learning-toast-action');
  const close = node.querySelector('.learning-toast-close');
  action.addEventListener('click', () => {
    const run = toastAction;
    dismissToast();
    run?.();
  });
  close.addEventListener('click', dismissToast);
  node.addEventListener('keydown', event => {
    if (event.key === 'Escape') dismissToast();
  });
  let drag = null;
  node.addEventListener('pointerdown', event => {
    if (drag) return;
    if (event.button && event.button !== 0) return;
    if (event.target.closest('button')) return;
    const now = performance.now();
    drag = { id: event.pointerId, startY: event.clientY, startTime: now, lastY: event.clientY, lastTime: now, velY: 0, dy: 0 };
    pauseToast();
    try { node.setPointerCapture?.(event.pointerId); } catch {}
  });
  node.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    const now = performance.now();
    const dt = now - drag.lastTime;
    if (dt > 16) {
      drag.velY = (event.clientY - drag.lastY) / dt;
      drag.lastY = event.clientY;
      drag.lastTime = now;
    }
    const raw = event.clientY - drag.startY;
    const dy = raw < 0 ? raw * 0.25 : raw;
    drag.dy = dy;
    node.style.transition = 'none';
    node.style.transform = `translateY(${dy.toFixed(1)}px)`;
  });
  const finishDrag = event => {
    if (!drag || event.pointerId !== drag.id) return;
    const { dy, startTime, lastY, lastTime, velY, id } = drag;
    drag = null;
    try {
      if (node.hasPointerCapture?.(id)) node.releasePointerCapture(id);
    } catch {}
    const now = performance.now();
    const dt = now - lastTime;
    const instVelocity = dt > 4 ? (event.clientY - lastY) / dt : velY;
    const avgVelocity = dy / Math.max(1, now - startTime);
    const releaseVelocity = Math.abs(instVelocity) > Math.abs(avgVelocity) ? instVelocity : avgVelocity;
    const projected = dy + ((releaseVelocity * 1000) / 1000) * 0.992 / (1 - 0.992) * 0.18;
    if (event.type !== 'pointercancel' && (dy > 32 || projected > 68 || (dy > 10 && releaseVelocity > 0.11))) {
      const anim = node.animate(
        [
          { transform: `translateY(${dy.toFixed(1)}px)`, opacity: 1 },
          { transform: 'translateY(110%)', opacity: 0 }
        ],
        { duration: 180, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'forwards' }
      );
      const finalize = () => {
        dismissToast();
        node.style.transition = '';
        node.style.transform = '';
        anim.cancel();
      };
      anim.onfinish = finalize;
      anim.oncancel = () => {
        node.style.transition = '';
        node.style.transform = '';
      };
      return;
    }
    node.style.transition = '';
    node.style.transform = '';
    if (dy !== 0) {
      const snap = node.animate(
        [
          { transform: `translateY(${dy.toFixed(1)}px)` },
          { transform: 'translateY(0)' }
        ],
        { duration: 200, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
      );
      snap.onfinish = () => { if (!pointerInToast) resumeToast(); };
    } else if (!pointerInToast) {
      resumeToast();
    }
  };
  node.addEventListener('pointerup', finishDrag);
  node.addEventListener('pointercancel', finishDrag);
  node.addEventListener('pointerenter', event => {
    if (event.pointerType === 'touch') return;
    pointerInToast = true;
    pauseToast();
  });
  node.addEventListener('pointerleave', () => {
    pointerInToast = false;
    resumeToast();
  });
  node.addEventListener('focusin', pauseToast);
  node.addEventListener('focusout', () => queueMicrotask(resumeToast));
  document.addEventListener('visibilitychange', () => document.hidden ? pauseToast() : resumeToast());
  document.addEventListener('keydown', event => {
    if (node.hidden || !event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        event.code !== 'KeyT' || document.querySelector('dialog[open]')) return;
    event.preventDefault();
    (action.hidden ? close : action).focus({preventScroll: true});
  });
  return {
    node, action,
    message: node.querySelector('.learning-toast-message'),
    symbol: node.querySelector('.learning-toast-icon'),
    close,
    announcement: document.getElementById('learning-announcement')
  };
}

export function toast(message, { tone = 'info', action } = {}) {
  notification ??= mountToast();
  const { node, message: label, symbol, action: button, close, announcement } = notification;
  pauseToast();
  if (!node.contains(document.activeElement)) toastOrigin = document.activeElement;
  if (!action && document.activeElement === button) close.focus();
  node.dataset.tone = tone;
  symbol.innerHTML = icon(toastIcons[tone]);
  if (label.textContent !== message) label.textContent = message;
  const spoken = action ? message + ' للتراجع اضغط Alt + T.' : message;
  if (announcement.textContent !== spoken) announcement.textContent = spoken;
  button.hidden = !action;
  button.textContent = action?.label || '';
  if (action) button.setAttribute('aria-keyshortcuts', 'Alt+T');
  else button.removeAttribute('aria-keyshortcuts');
  toastAction = action?.run;
  toastRemaining = action ? 8000 : ['error', 'warning'].includes(tone) ? 6500 : 3600;
  node.hidden = false;
  resumeToast();
}

function bindBudgetDemo(form) {
  const budget = form.elements.namedItem('budget');
  const code = form.querySelector('[data-budget-code]');
  const output = form.querySelector('[data-budget-output]');
  let feedback;

  form.addEventListener('change', () => {
    const daily = Number(budget.value);
    code.textContent = `daily_budget = ${daily}\nweekly_budget = daily_budget * 7\nprint(weekly_budget)`;
    feedback?.cancel();
    output.textContent = '—';
    output.removeAttribute('data-calculated');
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    output.textContent = number(Number(budget.value) * 7) + ' د.ع';
    output.setAttribute('data-calculated', '');
    if (typeof output.animate === 'function' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      feedback?.cancel();
      feedback = output.animate(
        [{ transform: 'translateY(4px)', opacity: 0.65 }, { transform: 'translateY(0)', opacity: 1 }],
        { duration: 230, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
      );
    }
  });
}

export function bindCatalog(root, courses, filters, onFilterChange) {
  const results = root.querySelector('#catalog-results');
  if (!results) return;
  const search = root.querySelector('#course-search');
  const sort = root.querySelector('#course-sort');
  const count = root.querySelector('#catalog-count');
  const empty = results.querySelector('[data-catalog-empty]');
  const topics = root.querySelectorAll('[data-topic]');
  const savedFilter = root.querySelector('[data-saved-filter]');
  const resetFilters = root.querySelector('[data-catalog-reset]');
  const catalogTitle = root.querySelector('#catalog-title');
  root.querySelector('[data-catalog-browse]')?.addEventListener('click', () => {
    catalogTitle.focus({preventScroll:true});
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    catalogTitle.scrollIntoView({behavior: reducedMotion ? 'instant' : 'smooth'});
  });
  bindBudgetDemo(root.querySelector('[data-budget-demo]'));
  const cards = new Map([...results.querySelectorAll('[data-course-card]')].map(card => [card.dataset.courseCard, card]));
  const records = courses.map(course => ({
    id: courseKey(course), title: course.title, topic: courseTopic(course), duration: minutes(allLessons(course)),
    label: normalizeSearch([course.title, course.subtitle, course.summary, courseTopic(course), ...(Array.isArray(course.skills) ? course.skills : [])].join(' ')),
  }));
  let appliedSort = 'default';
  search.value = filters.query;
  sort.value = filters.sort;
  function refresh(savedCourses, shouldAnimate = false) {
    if (Array.isArray(savedCourses)) filters.saved = savedCourses;
    filters.query = search.value;
    filters.sort = sort.value;
    const query = normalizeSearch(filters.query);
    if (filters.sort !== appliedSort) {
      const ordered = [...records];
      if (filters.sort === 'shortest') ordered.sort((a, b) => a.duration - b.duration);
      if (filters.sort === 'title') ordered.sort((a, b) => a.title.localeCompare(b.title, 'ar'));
      let next = results.firstElementChild;
      for (const record of ordered) {
        const card = cards.get(record.id);
        if (card !== next) results.insertBefore(card, next);
        next = card.nextElementSibling;
      }
      appliedSort = filters.sort;
    }
    let visible = 0;
    for (const {id, topic, label} of records) {
      const show = (!filters.topic || topic === filters.topic)
        && (!filters.savedOnly || filters.saved.includes(id)) && label.includes(query);
      const card = cards.get(id);
      if (card.hidden === show) card.hidden = !show;
      if (show) {
        if (shouldAnimate) revealFilteredCard(card, visible);
        visible++;
      }
    }
    empty.hidden = visible > 0;
    const label = courseCount(visible);
    if (count.textContent !== label) count.textContent = label;
    topics.forEach(button => {
      const pressed = String(button.dataset.topic === filters.topic);
      if (button.getAttribute('aria-pressed') !== pressed) button.setAttribute('aria-pressed', pressed);
    });
    const savedPressed = String(filters.savedOnly);
    if (savedFilter.getAttribute('aria-pressed') !== savedPressed) savedFilter.setAttribute('aria-pressed', savedPressed);
    resetFilters.hidden = !filters.topic && !filters.savedOnly && !query && filters.sort === 'default';
  }
  function changeFilters(shouldAnimate = false) {
    refresh(undefined, shouldAnimate);
    onFilterChange(filters);
  }
  search.addEventListener('input', () => changeFilters());
  sort.addEventListener('change', () => changeFilters());
  root.addEventListener('click', event => {
    const topic = event.target.closest('[data-topic]');
    const saved = event.target.closest('[data-saved-filter]');
    const reset = event.target.closest('[data-catalog-reset]');
    if (!topic && !saved && !reset) return;
    const prevTopic = topic && event.detail > 0 ? root.querySelector('[data-topic][aria-pressed="true"]') : null;
    const prevRect = prevTopic?.getBoundingClientRect();
    if (topic) filters.topic = topic.dataset.topic;
    if (saved) filters.savedOnly = !filters.savedOnly;
    if (reset) { filters.topic = ''; filters.savedOnly = false; search.value = ''; sort.value = 'default'; }
    changeFilters(event.detail > 0);
    if (topic && prevRect && prevTopic !== topic && typeof topic.animate === 'function' &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const nextRect = topic.getBoundingClientRect();
      const dx = prevRect.left - nextRect.left;
      const dy = prevRect.top - nextRect.top;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
        topic.animate(
          [{ transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)` }, { transform: 'translate(0, 0)' }],
          { duration: 200, easing: 'cubic-bezier(0.77, 0, 0.175, 1)' }
        );
      }
    }
    if (reset) search.focus();
  });
  refresh();
  return refresh;
}

export function bindCourseSections(root) {
  const navigation = root.querySelector('.course-section-nav');
  if (!navigation) return;
  const sections = [...navigation.querySelectorAll('[data-scroll-to]')].map(button => ({
    button, heading: document.getElementById(button.dataset.scrollTo),
  })).filter(section => section.heading);
  if (!sections.length) return;
  const listeners = new AbortController();
  const { signal } = listeners;
  let current;
  let frame = 0;

  function select(section) {
    if (section === current) return;
    current?.button.removeAttribute('aria-current');
    current = section;
    section.button.setAttribute('aria-current', 'location');
    const rail = section.button.parentElement;
    if (rail.scrollWidth <= rail.clientWidth) return;
    const buttonEdge = section.button.getBoundingClientRect();
    const railEdge = rail.getBoundingClientRect();
    if (buttonEdge.left < railEdge.left) rail.scrollBy({left: buttonEdge.left - railEdge.left});
    else if (buttonEdge.right > railEdge.right) rail.scrollBy({left: buttonEdge.right - railEdge.right});
  }

  function sync() {
    frame = 0;
    const line = navigation.getBoundingClientRect().bottom + 36;
    const section = sections.findLast(({heading}) => heading.getBoundingClientRect().top <= line);
    const last = sections.at(-1);
    const atEnd = Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight - 2;
    select(atEnd && last.heading.getBoundingClientRect().bottom <= window.innerHeight ? last : section || sections[0]);
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(sync);
  }

  navigation.addEventListener('click', event => {
    const section = sections.find(item => item.button === event.target.closest('button'));
    if (!section) return;
    select(section);
    section.heading.focus({preventScroll: true});
    section.heading.scrollIntoView({block: 'start'});
  }, { signal });
  window.addEventListener('scroll', schedule, { passive: true, signal });
  window.addEventListener('resize', schedule, { signal });
  root.addEventListener('toggle', schedule, { capture: true, signal });
  schedule();
  return () => {
    listeners.abort();
    cancelAnimationFrame(frame);
  };
}

let commandPaletteDialog;
let commandItemsSource;
let commandSelectHandler;
let filteredCommandItems = [];
let commandActiveIndex = 0;

function renderCommandResults(query = '') {
  if (!commandPaletteDialog) return;
  const list = commandPaletteDialog.querySelector('#command-results');
  const norm = normalizeSearch(query);
  const all = commandItemsSource ? commandItemsSource() : [];
  filteredCommandItems = norm
    ? all.filter(item => normalizeSearch([item.title, item.subtitle, item.group, item.keywords].join(' ')).includes(norm))
    : all;
  filteredCommandItems = filteredCommandItems.slice(0, 14);
  if (commandActiveIndex >= filteredCommandItems.length) commandActiveIndex = 0;

  if (!filteredCommandItems.length) {
    list.innerHTML = `<p class="command-empty">ما لقينا نتيجة تطابق «${esc(query)}».</p>`;
    return;
  }
  const groups = new Map();
  filteredCommandItems.forEach((item, index) => {
    if (!groups.has(item.group)) groups.set(item.group, []);
    groups.get(item.group).push({ ...item, index });
  });
  list.innerHTML = Array.from(groups.entries()).map(([group, rows]) =>
    `<div class="command-group"><span class="command-group-title">${esc(group)}</span>` +
    rows.map(row => `<button type="button" class="command-item" role="option" data-cmd-idx="${row.index}" aria-selected="${row.index === commandActiveIndex}">
      <span class="command-item-icon" aria-hidden="true">${icon(row.kind || 'search')}</span>
      <span class="command-item-body"><strong>${esc(row.title)}</strong>${row.subtitle ? `<small>${esc(row.subtitle)}</small>` : ''}</span>
      <span class="command-item-arrow" aria-hidden="true">${icon('left')}</span>
    </button>`).join('') +
    `</div>`
  ).join('');
}

function updateActiveCommandItem(nextIdx) {
  if (!filteredCommandItems.length) return;
  commandActiveIndex = (nextIdx + filteredCommandItems.length) % filteredCommandItems.length;
  const buttons = commandPaletteDialog.querySelectorAll('[data-cmd-idx]');
  buttons.forEach((btn, i) => {
    const active = i === commandActiveIndex;
    btn.setAttribute('aria-selected', String(active));
    if (active) btn.scrollIntoView({ block: 'nearest' });
  });
}

function mountCommandPalette() {
  const dialog = document.createElement('dialog');
  dialog.id = 'command-palette';
  dialog.className = 'command-palette';
  dialog.setAttribute('aria-label', 'البحث السريع والأوامر');
  dialog.innerHTML = `<div class="command-head">
      <span class="command-search-icon" aria-hidden="true">${icon('search')}</span>
      <input type="search" id="command-input" placeholder="ابحث عن كورس، درس، ملاحظة، أو أمر..." aria-label="ابحث في الكورسات والدروس" autocomplete="off">
      <kbd dir="ltr">Esc</kbd>
    </div>
    <div id="command-results" class="command-results" role="listbox"></div>`;
  document.body.append(dialog);
  const input = dialog.querySelector('#command-input');
  input.addEventListener('input', () => {
    commandActiveIndex = 0;
    renderCommandResults(input.value);
  });
  input.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      updateActiveCommandItem(commandActiveIndex + 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      updateActiveCommandItem(commandActiveIndex - 1);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      dialog.close();
    } else if (event.key === 'Enter') {
      const target = filteredCommandItems[commandActiveIndex];
      if (!target) return;
      event.preventDefault();
      dialog.close();
      commandSelectHandler?.(target);
    }
  });
  dialog.addEventListener('click', event => {
    const option = event.target.closest('[data-cmd-idx]');
    if (option) {
      const item = filteredCommandItems[Number(option.dataset.cmdIdx)];
      if (!item) return;
      dialog.close();
      commandSelectHandler?.(item);
      return;
    }
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) {
      dialog.close();
    }
  });
  return dialog;
}

export function openCommandPalette(itemsProvider, onSelect, { viaKeyboard = false } = {}) {
  commandItemsSource = itemsProvider;
  commandSelectHandler = onSelect;
  commandPaletteDialog ??= mountCommandPalette();
  if (commandPaletteDialog.open) {
    commandPaletteDialog.close();
    return;
  }
  commandPaletteDialog.toggleAttribute('data-keyboard-open', viaKeyboard);
  const input = commandPaletteDialog.querySelector('#command-input');
  input.value = '';
  commandActiveIndex = 0;
  renderCommandResults('');
  commandPaletteDialog.showModal();
  input.focus();
}

let certificateDialog;
let certificateSaveName;

export function openCertificateModal(account, onSaveName) {
  certificateSaveName = onSaveName;
  if (!certificateDialog) {
    certificateDialog = document.createElement('dialog');
    certificateDialog.id = 'certificate-dialog';
    certificateDialog.className = 'main-dialog cert-dialog';
    certificateDialog.setAttribute('aria-labelledby', 'cert-dialog-title');
    certificateDialog.innerHTML = `<div class="dialog-head">
        <h2 id="cert-dialog-title">نموذج شهادة الإتمام</h2>
        <form method="dialog"><button class="button button--secondary" aria-label="إغلاق المعاينة">${icon('close')}</button></form>
      </div>
      <div class="cert-dialog-body">
        <label class="cert-name-field">
          <span>اسم المتعلّم على الشهادة</span>
          <input type="text" id="cert-learner-name" maxlength="80" dir="auto" placeholder="اكتب اسمك الكامل هنا">
        </label>
        <div class="cert-live-stage">
          <div class="cert-frame">
            <div class="cert-ribbon" aria-hidden="true">${icon('trophy')}</div>
            <div class="cert-body">
              <span class="cert-label">نموذج شهادة إتمام · <bdi lang="en">FAITH</bdi></span>
              <h3 id="cert-preview-holder">متعلّم فيث</h3>
              <p>أتمّ مسار التعلّم التطبيقي مع فيث.</p>
              <div class="cert-signatures">
                <span><strong>فريق فيث التعليمي</strong><small>الإشراف الأكاديمي</small></span>
                <span><strong dir="ltr">FAITH-2026-PY01</strong><small>رمز تجريبي</small></span>
              </div>
            </div>
          </div>
        </div>
        <div class="actions cert-dialog-actions">
          <button type="button" class="button button--primary" data-cert-print>${icon('download')}<span>طباعة / حفظ PDF</span></button>
          <button type="button" class="button button--secondary" data-cert-copy-id>${icon('copy')}<span>نسخ الرمز التجريبي</span></button>
        </div>
      </div>`;
    document.body.append(certificateDialog);
    const nameInput = certificateDialog.querySelector('#cert-learner-name');
    const holder = certificateDialog.querySelector('#cert-preview-holder');
    nameInput.addEventListener('input', () => {
      const value = nameInput.value.trim();
      holder.textContent = value || 'متعلّم فيث';
      certificateSaveName?.(value);
    });
    certificateDialog.addEventListener('click', async event => {
      if (event.target.closest('[data-cert-print]')) {
        window.print();
        return;
      }
      if (event.target.closest('[data-cert-copy-id]')) {
        try { await navigator.clipboard?.writeText('FAITH-2026-PY01'); } catch {}
        toast('تم نسخ الرمز التجريبي.', { tone: 'success' });
        return;
      }
      if (event.target === certificateDialog) {
        const bounds = certificateDialog.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right ||
            event.clientY < bounds.top || event.clientY > bounds.bottom) {
          certificateDialog.close();
        }
      }
    });
  }
  const initialName = account?.learnerName || '';
  const nameInput = certificateDialog.querySelector('#cert-learner-name');
  const holder = certificateDialog.querySelector('#cert-preview-holder');
  nameInput.value = initialName;
  holder.textContent = initialName.trim() || 'متعلّم فيث';
  if (!certificateDialog.open) certificateDialog.showModal();
  nameInput.focus();
}

export function applyTheme(theme = 'light') {
  const mode = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = mode;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', mode === 'dark' ? '#11151B' : '#FFFDF7');
  document.querySelector('[data-action="toggle-theme"]')?.setAttribute('aria-pressed', String(mode === 'dark'));
}

export function bindBackend(root, { getState, courses }) {
  const panel = root.querySelector('.backend-page');
  if (!panel) return;
  const pill = panel.querySelector('[data-backend-status-pill]');
  const revEl = panel.querySelector('[data-backend-revision]');
  const syncTimeEl = panel.querySelector('[data-backend-last-sync]');
  const snapshotEl = panel.querySelector('[data-backend-snapshot]');
  const logsEl = panel.querySelector('[data-backend-logs]');
  const verifyForm = panel.querySelector('[data-backend-verify-form]');
  const verifyInput = panel.querySelector('#verify-cert-code');
  const verifyResult = panel.querySelector('[data-backend-verify-result]');

  const formatTime = iso => {
    try {
      return new Intl.DateTimeFormat('ar-IQ', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date(iso));
    } catch {
      return iso || '—';
    }
  };

  function applyPayload(data) {
    if (!panel.isConnected || !data) return;
    if (pill) {
      pill.textContent = data.status === 'online' ? 'متصل بالسحابة · online' : 'غير متصل';
      pill.dataset.state = data.status === 'online' ? 'online' : 'offline';
    }
    if (revEl && data.revision !== undefined) revEl.textContent = 'Rev #' + data.revision;
    if (syncTimeEl && data.lastSyncedAt) syncTimeEl.textContent = formatTime(data.lastSyncedAt);
    if (snapshotEl) snapshotEl.textContent = JSON.stringify(data, null, 2);
    if (data.stats) {
      const s = data.stats;
      const c = panel.querySelector('[data-backend-stat="courses"]');
      const d = panel.querySelector('[data-backend-stat="lessons"]');
      const n = panel.querySelector('[data-backend-stat="notes"]');
      if (c && s.syncedCourses !== undefined) c.textContent = number(s.syncedCourses);
      if (d && s.completedLessons !== undefined) d.textContent = number(s.completedLessons);
      if (n && s.totalNotes !== undefined) n.textContent = number(s.totalNotes);
    }
    if (logsEl && Array.isArray(data.logs)) {
      logsEl.innerHTML = data.logs.map(entry => `<li>
        <span class="log-method log-method--${esc(entry.method.toLowerCase())}" dir="ltr">${esc(entry.method)}</span>
        <code dir="ltr">${esc(entry.path)}</code>
        <span class="log-status" dir="ltr">${entry.status} OK</span>
        <small>${formatTime(entry.at)}</small>
      </li>`).join('');
    }
  }

  const syncBtn = panel.querySelector('[data-backend-sync]');
  const pingBtn = panel.querySelector('[data-backend-ping]');
  const verifyBtn = panel.querySelector('[data-backend-verify-btn]');

  function setBusy(btn, busy) {
    if (!btn) return;
    btn.classList.toggle('is-loading', busy);
    btn.disabled = busy;
    if (busy) btn.setAttribute('aria-busy', 'true');
    else btn.removeAttribute('aria-busy');
  }

  function pulseRev() {
    if (!revEl || typeof revEl.animate !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    revEl.animate(
      [{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }],
      { duration: 240, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
    );
  }

  async function refreshStatus(withButtonFeedback = false) {
    if (withButtonFeedback) setBusy(pingBtn, true);
    snapshotEl?.classList.add('is-skeleton');
    try {
      const resp = await fetch('/api/backend/status');
      if (!resp.ok) throw new Error('status');
      const data = await resp.json();
      applyPayload(data);
    } catch {
      if (pill) { pill.textContent = 'تعذّر الاتصال'; pill.dataset.state = 'offline'; }
    } finally {
      snapshotEl?.classList.remove('is-skeleton');
      if (withButtonFeedback) setBusy(pingBtn, false);
    }
  }

  async function syncNow() {
    setBusy(syncBtn, true);
    snapshotEl?.classList.add('is-skeleton');
    const st = getState();
    const entries = courses.map(c => ({ course: c, learner: st.learners?.[c.id || 'demo'] })).filter(x => x.learner?.enrolled);
    const completedLessons = entries.reduce((sum, { learner }) => sum + Object.keys(learner?.completed || {}).length, 0);
    const totalNotes = courses.reduce((sum, c) => {
      const notes = st.learners?.[c.id || 'demo']?.notes || {};
      return sum + Object.values(notes).filter(v => typeof v === 'string' && v.trim()).length;
    }, 0);
    try {
      const resp = await fetch('/api/backend/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          learnerName: st.account?.learnerName || '',
          stats: { syncedCourses: entries.length, completedLessons, totalNotes },
        }),
      });
      if (!resp.ok) throw new Error('sync');
      const data = await resp.json();
      applyPayload(data);
      pulseRev();
      toast('تمت المزامنة السحابية وحفظ النسخة بنجاح.', { tone: 'success' });
    } catch {
      toast('تعذّر تنفيذ المزامنة مع السحابة.', { tone: 'error' });
    } finally {
      snapshotEl?.classList.remove('is-skeleton');
      setBusy(syncBtn, false);
    }
  }

  async function verifyCode(code) {
    if (!verifyResult) return;
    setBusy(verifyBtn, true);
    verifyResult.classList.add('is-skeleton');
    try {
      const resp = await fetch('/api/backend/verify?code=' + encodeURIComponent(code));
      if (!resp.ok) throw new Error('verify');
      const res = await resp.json();
      verifyResult.hidden = false;
      if (res.valid) {
        verifyResult.dataset.valid = 'true';
        verifyResult.innerHTML = `<div class="verify-badge">${icon('check')}<span>شهادة موثّقة وصحيحة</span></div>
          <strong>${esc(res.holder)} · ${esc(res.course)}</strong>
          <small>الرمز <bdi dir="ltr">${esc(res.code)}</bdi> · الدرجة ${number(res.score)}٪ · الإصدار ${esc(res.issuedAt)}</small>`;
      } else {
        verifyResult.dataset.valid = 'false';
        verifyResult.innerHTML = `<div class="verify-badge verify-badge--error">${icon('alert')}<span>الرمز غير مسجل</span></div>
          <strong>لم يتم العثور على شهادة بالرمز <bdi dir="ltr">${esc(res.code || code)}</bdi></strong>`;
      }
      refreshStatus();
    } catch {
      verifyResult.hidden = false;
      verifyResult.dataset.valid = 'false';
      verifyResult.textContent = 'تعذّر التحقق عبر السحابة.';
    } finally {
      verifyResult.classList.remove('is-skeleton');
      setBusy(verifyBtn, false);
    }
  }

  syncBtn?.addEventListener('click', syncNow);
  pingBtn?.addEventListener('click', async () => {
    await refreshStatus(true);
    toast('تم فحص نقاط الـ API وتحديث الحالة.', { tone: 'success' });
  });
  panel.querySelectorAll('[data-verify-preset]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (verifyInput) verifyInput.value = btn.dataset.verifyPreset;
      verifyCode(btn.dataset.verifyPreset);
    });
  });
  verifyForm?.addEventListener('submit', event => {
    event.preventDefault();
    if (verifyInput?.value.trim()) verifyCode(verifyInput.value.trim());
  });

  refreshStatus();
  verifyCode(verifyInput?.value.trim() || 'FAITH-2026-PY01');
}

export function canTrackAnalytics(account) {
  return Boolean(account?.consent?.decided && account?.consent?.analytics === true);
}

let cookieBannerNode;
let cookieDialogNode;

export function openCookiePreferences(getConsent, onSave) {
  const current = getConsent?.() || { decided: false, necessary: true, analytics: false };
  if (!cookieDialogNode) {
    cookieDialogNode = document.createElement('dialog');
    cookieDialogNode.className = 'cookie-dialog';
    cookieDialogNode.setAttribute('aria-labelledby', 'cookie-dialog-title');
    cookieDialogNode.innerHTML = `<form method="dialog" class="cookie-dialog-form">
      <div class="dialog-head">
        <h2 id="cookie-dialog-title">إعدادات الكوكيز والخصوصية</h2>
        <button type="button" class="button button--secondary" data-cookie-close aria-label="إغلاق">${icon('close')}</button>
      </div>
      <p class="cookie-dialog-desc">نحترم اختيارك بدون أنماط خادعة. جميع المتعقّبات الاختيارية محظورة افتراضياً حتى تمنح موافقتك الصريحة.</p>
      <div class="cookie-options-list">
        <label class="setting-option">
          <input type="checkbox" checked disabled>
          <span class="setting-copy"><strong>التخزين الضروري (مفعّل دائماً)</strong><small>لحفظ تقدّم دروسك وملاحظاتك ومظهر المنصة على جهازك فقط.</small></span>
        </label>
        <label class="setting-option">
          <input type="checkbox" name="analytics" data-cookie-analytics>
          <span class="setting-copy"><strong>قياسات أداء محلية (اختياري)</strong><small>معطّلة افتراضياً — تساعدنا في تحسين الدروس بدون أي متعقّبات طرف ثالث أو إعلانات.</small></span>
        </label>
      </div>
      <div class="cookie-dialog-actions">
        <button type="button" class="button button--secondary" data-cookie-save="essential">قبول الضروري فقط</button>
        <button type="submit" class="button button--primary" data-cookie-save="custom">حفظ اختياراتي</button>
      </div>
    </form>`;
    document.body.append(cookieDialogNode);
    cookieDialogNode.querySelector('[data-cookie-close]')?.addEventListener('click', () => cookieDialogNode.close());
    cookieDialogNode.querySelector('[data-cookie-save="essential"]')?.addEventListener('click', () => {
      onSave?.({ decided: true, necessary: true, analytics: false, updatedAt: new Date().toISOString() });
      cookieDialogNode.close();
      if (cookieBannerNode) cookieBannerNode.hidden = true;
    });
    cookieDialogNode.querySelector('form')?.addEventListener('submit', event => {
      event.preventDefault();
      const analytics = Boolean(cookieDialogNode.querySelector('[data-cookie-analytics]')?.checked);
      onSave?.({ decided: true, necessary: true, analytics, updatedAt: new Date().toISOString() });
      cookieDialogNode.close();
      if (cookieBannerNode) cookieBannerNode.hidden = true;
    });
  }
  const box = cookieDialogNode.querySelector('[data-cookie-analytics]');
  if (box) box.checked = Boolean(current.analytics);
  if (!cookieDialogNode.open) cookieDialogNode.showModal();
}

export function mountCookieBanner(getConsent, onSave) {
  const current = getConsent?.() || {};
  if (!cookieBannerNode) {
    cookieBannerNode = document.createElement('aside');
    cookieBannerNode.className = 'cookie-banner';
    cookieBannerNode.setAttribute('data-cookie-banner', '');
    cookieBannerNode.setAttribute('role', 'region');
    cookieBannerNode.setAttribute('aria-label', 'إشعار الكوكيز والخصوصية');
    cookieBannerNode.innerHTML = `<div class="cookie-banner-copy">
        <strong>خصوصيتك أولاً · إعدادات التخزين والكوكيز</strong>
        <p>نستخدم تخزيناً محلياً ضرورياً لحفظ تقدّمك وملاحظاتك فقط. لا نُحمّل أي متعقّبات خارجية إلا بعد موافقتك. <a href="#/privacy">سياسة الخصوصية</a></p>
      </div>
      <div class="cookie-banner-actions">
        <button type="button" class="button button--secondary" data-cookie-choice="essential">قبول الضروري فقط</button>
        <button type="button" class="button button--secondary" data-cookie-choice="customize">تخصيص</button>
        <button type="button" class="button button--primary" data-cookie-choice="all">قبول الكل</button>
      </div>`;
    document.body.append(cookieBannerNode);
    cookieBannerNode.addEventListener('click', event => {
      const btn = event.target.closest('[data-cookie-choice]');
      if (!btn) return;
      const choice = btn.dataset.cookieChoice;
      if (choice === 'customize') {
        openCookiePreferences(getConsent, onSave);
        return;
      }
      onSave?.({
        decided: true,
        necessary: true,
        analytics: choice === 'all',
        updatedAt: new Date().toISOString(),
      });
      cookieBannerNode.hidden = true;
    });
  }
  cookieBannerNode.hidden = Boolean(current.decided);
  return cookieBannerNode;
}
