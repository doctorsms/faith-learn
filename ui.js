const iconPaths = {
  trophy: '<path d="M8 21h8m-4 0v-5m-5-12h10v6a5 5 0 0 1-10 0zm0 2H4v2a3 3 0 0 0 3 3m10-5h3v2a3 3 0 0 1-3 3"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
  upload: '<path d="M12 15V3m-5 5 5-5 5 5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
  bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  focus: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
  note: '<path d="M14 3H5v18h14v-9M9 8h3m-3 5h4m-4 4h6m0-9 5-5 2 2-5 5-3 1z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  left: '<path d="M19 12H5m7 7-7-7 7-7"/>',
  right: '<path d="M5 12h14m-7-7 7 7-7 7"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  up: '<path d="m6 15 6-6 6 6"/>',
  diagonal: '<path d="M17 17 7 7m0 10V7h10"/>',
  book: '<path d="M12 7a5 5 0 0 0-5-3H3v15h4a5 5 0 0 1 5 2 5 5 0 0 1 5-2h4V4h-4a5 5 0 0 0-5 3zm0 0v14"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  time: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  play: '<path d="m9 5 11 7-11 7z"/>',
  file: '<path d="M6 3h8l4 4v14H6zM14 3v5h5M9 12h6m-6 4h6"/>',
  quiz: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 9h6m-6 4h6m-6 4h3"/>',
  task: '<path d="M12 19H5V5h14v6m-5 9 5-5 2 2-5 5-3 1z"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 3h.01"/>',
  warning: '<path d="M12 4 3 20h18L12 4Zm0 6v4m0 3h.01"/>',
  lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3m0 12v3M3 12h3m12 0h3M6 6l2 2m8 8 2 2M6 18l2-2m8-8 2-2"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  send: '<path d="m3 10 18-7-6 18-4-8-8-3zm8 3 10-10"/>',
  bell: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 8H4c0-1 2-2 2-8m4 11h4"/>',
  terminal: '<path d="m5 7 5 5-5 5m8 0h6"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  logic: '<rect x="8" y="3" width="8" height="6" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 9v4M6 16v-3h12v3"/>',
  chart: '<path d="M3 3v17h18M8 16V9m5 7V6m5 10v-4"/><circle cx="8" cy="6" r="1"/><circle cx="18" cy="9" r="1"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
  flame: '<path d="M12 3c.5 3.2-2.5 5-2.5 8a4.5 4.5 0 0 0 9 0c0-3.5-2.2-5.8-4-7.5-.3 1.4-1.2 2.4-2.5 2.5 0-1 .4-2 0-3Z"/>',
  loader: '<path d="M12 3a9 9 0 1 0 9 9"/>',
};

export const esc = (value = '') => String(value).replace(/[&<>"']/g, (character) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]
));
export const icon = (name) => '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (iconPaths[name] ?? '') + '</svg>';
export function disclosureSummary(label, meta = '') {
  return '<summary class="disclosure-summary"><span class="disclosure-label">' + label + '</span>' +
    (meta ? '<span class="disclosure-meta">' + meta + '</span>' : '') + icon('down') + '</summary>';
}
export const number = (value) => new Intl.NumberFormat('ar-IQ').format(value);
export const text = (value) => '<bdi>' + esc(value) + '</bdi>';
export const normalizeSearch = (value) => String(value).normalize('NFKD')
  .replace(/[\u0640\u064b-\u065f\u0670]/g, '')
  .replace(/[٠-٩]/g, digit => '٠١٢٣٤٥٦٧٨٩'.indexOf(digit))
  .replace(/[۰-۹]/g, digit => '۰۱۲۳۴۵۶۷۸۹'.indexOf(digit))
  .toLowerCase().trim();
export const types = {
  video: ['محاضرة فيديو', 'play'],
  reading: ['قراءة', 'file'],
  quiz: ['اختبار قصير', 'quiz'],
  assignment: ['واجب تطبيقي', 'task'],
};

export function link(to, label, { kind = 'secondary', symbol = '' } = {}) {
  return '<a class="button button--' + kind + '" href="' + esc(to) + '">' +
    esc(label) + (symbol ? icon(symbol) : '') + '</a>';
}

export const allLessons = (course) => course.modules.flatMap((unit) => unit.lessons);
export const minutes = (lessons) => lessons.reduce((sum, lesson) => sum + (Number(lesson.minutes) || 0), 0);
export const previewLesson = (course) => allLessons(course).find((lesson) => lesson.type === 'video' || lesson.type === 'reading');
export const coursePath = (course) => '#/course' + (course.id ? '/' + encodeURIComponent(course.id) : '');

export function isComplete(lesson, state) {
  if (lesson.type === 'quiz') return Boolean(state.attempts?.[lesson.id]?.passed);
  if (lesson.type === 'assignment') return Boolean(state.submissions?.[lesson.id]);
  return Boolean(state.completed?.[lesson.id]);
}

function completionItems(lessons) {
  const required = lessons.filter(item => !item.optional);
  return required.length ? required : lessons;
}

export function progress(course, state) {
  const items = completionItems(allLessons(course));
  const remaining = items.filter(item => !isComplete(item, state));
  const total = items.length;
  const done = total - remaining.length;
  const complete = total > 0 && done === total;
  const percent = complete ? 100 : total ? Math.min(99, Math.round(100 * done / total)) : 0;
  return { done, total, percent, complete, remaining };
}

export function nextLesson(course, state) {
  const lessons = allLessons(course);
  const remaining = completionItems(lessons).filter(item => !isComplete(item, state));
  return remaining.find(item => item.id === state.lastLesson)
    ?? remaining[0]
    ?? lessons[0];
}

export function lessonPath(lesson, courseId) {
  return '#/learn/' + encodeURIComponent(lesson.id) + (courseId ? '/' + encodeURIComponent(courseId) : '');
}

export function progressPath(course) {
  return '#/progress' + (course.id ? '/' + encodeURIComponent(course.id) : '');
}

export function courseStudyAction(course, state) {
  const lesson = nextLesson(course, state);
  if (!lesson) return { lesson:null, time:null, path:coursePath(course) };
  const time = Math.floor(Number(state.positions?.[lesson.id]));
  const canResumeVideo = lesson.type === 'video' && lesson.video && !isComplete(lesson, state)
    && Number.isSafeInteger(time) && time >= 3 && (!(lesson.mediaDuration > 0) || time < lesson.mediaDuration);
  const path = lessonPath(lesson, course.id);
  return { lesson, time: canResumeVideo ? time : null, path: canResumeVideo ? `${path}?resume=1` : path };
}

export function videoTime(seconds) {
  const whole = Math.floor(seconds);
  return [Math.floor(whole / 60), whole % 60].map(part => String(part).padStart(2, '0')).join(':');
}

export function enrollmentPath(lesson, courseId) {
  return '#/enroll/' + encodeURIComponent(lesson?.id || '') + (courseId ? '/' + encodeURIComponent(courseId) : '');
}
