import { disclosureSummary, esc as escape, icon, number, text } from './ui.js';
import { sampleCourses } from './course-data.js';
import { attachCaptionTrack, bindVideoChapters, bindVideoUpload, isUploadUrl, videoChapterControls, videoFields } from './studio-video.js';

const baghdadDate = new Intl.DateTimeFormat('ar-IQ', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Baghdad'
});

const contentTypes = {
  video: 'محاضرة فيديو',
  reading: 'قراءة',
  quiz: 'اختبار قصير',
  assignment: 'واجب'
};
const courseLevels = ['مفتوح', 'مبتدئ', 'متوسط', 'متقدم'];
const coverLimit = 8 * 1024 * 1024;

function courseCover(value) {
  if (typeof value !== 'string') return '';
  if (/^assets\/learning\/[a-z0-9-]+\.(?:webp|png|jpe?g)$/i.test(value)) return value;
  return value.length <= 144 * 1024 && /^data:image\/(?:webp|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(value) ? value : '';
}

function typeOf(type) {
  if (type === 'lesson') return 'video';
  if (type === 'task') return 'assignment';
  return Object.hasOwn(contentTypes, type) ? type : 'reading';
}

function sampleLesson(lesson, id) {
  const question = lesson.questions?.[0];
  const answer = question?.options[question.correct];
  const distractor = question?.options.find((_, index) => index !== question.correct);
  return {
    id,
    title: lesson.title,
    type: typeOf(lesson.type),
    minutes: Number(lesson.minutes) || 5,
    body: Array.isArray(lesson.body) ? lesson.body.join('\n\n') : (lesson.body || lesson.summary || ''),
    url: lesson.video ? safeResource(new URL(lesson.video, import.meta.url).href) : '',
    criteria: (lesson.criteria || []).join('\n'),
    question: question?.prompt || '',
    optionOne: answer || '',
    optionTwo: distractor || '',
    correct: 'one'
  };
}

function sampleStudio(course) {
  return {
    courseId: 'sample',
    panel: 'settings',
    courses: [{
      id: 'sample',
      title: course.title || 'أساسيات Python',
      summary: course.summary || '',
      outcomes: Array.isArray(course.outcomes) ? course.outcomes.join('\n') : course.outcomes || '',
      topic: course.topic || 'البرمجة',
      level: course.level,
      prerequisites: (course.prerequisites || []).join('\n'),
      cover: courseCover(course.cover),
      revision: 1,
      published: null,
      units: (course.modules || []).map((unit, unitIndex) => ({
        id: 'sample-unit-' + unitIndex,
        title: unit.title,
        lessons: (unit.lessons || []).map((lesson, lessonIndex) =>
          sampleLesson(lesson, 'sample-lesson-' + unitIndex + '-' + lessonIndex))
      }))
    }]
  };
}

function selection(studio) {
  const course = studio.courses.find(entry => entry.id === studio.courseId) ?? studio.courses[0];
  const unit = course.units.find(entry => entry.id === studio.unitId);
  const lesson = unit?.lessons.find(entry => entry.id === studio.lessonId);
  return { course, unit, lesson };
}

function publicationLabel(course) {
  if (!course.published) return 'مسودة';
  return course.revision === course.published.revision ? 'منشور' : 'مسودة فوق النسخة المنشورة';
}

function command(action, label, attributes = '', variant = '') {
  return '<button class="studio-button' + (variant ? ' studio-button-' + variant : '') + '" type="button" data-studio-action="' +
    action + '" ' + attributes + '>' + label + '</button>';
}

const unitAttribute = unit => 'data-studio-unit="' + escape(unit.id) + '"';
const lessonAttribute = lesson => 'data-studio-lesson="' + escape(lesson.id) + '"';
const selected = condition => condition ? ' aria-current="true"' : '';

function moveControls(group, entryTitle, ids, index, length) {
  if (length < 2) return '';
  return '<div class="studio-order" aria-label="ترتيب ' + escape(entryTitle) + '">' +
    command(group + '-up', icon('up'), ids + ' title="قدّم" aria-label="قدّم ' + escape(entryTitle) + '"' + (index === 0 ? ' disabled' : '')) +
    command(group + '-down', icon('down'), ids + ' title="أخّر" aria-label="أخّر ' + escape(entryTitle) + '"' + (index === length - 1 ? ' disabled' : '')) +
    '</div>';
}

function courseOutline(studio, course) {
  const lessons = course.units.reduce((count, unit) => count + unit.lessons.length, 0);
  return '<aside class="studio-outline" id="studio-outline" aria-labelledby="studio-outline-title"' +
    (studio.outlineOpen ? '' : ' data-collapsed') + '><div class="studio-outline-heading">' +
    '<div><h2 id="studio-outline-title">محتوى الكورس</h2><p>الوحدات: ' + number(course.units.length) + ' · الدروس والأنشطة: ' + number(lessons) + '</p></div>' +
    command('new-unit', 'أضف وحدة') + '</div>' +
    (course.units.length === 0 ? '<p class="studio-outline-empty">أضف وحدة حتى ترتّب محاضراتك وواجباتك.</p>' : '') +
    course.units.map((unit, unitIndex) => {
      const unitId = unitAttribute(unit);
      return '<section class="studio-outline-unit"><div class="studio-unit-heading">' +
        '<button type="button" class="studio-outline-link studio-unit-label" data-studio-action="unit" ' +
        unitId + selected(studio.panel === 'unit' && studio.unitId === unit.id) + '>' +
        '<span dir="auto">' + escape(unit.title) + '</span></button>' +
        moveControls('unit', unit.title, unitId, unitIndex, course.units.length) + '</div>' +
        (unit.lessons.length === 0 ? '<p class="studio-outline-empty">هاي الوحدة ما بيها محتوى بعد.</p>' : '') +
        '<ul class="studio-items">' + unit.lessons.map((lesson, index) => {
          const itemId = unitId + ' ' + lessonAttribute(lesson);
          return '<li><button class="studio-outline-link" type="button" data-studio-action="lesson" ' + itemId +
            selected(studio.panel === 'lesson' && studio.lessonId === lesson.id) + '><span dir="auto">' + escape(lesson.title) +
            '</span><small>' + contentTypes[typeOf(lesson.type)] + ' · ' + number(lesson.minutes) + ' د</small></button>' +
            moveControls('lesson', lesson.title, itemId, index, unit.lessons.length) + '</li>';
        }).join('') + '</ul>' +
        command('new-lesson', 'أضف درساً أو نشاطاً', unitId, 'add-lesson') + '</section>';
    }).join('') + '</aside>';
}

function field(label, name, value = '', attributes = '') {
  return '<label class="studio-field"><span>' + label + '</span><input name="' + name + '" value="' + escape(value) + '" ' + attributes + '></label>';
}

function textarea(label, name, value = '', attributes = '') {
  return '<label class="studio-field"><span>' + label + '</span><textarea name="' + name + '" ' + attributes + '>' + escape(value) + '</textarea></label>';
}

function editorForm(kind, content, actions) {
  return '<form class="studio-form" data-studio-form="' + kind + '">' + content +
    '<div class="studio-form-actions">' + actions + '</div></form>';
}

function courseCoverEditor(source) {
  return `<section class="studio-cover-editor" data-cover-editor>
    <img data-cover-preview ${source ? `src="${escape(source)}"` : 'hidden'} alt="معاينة غلاف الكورس" width="960" height="540">
    <div class="studio-cover-controls"><h3>غلاف الكورس</h3>
      <div class="actions">
        <label class="studio-button studio-upload-pick"><span data-cover-label>${source ? 'بدّل الغلاف' : 'اختر صورة'}</span>
          <input type="file" data-cover-pick accept="image/jpeg,image/png,image/webp" aria-label="صورة غلاف الكورس">
        </label>
        <button class="studio-button" type="button" data-cover-remove${source ? '' : ' hidden'}>أزل الغلاف</button>
      </div>
      <p data-cover-status role="status" hidden></p>
    </div>
  </section>`;
}

function courseDetails(course, isNew) {
  const values = isNew ? {} : course;
  const levels = courseLevels.map(level => '<option' + (level === (values.level || courseLevels[0]) ? ' selected' : '') + '>' + level + '</option>').join('');
  return '<h2 data-studio-focus tabindex="-1">' + (isNew ? 'كورس جديد' : 'تفاصيل الكورس') + '</h2>' +
    editorForm(isNew ? 'new-course' : 'settings',
      field('عنوان الكورس', 'title', values.title, 'required maxlength="100" dir="auto"') +
      textarea('نبذة الكورس', 'summary', values.summary, 'required maxlength="450" dir="auto" rows="3"') +
      '<div class="studio-field-row">' + field('المجال', 'topic', values.topic, 'list="studio-course-topics" maxlength="50" dir="auto"') +
      '<datalist id="studio-course-topics"><option value="البرمجة"><option value="الذكاء الاصطناعي"><option value="تحليل البيانات"><option value="تقنية"></datalist>' +
      '<label class="studio-field"><span id="studio-course-level-label">المستوى</span><select name="level" aria-labelledby="studio-course-level-label">' + levels + '</select></label></div>' +
      courseCoverEditor(courseCover(values.cover)) +
      textarea('شنو راح يتعلم الطالب؟', 'outcomes', values.outcomes, 'maxlength="800" dir="auto" rows="4"') +
      textarea('المتطلبات', 'prerequisites', values.prerequisites, 'maxlength="800" dir="auto" rows="3" placeholder="كل متطلب بسطر"'),
      '<button class="studio-button studio-button-primary">' + (isNew ? 'أنشئ المسودة' : 'احفظ التفاصيل') + '</button>' +
      (isNew ? command('settings', 'إلغاء') : ''));
}

function unitDetails(unit) {
  const isNew = !unit;
  return '<h2 data-studio-focus tabindex="-1">' + (isNew ? 'وحدة جديدة' : 'تفاصيل الوحدة') + '</h2>' +
    editorForm(isNew ? 'new-unit' : 'unit',
      field('عنوان الوحدة', 'title', unit?.title, 'required maxlength="100" dir="auto"') +
      textarea('نبذة الوحدة (اختيارية)', 'summary', unit?.summary, 'maxlength="450" dir="auto" rows="3"'),
      '<button class="studio-button studio-button-primary">' + (isNew ? 'أضف الوحدة' : 'احفظ الوحدة') + '</button>' +
      (isNew ? command('settings', 'إلغاء') : command('delete-unit', 'احذف الوحدة')));
}

function lessonDetails(lesson, unit, units) {
  const values = lesson || {};
  const type = typeOf(values.type || 'video');
  const choices = Object.entries(contentTypes).map(([key, label]) =>
    '<option value="' + key + '"' + (type === key ? ' selected' : '') + '>' + label + '</option>').join('');
  const unitField = units.length > 1
    ? '<label class="studio-field"><span>الوحدة</span><select name="unitId" dir="auto">' +
      units.map(entry => '<option value="' + escape(entry.id) + '"' + (entry === unit ? ' selected' : '') + '>' +
        escape(entry.title) + '</option>').join('') + '</select></label>'
    : '<input type="hidden" name="unitId" value="' + escape(unit.id) + '">';

  return '<div><p class="studio-caption" dir="auto">' + escape(unit.title) + '</p>' +
    '<h2 data-studio-focus tabindex="-1">' + (lesson ? escape(lesson.title) : 'درس أو نشاط جديد') + '</h2></div>' +
    editorForm(lesson ? 'lesson' : 'new-lesson',
      field('العنوان', 'title', values.title, 'required maxlength="100" dir="auto"') +
      unitField +
      '<div class="studio-field-row"><label class="studio-field"><span>نوع المحتوى</span><select name="type">' + choices + '</select></label>' +
      field('المدة بالدقائق', 'minutes', values.minutes ?? 5, 'type="number" min="1" max="240" required dir="ltr"') + '</div>' +
      videoFields(values, type === 'video') +
      '<label class="studio-field"><span data-studio-link-label>' + (type === 'video' ? 'رابط فيديو بديل (اختياري)' : 'رابط مورد (اختياري)') +
      '</span><input name="url" type="url" dir="ltr" maxlength="1000" placeholder="https://" value="' +
      escape(isUploadUrl(values.url) ? '' : values.url) + '"></label>' +
      '<label class="studio-field"><span data-studio-body-label>' +
      (type === 'assignment' ? 'تعليمات الواجب' : 'شرح الدرس') +
      '</span><textarea name="body" maxlength="4500" rows="6" dir="auto">' + escape(values.body) + '</textarea></label>' +
      '<div class="studio-criteria-fields"' + (type === 'assignment' ? '' : ' hidden') + '>' +
      textarea('معايير تقييم الواجب، معيار بكل سطر', 'criteria', values.criteria, 'maxlength="700" rows="3" dir="auto"') + '</div>' +
      '<fieldset class="studio-quiz-fields"' + (type === 'quiz' ? '' : ' hidden') + '><legend>سؤال الاختبار</legend>' +
      field('السؤال', 'question', values.question, 'maxlength="500" dir="auto"') +
      '<div class="studio-field-row">' + field('الاختيار الأول', 'optionOne', values.optionOne, 'maxlength="300" dir="auto"') +
      field('الاختيار الثاني', 'optionTwo', values.optionTwo, 'maxlength="300" dir="auto"') + '</div>' +
      '<label class="studio-field"><span>الإجابة الصحيحة</span><select name="correct"><option value="one">الاختيار الأول</option><option value="two"' +
      (values.correct === 'two' ? ' selected' : '') + '>الاختيار الثاني</option></select></label></fieldset>',
      '<button class="studio-button studio-button-primary">احفظ الدرس</button>' +
      (lesson ? command('delete-lesson', 'احذف المحتوى') : command('unit', 'إلغاء', unitAttribute(unit))));
}

function publicationProblems(course) {
  const problems = [];
  if (!course.title.trim()) problems.push({message:'أضف عنوان الكورس', action:'settings', field:'title'});
  if (!course.summary.trim()) problems.push({message:'أضف نبذة عن الكورس', action:'settings', field:'summary'});
  if (!course.units.length) problems.push({message:'أضف وحدة للكورس', action:'new-unit', field:'title'});
  for (const unit of course.units) {
    if (!unit.lessons.length) problems.push({message:'أضف محتوى إلى وحدة «' + unit.title + '»', action:'new-lesson', unit, field:'title'});
    for (const lesson of unit.lessons) {
      const issue = {action:'lesson', unit, lesson};
      if (lesson.type === 'quiz' && (!lesson.question || !lesson.optionOne || !lesson.optionTwo || lesson.optionOne === lesson.optionTwo)) {
        const field = !lesson.question ? 'question' : !lesson.optionOne ? 'optionOne' : 'optionTwo';
        problems.push({...issue, message:'أكمل سؤال وخيارات اختبار «' + lesson.title + '»', field});
      } else if (lesson.type === 'video' && !lesson.url) {
        problems.push({...issue, message:'أضف فيديو إلى «' + lesson.title + '»'});
      } else if (['reading', 'assignment'].includes(lesson.type) && !lesson.body) {
        problems.push({...issue, message:'أضف ' + (lesson.type === 'reading' ? 'شرح' : 'تعليمات') + ' «' + lesson.title + '»', field:'body'});
      }
    }
  }
  return problems;
}

function safeResource(value) {
  if (isUploadUrl(value)) return value;
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

function isDirectVideo(url) {
  return isUploadUrl(url) || /\.(mp4|webm|ogg)$/i.test(new URL(url).pathname);
}

function listLines(value = '') {
  return value.split('\n').map(line => line.trim()).filter(Boolean);
}

function previewLesson(lesson) {
  const url = safeResource(lesson.url);
  const video = url && lesson.type === 'video' && isDirectVideo(url);
  return '<details class="studio-preview-lesson" data-preview-lesson="' + escape(lesson.id) + '">' +
    disclosureSummary(text(lesson.title), contentTypes[typeOf(lesson.type)] + ' · ' + number(lesson.minutes) + ' د') +
    '<div class="studio-preview-body disclosure-body">' +
    (video ? '<video class="studio-video-player" src="' + escape(url) + '" controls playsinline preload="none" aria-label="معاينة فيديو المحاضرة"></video>' + videoChapterControls(lesson.chapters) : '') +
    (lesson.body ? '<p dir="auto">' + escape(lesson.body) + '</p>' : '') +
    (lesson.question && lesson.type === 'quiz' ? '<p dir="auto">' + escape(lesson.question) + '</p><ul><li dir="auto">' +
    escape(lesson.optionOne) + '</li><li dir="auto">' + escape(lesson.optionTwo) + '</li></ul>' : '') +
    (lesson.type === 'assignment' && lesson.criteria ? '<h4>معايير التقييم</h4><ul>' +
    listLines(lesson.criteria).map(criterion => '<li dir="auto">' + escape(criterion) + '</li>').join('') + '</ul>' : '') +
    (url && !video ? '<p><a href="' + escape(url) + '" target="_blank" rel="noopener noreferrer">' +
    (lesson.type === 'video' ? 'افتح الفيديو في تبويب جديد' : 'افتح المورد في تبويب جديد') + '</a></p>' : '') +
    (!lesson.body && !lesson.question && !url ? '<p class="studio-caption">المحتوى قيد الإعداد.</p>' : '') + '</div></details>';
}

function previewChecks(course) {
  const problems = publicationProblems(course);
  if (problems.length) {
    return '<section class="studio-feedback"><h3>قبل النشر</h3><ul>' +
      problems.map(({message, action, unit, lesson, field}) => {
        const attributes = [unit && unitAttribute(unit), lesson && lessonAttribute(lesson),
          field && 'data-preview-field="' + field + '"'].filter(Boolean).join(' ');
        return '<li>' + command(action, '<span>' + escape(message) + '</span>' + icon('left'), attributes, 'fix') + '</li>';
      }).join('') + '</ul></section>';
  }
  return course.revision === course.published?.revision ? '' : '<div class="studio-review"><h3>جاهز للنشر</h3>' +
    command('publish', 'نشر الكورس', '', 'primary') + '</div>';
}

function preview(course, published) {
  const content = published ? course.published : course;
  const cover = courseCover(content.cover);
  const prerequisites = listLines(content.prerequisites);
  return '<h2 data-studio-focus tabindex="-1">' + (published ? 'النسخة المنشورة' : 'معاينة كطالب') + '</h2>' +
    '<div class="studio-preview-cover' + (cover ? ' has-cover' : '') + '"><div><h3 dir="auto">' + escape(content.title) + '</h3>' +
    '<p dir="auto">' + escape([content.topic || 'تقنية', content.level || 'مفتوح'].join(' · ')) + '</p>' +
    '<p dir="auto">' + escape(content.summary || 'بانتظار نبذة الكورس.') + '</p></div>' +
    (cover ? '<img src="' + escape(cover) + '" alt="" width="960" height="540">' : '') + '</div>' +
    (!published ? '<div class="studio-preview-checks" data-preview-checks>' + previewChecks(course) + '</div>' : '') +
    (content.outcomes ? '<section><h3>شنو راح تتعلم؟</h3><p class="studio-preserve" dir="auto">' + escape(content.outcomes) + '</p></section>' : '') +
    (prerequisites.length ? '<section><h3>المتطلبات</h3><ul>' + prerequisites.map(item => '<li dir="auto">' + escape(item) + '</li>').join('') + '</ul></section>' : '') +
    content.units.map(unit => '<section class="studio-preview-unit" data-preview-unit="' + escape(unit.id) + '"><h3 dir="auto">' + escape(unit.title) + '</h3>' +
      (unit.summary ? '<p class="studio-preserve" dir="auto">' + escape(unit.summary) + '</p>' : '') +
      unit.lessons.map(previewLesson).join('') + '</section>').join('') +
    (published ? '<a class="button button--primary" href="#/course/' + encodeURIComponent(course.id) + '">افتح صفحة الكورس</a>' : '');
}

function reviewEntries(state, demoCourse) {
  const courses = [demoCourse, ...sampleCourses, ...publishedStudioCourses(state)];
  return courses.flatMap(course => course.modules.flatMap(unit => unit.lessons).flatMap(lesson => {
    const courseId = course.id || 'demo';
    const submission = state.learners?.[courseId]?.submissions?.[lesson.id];
    return lesson.type === 'assignment' && submission ? [{ course, courseId, lesson, submission }] : [];
  }));
}

function reviewView(state, demoCourse) {
  const entries = reviewEntries(state, demoCourse);
  const selectedEntry = entries.find(entry => entry.courseId === state.studio?.reviewCourse && entry.lesson.id === state.studio?.reviewLesson);
  if (selectedEntry) {
    const { lesson, submission } = selectedEntry;
    return '<div><h2 data-studio-focus tabindex="-1">صحّح الواجب</h2><p class="studio-caption" dir="auto">' + escape(lesson.title) +
      '</p></div>' + (lesson.criteria?.length ? '<section><h3>معايير التقييم</h3><ul>' +
      lesson.criteria.map(criterion => '<li dir="auto">' + escape(criterion) + '</li>').join('') + '</ul></section>' : '') +
      '<pre class="studio-review-answer" dir="auto">' + escape(submission.text) + '</pre>' +
      editorForm('review',
        field('الدرجة من 100', 'score', submission.review?.score ?? '', 'type="number" min="0" max="100" step="1" required dir="ltr"') +
        textarea('ملاحظات للطالب', 'feedback', submission.review?.feedback, 'required maxlength="2000" rows="5" dir="auto"'),
        '<button class="studio-button studio-button-primary">اعتماد التقييم</button>' + command('reviews', 'ارجع للتسليمات'));
  }
  return '<h2 data-studio-focus tabindex="-1">تسليمات الواجبات</h2>' +
    (!entries.length ? '<p class="studio-caption">لا توجد تسليمات واجبات حالياً.</p>' :
      '<ul class="studio-review-list">' + entries.map(({ course, courseId, lesson, submission }) =>
        '<li><div><strong dir="auto">' + escape(lesson.title) + '</strong><p class="studio-caption"><bdi>' +
        escape(course.title) + '</bdi>' + (Number.isFinite(Date.parse(submission.submittedAt)) ? ' · ' +
          baghdadDate.format(Date.parse(submission.submittedAt)) : '') + '</p></div>' +
        '<span class="studio-caption">' + (submission.review ? 'تم التصحيح' : 'بانتظار التصحيح') + '</span>' +
        command('open-review', submission.review ? 'راجع التقييم' : 'افتح التسليم',
          'data-review-course="' + escape(courseId) + '" ' + lessonAttribute(lesson)) + '</li>').join('') + '</ul>');
}

function workspace(studio, course, unit, lesson, state, demoCourse) {
  switch (studio.panel) {
    case 'new-course': return courseDetails(course, true);
    case 'new-unit': return unitDetails();
    case 'unit': return unit ? unitDetails(unit) : courseDetails(course, false);
    case 'new-lesson': return unit ? lessonDetails(null, unit, course.units) : courseDetails(course, false);
    case 'lesson': return lesson ? lessonDetails(lesson, unit, course.units) : courseDetails(course, false);
    case 'preview': return preview(course, false);
    case 'published': return course.published ? preview(course, true) : preview(course, false);
    case 'reviews':
    case 'review': return reviewView(state, demoCourse);
    default: return courseDetails(course, false);
  }
}

export function studioView(state, demoCourse) {
  const studio = state.studio || sampleStudio(demoCourse);
  const { course, unit, lesson } = selection(studio);
  const courseChoices = studio.courses.map(entry =>
    '<option value="' + escape(entry.id) + '"' + (course.id === entry.id ? ' selected' : '') + '>' + escape(entry.title) + '</option>'
  ).join('');

  return '<section class="studio container" data-studio>' +
    '<header class="workspace-page-head" data-entry-lead><h1>استوديو فيث</h1>' +
    command('new-course', 'أنشئ كورس', '', 'primary') + '</header>' +
    '<div data-entry-support><div class="studio-course-bar"><label class="studio-course-select"><span>الكورس الحالي</span><select name="studio-course" aria-label="الكورس الحالي">' +
    courseChoices + '</select></label><span class="studio-state">' + publicationLabel(course) + '</span></div>' +
    '<nav class="studio-toolbar" aria-label="أقسام الاستوديو">' +
    command('settings', 'تفاصيل الكورس', selected(studio.panel === 'settings')) +
    command('preview', 'معاينة الطالب', selected(studio.panel === 'preview')) +
    command('reviews', 'تسليمات الواجبات', selected(['review', 'reviews'].includes(studio.panel))) +
    (course.published ? command('published', 'النسخة المنشورة', selected(studio.panel === 'published')) : '') +
    '</nav></div><button class="studio-button studio-outline-toggle" data-studio-action="toggle-outline" type="button"' +
    ' aria-expanded="' + Boolean(studio.outlineOpen) + '" aria-controls="studio-outline">محتوى الكورس</button>' +
    '<div class="studio-grid">' + courseOutline(studio, course) +
    '<div class="studio-workspace"><p class="studio-message" role="status"' + (studio.message ? '' : ' hidden') + '>' +
    escape(studio.message || '') + '</p>' + workspace(studio, course, unit, lesson, state, demoCourse) + '</div></div></section>';
}

export function publishedStudioCourses(state) {
  return (state.studio?.courses || []).flatMap(({ id, published }) => published ? [{
    id,
    title: published.title,
    summary: published.summary,
    outcomes: listLines(published.outcomes),
    cover: courseCover(published.cover),
    topic: published.topic || 'تقنية',
    level: published.level || 'مفتوح',
    language: 'العربية',
    mode: 'تعلّم ذاتي',
    duration: published.units.reduce((total, unit) => total + unit.lessons.reduce((sum, entry) => sum + entry.minutes, 0), 0),
    prerequisites: listLines(published.prerequisites),
    modules: published.units.map(unit => ({
      id: unit.id,
      title: unit.title,
      summary: unit.summary,
      lessons: unit.lessons.map(lesson => {
        const { id, title, type, minutes, body, question, optionOne, optionTwo, correct } = lesson;
        const url = safeResource(lesson.url);
        const video = type === 'video' && url && isDirectVideo(url) ? url : undefined;
        const captionCues = video ? lesson.captionFile?.cues : undefined;
        return {
          id, title, type, minutes, body: listLines(body), optional: false, video,
          ...(captionCues?.length ? {captionCues, transcript: captionCues} : {}),
          ...(video && lesson.chapters?.length ? {chapters: lesson.chapters} : {}),
          resources: url && !video ? [{ label: type === 'video' ? 'رابط الفيديو' : 'رابط المادة', url }] : [],
          ...(type === 'quiz' ? { questions: [{ prompt: question, options: [optionOne, optionTwo], correct: correct === 'two' ? 1 : 0 }], passPercent: 100 } : {}),
          ...(type === 'assignment' ? { criteria: listLines(lesson.criteria) } : {})
        };
      })
    }))
  }] : []);
}

function move(entries, id, amount) {
  const index = entries.findIndex(entry => entry.id === id);
  const target = index + amount;
  if (index === -1 || target < 0 || target >= entries.length) return false;
  [entries[index], entries[target]] = [entries[target], entries[index]];
  return true;
}

function swapWithNeighbor(entry, neighbor, direction) {
  if (!entry || !neighbor || entry.parentElement !== neighbor.parentElement) return;
  const parent = entry.parentElement;
  const before = direction < 0 ? neighbor : neighbor.nextElementSibling;
  if (parent.moveBefore) parent.moveBefore(entry, before);
  else parent.insertBefore(entry, before);
}

function editableValues(form, fields) {
  const data = new FormData(form);
  return Object.fromEntries(fields.map(name => [name, String(data.get(name) || '').trim()]));
}

async function prepareCourseCover(file) {
  const source = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = source;
    await image.decode();

    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 540;
    const context = canvas.getContext('2d');
    const scale = Math.max(canvas.width / image.naturalWidth, canvas.height / image.naturalHeight);
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    context.fillStyle = '#f4ecdd';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);

    for (const quality of [.86, .72, .58, .44]) {
      const webp = canvas.toDataURL('image/webp', quality);
      const encoded = webp.startsWith('data:image/webp;') ? webp : canvas.toDataURL('image/jpeg', quality);
      if (courseCover(encoded)) return encoded;
    }
    throw new Error('Course cover exceeds storage budget');
  } finally {
    URL.revokeObjectURL(source);
  }
}

function bindCourseCover(form, markChanged, syncExitWarning) {
  const editor = form?.querySelector('[data-cover-editor]');
  if (!editor) return null;
  const preview = editor.querySelector('[data-cover-preview]');
  const picker = editor.querySelector('[data-cover-pick]');
  const label = editor.querySelector('[data-cover-label]');
  const remove = editor.querySelector('[data-cover-remove]');
  const status = editor.querySelector('[data-cover-status]');
  const save = form.querySelector('.studio-form-actions .studio-button-primary');
  let source = courseCover(preview.getAttribute('src'));
  let busy = false;
  let closed = false;

  function showStatus(message, tone = '') {
    status.dataset.tone = tone;
    status.textContent = message;
    status.hidden = false;
  }

  function setCover(url) {
    source = url;
    preview.hidden = remove.hidden = !url;
    if (url) preview.src = url;
    else preview.removeAttribute('src');
    label.textContent = url ? 'بدّل الغلاف' : 'اختر صورة';
    markChanged();
  }

  picker.addEventListener('change', async () => {
    const file = picker.files[0];
    picker.value = '';
    if (!file || busy) return;
    if (!/^image\/(?:jpeg|png|webp)$/.test(file.type) || !file.size || file.size > coverLimit) {
      showStatus('اختر صورة JPG أو PNG أو WebP بحجم لحد 8 MB.', 'error');
      return;
    }
    busy = picker.disabled = remove.disabled = save.disabled = true;
    syncExitWarning();
    showStatus('جارٍ تجهيز الغلاف…');
    try {
      const cover = await prepareCourseCover(file);
      if (closed) return;
      setCover(cover);
      showStatus('الغلاف جاهز للحفظ.');
    } catch {
      if (!closed) showStatus('تعذّر تجهيز الصورة. جرّب صورة ثانية.', 'error');
    } finally {
      if (!closed) {
        busy = picker.disabled = remove.disabled = save.disabled = false;
        syncExitWarning();
      }
    }
  });

  remove.addEventListener('click', () => {
    picker.focus();
    setCover('');
    showStatus('انشال الغلاف من المسودة.');
  });

  return { get source() { return source; }, get busy() { return busy; }, close() { closed = true; } };
}

export function bindStudio(root, { getState, update, demoCourse }) {
  const surface = root.matches('[data-studio]') ? root : root.querySelector('[data-studio]');
  if (!surface || surface.dataset.bound) return;
  surface.dataset.bound = 'true';
  let changed = false;
  const studio = getState().studio || sampleStudio(demoCourse);
  const {course, lesson} = selection(studio);
  const form = surface.querySelector('[data-studio-form]');
  const coverEditor = bindCourseCover(form, markChanged, syncExitWarning);
  const video = bindVideoUpload(form, markChanged, syncExitWarning, form?.dataset.studioForm === 'lesson' ? lesson?.captionFile : null);
  if (studio.panel === 'preview' || studio.panel === 'published') {
    const content = studio.panel === 'published' ? course.published : course;
    const previews = new Map(Array.from(surface.querySelectorAll('[data-preview-lesson]'), preview => [preview.dataset.previewLesson, preview]));
    for (const entry of content?.units.flatMap(unit => unit.lessons) || []) {
      const preview = previews.get(entry.id);
      const player = preview?.querySelector('video');
      if (!player) continue;
      if (entry.captionFile) attachCaptionTrack(player, entry.captionFile.cues);
      bindVideoChapters(player, preview.querySelector('.video-chapters'));
    }
  }
  const lessonActions = surface.querySelector(':is([data-studio-form="lesson"], [data-studio-form="new-lesson"]) .studio-form-actions');
  if (lessonActions) lessonActions.append(surface.querySelector('.studio-message'));
  const rowAnimations = new WeakMap();

  function warnBeforeUnload(event) {
    event.preventDefault();
    event.returnValue = true;
  }

  function hasPendingChanges() {
    return changed || Boolean(video?.busy || coverEditor?.busy);
  }

  function syncExitWarning() {
    if (hasPendingChanges()) window.addEventListener('beforeunload', warnBeforeUnload);
    else window.removeEventListener('beforeunload', warnBeforeUnload);
  }

  function markChanged() {
    changed = true;
    syncExitWarning();
  }

  const focusEditor = (field, keepSaveFocus) => {
    queueMicrotask(() => {
      const heading = document.querySelector('[data-studio-focus]');
      const form = root.querySelector('[data-studio-form]');
      const target = (field && form?.elements.namedItem(field)) ||
        (keepSaveFocus && form?.querySelector('.studio-form-actions .studio-button-primary')) || heading;
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: 'nearest' });
    });
  };
  const change = (mutate, field, keepSaveFocus = false) => {
    const saved = update(draft => {
      const studio = draft.studio ||= sampleStudio(demoCourse);
      studio.message = '';
      mutate(studio, selection(studio), draft);
    });
    if (!saved) {
      const message = root.querySelector('.studio-message');
      message.dataset.tone = 'error';
      message.textContent = 'تعذّر حفظ التعديلات في المتصفح.';
      message.hidden = false;
    }
    focusEditor(field, keepSaveFocus);
  };

  function reorder(button, group, direction, fromPointer) {
    const unitMove = group === 'unit';
    const selector = unitMove ? '.studio-outline-unit' : 'li';
    const row = button.closest(selector);
    const neighbor = direction < 0 ? row.previousElementSibling : row.nextElementSibling;
    if (!neighbor?.matches(selector)) return;
    const idKey = unitMove ? 'studioUnit' : 'studioLesson';
    const id = button.dataset[idKey];
    const neighborId = neighbor.querySelector('[data-studio-action="' + group + '"]').dataset[idKey];
    const outline = surface.querySelector('#studio-outline');
    let course;
    const saved = update(draft => {
      const studio = draft.studio ||= sampleStudio(demoCourse);
      course = selection(studio).course;
      const entries = unitMove ? course.units : course.units.find(entry => entry.id === button.dataset.studioUnit)?.lessons;
      if (!entries || !move(entries, id, direction)) {
        course = null;
        return;
      }
      course.revision += 1;
      studio.outlineOpen = !outline.hasAttribute('data-collapsed');
      studio.message = '';
    }, { render: false });
    if (!course) return;

    const rows = [row, neighbor];
    const animate = fromPointer && typeof row.animate === 'function';
    const before = animate ? rows.map(entry => entry.getBoundingClientRect().top) : [];
    rows.forEach(entry => rowAnimations.get(entry)?.cancel());
    swapWithNeighbor(row, neighbor, direction);
    for (const entry of rows) {
      const controls = entry.querySelector('.studio-order');
      controls.firstElementChild.disabled = !entry.previousElementSibling?.matches(selector);
      controls.lastElementChild.disabled = !entry.nextElementSibling?.matches(selector);
    }

    const options = unitMove && surface.querySelector('select[name="unitId"]');
    if (options) {
      const selectedUnit = options.value;
      const choices = Array.from(options.options);
      swapWithNeighbor(choices.find(option => option.value === id), choices.find(option => option.value === neighborId), direction);
      options.value = selectedUnit;
    }

    const checks = surface.querySelector('[data-preview-checks]');
    if (checks) {
      const previewRow = key => surface.querySelector('[data-preview-' + group + '="' + CSS.escape(key) + '"]');
      swapWithNeighbor(previewRow(id), previewRow(neighborId), direction);
      checks.innerHTML = previewChecks(course);
    }

    surface.querySelector('.studio-state').textContent = publicationLabel(course);
    const message = surface.querySelector('.studio-message');
    message.hidden = false;
    message.dataset.tone = saved ? 'success' : 'error';
    message.textContent = saved ? 'انحفظ ترتيب المحتوى.' : 'تعذّر حفظ الترتيب في المتصفح.';
    (button.disabled ? row.querySelector('[data-studio-action="' + group + '"]') : button).focus({ preventScroll: fromPointer });
    if (!animate) return;

    const offsets = rows.map((entry, index) => before[index] - entry.getBoundingClientRect().top);
    const easing = getComputedStyle(surface).getPropertyValue('--ease-ui').trim() || 'ease-out';
    rows.forEach((entry, index) => {
      if (Math.abs(offsets[index]) < 1) return;
      rowAnimations.set(entry, entry.animate(
        [{ transform: 'translateY(' + offsets[index] + 'px)' }, { transform: 'none' }],
        { duration: 180, easing }
      ));
    });
  }

  surface.addEventListener('input', event => {
    if (!event.target.closest('[data-studio-form]') || event.target.type === 'file') return;
    markChanged();
    event.target.setCustomValidity?.('');
  });

  surface.addEventListener('change', event => {
    if (event.target.name === 'type') {
      const type = event.target.value;
      surface.querySelector('.studio-quiz-fields').hidden = type !== 'quiz';
      surface.querySelector('.studio-criteria-fields').hidden = type !== 'assignment';
      surface.querySelector('[data-video-fields]').hidden = type !== 'video';
      event.target.form.elements.url.setCustomValidity('');
      surface.querySelector('[data-studio-link-label]').textContent = type === 'video' ? 'رابط فيديو بديل (اختياري)' : 'رابط مورد (اختياري)';
      surface.querySelector('[data-studio-body-label]').textContent = type === 'assignment' ? 'تعليمات الواجب' : 'شرح الدرس';
    }
    if (event.target.name !== 'studio-course') return;
    const previous = selection(getState().studio || sampleStudio(demoCourse)).course.id;
    if (hasPendingChanges() && !window.confirm('تريد تبدّل الكورس وتترك التعديلات الحالية؟')) {
      event.target.value = previous;
      return;
    }
    change(studio => {
      studio.courseId = event.target.value;
      studio.panel = 'settings';
      delete studio.unitId;
      delete studio.lessonId;
      delete studio.reviewCourse;
      delete studio.reviewLesson;
    });
  });

  surface.addEventListener('click', event => {
    const button = event.target.closest('[data-studio-action]');
    if (!button) return;
    const { studioAction: action, studioUnit: unitId, studioLesson: lessonId } = button.dataset;
    if (action === 'toggle-outline') {
      const open = button.getAttribute('aria-expanded') === 'true';
      button.setAttribute('aria-expanded', String(!open));
      surface.querySelector('#studio-outline').toggleAttribute('data-collapsed', open);
      return;
    }
    const orderAction = /^(unit|lesson)-(up|down)$/.exec(action);
    if (orderAction) {
      reorder(button, orderAction[1], orderAction[2] === 'up' ? -1 : 1, event.detail > 0);
      return;
    }
    if (hasPendingChanges() && !window.confirm('تريد تكمل وتترك التعديلات الحالية؟')) return;
    if (action === 'delete-unit' && !window.confirm('تحذف الوحدة ومحتواها من المسودة؟')) return;
    if (action === 'delete-lesson' && !window.confirm('تحذف هذا المحتوى من المسودة؟')) return;

    change((studio, { course, unit, lesson }) => {
      studio.outlineOpen = false;
      if (action === 'delete-unit' && unit) {
        course.units = course.units.filter(entry => entry !== unit);
        course.revision += 1;
        delete studio.unitId;
        delete studio.lessonId;
        studio.panel = 'settings';
        studio.message = 'حذفنا الوحدة من المسودة.';
        return;
      }
      if (action === 'delete-lesson' && lesson && unit) {
        unit.lessons = unit.lessons.filter(entry => entry !== lesson);
        course.revision += 1;
        delete studio.lessonId;
        studio.panel = 'unit';
        studio.message = 'حذفنا المحتوى من المسودة.';
        return;
      }
      if (action === 'publish') {
        if (publicationProblems(course).length) return;
        const { title, summary, outcomes, units, revision, cover, topic, level, prerequisites } = course;
        course.published = structuredClone({ title, summary, outcomes, units, revision, cover, topic, level, prerequisites });
        studio.panel = 'published';
        studio.message = 'تم نشر النسخة بنجاح.';
        return;
      }
      if (action === 'open-review') {
        studio.reviewCourse = button.dataset.reviewCourse;
        studio.reviewLesson = lessonId;
        studio.panel = 'review';
        return;
      }
      if (action === 'reviews') {
        delete studio.reviewCourse;
        delete studio.reviewLesson;
      }
      studio.panel = action;
      if (unitId) studio.unitId = unitId;
      else if (['new-course', 'new-unit'].includes(action)) delete studio.unitId;
      if (lessonId) studio.lessonId = lessonId;
      else delete studio.lessonId;
    }, button.dataset.previewField);
  });

  surface.addEventListener('submit', event => {
    const form = event.target;
    const kind = form.dataset.studioForm;
    if (!kind) return;
    event.preventDefault();
    if (video?.busy || coverEditor?.busy) return;
    const values = editableValues(form, ['title', 'summary', 'outcomes', 'topic', 'level', 'prerequisites', 'unitId', 'type', 'minutes', 'body', 'url', 'uploadUrl', 'videoName', 'question', 'optionOne', 'optionTwo', 'correct', 'criteria', 'score', 'feedback']);
    const presentation = {
      cover: coverEditor?.source || '',
      topic: values.topic.replace(/\s+/g, ' ').normalize('NFC'),
      level: courseLevels.includes(values.level) ? values.level : courseLevels[0],
      prerequisites: values.prerequisites
    };
    const required = kind === 'review' ? ['score', 'feedback'] : ['title', ...(['new-course', 'settings'].includes(kind) ? ['summary'] : [])];
    const empty = required.find(name => !values[name]);
    if (empty) {
      form.elements[empty].setCustomValidity('اكتب قيمة لهذا الحقل.');
      form.elements[empty].reportValidity();
      return;
    }
    if (values.url && !safeResource(values.url)) {
      form.elements.url.setCustomValidity('استخدم رابطاً يبدأ بـ https:// أو http://.');
      form.elements.url.reportValidity();
      return;
    }
    const uploaded = values.type === 'video' && !values.url && isUploadUrl(values.uploadUrl);
    const videoName = uploaded ? values.videoName : '';
    if (uploaded) values.url = values.uploadUrl;
    const chapters = values.type === 'video' && video ? video.readChapters() : [];
    if (!chapters) return;
    if (values.type === 'video' && (video?.captionFile || chapters.length) && values.url && !isDirectVideo(values.url)) {
      form.elements.url.setCustomValidity('استخدم مقطع مرفوع أو رابط مباشر لملف الفيديو حتى تظهر الترجمة والفصول.');
      form.elements.url.reportValidity();
      return;
    }
    change((studio, { course, unit, lesson }, draft) => {
      const { title, summary, outcomes, type, minutes, body, url, question, optionOne, optionTwo, correct, criteria } = values;
      if (kind === 'review') {
        const submission = draft.learners?.[studio.reviewCourse]?.submissions?.[studio.reviewLesson];
        if (!submission) return;
        submission.review = { score: Number(values.score), feedback: values.feedback, reviewedAt: new Date().toISOString() };
        studio.panel = 'reviews';
        delete studio.reviewCourse;
        delete studio.reviewLesson;
        studio.message = 'تم اعتماد التقييم بنجاح.';
        return;
      }
      if (kind === 'new-course') {
        const id = crypto.randomUUID();
        studio.courses.push({ id, title, summary, outcomes, ...presentation, revision: 1, published: null, units: [] });
        studio.courseId = id;
        delete studio.unitId;
        delete studio.lessonId;
        studio.panel = 'settings';
      } else if (kind === 'settings') {
        Object.assign(course, { title, summary, outcomes, ...presentation });
      } else if (kind === 'new-unit') {
        const id = crypto.randomUUID();
        course.units.push({ id, title, summary, lessons: [] });
        studio.unitId = id;
        delete studio.lessonId;
        studio.panel = 'unit';
      } else if (kind === 'unit' && unit) {
        Object.assign(unit, { title, summary });
      } else if (kind === 'new-lesson' || kind === 'lesson') {
        const destination = course.units.find(entry => entry.id === values.unitId);
        const existing = kind === 'lesson' ? lesson : null;
        if (!destination || (kind === 'lesson' && !existing)) return;
        const id = existing?.type === type ? existing.id : crypto.randomUUID();
        const record = Object.assign(existing || {}, {
          id, title, type, minutes: Number(minutes), body, url, videoName, question, optionOne, optionTwo, correct, criteria
        });
        if (type === 'video' && video?.captionFile) record.captionFile = video.captionFile;
        else delete record.captionFile;
        if (chapters.length) record.chapters = chapters;
        else delete record.chapters;
        if (existing && destination !== unit) {
          unit.lessons.splice(unit.lessons.indexOf(existing), 1);
          studio.message = 'انتقل الدرس إلى وحدة «' + destination.title + '».';
        }
        if (!existing || destination !== unit) destination.lessons.push(record);
        studio.unitId = destination.id;
        studio.lessonId = id;
        studio.panel = 'lesson';
      }
      if (kind !== 'new-course') course.revision += 1;
      studio.message ||= 'حفظنا التعديلات في المسودة.';
    }, undefined, kind === 'lesson');
  });
  return {
    hasPendingChanges,
    close() {
      window.removeEventListener('beforeunload', warnBeforeUnload);
      video?.close();
      coverEditor?.close();
    },
  };
}

