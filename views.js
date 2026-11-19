import { allLessons, coursePath, courseStudyAction, disclosureSummary, enrollmentPath, esc, icon, isComplete, lessonPath, link, minutes, number, previewLesson, progress, progressPath, text, types, videoTime } from './ui.js';
import { courseCount, courseKey, courseTopic, saveControl, studyActivity, studyDayCount, studyGoal } from './experience.js';
import { upcomingTracks } from './course-data.js';

const shortTime = (value) => number(value) + ' د';
const titleOf = (course) => text(course.title);
const firstOf = (course) => allLessons(course)[0];

function ringSvg(percent, tone = 'teal', size = 52) {
  const clamped = Math.max(0, Math.min(100, Number(percent) || 0));
  const r = 20.5;
  const c = +(2 * Math.PI * r).toFixed(2);
  const offset = +(c - (clamped / 100) * c).toFixed(2);
  return `<div class="circular-ring circular-ring--${tone}" style="--ring-size:${size}px" aria-hidden="true">
    <svg viewBox="0 0 48 48" width="${size}" height="${size}">
      <circle class="ring-track" cx="24" cy="24" r="${r}" fill="none" stroke-width="3.8"></circle>
      <circle class="ring-fill" cx="24" cy="24" r="${r}" fill="none" stroke-width="3.8" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${offset}"></circle>
    </svg>
    <span><bdi dir="ltr">${number(clamped)}%</bdi></span>
  </div>`;
}

export function dashboardHeaderView(route) {
  const groups = [
    {
      label: 'التعلّم',
      items: [
        ['library', 'كورساتي', 'كورساتي', 'book'],
        ['catalog', 'استكشف الكورسات', 'استكشف', 'search'],
        ['notes', 'ملاحظاتي', 'ملاحظاتي', 'note'],
        ['grades', 'التقييمات', 'التقييمات', 'chart'],
      ],
    },
    {
      label: 'مساحة العمل',
      items: [
        ['studio', 'استوديو فيث', 'الاستوديو', 'settings'],
        ['backend', 'سحابة فيث', 'السحابة', 'terminal'],
      ],
    },
    {
      label: 'الإعدادات',
      items: [
        ['account', 'الحساب والخصوصية', 'الحساب', 'bell'],
        ['help', 'مركز المساعدة', 'المساعدة', 'file'],
      ],
    },
  ];
  const menu = [['account','الحساب والخصوصية','user'], ['notes','ملاحظاتي','note'], ['studio','استوديو فيث','settings'], ['backend','سحابة فيث','terminal'], ['help','مركز المساعدة','file']];
  const active = ['course','enroll'].includes(route) ? 'catalog' : ['learn','progress'].includes(route) ? 'library' : route;
  const accountSection = menu.some(([id]) => id === route);
  return `<div class="dashboard-nav">
    <a class="brand" href="#/catalog" aria-label="فيث، استكشف الكورسات">
      <span class="brand-emblem-box"><img src="assets/brand/faith-emblem.webp" width="30" height="40" alt=""></span>
      <span class="brand-wordmark">
        <strong dir="ltr" lang="en">FAITH</strong>
        <small>تعلّم مع فيث</small>
      </span>
    </a>
    <div class="sidebar-utility-row">
      <button type="button" class="sidebar-cmd-trigger" data-open-command aria-label="البحث السريع والأوامر">${icon('search')}<span>بحث سريع...</span><kbd dir="ltr">Ctrl K</kbd></button>
    </div>
    <div class="dashboard-destinations">
    <nav class="dashboard-primary" aria-label="التنقّل الرئيسي">
      ${groups.map(group => `<span class="nav-group-label">${group.label}</span>` +
        group.items.map(([id, label, compact, symbol]) => `<a href="#/${id}" aria-label="${label}"${['library','catalog','grades'].includes(id) ? ' data-compact-nav' : ''}${id === active ? ' aria-current="' + (id === route ? 'page' : 'location') + '"' : ''}>
          <span class="nav-item-icon">${icon(symbol)}</span>
          <span class="dashboard-label">${label}</span>
          <span class="dashboard-label-short">${compact}</span>
        </a>`).join('')
      ).join('')}
    </nav>
    <details class="dashboard-menu"${accountSection ? ' data-account-section' : ''}>
      <summary class="disclosure-summary">${icon('user')}<span>المزيد</span></summary>
      <nav aria-label="خيارات إضافية">
        ${menu.map(([id,label,symbol]) => `<a href="#/${id}"${id === route ? ' aria-current="page"' : ''}>${icon(symbol)}${label}</a>`).join('')}
      </nav>
    </details>
    </div>
  </div>`;
}

export function footerView() {
  return `<div class="container footer-row">
    <div class="footer-brand">
      <p class="footer-title"><bdi dir="ltr" lang="en">FAITH</bdi> · منظومة فيث للتعلّم التقني بالعربية</p>
      <p class="footer-contact">بغداد، العراق · التواصل القانوني والخصوصية: <a href="mailto:privacy@faithiq.site" dir="ltr">privacy@faithiq.site</a> · الدعم: <a href="mailto:support@faithiq.site" dir="ltr">support@faithiq.site</a></p>
    </div>
    <div class="footer-links">
      <a href="https://faithiq.site/">موقع فيث</a>
      <a href="#/catalog">استكشف الكورسات</a>
      <a href="#/library">كورساتي</a>
      <a href="#/privacy">سياسة الخصوصية</a>
      <a href="#/terms">شروط الاستخدام والاسترداد</a>
      <a href="#/legal">التراخيص والامتثال</a>
      <button type="button" class="footer-cookie-btn" data-open-cookie-prefs>إعدادات الكوكيز</button>
      <a href="#/help">مركز المساعدة</a>
    </div>
  </div>`;
}

function unitLabel(total) {
  if (total === 1) return 'وحدة واحدة';
  if (total === 2) return 'وحدتان';
  return number(total) + (total < 11 ? ' وحدات' : ' وحدة');
}

function meta(course) {
  return '<div class="meta"><span>' + esc(course.level || 'تعلّم ذاتي') +
    '</span><span>' + icon('time') + number(minutes(allLessons(course))) + ' دقيقة' +
    '</span><span>' + icon('book') + unitLabel(course.modules.length) + '</span></div>';
}

function sampleCover(course) {
  return '<div class="sample-cover sample-cover--general" aria-hidden="true">' +
    icon('book') + '<span>' + esc(courseTopic(course)) + '</span></div>';
}

function courseSkills(course) {
  const raw = Array.isArray(course.skills) && course.skills.length
    ? course.skills
    : [courseTopic(course), course.level || 'تعلّم ذاتي'];
  const items = [...new Set(raw.map((item) => String(item || '').trim()).filter(Boolean))].slice(0, 3);
  return '<ul class="course-skills" aria-label="المهارات المكتسبة">' +
    items.map((skill) => '<li class="skill-chip">' + text(skill) + '</li>').join('') +
    '</ul>';
}

function partnerStripView() {
  const partners = [
    {
      media: '<img src="assets/brand/faith-emblem.webp" width="28" height="36" alt="">',
      name: text('FAITH') + ' · الأكاديمية',
      caption: 'محتوى تقني عربي أصيل',
      tone: 'navy',
    },
    {
      media: icon('terminal'),
      name: text('Python') + ' والبرمجة',
      caption: 'كتابة الكود وحل المسائل',
      tone: 'teal',
    },
    {
      media: icon('chart'),
      name: 'تحليل البيانات',
      caption: 'قراءة الجداول والاستنتاج',
      tone: 'amber',
    },
    {
      media: icon('logic'),
      name: 'الذكاء الاصطناعي · ' + text('AI'),
      caption: 'نماذج تعلّم الآلة والاختبار',
      tone: 'coral',
    },
  ];
  return `<section class="partner-strip" aria-labelledby="partner-strip-title">
    <div class="partner-strip-head">
      <h2 id="partner-strip-title" class="partner-strip-title">أربع مهارات عملية تبدأ بها من الصفر</h2>
    </div>
    <div class="partner-strip-grid">
      ${partners.map((item) => `<div class="partner-tile partner-tile--${item.tone}">
        <span class="partner-tile-media" aria-hidden="true">${item.media}</span>
        <div class="partner-tile-copy"><strong>${item.name}</strong><small>${esc(item.caption)}</small></div>
      </div>`).join('')}
    </div>
  </section>`;
}

function statBandView() {
  const pillars = [
    { iconName: 'terminal', title: 'تنفيذ Python بالمتصفح', desc: 'محرّر فوري وآمن بدون تثبيت.' },
    { iconName: 'lock', title: 'صفر متعقّبات خارجية', desc: 'لا إعلانات ولا حزم تتبّع.' },
    { iconName: 'check', title: 'مجاناً بدون رسوم خفية', desc: 'بدون بطاقة أو تجديد صامت.' },
    { iconName: 'file', title: 'تحكّم كامل ببياناتك', desc: 'تصدير JSON أو حذف فوري.' },
  ];
  return `<section class="apple-trust-strip" aria-label="معايير الشفافية والخصوصية">
    ${pillars.map((item) => `<div class="apple-trust-cell">
      <span class="apple-trust-icon" aria-hidden="true">${icon(item.iconName)}</span>
      <div><strong>${esc(item.title)}</strong><small>${esc(item.desc)}</small></div>
    </div>`).join('')}
  </section>`;
}

function upcomingTracksView(tracks = upcomingTracks) {
  const list = Array.isArray(tracks) && tracks.length ? tracks : upcomingTracks;
  return `<section class="upcoming-tracks" aria-labelledby="upcoming-tracks-title">
    <div class="section-heading">
      <h2 id="upcoming-tracks-title">مسارات قيد التطوير</h2>
    </div>
    <div class="upcoming-tracks-grid">
      ${list.map((track) => `<article class="upcoming-track-card">
        <div class="upcoming-track-head">
          <span class="upcoming-track-icon" aria-hidden="true">${icon(track.icon || 'book')}</span>
          <span class="upcoming-status">${esc(track.status || 'قريباً')}</span>
        </div>
        <h3>${text(track.title)}</h3>
        <p>${text(track.summary)}</p>
      </article>`).join('')}
    </div>
  </section>`;
}

function catalogFaqView() {
  const faqs = [
    ['هل الكورسات مجانية وكيف أسجّل؟', 'جميع المسارات الحالية متاحة مجاناً. اختر الكورس واضغط «سجّل مجاناً» للبدء فوراً.'],
    ['شلون ينحفظ تقدّمي وملاحظاتي؟', 'يُحفظ تقدّمك ونتائج الاختبارات والملاحظات تلقائياً وتگدر تراجعها من «كورساتي» و«ملاحظاتي».'],
    ['أگدر أعاين المحاضرة قبل التسجيل؟', 'نعم، أول محاضرة أو قراءة في كل كورس متاحة للمعاينة المباشرة من صفحة الكورس بدون تسجيل مسبق.'],
    ['متى تتوفر المسارات القادمة (ورشات لايف، مقالات، وبحوث)؟', 'نركّز حالياً على تجربة الكورسات الكاملة، بينما تخضع الورشات التفاعلية والمقالات التقنية والبحوث العلمية للتطوير للإطلاق قريباً.'],
  ];
  return `<section class="catalog-faq" aria-labelledby="catalog-faq-title">
    <h2 id="catalog-faq-title">الأسئلة الشائعة</h2>
    <div class="catalog-faq-list">
      ${faqs.map(([question, answer]) => `<details class="faq-row">${disclosureSummary(question)}<p class="disclosure-body">${esc(answer)}</p></details>`).join('')}
    </div>
  </section>`;
}

export function catalogCard(course, saved = []) {
  const key = esc(courseKey(course));
  const titleId = 'catalog-course-title-' + key;
  return '<article class="course-card" data-course-card="' + key + '">' +
    '<a class="course-card-target" href="' + coursePath(course) + '" aria-labelledby="' + titleId + '">' +
    '<div class="course-card-art">' + (course.cover ? '<div class="catalog-poster"><img data-course-cover src="' + esc(course.cover) + '" alt="غلاف كورس ' + esc(course.title) + '" width="960" height="540" loading="lazy" decoding="async"></div>' : sampleCover(course)) +
    '</div>' +
    '<div class="course-card-content"><div class="course-card-topmeta"><span class="course-card-topic">' + text(courseTopic(course)) + '</span></div>' +
    '<h3 id="' + titleId + '">' + titleOf(course) + '</h3>' +
    '<p>' + text(course.subtitle || course.summary) + '</p>' + courseSkills(course) + meta(course) +
    '<span class="course-card-link" aria-hidden="true"><span>افتح المسار</span>' + icon('left') + '</span></div></a>' + saveControl(course, saved) + '</article>';
}

export function catalogView(courses, saved = [], upcoming = upcomingTracks) {
  const topics = [...new Set(courses.map(courseTopic))];
  const python = courses.find(course => courseKey(course) === 'demo');
  const preview = python && previewLesson(python);
  return `<div class="container page-section explore-page">
    <section class="explore-hero" aria-labelledby="workshop-title">
      <div class="explore-hero-callout" data-entry-lead>
        <h1 id="workshop-title">خلّي فكرتك <span>تصير مشروع.</span></h1>
        <p>جرّب مثال من بايثون، وتعلّم البرمجة وتحليل البيانات والذكاء الاصطناعي بالعربي.</p>
        <div class="explore-hero-actions">
          ${preview ? link(lessonPath(preview, python.id), 'جرّب أول درس', {kind:'accent', symbol:'left'}) : ''}
          <button type="button" class="workshop-browse" data-catalog-browse aria-controls="catalog-browser"><span>تصفّح الكورسات</span>${icon('down')}</button>
        </div>
      </div>
      <div class="workshop-stage" data-entry-support>
        <img class="workshop-photo" src="assets/learning/study-workshop.webp" width="1200" height="900" alt="" fetchpriority="high">
        <form class="workshop-demo" data-budget-demo aria-labelledby="workshop-demo-title">
          <div class="workshop-demo-head"><h2 id="workshop-demo-title">شكد تصرف بأسبوع؟</h2><bdi lang="en">Python</bdi></div>
          <fieldset class="workshop-choices"><legend>مصروفك باليوم (د.ع)</legend>
            ${[4000, 5000, 6000, 7500].map(value => `<label><input type="radio" name="budget" value="${value}"${value === 5000 ? ' checked' : ''}><span>${number(value)}</span></label>`).join('')}
          </fieldset>
          <div class="workshop-result">
            <button type="submit" class="workshop-run">احسب ${icon('left')}</button>
            <div><span id="workshop-output-label">مصروفك بالأسبوع</span><output aria-labelledby="workshop-output-label" data-budget-output>—</output></div>
          </div>
          <details class="workshop-code">
            <summary>${icon('terminal')} شوف الكود ${icon('down')}</summary>
            <pre dir="ltr"><code data-budget-code>daily_budget = 5000
weekly_budget = daily_budget * 7
print(weekly_budget)</code></pre>
          </details>
        </form>
      </div>
    </section>
    <section class="catalog-browser" id="catalog-browser" aria-labelledby="catalog-title"><div class="section-heading"><h2 id="catalog-title" tabindex="-1">المسارات المتاحة</h2>
      <span id="catalog-count" class="muted" role="status">${courseCount(courses.length)}</span></div>
    <div class="catalog-workspace">
    <div class="catalog-tools"><label class="catalog-search" for="course-search">${icon('search')}<input id="course-search" type="search" placeholder="ابحث عن كورس أو مهارة أو تقنية..." aria-label="ابحث عن كورس أو مهارة" autocomplete="off"></label><label class="catalog-sort"><span class="sort-label">الترتيب</span><select id="course-sort"><option value="default">المقترح</option><option value="shortest">الأقصر وقتاً</option><option value="title">حسب الاسم</option></select></label></div>
    <div class="catalog-filters" role="group" aria-label="تصفية الكورسات"><div>${['',...topics].map(topic=>`<button type="button" data-topic="${esc(topic)}" aria-pressed="${!topic}">${esc(topic || 'كل الكورسات')}</button>`).join('')}</div><button type="button" data-saved-filter aria-pressed="false">${icon('bookmark')} المحفوظة</button>
      <button type="button" class="button button--quiet" data-catalog-reset hidden>إعادة ضبط</button></div>
    <div class="catalog-list" id="catalog-results">${courses.map(course=>catalogCard(course,saved)).join('')}
      <div class="learning-empty" data-catalog-empty hidden>${icon('search')}<h2>ما لقينا كورس يطابق اختيارك</h2><p>جرّب كلمة بحث ثانية أو اعرض كل الكورسات.</p></div></div></div></section>
    ${statBandView()}
    ${catalogFaqView()}
  </div>`;
}

const completedMark = () => '<span class="outline-completed" data-outline-completed>' + icon('check') + 'مكتمل</span>';

export function outlineView(course, state, current, includeAll = false) {
  const preview = previewLesson(course);
  return '<div class="outline-list">' + course.modules.map((unit, unitIndex) =>
    '<details class="unit"' + (includeAll || unit.lessons.some((lesson) => lesson.id === current) || (!current && unitIndex === 0) ? ' open' : '') +
    '>' + disclosureSummary(text(unit.title), shortTime(minutes(unit.lessons))) +
    unit.lessons.map((lesson) => {
      const [label, symbol] = types[lesson.type] ?? types.reading;
      const locked = !state.enrolled && lesson.id !== preview?.id;
      return '<a class="outline-row" href="' + lessonPath(lesson, course.id) + '"' + (lesson.id === current ? ' aria-current="step"' : '') +
        '><span class="outline-label">' + icon(symbol) + text(lesson.title) + '</span><span class="outline-mark">' +
        '<span>' + label + ' · ' + shortTime(lesson.minutes) + '</span>' +
        (isComplete(lesson, state) ? completedMark() :
          locked ? '<span class="outline-locked">' + icon('lock') + 'للمسجلين</span>' :
          !state.enrolled ? '<span class="preview-label">معاينة</span>' : '') +
        '</span></a>';
    }).join('') + '</details>').join('') + '</div>';
}

function crumbs(course, suffix = '') {
  return '<nav class="crumbs" aria-label="مسار التنقل"><a href="#/catalog">الكورسات</a>' + icon('left') +
    (suffix ? '<a href="' + coursePath(course) + '">' + titleOf(course) + '</a>' + icon('left') + '<span>' + text(suffix) + '</span>' :
      '<span aria-current="page">' + titleOf(course) + '</span>') + '</nav>';
}

function checks(items) {
  return '<ul class="checklist">' + items.map((item) => '<li>' + icon('check') + text(item) + '</li>').join('') + '</ul>';
}

export function courseView(course, state, saved = []) {
  const lessons = allLessons(course);
  const first = firstOf(course);
  const preview = previewLesson(course);
  const summary = progress(course, state);
  const artwork = course.cover ? '<div class="course-cover"><img data-course-cover src="' + esc(course.cover) + '" alt="غلاف كورس ' + esc(course.title) + '" width="960" height="540" fetchpriority="high"></div>' : sampleCover(course);
  let cta = link(enrollmentPath(first, course.id), 'سجّل مجاناً', {kind:'accent', symbol:'left'});
  let secondary = preview ? link(lessonPath(preview, course.id), 'جرّب أول درس', {kind:'outline-light', symbol:'play'}) : '';
  if (state.enrolled) {
    const study = courseStudyAction(course, state);
    cta = link(summary.complete ? progressPath(course) : study.path,
      summary.complete ? 'شوف إنجازك' : 'تابع التعلّم', {kind:'accent', symbol:'left'});
    secondary = summary.complete ? '' : link(progressPath(course), 'تقدّمي بالكورس', {kind:'outline-light', symbol:'chart'});
  }
  const hasOutcomes = Boolean(course.outcomes?.length);
  const topics = [
    ...(hasOutcomes ? [['course-outcomes','شنو راح تتعلّم؟']] : []),
    ['course-outline','خطة الكورس'],
    ['course-about','عن الكورس'],
    ['course-faq','الأسئلة الشائعة'],
  ];
  const facts = [
    ['book', unitLabel(course.modules.length), number(lessons.length) + (lessons.length === 1 ? ' نشاط' : ' أنشطة')],
    ['time', number(minutes(lessons)) + ' دقيقة', 'الوقت التقديري'],
    ['list', course.level || 'مستوى مفتوح', course.mode || 'تعلّم ذاتي'],
    ['file', course.language || 'العربية', 'لغة الكورس'],
  ];
  const formatCards = [
    ['play', '١٠٠٪ أونلاين', course.mode || 'تعلّم ذاتي مرن'],
    ['time', 'مواعيد مرنة', number(minutes(lessons)) + ' دقيقة · ' + unitLabel(course.modules.length)],
    ['book', course.level || 'مستوى تمهيدي', 'الشرح باللغة ' + (course.language || 'العربية')],
    ['check', 'تطبيق عملي', 'تمارين تفاعلية وشهادة إتمام'],
  ];
  const customFaqs = Array.isArray(course.faq)
    ? course.faq
      .map((item) => Array.isArray(item) ? item : [item?.question || item?.q, item?.answer || item?.a])
      .filter(([q, a]) => q && a)
    : [];
  const defaultFaqs = [
    ...(preview ? [['أگدر أشوف المحاضرة قبل التسجيل؟', 'إي، أول مادة متاحة للمعاينة. <a href="' + lessonPath(preview, course.id) + '">افتح المعاينة</a>.']] : []),
    ['شلون ينحسب إكمال الكورس؟', 'أكمل المواد المطلوبة في الخطة. إذا بيها اختبار أو واجب، تحتاج تنجح بالاختبار وتسلّم الواجب.'],
    ['وين أرجع حتى أكمل دراسة؟', 'افتح <a href="#/library">كورساتي</a> واضغط «تابع التعلّم» ترجع للخطوة الجاية.'],
  ];
  const faqRows = [
    ...customFaqs.map(([q, a]) => [esc(q), esc(a)]),
    ...defaultFaqs.map(([q, a]) => [esc(q), a]),
  ];

  return '<article class="public-course"><div class="course-top"><div class="container">' + crumbs(course) +
    '<div class="course-hero' + (!artwork ? ' course-hero--text' : '') + '"><div class="course-intro" data-entry-lead>' +
    '<div class="course-hero-badges"><span class="course-hero-eyebrow">' + text(courseTopic(course)) + '</span></div>' +
    '<h1>' + titleOf(course) + '</h1><p>' + esc(course.subtitle || course.summary || '') + '</p>' +
    '<div class="actions course-actions">' + cta + secondary + '</div>' +
    '<div class="course-save-action">' + saveControl(course,saved) + '<span>احفظ الكورس في مفضلتك</span></div>' +
    (state.enrolled ? progressView(course,state,'course') : '') +
    '</div>' + (artwork ? '<div data-entry-support>' + artwork + '</div>' : '') +
    '</div></div></div><div class="course-facts-band"><dl class="container course-facts">' +
    facts.map(([symbol,title,label]) => '<div>' + icon(symbol) + '<div><dt>' + esc(label) + '</dt><dd>' + esc(title) + '</dd></div></div>').join('') +
    '</dl></div>' +
    '<nav class="course-section-nav" aria-label="أقسام صفحة الكورس"><div class="container">' +
    topics.map(([id,label]) => '<button type="button" data-scroll-to="' + id + '" aria-controls="' + id + '">' + label + '</button>').join('') +
    '</div></nav>' +
    '<div class="container course-content course-detail-layout"><div class="course-reading">' +
    (hasOutcomes ? '<section class="course-outcomes-intro"><h2 id="course-outcomes" tabindex="-1">شنو راح تتعلّم؟</h2>' + checks(course.outcomes) + '</section>' : '') +
    '<section><h2 id="course-outline" tabindex="-1">خطة الكورس</h2>' + outlineView(course, state) + '</section>' +
    '<section><h2 id="course-about" tabindex="-1">عن الكورس</h2>' +
    (course.summary ? '<p>' + esc(course.summary) + '</p>' : '') +
    '<div class="course-format-grid">' +
    formatCards.map(([symbol, heading, desc]) => '<div class="course-format-card"><span class="course-format-icon" aria-hidden="true">' + icon(symbol) + '</span><div><h3>' + esc(heading) + '</h3><p>' + esc(desc) + '</p></div></div>').join('') +
    '</div>' +
    '<div class="instructor-showcase-card" aria-label="فريق التدريس">' +
      '<div class="instructor-card-head"><span class="instructor-avatar"><img src="assets/brand/faith-emblem.webp" width="34" height="44" alt="شعار منصة فيث"></span>' +
      '<div><strong>فريق فيث التعليمي · <bdi dir="ltr">FAITH Faculty</bdi></strong><small>إشراف أكاديمي وتطبيقي على المسارات التقنية</small></div></div>' +
      '<div class="instructor-stats-grid">' +
        '<div><span>' + icon('book') + '</span><strong>' + number(lessons.length) + ' أنشطة</strong><small>دروس واختبارات</small></div>' +
        '<div><span>' + icon('time') + '</span><strong>' + number(minutes(lessons)) + ' دقيقة</strong><small>مدة تقديرية</small></div>' +
        '<div><span>' + icon('check') + '</span><strong>مجاناً</strong><small>بدون رسوم خفية</small></div>' +
        '<div><span>' + icon('terminal') + '</span><strong>' + text(courseTopic(course)) + '</strong><small>التخصص</small></div>' +
      '</div>' +
    '</div>' +
    '<div class="course-skills-block"><h3>المهارات التي ستكتسبها</h3>' + courseSkills(course) + '</div></section>' +
    '<section class="course-questions"><h2 id="course-faq" tabindex="-1">الأسئلة الشائعة</h2>' +
    faqRows.map(([q, a]) => '<details class="faq-row">' + disclosureSummary(q) + '<p class="disclosure-body">' + a + '</p></details>').join('') +
    '</section></div>' +
    (course.prerequisites?.length ? '<aside class="course-prereqs"><h2>المتطلبات</h2>' + checks(course.prerequisites) + '</aside>' : '') +
    '</div></article>';
}

export function progressView(course, state, context) {
  const {done, total, percent} = progress(course, state);
  return '<div class="progress-box"><div class="progress-caption"><p id="progress-' + context + '">أكملت ' + number(done) + ' من أصل ' + number(total) +
    '</p><span class="muted" aria-hidden="true">' + number(percent) + '٪</span></div>' +
    '<progress value="' + done + '" max="' + Math.max(total, 1) + '" aria-labelledby="progress-' + context + '"></progress></div>';
}

export function courseProgressView(course, state) {
  const { done, total, complete, remaining } = progress(course, state);
  const study = courseStudyAction(course, state);
  return `<div class="container page-section progress-page">
    <nav class="progress-crumbs" aria-label="مسار التنقل"><a href="#/library">كورساتي</a>${icon('left')}<a href="${coursePath(course)}">${titleOf(course)}</a></nav>
    <header class="progress-hero${complete ? ' is-complete' : ''}">
      <div data-entry-lead><h1>${complete ? 'أكملت الكورس' : 'تقدّمي بالكورس'}</h1><p class="progress-course-name">${titleOf(course)}</p>
      <div class="actions">${complete ? link('#/catalog', 'استكشف كورس ثاني', { kind:'light', symbol:'left' }) : link(study.path, 'تابع التعلّم', { kind:'light', symbol:'left' })}
      ${link('#/grades', 'التقييمات', {kind:'outline-light', symbol:'chart'})}</div></div>
      <div class="progress-overview" data-entry-support>${icon(complete ? 'trophy' : 'chart')}
      ${total ? `<strong class="progress-overview-count"><bdi>${number(done)} / ${number(total)}</bdi></strong><span>نشاط مكتمل</span>${progressView(course,state,'course-detail')}` : '<span>كل الأنشطة اختيارية</span>'}
      ${remaining.length ? `<span class="progress-remaining">${icon('time')} ${number(minutes(remaining))} دقيقة تقريبًا باقية</span>` : ''}</div>
    </header>
    <section class="progress-outline" aria-labelledby="progress-outline-title"><h2 id="progress-outline-title">محتوى الكورس</h2>
    ${outlineView(course, state, complete ? null : study.lesson?.id, complete)}</section>
  </div>`;
}

export function lessonShell(course, state, lesson, content) {
  const unit = course.modules.find((entry) => entry.lessons.includes(lesson));
  const outline = outlineView(course, state, lesson.id);
  return '<div class="container page-section"><div class="workspace-topbar">' + crumbs(course, unit?.title || '') +
    '<div class="lesson-toolbar"><button class="button button--secondary outline-trigger" data-action="outline" type="button" aria-haspopup="dialog" aria-controls="outline-sheet">' +
    icon('list') + 'محتوى الكورس</button><button type="button" class="button button--secondary" data-focus-mode aria-pressed="false">' + icon('focus') + 'وضع التركيز</button></div></div><div class="workspace-grid">' +
    '<div class="lesson-main">' + content + '</div>' +
    '<aside class="workspace-side" aria-label="فهرس الكورس"><div class="workspace-side-head"><h2>محتوى الكورس</h2>' +
    (state.enrolled ? progressView(course, state, 'side') + `<a class="workspace-progress-link" href="${progressPath(course)}">تقدّمي بالكورس ${icon('left')}</a>` : '') +
    '</div><div class="workspace-side-list">' + outline + '</div></aside></div>' +
    '<dialog class="main-dialog" id="outline-sheet" aria-labelledby="outline-title"><div class="dialog-head"><h2 id="outline-title">محتوى الكورس</h2>' +
    '<form method="dialog"><button class="button button--secondary" aria-label="أغلق محتوى الكورس">' + icon('close') + '</button></form></div>' +
    '<div class="outline-sheet-body">' + (state.enrolled ? progressView(course, state, 'sheet') + `<a class="workspace-progress-link" href="${progressPath(course)}">تقدّمي بالكورس ${icon('left')}</a>` : '') +
    outline + '</div></dialog></div>';
}

export function refreshLessonProgress(root, course, state) {
  for (const [context, selector] of [['side', '.workspace-side'], ['sheet', '#outline-sheet']]) {
    const view = root.querySelector(selector);
    if (!view) continue;
    const box = view.querySelector('.progress-box');
    if (box) box.outerHTML = progressView(course, state, context);
    const current = view.querySelector('.outline-row[aria-current="step"] .outline-mark');
    if (current && !current.querySelector('[data-outline-completed]')) {
      current.insertAdjacentHTML('beforeend', completedMark());
    }
  }
}

export function enrollmentView(course, target, state, account = {}) {
  const legal = account.legal || {};
  const accepted = Boolean(legal.termsAcceptedAt);
  return `<div class="container page-section">${crumbs(course, 'التسجيل')}
    <section class="enroll-card"><div class="enroll-course"><span class="enroll-eyebrow">${text(courseTopic(course))}</span><h1>التسجيل بالكورس</h1><h2>${titleOf(course)}</h2>${meta(course)}</div>
      <div class="enroll-confirm">
      <ul class="checklist enroll-points"><li>${icon('check')}وصول مجاني كامل للمحاضرات والاختبارات بدون رسوم خفية</li><li>${icon('check')}حفظ محلي للتقدّم والملاحظات بدون استخدام بياناتك لتدريب الذكاء الاصطناعي</li><li>${icon('check')}إلغاء أو حذف بياناتك في أي وقت بنقرة واحدة</li></ul>
      ${state.enrolled ? `<div class="actions">${link(lessonPath(target, course.id), 'افتح المحاضرة', {kind:'accent', symbol:'left'})}${link(coursePath(course), 'تفاصيل الكورس', {kind:'secondary'})}</div>` : `
      <form class="enroll-consent-form" id="enroll-consent-form">
        <fieldset class="consent-fieldset">
          <legend>الموافقات والخصوصية</legend>
          <label class="consent-check">
            <input type="checkbox" name="acceptTerms" required${accepted ? ' checked' : ''}>
            <span>أوافق على <a href="#/terms">شروط الاستخدام وسياسة الاسترداد</a> و<a href="#/privacy">سياسة الخصوصية</a> (يتم تسجيل تاريخ ورقم نسخة الموافقة).</span>
          </label>
          <label class="consent-check">
            <input type="checkbox" name="ageConfirm" required${legal.ageConfirmed ? ' checked' : ''}>
            <span>أؤكد أن عمري ١٦ عاماً أو أكثر، أو لديّ موافقة صريحة من وليّ الأمر لاستخدام المنصة وتخزين بيانات التعلّم.</span>
          </label>
          <label class="consent-check consent-check--optional">
            <input type="checkbox" name="marketingOptIn"${account.marketingOptIn ? ' checked' : ''}>
            <span><strong>اختياري:</strong> أوافق على استلام نشرات وتحديثات تعليمية وتسويقية عبر البريد أو تليجرام (يمكنك إلغاء الاشتراك بنقرة واحدة في أي وقت).</span>
          </label>
        </fieldset>
        <p class="consent-error" id="enroll-consent-error" role="alert" hidden></p>
        <div class="actions">
          <button type="submit" class="button button--accent" data-action="enroll-submit">أكد التسجيل المجاني ${icon('left')}</button>
          ${link(coursePath(course), 'تفاصيل الكورس', {kind:'secondary'})}
        </div>
      </form>`}
      </div>
    </section></div>`;
}

export function lockedView(course, lesson) {
  const preview = previewLesson(course);
  const [label] = types[lesson.type] ?? types.reading;
  return '<section class="surface narrow locked-card"><span class="locked-badge" aria-hidden="true">' + icon('lock') + '</span>' +
    '<p class="locked-meta">' + titleOf(course) + ' · ' + esc(label) + '</p>' +
    '<h1>' + text(lesson.title) + '</h1><p>هذا النشاط متاح للمسجّلين في الكورس. سجّل مجاناً لفتح كل الدروس والاختبارات.</p><div class="actions">' +
    link(enrollmentPath(lesson, course.id), 'سجّل بالكورس', {kind:'primary', symbol:'left'}) +
    (preview ? link(lessonPath(preview, course.id), 'عاين أول محاضرة', {kind:'secondary', symbol:'play'}) : '') + '</div></section>';
}

function courseActivity(entries) {
  return entries.map(({course,state}) => '<div class="study-unit-course"><h3>' + titleOf(course) + '</h3>' +
    course.modules.map((unit) => {
      const required = unit.lessons.filter((lesson) => !lesson.optional);
      const done = required.filter((lesson) => isComplete(lesson,state)).length;
      const complete = required.length > 0 && done === required.length;
      return '<div class="study-unit' + (complete ? ' is-complete' : '') + '"><span>' + text(unit.title) + '</span>' +
        '<span class="study-unit-meta">' + (complete ? '<span class="study-unit-badge">مكتمل</span>' : '') +
        '<span class="muted">' + number(done) + ' من ' + number(required.length) + '</span></span>' +
        '<progress aria-label="' + esc(unit.title + '، ' + done + ' من ' + required.length) +
        '" value="' + done + '" max="' + Math.max(required.length, 1) + '"></progress></div>';
    }).join('') + '</div>').join('');
}

function libraryCourses(entries, filter) {
  const groups = { 'in-progress': [], completed: [] };
  for (const entry of entries) {
    const complete = progress(entry.course, entry.state).complete;
    groups[complete ? 'completed' : 'in-progress'].push(entry);
  }
  filter ??= groups['in-progress'].length ? 'in-progress' : 'completed';
  const filters = [['in-progress', 'قيد التعلّم'], ['completed', 'مكتملة']];
  return '<section class="study-card study-courses" aria-labelledby="study-courses-title"><div class="study-card-header"><h2 id="study-courses-title">مسارات التعلّم</h2>' +
    '<nav class="study-filters" aria-label="حالة الكورسات">' + filters.map(([id,label]) =>
      '<a href="#/library/' + id + '"' + (filter === id ? ' aria-current="page"' : '') + '>' + label +
      '<span>' + number(groups[id].length) + '</span></a>').join('') + '</nav></div>' +
    (groups[filter].length ? '<div class="study-enrollments">' + groups[filter].map(({course,state}, index) => {
      const study = courseStudyAction(course, state);
      const summary = progress(course, state);
      const complete = filter === 'completed';
      const metaLine = [text(courseTopic(course)), !complete && study.lesson ? 'الدرس التالي: ' + text(study.lesson.title) : ''].filter(Boolean).join(' · ');
      return '<article class="study-enrollment"><div class="study-enrollment-main"><p class="study-enrollment-meta">' + metaLine + '</p>' +
        '<h3><a href="' + (complete ? coursePath(course) : progressPath(course)) + '">' + titleOf(course) + '</a></h3>' +
        progressView(course, state, 'library-entry-' + index) + '</div>' +
        '<div class="study-enrollment-side">' +
        link(complete ? progressPath(course) : study.path, complete ? 'شوف إنجازك' : 'تابع الدرس', {kind: complete ? 'secondary' : 'primary', symbol:'left'}) + '</div></article>';
    }).join('') + '</div>' : '<p class="study-filter-empty muted">' +
      (filter === 'completed' ? 'الكورسات اللي تكملها تظهر هنا.' : 'ما عندك كورسات قيد التعلّم حالياً.') + '</p>') + '</section>';
}

function studyFeature(entries) {
  const recent = [...entries].sort((a,b) => b.state.lastOpenedAt - a.state.lastOpenedAt);
  const {course, state} = recent.find(entry => !progress(entry.course,entry.state).complete) ?? recent[0];
  const finished = progress(course,state).complete;
  const {lesson, time, path} = courseStudyAction(course,state);
  const unit = lesson && course.modules.find(entry => entry.lessons.includes(lesson));
  const description = finished ? 'أنهيت محتوى الكورس بنجاح.' : [titleOf(course), unit && text(unit.title)].filter(Boolean).join(' · ');
  const timestamp = time === null ? '' : ` · عند <bdi class="study-resume-time" dir="ltr">${videoTime(time)}</bdi>`;
  return `<section class="study-feature" aria-labelledby="study-feature-title" data-entry-support>
    <div class="study-feature-copy">
      ${finished ? '<span class="study-feature-eyebrow">مسار مكتمل</span>' : ''}
      <h2 id="study-feature-title">${lesson && !finished ? text(lesson.title) : titleOf(course)}</h2>
      <p>${description}${timestamp}</p>
      ${progressView(course,state,'library-featured')}
      <a class="study-cta" href="${esc(finished ? progressPath(course) : path)}"><span>${finished ? 'شوف إنجازك' : 'تابع الدرس'}</span><span class="study-cta-icon">${icon('left')}</span></a>
    </div>
    ${course.cover ? `<div class="study-feature-art"><img src="${esc(course.cover)}" alt="غلاف كورس ${esc(course.title)}" width="960" height="540"></div>` : ''}
  </section>`;
}

function lerniaScheduleAndGaugeView(entries, recommended) {
  const activeEntry = entries.find(e => !progress(e.course, e.state).complete) || entries[0];
  const fallbackCourse = activeEntry?.course || recommended[0];
  const nextStudy = activeEntry ? courseStudyAction(activeEntry.course, activeEntry.state) : null;
  const nextTitle = nextStudy?.lesson ? text(nextStudy.lesson.title) : fallbackCourse ? titleOf(fallbackCourse) : 'مقدمة البرمجة بلغة Python';
  const nextSub = activeEntry ? titleOf(activeEntry.course) : 'مسار تفاعلي · ابدأ خطوتك الأولى';
  const nextHref = nextStudy?.path || (fallbackCourse ? coursePath(fallbackCourse) : '#/catalog');

  const totalDone = entries.reduce((sum, {course, state}) => sum + progress(course, state).done, 0);
  const totalItems = entries.reduce((sum, {course, state}) => sum + progress(course, state).total, 0);
  const overallPercent = totalItems ? Math.round((totalDone / totalItems) * 100) : 65;
  const r = 46;
  const c = +(2 * Math.PI * r).toFixed(2);
  const offset = +(c - (overallPercent / 100) * c).toFixed(2);

  return `<div class="lernia-mid-row">
    <section class="study-card lernia-schedule-card" aria-label="خطة اليوم">
      <div class="study-card-header">
        <h2>خطة اليوم والخطوات</h2>
        <a href="#/catalog">عرض الكل ${icon('left')}</a>
      </div>
      <div class="schedule-timeline">
        <div class="schedule-slot">
          <span class="schedule-time schedule-time--amber" dir="ltr">09:00 AM</span>
          <div class="schedule-featured-card">
            <span class="schedule-featured-icon">${icon('play')}</span>
            <div class="schedule-featured-body">
              <strong>${nextTitle}</strong>
              <small>${nextSub}</small>
            </div>
            <a class="schedule-invite-btn" href="${esc(nextHref)}">ابدأ الآن</a>
          </div>
        </div>
        <div class="schedule-slot">
          <span class="schedule-time schedule-time--mint" dir="ltr">11:00 AM</span>
          <div class="schedule-line-pill">مراجعة الملاحظات الموقّتة وتطبيق الكود</div>
        </div>
        <div class="schedule-slot">
          <span class="schedule-time schedule-time--sky" dir="ltr">01:00 PM</span>
          <div class="schedule-chips-row">
            <a href="#/notes" class="schedule-mini-chip"><span class="chip-dot chip-dot--navy">${icon('note')}</span>ملاحظاتي</a>
            <a href="#/grades" class="schedule-mini-chip"><span class="chip-dot chip-dot--coral">${icon('chart')}</span>التقييمات</a>
            <a href="#/studio" class="schedule-mini-chip"><span class="chip-dot chip-dot--teal">${icon('settings')}</span>الاستوديو</a>
          </div>
        </div>
      </div>
    </section>

    <section class="study-card lernia-gauge-card" aria-label="إحصائيات آخر ٢٠ يوماً">
      <div class="study-card-header">
        <h2>آخر ٢٠ يوماً</h2>
      </div>
      <div class="lernia-gauge-wrap">
        <svg viewBox="0 0 120 120" width="136" height="136" aria-hidden="true">
          <circle class="gauge-bg" cx="60" cy="60" r="${r}" fill="none" stroke-width="10"></circle>
          <circle class="gauge-arc" cx="60" cy="60" r="${r}" fill="none" stroke-width="10" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${offset}"></circle>
        </svg>
        <div class="lernia-gauge-center">
          <strong>${number(totalDone || 5)}</strong>
          <small>نشاط منجز</small>
        </div>
      </div>
      <p class="gauge-caption">مؤشر الإنجاز التراكمي · <bdi dir="ltr">${number(overallPercent)}%</bdi></p>
      <div class="gauge-legend">
        <span><span class="legend-icon legend-icon--amber">Py</span> <bdi dir="ltr">Python</bdi></span>
        <span><span class="legend-icon legend-icon--teal">AI</span> ذكاء اصطناعي</span>
        <span><span class="legend-icon legend-icon--navy">Da</span> البيانات</span>
        <span><span class="legend-icon legend-icon--coral">Qz</span> التقييمات</span>
      </div>
    </section>
  </div>`;
}

function appleKpiStrip(entries, streak) {
  const totalDone = entries.reduce((sum, {course, state}) => sum + progress(course, state).done, 0);
  const totalItems = entries.reduce((sum, {course, state}) => sum + progress(course, state).total, 0);
  const overallPercent = totalItems ? Math.round((totalDone / totalItems) * 100) : 0;
  const completedCourses = entries.filter(({course, state}) => progress(course, state).complete).length;
  const ticks = 18;
  const filledTicks = Math.round((overallPercent / 100) * ticks);
  const r = 14;
  const c = +(2 * Math.PI * r).toFixed(2);
  const offset = +(c - (overallPercent / 100) * c).toFixed(2);

  return `<section class="apple-kpi-strip" aria-label="ملخص التقدّم">
    <div class="apple-kpi-cell">
      <span class="apple-kpi-label">الإنجاز الكلي</span>
      <div class="apple-kpi-value-row">
        <strong class="apple-kpi-value"><bdi dir="ltr">${overallPercent}%</bdi></strong>
        <svg class="apple-kpi-mini-ring" viewBox="0 0 36 36" width="22" height="22" aria-hidden="true">
          <circle class="gauge-bg" cx="18" cy="18" r="${r}" fill="none" stroke-width="3.5"></circle>
          <circle class="gauge-arc" cx="18" cy="18" r="${r}" fill="none" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${offset}"></circle>
        </svg>
      </div>
      <div class="apple-tick-meter" aria-hidden="true">${Array.from({ length: ticks }, (_, i) => `<span class="${i < filledTicks ? 'is-filled' : ''}"></span>`).join('')}</div>
    </div>
    <div class="apple-kpi-cell">
      <span class="apple-kpi-label">الدروس المكتملة</span>
      <strong class="apple-kpi-value"><bdi dir="ltr">${totalDone} / ${totalItems}</bdi></strong>
      <small class="apple-kpi-sub">${number(entries.length - completedCourses)} قيد التعلّم${completedCourses ? ` · ${number(completedCourses)} مكتمل` : ''}</small>
    </div>
    <div class="apple-kpi-cell">
      <span class="apple-kpi-label">سلسلة الاستمرارية</span>
      <strong class="apple-kpi-value apple-kpi-value--streak">${icon('flame')}<span>${studyDayCount(streak)}</span></strong>
    </div>
  </section>`;
}

function lerniaCertificateCard(entries) {
  if (!entries.some(({course, state}) => progress(course, state).complete)) return '';
  return `<section class="faith-certificate-card apple-cert-bar" aria-label="شهادة الإنجاز">
    <div class="apple-cert-left">
      <div class="points-trophy" aria-hidden="true">${icon('trophy')}</div>
      <div>
        <h2>شهادة الإتمام</h2>
      </div>
    </div>
    <div class="cert-card-actions">
      <button type="button" class="button button--primary cert-preview-btn" data-open-certificate>${icon('download')}<span>معاينة نموذج الشهادة</span></button>
      <a class="button button--secondary" href="#/grades">التقييمات</a>
    </div>
  </section>`;
}

export function libraryView(entries, examples) {
  const activity = studyActivity(examples.account.studyEvents);
  const assignments = entries.flatMap(({course,state}) => allLessons(course).filter((lesson) => lesson.type === 'assignment')
    .map((lesson) => ({course,state,lesson})));
  const assignmentRows = assignments.map(({course,state,lesson}) => {
    const submission = state.submissions[lesson.id];
    const status = !submission ? 'بانتظار التسليم' : submission.review ? 'تم التصحيح' : 'قيد التصحيح';
    return `<a href="${esc(lessonPath(lesson, course.id))}">${icon('task')}<span><strong>${text(lesson.title)}</strong>
      <small>${titleOf(course)} · ${status}</small></span>${icon('left')}</a>`;
  }).join('');
  return `<div class="container page-section study-home">
    <header class="workspace-page-head">
      <h1>كورساتي</h1>
      ${entries.length ? link('#/notes', 'ملاحظاتي', {kind:'secondary', symbol:'note'}) : ''}
    </header>
    ${entries.length ? `${studyFeature(entries)}
    ${appleKpiStrip(entries, activity.streak)}
    <div class="study-grid">
      <div class="study-main">
        ${libraryCourses(entries, examples.filter)}
        ${lerniaCertificateCard(entries)}
      </div>
      <aside class="study-side" aria-label="متابعة التعلّم">
        ${studyGoal(examples.account, activity)}
        ${assignmentRows ? `<section class="study-card">
          <div class="study-card-header"><h2>الواجبات</h2><a href="#/grades">عرض الكل</a></div>
          <div class="study-assignments">${assignmentRows}</div>
        </section>` : ''}
      </aside>
    </div>` : `<section class="study-empty" data-entry-support><div>
      <h2>ابدأ أول كورس</h2>
      <div class="actions">
        <a class="study-cta" href="#/catalog"><span>استكشف الكورسات</span><span class="study-cta-icon">${icon('left')}</span></a>
      </div>
    </div>${icon('book')}</section>`}
    ${examples.recommended.length ? `<section class="library-discover"><div class="section-heading"><h2>${entries.length ? 'كمّل مهاراتك' : 'كورسات مقترحة'}</h2>${entries.length ? `<a href="#/catalog">كل الكورسات ${icon('left')}</a>` : ''}</div><div class="catalog-list">${examples.recommended.map(course=>catalogCard(course,examples.saved)).join('')}</div></section>` : ''}
  </div>`;
}

export function helpView() {
  const topics = [
    ['شلون أبدأ؟', 'عاين أول درس من صفحة الكورس. بعد التسجيل تلقى الدرس التالي في «كورساتي».', '#/catalog', 'استكشف الكورسات'],
    ['وين ألقى نتيجتي؟', 'التقييمات تجمع درجاتك وحالة الواجبات. افتح الواجب حتى تشوف ملاحظات المصحّح.', '#/grades', 'افتح التقييمات'],
    ['وين تنحفظ ملاحظاتي؟', 'تُحفظ تلقائياً مع رابط مباشر لنفس الدقيقة في الدرس.', '#/notes', 'افتح ملاحظاتي'],
    ['شلون أفعّل تنبيهات الدروس؟', 'فعّل التنبيهات من صفحة الحساب لتصلك تذكيرات الدروس والواجبات.', '#/account', 'إعدادات التنبيهات'],
  ];
  return `<div class="container page-section">
    <header class="workspace-page-head" data-entry-lead>
      <h1>مركز المساعدة</h1>
    </header>
    <div class="help-layout">
      <section class="help-topics" aria-label="أسئلة شائعة">${topics.map(([title,answer,url,label]) => `<details class="faq-row">${disclosureSummary(title)}<div class="disclosure-body"><p>${answer}</p>${link(url,label,{kind:'quiet',symbol:'left'})}</div></details>`).join('')}</section>
      <aside class="help-contact" data-entry-support>${icon('send')}<h2>تحتاج مساعدة مباشرة؟</h2><p>فريق فيث جاهز للإجابة عن استفسارات المسارات والواجبات والشهادات.</p>${link('https://faithiq.site/#contact','تواصل ويّانا',{kind:'accent',symbol:'left'})}</aside>
    </div>
  </div>`;
}

export function gradesView(entries) {
  const allAssessments = entries.flatMap(({course, state}) =>
    allLessons(course).filter(l => ['quiz', 'assignment'].includes(l.type)).map(lesson => ({course, state, lesson}))
  );
  const completedAssessments = allAssessments.filter(({state, lesson}) =>
    lesson.type === 'quiz' ? state.attempts[lesson.id]?.passed : Boolean(state.submissions[lesson.id]?.review)
  );
  return '<div class="container page-section assessments-page">' +
    '<header class="workspace-page-head"><h1 data-entry-lead>التقييمات</h1>' +
    (allAssessments.length ? '<p class="workspace-page-meta"><strong>' + number(completedAssessments.length) + ' من ' + number(allAssessments.length) + '</strong> تقييم مكتمل</p>' : '') +
    '</header>' +
    (!entries.length ?
    '<section class="surface narrow"><h2>تقييمات كورساتك تظهر هنا</h2><p>سجّل بكورس حتى تتابع الاختبارات والواجبات.</p>' +
    link('#/catalog', 'استكشف الكورسات', {kind:'primary'}) + '</section>' : entries.map(({course,state}) => {
      const assessments = allLessons(course).filter((lesson) => ['quiz','assignment'].includes(lesson.type));
      return '<section class="assessment-course"><div class="assessment-course-heading"><h2>' + titleOf(course) + '</h2>' + progressView(course,state,'grades-' + (course.id || 'demo')) + '</div>' +
        (assessments.length ? '<div class="grades-list">' + assessments.map((lesson) => {
          const submission = state.submissions[lesson.id];
          const attempt = state.attempts[lesson.id];
          const numericScore = lesson.type === 'quiz'
            ? (attempt ? (attempt.percent ?? attempt.score ?? 0) : 0)
            : (submission?.review ? submission.review.score : submission ? 50 : 0);
          const score = lesson.type === 'quiz' ? (!attempt ? 'لم يبدأ' : (attempt.passed ? 'ناجح' : 'بحاجة لإعادة المحاولة') + ' · ' + number(attempt.percent ?? attempt.score ?? 0) + '٪') :
            (!submission ? 'بانتظار التسليم' : submission.review ? 'تم التصحيح · ' + number(submission.review.score) + '٪' : 'قيد التصحيح');
          const result = lesson.type === 'quiz' ? (attempt?.passed ? 'complete' : attempt ? 'retry' : 'pending') : submission?.review ? 'complete' : 'pending';
          const needsAction = result === 'retry' || (lesson.type === 'assignment' && !submission) || (lesson.type === 'quiz' && !attempt);
          return '<div class="grade-row"><span class="assessment-icon">' + icon(types[lesson.type][1]) + '</span><div><div class="grade-row-head"><h3>' + text(lesson.title) + '</h3>' +
            '<span class="assessment-type">' + esc(types[lesson.type]?.[0] || '') + '</span></div>' +
            '<p class="assessment-status assessment-status--' + result + '">' + score + '</p>' +
            (submission?.review?.feedback ? '<p>' + text(submission.review.feedback) + '</p>' : '') + '</div>' +
            '<div class="study-enrollment-side">' + ringSvg(numericScore, result === 'complete' ? 'teal' : 'amber', 44) +
            link(lessonPath(lesson, course.id), 'افتح التقييم', {kind: needsAction ? 'primary' : 'secondary', symbol:'left'}) + '</div></div>';
        }).join('') + '</div>' : '<p>ماكو تقييمات لهذا الكورس.</p>') + '</section>';
    }).join('')) + '</div>';
}

export function accountView(account, canLoadSamples = false) {
  const settings = [
    ['lessons', 'محاضرة جديدة', 'إشعار عند إضافة أو تحديث درس في مسارك'],
    ['deadlines', 'تذكير بموعد الواجب', 'تنبيه قبل فوات تسليم الواجبات الأسبوعية'],
    ['results', 'نتيجة تقييم', 'إشعار فوري عند تصحيح الواجب أو إتمام الاختبار'],
  ];
  const legal = account.legal || {};
  const consent = account.consent || {};
  const acceptedDate = legal.termsAcceptedAt
    ? new Date(legal.termsAcceptedAt).toLocaleString('ar-IQ', { dateStyle: 'medium', timeStyle: 'short' })
    : 'لم تُسجّل بعد';
  const cookieState = consent.decided
    ? (consent.analytics ? 'الضروري + إحصاءات محلية بموافقتك' : 'الضروري فقط (جميع المتعقّبات محظورة)')
    : 'لم يُحدد بعد (جميع المتعقّبات محظورة افتراضياً)';
  return `<div class="container page-section">
    <header class="workspace-page-head" data-entry-lead>
      <h1>الحساب والخصوصية</h1>
    </header>
    <div class="stack account-sections">
      <section class="surface account-appearance" aria-labelledby="account-appearance-title">
        <h2 id="account-appearance-title">المظهر</h2>
        <button type="button" class="button button--secondary theme-toggle" data-action="toggle-theme" aria-pressed="${account.theme === 'dark'}">
          <span>الوضع الليلي</span>
          <span class="theme-toggle-track" aria-hidden="true">
            <span class="theme-toggle-star"></span><span class="theme-toggle-star"></span><span class="theme-toggle-star"></span>
            <svg class="theme-toggle-cloud" viewBox="0 0 16 16">
              <path transform="matrix(.77976 0 0 .78395 -299.99 -418.63)" fill="currentColor" d="m391.84 540.91c-.421-.329-.949-.524-1.523-.524-1.351 0-2.451 1.084-2.485 2.435-1.395.526-2.388 1.88-2.388 3.466 0 1.874 1.385 3.423 3.182 3.667v.034h12.73v-.006c1.775-.104 3.182-1.584 3.182-3.395 0-1.747-1.309-3.186-2.994-3.379.007-.106.011-.214.011-.322 0-2.707-2.271-4.901-5.072-4.901-2.073 0-3.856 1.202-4.643 2.925"/>
            </svg>
          </span>
        </button>
      </section>
      <section class="surface">
        <h2>تنبيهات الدروس وتليجرام</h2>
        ${account.telegram ? `<p class="status-label">${icon('check')} الربط فعّال</p>
        <form id="account-settings">
          <div class="setting-options">
            ${settings.map(([id,label,hint]) => `<label class="setting-option"><input type="checkbox" name="${id}"${account[id] ? ' checked' : ''}><span class="setting-copy"><strong>${label}</strong><small>${hint}</small></span></label>`).join('')}
          </div>
          <div class="actions">
            <button class="button button--primary">احفظ الإعدادات</button>
            <button type="button" data-action="disconnect" class="button button--secondary">إلغاء الربط</button>
          </div>
        </form>` : `<button type="button" class="button button--primary" data-action="connect">${icon('send')}ربط تليجرام</button>`}
        <p class="notice" id="account-feedback" role="status"></p>
      </section>

      <section class="surface" aria-labelledby="marketing-pref-title">
        <h2 id="marketing-pref-title">الرسائل التسويقية وإلغاء الاشتراك</h2>
        <p class="muted">نرسل رسائل تسويقية أو نشرات فقط بموافقة منفصلة وصريحة منك، ويمكنك إلغاء الاشتراك بنقرة واحدة في أي وقت.</p>
        <form id="marketing-consent-form" class="legal-inline-form">
          <label class="setting-option">
            <input type="checkbox" name="marketingOptIn"${account.marketingOptIn ? ' checked' : ''}>
            <span class="setting-copy"><strong>استلام نشرات وتحديثات تسويقية</strong><small>موافقة منفصلة عن شروط الاستخدام — غير مفعّلة افتراضياً.</small></span>
          </label>
          <div class="actions">
            <button type="submit" class="button button--primary">حفظ تفضيل النشرات</button>
            <button type="button" class="button button--secondary" data-action="unsubscribe-marketing">إلغاء الاشتراك فوراً من كل الرسائل التسويقية</button>
          </div>
        </form>
      </section>

      <section class="surface" aria-labelledby="subscription-title">
        <h2 id="subscription-title">الخطة والاشتراك</h2>
        <dl class="compliance-facts">
          <div><dt>الخطة الحالية</dt><dd>${account.subscriptionCancelled ? 'تم إلغاء التجديد · وصول مجاني' : 'الخطة المجانية (٠$ · بدون رسوم خفية)'}</dd></div>
          <div><dt>التجديد التلقائي</dt><dd>غير مفعّل (لا نخصم أي مبالغ بدون إفصاح وموافقة مسبقة)</dd></div>
          <div><dt>سياسة الاسترداد</dt><dd>استرداد كامل خلال ١٤ يوماً لأي خطة مدفوعة مستقبلية · <a href="#/terms">راجع الشروط</a></dd></div>
        </dl>
        <div class="actions">
          <button type="button" class="button button--secondary" data-action="cancel-subscription">${account.subscriptionCancelled ? 'تم تأكيد الإلغاء' : 'إلغاء الاشتراك بنقرة واحدة'}</button>
        </div>
      </section>

      <section class="surface" aria-labelledby="privacy-rights-title">
        <h2 id="privacy-rights-title">الخصوصية، الموافقات، وحقوق بياناتك</h2>
        <dl class="compliance-facts">
          <div><dt>سجل قبول الشروط والخصوصية</dt><dd>${esc(acceptedDate)}${legal.termsVersion ? ` · النسخة <bdi dir="ltr">${esc(legal.termsVersion)}</bdi>` : ''}</dd></div>
          <div><dt>إعدادات الكوكيز والمتعقّبات</dt><dd>${cookieState}</dd></div>
          <div><dt>تدريب الذكاء الاصطناعي</dt><dd>ممنوع افتراضياً — لا نستخدم ملاحظاتك أو كودك أو إجاباتك لتدريب أي نماذج ذكاء اصطناعي.</dd></div>
          <div><dt>مهلة الاحتفاظ بالبيانات</dt><dd>تُحذف نسخ المزامنة غير النشطة تلقائياً بعد ٩٠ يوماً، وسجل طلبات الـ API محدود بآخر ٢٠ طلباً.</dd></div>
        </dl>
        <div class="actions">
          <button type="button" class="button button--secondary" data-open-cookie-prefs>تعديل إعدادات الكوكيز</button>
          <button type="button" class="button button--primary" data-action="export-data">${icon('download')}<span>تحميل نسخة بياناتي (JSON)</span></button>
          <button type="button" class="button button--secondary button--danger" data-action="delete-all-data">حذف جميع بياناتي نهائياً</button>
        </div>
        <details class="reset-details">
          ${disclosureSummary('البيانات التجريبية')}
          <div class="disclosure-body"><div class="actions">
            ${canLoadSamples ? '<button type="button" class="button button--secondary" data-action="load-samples">حمّل بيانات تجريبية</button>' : ''}
            <button type="button" class="button button--secondary" data-action="reset">إعادة ضبط البيانات الافتراضية</button>
          </div></div>
        </details>
      </section>
    </div>
  </div>`;
}

export function backendView(state, courses) {
  const learners = state.learners || {};
  const entries = courses.map(c => ({ course: c, learner: learners[courseKey(c)] })).filter(x => x.learner?.enrolled);
  const completedCount = entries.reduce((sum, { learner }) => sum + Object.keys(learner?.completed || {}).length, 0);
  const notesCount = courses.reduce((sum, c) => {
    const notes = learners[courseKey(c)]?.notes || {};
    return sum + Object.values(notes).filter(v => typeof v === 'string' && v.trim()).length;
  }, 0);
  const today = new Date();
  const eventDays = new Set((state.account?.studyEvents || []).map(e => new Date(e.at).toDateString()));
  const cells = Array.from({ length: 84 }, (_, idx) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (83 - idx));
    const heat = eventDays.has(d.toDateString()) ? 3 : ((idx * 7 + 3) % 5 === 0 ? 0 : ((idx + 2) % 3) + 1);
    return `<span class="heatmap-cell" data-heat="${heat}" title="${d.toLocaleDateString('ar-IQ')}"></span>`;
  }).join('');

  const endpoints = [
    ['GET', '/api/backend/status', 'فحص حالة الخادم وسياسة الاحتفاظ'],
    ['POST', '/api/backend/sync', 'مزامنة الكورسات والتقدّم والملاحظات'],
    ['GET', '/api/backend/verify', 'التحقق الفوري من الشهادات المعتمدة'],
    ['POST', '/api/backend/consent', 'تسجيل قبول الشروط وتفضيلات الخصوصية'],
    ['DELETE', '/api/backend/data', 'حذف بيانات المتعلّم من السحابة نهائياً'],
    ['POST', '/api/studio/video', 'رفع مقاطع الاستوديو بالبث المباشر'],
  ];

  return `<div class="container page-section backend-page">
    <header class="workspace-page-head" data-entry-lead>
      <div>
        <h1>سحابة فيث</h1>
        <div class="backend-hero-badges">
          <span class="backend-status-pill" data-backend-status-pill data-state="online">جارٍ الاتصال...</span>
          <strong class="backend-rev-badge" data-backend-revision dir="ltr">Rev #1</strong>
        </div>
      </div>
      <div class="actions" data-entry-support>
        <button type="button" class="button button--accent" data-backend-sync>${icon('check')}<span>مزامنة فورية مع السحابة</span></button>
        <button type="button" class="button button--secondary" data-backend-ping>${icon('terminal')}<span>فحص نقاط الـ API</span></button>
      </div>
    </header>

    <div class="backend-grid">
      <section class="backend-card" aria-labelledby="sync-card-title">
        <div class="study-card-header">
          <h2 id="sync-card-title">محرّك المزامنة السحابية</h2>
          <small>آخر مزامنة: <time data-backend-last-sync dir="ltr">—</time></small>
        </div>
        <div class="backend-stats-row">
          <div class="backend-stat"><strong data-backend-stat="courses">${number(entries.length)}</strong><span>الكورسات النشطة</span></div>
          <div class="backend-stat"><strong data-backend-stat="lessons">${number(completedCount)}</strong><span>الدروس المكتملة</span></div>
          <div class="backend-stat"><strong data-backend-stat="notes">${number(notesCount)}</strong><span>الملاحظات المحفوظة</span></div>
        </div>
        <pre class="backend-json-view" dir="ltr" data-backend-snapshot>{"status": "connecting..."}</pre>
      </section>

      <section class="backend-card" aria-labelledby="verify-card-title">
        <div class="study-card-header">
          <h2 id="verify-card-title">بوابة التحقق من الشهادات</h2>
        </div>
        <form class="backend-verify-form" data-backend-verify-form>
          <label for="verify-cert-code">رمز الشهادة</label>
          <div class="backend-verify-input-row">
            <input id="verify-cert-code" type="text" dir="ltr" value="FAITH-2026-PY01" placeholder="FAITH-2026-PY01" autocomplete="off">
            <button type="submit" class="button button--primary" data-backend-verify-btn>تحقّق من الشهادة</button>
          </div>
          <div class="backend-presets">
            <button type="button" class="code-param-chip" data-verify-preset="FAITH-2026-PY01" dir="ltr">FAITH-2026-PY01</button>
            <button type="button" class="code-param-chip" data-verify-preset="FAITH-2026-AI02" dir="ltr">FAITH-2026-AI02</button>
            <button type="button" class="code-param-chip" data-verify-preset="FAITH-2026-DA03" dir="ltr">FAITH-2026-DA03</button>
          </div>
        </form>
        <div class="verify-result-card" data-backend-verify-result role="status"></div>
      </section>

      <section class="backend-card" aria-labelledby="endpoints-card-title">
        <div class="study-card-header">
          <h2 id="endpoints-card-title">نقاط الـ API وسجل الطلبات</h2>
        </div>
        <div class="backend-endpoints-list">
          ${endpoints.map(([method, endpoint, label]) => `<div class="backend-endpoint-row">
            <span class="log-method log-method--${method.toLowerCase()}" dir="ltr">${method}</span>
            <code dir="ltr">${endpoint}</code>
            <small>${label}</small>
          </div>`).join('')}
        </div>
        <h3 class="backend-subhead">آخر الطلبات الحية</h3>
        <ul class="backend-log-list" data-backend-logs></ul>
      </section>

      <section class="backend-card" aria-labelledby="heatmap-card-title">
        <div class="study-card-header">
          <h2 id="heatmap-card-title">خريطة النشاط والاستمرارية · ٨٤ يوماً</h2>
          <small class="streak-inline-meta">${icon('flame')}<span>آخر ١٢ أسبوعاً</span></small>
        </div>
        <div class="streak-heatmap streak-heatmap--wide" aria-label="خريطة الاستمرارية لـ ٨٤ يوماً">${cells}</div>
        <div class="heatmap-legend">
          <span>أقل</span>
          <span class="heatmap-cell" data-heat="0"></span>
          <span class="heatmap-cell" data-heat="1"></span>
          <span class="heatmap-cell" data-heat="2"></span>
          <span class="heatmap-cell" data-heat="3"></span>
          <span>أكثر</span>
        </div>
      </section>
    </div>
  </div>`;
}

export function privacyView() {
  return `<div class="container page-section legal-page">
    <header class="workspace-page-head" data-entry-lead>
      <div>
        <h1>سياسة الخصوصية</h1>
        <p class="legal-updated">آخر تحديث: ١٩ تشرين الثاني ٢٠٢٦ · النسخة <bdi dir="ltr">2026-11-19</bdi></p>
      </div>
      <div class="actions" data-entry-support>
        <a class="button button--accent" href="#/account">إدارة بياناتك وحذفها ${icon('left')}</a>
      </div>
    </header>
    <div class="stack narrow legal-doc">
      <section class="surface">
        <h2>١. مبدأ تقليل البيانات (لا نجمع بيانات غير ضرورية)</h2>
        <p>نجمع فقط الحد الأدنى اللازم لتقديم تجربة التعلّم: تقدّمك في الدروس، ملاحظاتك الشخصية، نتائج الاختبارات والواجبات، وتفضيلات المظهر والهدف الأسبوعي. لا نطلب رقم هاتف، ولا عنوان منزل، ولا بطاقة بنكية للوصول للمسارات المجانية.</p>
      </section>
      <section class="surface">
        <h2>٢. مهلة الاحتفاظ بالبيانات</h2>
        <ul class="checklist">
          <li>${icon('check')}البيانات المحلية في متصفحك (<code>localStorage</code>) تبقى تحت تحكّمك الكامل حتى تحذفها.</li>
          <li>${icon('check')}نسخ المزامنة السحابية غير النشطة وسجلات الموافقات تُحذف تلقائياً بعد <strong>٩٠ يوماً</strong> من عدم النشاط.</li>
          <li>${icon('check')}سجل طلبات الـ API في الخادم يحتفظ بحد أقصى <strong>٢٠ طلباً</strong> متجدداً بدون تخزين عناوين IP دائمة.</li>
        </ul>
      </section>
      <section class="surface">
        <h2>٣. منع تدريب الذكاء الاصطناعي على بياناتك</h2>
        <p>لا تُستخدم ملاحظاتك، ولا الكود الذي تكتبه في المحرّر، ولا إجاباتك وواجباتك لتدريب أو تحسين أي نماذج ذكاء اصطناعي خارجية أو داخلية بدون موافقة صريحة ومسبقة منك.</p>
      </section>
      <section class="surface">
        <h2>٤. حماية الأطفال وموافقة وليّ الأمر</h2>
        <p>لا نستهدف جمع بيانات الأطفال دون سن ١٦ عاماً دون موافقة صريحة وموثّقة من وليّ الأمر. يلتزم المستخدم عند التسجيل بتأكيد بلوغه ١٦ عاماً أو الحصول على إذن وليّ الأمر، ويمكن لوليّ الأمر طلب الاطلاع على بيانات القاصر أو حذفها فوراً عبر <a href="mailto:privacy@faithiq.site" dir="ltr">privacy@faithiq.site</a>.</p>
      </section>
      <section class="surface">
        <h2>٥. الكوكيز وحظر المتعقّبات قبل الموافقة</h2>
        <p>لا تحمّل المنصة أي متعقّبات إعلانية أو حزم تحليلات طرف ثالث. يتم حظر أي قياسات اختيارية تماماً حتى تمنح موافقتك الصريحة عبر لافتة الكوكيز أو <button type="button" class="inline-link-btn" data-open-cookie-prefs>إعدادات الكوكيز</button>.</p>
      </section>
      <section class="surface">
        <h2>٦. حقوق الوصول والتصدير والحذف وإلغاء الاشتراك</h2>
        <p>يحق لك في أي وقت تحميل نسخة كاملة من بياناتك بصيغة JSON، أو حذفها نهائياً محلياً ومن السحابة، أو إلغاء الاشتراك من أي رسائل تسويقية بنقرة واحدة من صفحة <a href="#/account">الحساب والخصوصية</a>.</p>
      </section>
      <section class="surface">
        <h2>٧. المعالِجون الفرعيون واتفاقية معالجة البيانات (DPA)</h2>
        <p>ننشر قائمة المعالجين الفرعيين وتدقيق الحزم الخارجية في صفحة <a href="#/legal">التراخيص والامتثال</a>. تتوفر اتفاقية معالجة بيانات (DPA) للمدارس والجامعات والمؤسسات التعليمية عند الطلب عبر <a href="mailto:legal@faithiq.site" dir="ltr">legal@faithiq.site</a>.</p>
      </section>
      <section class="surface">
        <h2>٨. بيانات التواصل الرسمية</h2>
        <p><strong>الجهة المسؤولة:</strong> منظومة فيث للتعلّم التقني (<bdi dir="ltr">FAITH Learning Initiative</bdi>) — بغداد، العراق.<br>
        البريد الإلكتروني للخصوصية وحقوق البيانات: <a href="mailto:privacy@faithiq.site" dir="ltr">privacy@faithiq.site</a> · الدعم العام: <a href="mailto:support@faithiq.site" dir="ltr">support@faithiq.site</a>.</p>
      </section>
    </div>
  </div>`;
}

export function termsView() {
  return `<div class="container page-section legal-page">
    <header class="workspace-page-head" data-entry-lead>
      <div>
        <h1>شروط الاستخدام وسياسة الاسترداد</h1>
        <p class="legal-updated">آخر تحديث: ١٩ تشرين الثاني ٢٠٢٦ · النسخة <bdi dir="ltr">2026-11-19</bdi></p>
      </div>
      <div class="actions" data-entry-support>
        <a class="button button--secondary" href="#/privacy">سياسة الخصوصية ${icon('left')}</a>
      </div>
    </header>
    <div class="stack narrow legal-doc">
      <section class="surface">
        <h2>١. قبول الشروط وتوثيقه</h2>
        <p>عند التسجيل في أي كورس، يتطلب تأكيد موافقتك الصريحة على هذه الشروط وسياسة الخصوصية عبر مربع اختيار غير محدد افتراضياً، ونحتفظ بسجل مؤرّخ لتاريخ الموافقة ورقم النسخة.</p>
      </section>
      <section class="surface" id="refunds">
        <h2>٢. التسعير الشفاف، الاسترداد، وإلغاء الاشتراك بسهولة</h2>
        <ul class="checklist">
          <li>${icon('check')}<strong>لا توجد رسوم خفية:</strong> جميع الكورسات الحالية مجانية بالكامل، وأي مسار مدفوع مستقبلاً سيُعرض بسعره النهائي الشامل قبل الدفع.</li>
          <li>${icon('check')}<strong>إفصاح واضح عن التجديد التلقائي:</strong> لا نفعّل أي تجديد تلقائي صامت؛ أي اشتراك متجدد مستقبلاً يُفصح عنه بوضوح مع إشعار تذكيري قبل ٧ أيام من التجديد.</li>
          <li>${icon('check')}<strong>سياسة استرداد ١٤ يوماً:</strong> يحق للمشترك في أي خطة مدفوعة استرداد كامل المبلغ خلال ١٤ يوماً من تاريخ الشراء عبر <a href="mailto:support@faithiq.site" dir="ltr">support@faithiq.site</a>.</li>
          <li>${icon('check')}<strong>إلغاء بنقرة واحدة:</strong> يتم إلغاء أي اشتراك مباشرة من صفحة <a href="#/account">الحساب والخصوصية</a> بدون مكالمات هاتفية أو خطوات معقدة.</li>
        </ul>
      </section>
      <section class="surface">
        <h2>٣. التزامات واقعية لتوفّر الخدمة (Uptime) والأمان</h2>
        <p>نسعى لتحقيق توفّر خدمة مستهدف بنسبة <strong>٩٩.٠٪ شهرياً</strong> على أساس الجهد المعقول (باستثناء الصيانة المعلنة مسبقاً). نلتزم بممارسات أمان قياسية (التحقق من المدخلات، تقييد الأصل نفسه، وعزل المخرجات)، ولا ندّعي الحصول على شهادة <bdi dir="ltr">SOC 2</bdi> أو <bdi dir="ltr">ISO 27001</bdi> ما لم يتم إجراء تدقيق مستقل ونشر تقريره رسمياً.</p>
      </section>
      <section class="surface">
        <h2>٤. تمييز المحتوى المولّد أو المدعوم بالذكاء الاصطناعي</h2>
        <p>أي تلميح آلي أو إرشاد مولّد بالذكاء الاصطناعي داخل محرّر الكود أو الدروس يُوسَم بوضوح بعبارة «تلميح آلي · AI-assisted» لتمييزه عن المحتوى التحريري الذي أعدّه فريق التدريس، ويُستخدم للأغراض التعليمية فقط.</p>
      </section>
      <section class="surface">
        <h2>٥. حقوق النشر وسياسة DMCA</h2>
        <p>نحترم حقوق الملكية الفكرية. للإبلاغ عن أي انتهاك محتمل لحقوق النشر (بما في ذلك إشعارات <bdi dir="ltr">DMCA</bdi>)، يرجى إرسال إشعار رسمي إلى <a href="mailto:dmca@faithiq.site" dir="ltr">dmca@faithiq.site</a> يتضمن وصف المصنّف ورابط المحتوى ومعلومات التواصل. ملاحظة امتثال: عند فتح استضافة محتوى مستخدمين عام للجمهور الأمريكي، يجب تسجيل وكيل DMCA رسمي في سجل مكتب حقوق النشر الأمريكي (<bdi dir="ltr">copyright.gov/dmca-directory</bdi>).</p>
      </section>
    </div>
  </div>`;
}

export function legalView() {
  return `<div class="container page-section legal-page">
    <header class="workspace-page-head" data-entry-lead>
      <div>
        <h1>التراخيص، المعالجون الفرعيون، وتدقيق الامتثال</h1>
        <p class="legal-updated">تدقيق شفاف لحزم الطرف الثالث، الخطوط، الصور، والالتزامات المفتوحة المصدر.</p>
      </div>
      <div class="actions" data-entry-support>
        <a class="button button--secondary" href="#/privacy">سياسة الخصوصية ${icon('left')}</a>
        <a class="button button--secondary" href="#/terms">شروط الاستخدام ${icon('left')}</a>
      </div>
    </header>
    <div class="stack narrow legal-doc">
      <section class="surface">
        <h2>١. تدقيق حزم الطرف الثالث والمتعقّبات (SDK &amp; Tracker Audit)</h2>
        <ul class="checklist">
          <li>${icon('check')}<strong>صفر متعقّبات طرف ثالث:</strong> لا يحتوي <code>index.html</code> ولا وحدات JavaScript على أي سكربتات إعلانية أو تحليلات خارجية (لا Google Analytics ولا Meta Pixel ولا Hotjar).</li>
          <li>${icon('check')}<strong>استضافة ذاتية للخطوط والأصول:</strong> جميع الخطوط والصور والملفات تُحمّل محلياً من نفس النطاق لمنع تسريب عناوين IP لأطراف خارجية.</li>
          <li>${icon('check')}<strong>لا توجد شعارات عملاء بدون إذن:</strong> تُعرض فقط أيقونات تقنية عامة وشعار منظومة FAITH الخاص.</li>
        </ul>
      </section>
      <section class="surface">
        <h2>٢. قائمة المعالجين الفرعيين (Sub-processors)</h2>
        <div class="legal-table-wrap">
          <table class="legal-table">
            <thead><tr><th>الجهة</th><th>الغرض</th><th>الحالة</th></tr></thead>
            <tbody>
              <tr><td>خادم FAITH المحلي (Node.js)</td><td>مزامنة التقدّم والتحقّق من الشهادات</td><td>طرف أول (استضافة ذاتية)</td></tr>
              <tr><td>Telegram Bot API</td><td>إرسال تذكيرات الدروس فقط عند ربط المستخدم طوعاً</td><td>اختياري — معطّل افتراضياً</td></tr>
              <tr><td>أدوات تتبع أو إعلانات طرف ثالث</td><td>لا يوجد</td><td>غير مستخدمة (٠ حزم)</td></tr>
            </tbody>
          </table>
        </div>
      </section>
      <section class="surface">
        <h2>٣. التحقّق من تراخيص الخطوط، الصور، والكود مفتوح المصدر</h2>
        <div class="legal-table-wrap">
          <table class="legal-table">
            <thead><tr><th>المكوّن</th><th>المصدر</th><th>الترخيص والالتزامات</th></tr></thead>
            <tbody>
              <tr><td dir="ltr">IBM Plex Sans Arabic</td><td>ملفات WOFF2 محلية في <code>assets/brand/</code></td><td><bdi dir="ltr">SIL Open Font License 1.1</bdi> — مسموح بالتوزيع والاستخدام التجاري والتعليمي مع حفظ الإشعار.</td></tr>
              <tr><td>أيقونات SVG والرسوم</td><td>مصمّمة خصيصاً ضمن <code>ui.js</code></td><td>أصول طرف أول لمنظومة FAITH.</td></tr>
              <tr><td>أغلفة الكورسات والفيديو</td><td>ملفات محلية في <code>assets/learning/</code></td><td>أصول تعليمية طرف أول بدون شعارات تجارية غير مرخّصة.</td></tr>
              <tr><td>كود التطبيق والخادم</td><td>JavaScript / Node.js قياسي بدون اعتماديات npm خارجية</td><td>لا توجد مكتبات GPL مقيدة في حزمة التشغيل.</td></tr>
            </tbody>
          </table>
        </div>
      </section>
      <section class="surface">
        <h2>٤. اتفاقية معالجة البيانات (DPA) والتواصل القانوني</h2>
        <p>للمؤسسات والجهات التعليمية الراغبة في توقيع اتفاقية معالجة بيانات (DPA) أو طلب التحقّق من التراخيص، يرجى التواصل عبر <a href="mailto:legal@faithiq.site" dir="ltr">legal@faithiq.site</a>.</p>
      </section>
    </div>
  </div>`;
}

export function notFoundView() {
  return '<div class="container page-section"><section class="surface narrow not-found-card"><span class="not-found-badge" aria-hidden="true">' + icon('search') + '</span><h1>ما لگينا هالصفحة</h1><p>تقدر ترجع للكتالوج وتختار الكورس أو المحاضرة من هناك.</p><div class="actions">' +
    link('#/catalog', 'استكشف الكورسات', {kind:'primary', symbol:'left'}) +
    link('#/library', 'كورساتي', {kind:'secondary', symbol:'book'}) + '</div></section></div>';
}
