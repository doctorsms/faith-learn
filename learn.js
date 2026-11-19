import { allLessons, enrollmentPath, esc as escape, icon as sharedIcon, lessonPath, normalizeSearch, progress, progressPath, types, videoTime as formatTime } from './ui.js';
import { toast } from './experience.js';
import { attachCaptionTrack, bindVideoChapters, videoChapterControls } from './studio-video.js';

const digits = new Intl.NumberFormat('ar-IQ');
const submittedDate = new Intl.DateTimeFormat('ar-IQ', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Baghdad',
});
const assignmentLimit = 3000;
const noteLimit = 12000;
const draftUpdate = { render: false, trackCompletion: false };

const icons = {
  rewind: '<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/>',
  forward: '<path d="M21 10a9 9 0 1 0-2 8m2-14v6h-6"/>',
};

function icon(name) {
  if (!Object.hasOwn(icons, name)) return sharedIcon(name).replace('class="icon"', 'class="icon learn-icon"');
  return '<svg class="learn-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[name] + '</svg>';
}

function assetUrl(value) {
  if (typeof value !== 'string') return '';
  const url = value.trim();
  if (!url || /^[\\/]{2}/.test(url) || /[\u0000-\u001f\u007f]/.test(url)) return '';
  try {
    return ['https:', 'http:'].includes(new URL(url, 'https://faith.test/').protocol) ? escape(url) : '';
  } catch {
    return '';
  }
}

function paragraphs(body = []) {
  return body.map((paragraph) => '<p dir="auto">' + escape(paragraph) + '</p>').join('');
}

function notice(kind, title, message, actions = '') {
  return '<section class="learn-notice learn-notice--' + kind + '" role="status">' +
    icon(kind === 'success' ? 'check' : 'time') +
    '<div><strong>' + escape(title) + '</strong><p>' + escape(message) + '</p>' + actions + '</div></section>';
}

function viewHeader(lesson, state) {
  const eligibility = state.enrolled ? (lesson.optional ? 'اختيارية' : 'مطلوبة للإكمال') : 'معاينة مفتوحة';
  const extra = Number(lesson.minutes) > 0
    ? '<span>' + icon('time') + digits.format(lesson.minutes) + ' د</span>'
    : '';
  const [type, symbol] = types[lesson.type] || types.reading;
  return '<header class="learn-heading"><h1 id="learn-title" tabindex="-1"><bdi>' + escape(lesson.title) +
    '</bdi></h1><div class="learn-tags"><span>' + icon(symbol) +
    type + '</span>' + extra + '<span class="learn-eligibility">' + eligibility +
    '</span></div></header>';
}

function nav(course, lesson, state) {
  const sequence = allLessons(course);
  const index = sequence.findIndex((item) => item.id === lesson.id);
  const previous = sequence[index - 1];
  const next = sequence[index + 1];
  const canMarkComplete = ['video', 'reading'].includes(lesson.type);
  const markComplete = state.completed?.[lesson.id]
    ? '<span class="learn-complete">' + icon('check') + 'مكتملة</span>'
    : '<button type="button" class="button ' + (next ? 'button--secondary' : 'button--primary') + '" data-learn-complete>علّم كمكتملة</button>';
  const advance = state.enrolled && progress(course, state).complete
    ? '<a class="button button--primary learn-next" href="' + progressPath(course) + '">شوف إنجازك' + icon('trophy') + '</a>'
    : next
    ? '<a class="button button--primary learn-next" href="' + lessonPath(next, course.id) + '"><span>التالي <bdi>' + escape(next.title) + '</bdi></span>' + icon('left') + '</a>'
    : (lesson.type === 'assignment' && state.submissions?.[lesson.id] || lesson.type === 'quiz' && state.attempts?.[lesson.id]?.passed
      ? '<a class="button button--primary learn-next" href="#/grades">افتح التقييمات' + icon('left') + '</a>' : '');

  if (!state.enrolled) {
    return '<div class="learn-preview"><p>سجّل حتى تفتح بقية المحاضرات والاختبار والواجب.</p>' +
      '<a class="button button--primary" href="' + enrollmentPath(lesson, course.id) + '">سجّل بالكورس' + icon('left') + '</a></div>';
  }
  if (!previous && !advance && !canMarkComplete) return '';
  return '<nav class="learn-stepnav" aria-label="التنقل بين المحاضرات">' +
    (previous ? '<a class="button button--secondary learn-previous" href="' + lessonPath(previous, course.id) + '">' + icon('right') + '<span>السابق</span></a>' : '') +
    '<div class="learn-stepnav-main">' + (canMarkComplete ? markComplete : '') + advance + '</div></nav>';
}

function resources(lesson) {
  const links = (lesson.resources || []).filter((resource) => assetUrl(resource.url));
  if (!links.length) return '';
  return '<section class="learn-material" aria-labelledby="learn-resources"><h2 id="learn-resources">الموارد</h2><ul class="learn-resources">' +
    links.map((resource) => '<li><a href="' + assetUrl(resource.url) + '"' +
      (/^https?:\/\//i.test(resource.url) ? '' : ' download') + '>' + icon('download') +
      '<span><bdi>' + escape(resource.label) + '</bdi>' + (resource.detail ? '<small>' + escape(resource.detail) + '</small>' : '') +
      '</span></a></li>').join('') + '</ul></section>';
}

function transcript(lesson) {
  if (!lesson.transcript?.length) return '';
  const hasVideo = Boolean(assetUrl(lesson.video));
  return `<label class="catalog-search transcript-search">${icon('search')}<input type="search" id="transcript-search" aria-label="ابحث في نص المحاضرة" placeholder="ابحث في نص المحاضرة" autocomplete="off"></label>
    <div class="learn-transcript-body">${lesson.transcript.map((entry, index) => {
      const caption = typeof entry === 'string' ? entry : entry.text;
      const timed = hasVideo && Number.isFinite(entry.time) && entry.time >= 0;
      const time = timed ? formatTime(entry.time) : '';
      const jump = timed ? `<button type="button" class="learn-jump" data-learn-seek="${entry.time}" dir="ltr" aria-label="انتقل إلى ${time}">${time}</button>` : '';
      return `<div class="learn-cue" data-transcript-cue><p dir="auto">${escape(caption)}</p>${jump}<button class="cue-save" type="button" data-save-cue="${index}" aria-label="احفظ ${time ? `مقطع ${time}` : `المقطع ${digits.format(index + 1)}`} في ملاحظاتي" title="احفظ في ملاحظاتي">${icon('note')}</button></div>`;
    }).join('')}</div><p class="muted transcript-empty" role="status" hidden>ماكو مقطع يطابق بحثك.</p>`;
}

function videoPlayer(lesson, state) {
  const video = assetUrl(lesson.video);
  if (!video) return '';
  const poster = assetUrl(lesson.poster);
  const captions = assetUrl(lesson.captions);
  const position = state.enrolled ? Number(state.positions?.[lesson.id] || 0) : 0;
  return '<div class="learn-media"><video controls playsinline preload="metadata"' +
    (poster ? ' poster="' + poster + '"' : '') + ' src="' + video + '" aria-label="' + escape(lesson.title) + '">' +
    (captions ? '<track kind="captions" src="' + captions + '" srclang="ar" label="العربية">' : '') +
    '</video>' +
    `<div class="video-tools" role="group" aria-label="أدوات تشغيل الفيديو"><div class="video-skip">` +
    `<button type="button" class="button button--quiet" data-video-skip="-10" aria-label="ارجع ١٠ ثواني">${icon('rewind')} ١٠ ث</button>` +
    `<button type="button" class="button button--quiet" data-video-skip="10" aria-label="تقدّم ١٠ ثواني">${icon('forward')} ١٠ ث</button>` +
    `</div>${captions || lesson.captionCues?.length ? '<button type="button" class="button button--quiet video-captions-toggle" data-learn-captions aria-pressed="false">الترجمة</button>' : ''}<label class="video-speed-pill" for="video-speed"><span class="video-speed-label">سرعة التشغيل</span><select id="video-speed" dir="ltr" aria-label="سرعة التشغيل"><option value="0.75">0.75×</option><option value="1" selected>1×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option><option value="2">2×</option></select></label></div>` +
    (position >= 3 ? '<div class="learn-resume" data-learn-resume>' +
      '<span>آخر موضع محفوظ <bdi dir="ltr">' + formatTime(position) + '</bdi></span>' +
      '<button class="button button--secondary" type="button" data-learn-seek="' + position + '" data-learn-autoplay>تابع من هنا</button>' +
      '<button class="learn-reset-position" type="button" data-learn-seek="0" data-learn-autoplay>ابدأ من البداية</button></div>' : '') +
    '<div class="learn-video-error" data-learn-video-error hidden role="alert"><strong>تعذّر تشغيل الفيديو</strong>' +
    '<p>' + (lesson.transcript?.length ? 'حاول تحميله مرة ثانية، أو تابع من نص المحاضرة.' : 'حاول تحميله مرة ثانية.') + '</p>' +
    '<div class="learn-actions"><button type="button" class="button button--light" data-learn-video-retry>أعد المحاولة</button>' +
    (lesson.transcript?.length ? '<button type="button" class="button button--outline-light" data-learn-open-transcript>افتح نص المحاضرة</button>' : '') +
    '</div></div></div>';
}

function splitInlineComment(line) {
  let quote = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === '\\') { i++; continue; }
      if (ch === quote) quote = null;
    } else if (ch === '\'' || ch === '"') {
      quote = ch;
    } else if (ch === '#') {
      return line.slice(0, i);
    }
  }
  return line;
}

function evalArithmeticExpr(expr, env) {
  let i = 0;
  const skip = () => { while (i < expr.length && /\s/.test(expr[i])) i++; };
  const parseExpr = () => {
    let val = parseTerm();
    while (true) {
      skip();
      const op = expr[i];
      if (op !== '+' && op !== '-') break;
      i++;
      const rhs = parseTerm();
      val = op === '+' ? val + rhs : val - rhs;
    }
    return val;
  };
  const parseTerm = () => {
    let val = parseUnary();
    while (true) {
      skip();
      if (expr.slice(i, i + 2) === '//') {
        i += 2;
        const rhs = parseUnary();
        if (rhs === 0) throw new Error('القسمة على صفر غير مسموحة.');
        val = Math.floor(val / rhs);
      } else if (expr[i] === '*' && expr[i + 1] === '*') {
        i += 2;
        const rhs = parseUnary();
        val = val ** rhs;
      } else if (expr[i] === '*' || expr[i] === '/' || expr[i] === '%') {
        const op = expr[i++];
        const rhs = parseUnary();
        if ((op === '/' || op === '%') && rhs === 0) throw new Error('القسمة على صفر غير مسموحة.');
        val = op === '*' ? val * rhs : op === '/' ? val / rhs : val % rhs;
      } else {
        break;
      }
    }
    return val;
  };
  const parseUnary = () => {
    skip();
    if (expr[i] === '+') { i++; return parseUnary(); }
    if (expr[i] === '-') { i++; return -parseUnary(); }
    return parseAtom();
  };
  const parseAtom = () => {
    skip();
    if (expr[i] === '(') {
      i++;
      const val = parseExpr();
      skip();
      if (expr[i] !== ')') throw new Error('تأكد من إغلاق القوس ).');
      i++;
      return val;
    }
    const numMatch = expr.slice(i).match(/^\d+(?:\.\d+)?/);
    if (numMatch) {
      i += numMatch[0].length;
      return Number(numMatch[0]);
    }
    const idMatch = expr.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/);
    if (idMatch) {
      i += idMatch[0].length;
      const name = idMatch[0];
      if (!Object.hasOwn(env, name)) throw new Error(`المتغيّر «${name}» غير معرّف قبل استخدامه.`);
      return env[name];
    }
    throw new Error('صيغة التعبير الحسابي غير صالحة.');
  };
  const value = parseExpr();
  skip();
  if (i < expr.length) throw new Error('تأكد من علامات العمليات والأقواس.');
  return Number.isInteger(value) ? value : Number(value.toFixed(4));
}

function splitPrintArgs(inner) {
  const args = [];
  let cur = '';
  let depth = 0;
  let quote = null;
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (quote) {
      cur += ch;
      if (ch === '\\' && i + 1 < inner.length) { cur += inner[++i]; continue; }
      if (ch === quote) quote = null;
    } else if (ch === '\'' || ch === '"') {
      quote = ch;
      cur += ch;
    } else if (ch === '(') {
      depth++;
      cur += ch;
    } else if (ch === ')') {
      depth--;
      cur += ch;
    } else if (ch === ',' && depth === 0) {
      args.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) args.push(cur.trim());
  return args;
}

function evaluatePythonSnippet(source = '') {
  const env = Object.create(null);
  const outputs = [];
  const rawLines = String(source).split(/\r?\n/);
  for (let idx = 0; idx < rawLines.length; idx++) {
    const lineNo = idx + 1;
    const trimmed = splitInlineComment(rawLines[idx]).trim();
    if (!trimmed) continue;
    const printMatch = trimmed.match(/^print\s*\(([\s\S]*)\)$/);
    if (printMatch) {
      try {
        const parts = splitPrintArgs(printMatch[1]).map(arg => {
          const strMatch = arg.match(/^(['"])([\s\S]*)\1$/);
          if (strMatch) return strMatch[2];
          return String(evalArithmeticExpr(arg, env));
        });
        outputs.push(parts.join(' '));
      } catch (err) {
        return { ok: false, line: lineNo, message: `السطر ${digits.format(lineNo)}: ${err.message}` };
      }
      continue;
    }
    const assignMatch = trimmed.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.+)$/);
    if (assignMatch) {
      try {
        env[assignMatch[1]] = evalArithmeticExpr(assignMatch[2], env);
      } catch (err) {
        return { ok: false, line: lineNo, message: `السطر ${digits.format(lineNo)}: ${err.message}` };
      }
      continue;
    }
    return {
      ok: false,
      line: lineNo,
      message: `السطر ${digits.format(lineNo)}: صيغة غير مكتملة — استخدم var = value أو print(value).`,
    };
  }
  return { ok: true, stdout: outputs.join('\n') || 'تم التنفيذ بنجاح', env, lines: rawLines.length };
}

function socraticHintsFor(lesson, evaluation, source = '') {
  const envKeys = evaluation?.ok ? Object.keys(evaluation.env) : [];
  const hasPrint = /\bprint\s*\(/.test(source);
  const snakeCaseOk = envKeys.length > 0 && envKeys.every(k => /^[a-z][a-z0-9_]*$/.test(k));
  const usesVarsInCalc = lesson.id === 'variables'
    ? /\*\s*7|7\s*\*/.test(source) && /daily_budget/.test(source)
    : /=\s*.*[+\-*/].*[A-Za-z_]/.test(source);

  const hint1 = lesson.id === 'variables'
    ? 'فكّر: ما الاسم الواضح للمتغيّر الذي يخزّن قيمة اليوم الواحد قبل ضربه بـ 7؟'
    : lesson.id === 'operations'
    ? 'فكّر: كيف نفصل كلفة المواصلات المتغيّرة عن مبلغ الاحتياط الثابت في خطوتين؟'
    : 'تذكّر: في Python نعرّف المتغيّرات بالسطور الأولى ثم نطبع الناتج عبر print().';

  const hint2 = !evaluation.ok
    ? `توقّفنا عند السطر ${digits.format(evaluation.line)}: ${evaluation.message}`
    : !hasPrint
    ? 'جرّب إضافة سطر print(...) في نهاية الكود لعرض النتيجة المحسوبة في الشاشة.'
    : lesson.id === 'variables'
    ? 'عدّل رقم daily_budget في السطر الأول (مثل 8000) ثم اضغط Ctrl + Enter لتشاهد weekly_budget يتحدّث تلقائياً.'
    : 'عدّل عدد study_days في السطر الثاني وجرّب التشغيل لرؤية أثره على المجموع النهائي.';

  const craftChecks = [
    snakeCaseOk ? '✓ أسماء المتغيّرات واضحة وبصيغة snake_case قياسية' : '• فضّل استخدام أسماء واضحة بحروف صغيرة مثل daily_budget',
    usesVarsInCalc ? '✓ الحساب يعتمد على المتغيّرات بدل تكرار أرقام ثابتة' : '• استخدم اسم المتغيّر داخل العملية الحسابية لتجنب تكرار الأرقام',
    hasPrint ? '✓ يتم عرض النتيجة عبر print() بشكل صريح' : '• أضف print() لعرض القيمة النهائية',
  ].join('\n');

  return [
    { step: 1, title: 'تلميح الفكرة', text: hint1 },
    { step: 2, title: 'تلميح السطر', text: hint2 },
    { step: 3, title: 'مراجعة جودة الكود', text: craftChecks },
  ];
}

function codeSandboxConfig(lesson) {
  if (!lesson.code) return null;
  if (lesson.id === 'variables') {
    return {
      paramName: 'daily_budget',
      presets: [4000, 5000, 6000, 7500],
      defaultVal: 5000,
      render: (val) => ({
        code: `daily_budget = ${val}\nweekly_budget = daily_budget * 7\nprint(weekly_budget)  # ${val * 7}`,
        stdout: String(val * 7),
      }),
    };
  }
  if (lesson.id === 'operations') {
    return {
      paramName: 'study_days',
      presets: [4, 5, 6, 7],
      defaultVal: 5,
      render: (val) => {
        const total = 2000 * val + 3000;
        return {
          code: `daily_transport = 2000\nstudy_days = ${val}\nreserve = 3000\ntransport_total = daily_transport * study_days\nprint(transport_total + reserve)  # ${total}`,
          stdout: String(total),
        };
      },
    };
  }
  const commentMatch = lesson.code.match(/#\s*([^\n]+)$/);
  return {
    paramName: '',
    presets: [],
    defaultVal: null,
    render: () => ({
      code: lesson.code,
      stdout: commentMatch ? commentMatch[1].trim() : 'تم التنفيذ بنجاح',
    }),
  };
}

function videoChapters(lesson) {
  return videoChapterControls(lesson.chapters ?? (lesson.captionCues?.length ? [] : lesson.transcript));
}

function courseMaterial(lesson, state) {
  const text = paragraphs(lesson.body);
  const sandbox = codeSandboxConfig(lesson);
  const initialRun = sandbox ? sandbox.render(sandbox.defaultVal) : null;
  const code = lesson.code ? `<div class="lesson-code">
    <div>
      <span class="code-card-title">مثال الكود التفاعلي <kbd dir="ltr">Ctrl + Enter</kbd></span>
      <div class="lesson-code-actions">
        <button type="button" class="button code-run-btn" data-run-code>${icon('play')}<span>شغّل الكود</span></button>
        <button type="button" class="button code-hint-btn" data-socratic-hint>${icon('spark')}<span>تلميح ذكي</span></button>
        <button type="button" class="button button--quiet" data-copy-code aria-label="انسخ الكود">
          <span class="copy-code-symbol" aria-hidden="true">${icon('copy')}${icon('check')}</span>
          <span class="copy-code-label" aria-hidden="true"><span>انسخ الكود</span><span>تم النسخ</span></span>
        </button>
      </div>
    </div>
    ${sandbox?.presets.length ? `<div class="code-params" dir="ltr" role="group" aria-label="تجربة قيم المتغيّر">
      <span class="code-params-label" dir="ltr">${escape(sandbox.paramName)} =</span>
      ${sandbox.presets.map(val => `<button type="button" class="code-param-chip" data-code-param="${val}" aria-pressed="${val === sandbox.defaultVal}" dir="ltr">${val}</button>`).join('')}
    </div>` : ''}
    <textarea class="code-editor-input" data-code-editor data-code-view dir="ltr" spellcheck="false" rows="4" aria-label="محرر كود بايثون">${escape(initialRun.code)}</textarea>
    <div class="code-diagnostic" data-code-diagnostic hidden role="alert"></div>
    <div class="code-socratic-box" data-socratic-box hidden role="status"></div>
    <div class="code-output" data-code-output>
      <span class="code-output-label" dir="ltr">Output (stdout)</span>
      <output data-code-stdout dir="ltr">${escape(initialRun.stdout)}</output>
    </div>
    <p class="learning-announcement" data-copy-status role="status"></p>
  </div>` : '';
  const tabs = [['overview','الشرح'], ...(lesson.transcript?.length ? [['transcript','نص المحاضرة']] : []), ['notes','ملاحظاتي'], ...(lesson.resources?.length ? [['resources','الملفات']] : [])];
  const hasVideo = Boolean(assetUrl(lesson.video));
  const notes = `<label for="lesson-notes">ملاحظاتك على هذا الدرس</label><textarea id="lesson-notes" rows="7" maxlength="${noteLimit}" dir="auto" placeholder="اكتب الفكرة اللي تريد ترجع إلها…">${escape(state.notes?.[lesson.id] || '')}</textarea><div class="note-actions">${hasVideo ? '<button type="button" class="button button--quiet" data-note-time>' + icon('time') + 'أضف وقت الفيديو</button>' : ''}<span id="note-save-status" role="status"></span><a href="#/notes">كل ملاحظاتي</a></div>`;
  return videoPlayer(lesson, state) +
    (hasVideo ? videoChapters(lesson) : '') +
    '<div class="lesson-tabs" role="tablist" aria-label="أدوات الدرس">' + tabs.map(([id,label],index) => `<button type="button" role="tab" id="tab-${id}" aria-controls="panel-${id}" aria-selected="${index === 0}" tabindex="${index === 0 ? 0 : -1}" data-lesson-tab="${id}">${label}</button>`).join('') + '</div>' +
    `<section class="lesson-panel learn-material learn-prose" id="panel-overview" role="tabpanel" aria-labelledby="tab-overview" tabindex="0">${text}${code}</section>` +
    (lesson.transcript?.length ? `<section class="lesson-panel" id="panel-transcript" role="tabpanel" aria-labelledby="tab-transcript" tabindex="0" hidden>${transcript(lesson)}</section>` : '') +
    `<section class="lesson-panel lesson-notes" id="panel-notes" role="tabpanel" aria-labelledby="tab-notes" tabindex="0" hidden>${notes}</section>` +
    (lesson.resources?.length ? `<section class="lesson-panel" id="panel-resources" role="tabpanel" aria-labelledby="tab-resources" tabindex="0" hidden>${resources(lesson)}</section>` : '');
}

function questionReview(lesson, draft) {
  return '<div class="learn-quiz-result"><h2 id="learn-quiz-stage" tabindex="-1">راجع إجاباتك</h2><ol class="learn-answer-list">' +
    lesson.questions.map((question, index) => '<li><strong dir="auto">' + escape(question.prompt) +
      '</strong><p dir="auto">' + escape(question.options[draft.answers[index]]) + '</p></li>').join('') +
    '</ol><div class="learn-actions"><button class="button button--primary" data-learn-quiz="submit" type="button">أرسل الإجابات</button>' +
    '<button class="button button--secondary" data-learn-quiz="edit" type="button">عدّل الإجابات</button></div></div>';
}

function quizResult(lesson, result) {
  const kind = result.passed ? 'success' : 'pending';
  const title = result.passed ? 'نجحت بالاختبار' : 'تقدر تعيد المحاولة';
  const score = digits.format(result.score) + '٪ · درجة النجاح ' + digits.format(lesson.passPercent) + '٪';
  return '<h2 id="learn-quiz-stage" tabindex="-1">نتيجة المحاولة</h2>' + notice(kind, title, score) +
    '<ol class="learn-answer-list">' + lesson.questions.map((question, index) => {
      const correct = result.answers[index] === question.correct;
      return '<li class="' + (correct ? 'is-correct' : 'is-incorrect') + '"><strong dir="auto">' + escape(question.prompt) + '</strong>' +
        '<p class="learn-answer-label">' + (correct ? 'إجابة صحيحة' : 'الإجابة الصحيحة') + '</p>' +
        '<p dir="auto">' + escape(question.options[question.correct]) + '</p>' +
        (question.explanation ? '<p dir="auto">' + escape(question.explanation) + '</p>' : '') + '</li>';
    }).join('') + '</ol>' +
    (result.passed ? '' : '<button type="button" class="button button--primary" data-learn-quiz="start">أعد المحاولة</button>');
}

function quizFields(lesson, draft) {
  return '<form data-learn-quiz-form><h2 id="learn-quiz-stage" tabindex="-1">أسئلة الاختبار</h2>' +
    lesson.questions.map((question, index) => '<fieldset class="learn-question"><legend><span>' + digits.format(index + 1) +
      '</span> <bdi>' + escape(question.prompt) + '</bdi></legend>' +
      question.options.map((option, value) => '<label class="learn-option"><input type="radio" name="question-' +
        index + '" value="' + value + '" required' + (draft.answers[index] === value ? ' checked' : '') + '><bdi>' +
        escape(option) + '</bdi></label>').join('') + '</fieldset>').join('') +
    '<button class="button button--primary" type="submit">راجع الإجابات' + icon('left') + '</button></form>';
}

function quizView(lesson, state) {
  const result = state.attempts?.[lesson.id];
  const draft = state.quizDrafts?.[lesson.id];
  if (!lesson.questions?.length) return '';
  if (draft?.stage === 'review') return questionReview(lesson, draft);
  if (draft?.stage === 'edit') return quizFields(lesson, draft);
  if (result) return quizResult(lesson, result);

  return '<div class="learn-instructions"><h2>الاختبار القصير</h2>' +
    '<dl class="learn-quiz-facts"><div><dt>عدد الأسئلة</dt><dd>' + digits.format(lesson.questions.length) +
    '</dd></div><div><dt>درجة النجاح</dt><dd>' + digits.format(lesson.passPercent) +
    '٪</dd></div><div><dt>المحاولات</dt><dd>تگدر تعيد إذا ما نجحت</dd></div></dl>' +
    '<button type="button" class="button button--primary" data-learn-quiz="start">ابدأ الاختبار' + icon('left') + '</button></div>';
}

function assignmentView(lesson, state) {
  const submission = state.submissions?.[lesson.id];
  const criteria = lesson.criteria || [];
  const description = '<div class="learn-instructions"><h2>المطلوب</h2>' + paragraphs(lesson.body) +
    (criteria.length ? '<h3>معايير التقييم</h3><ul>' + criteria.map((criterion) => '<li dir="auto">' + escape(criterion) + '</li>').join('') + '</ul>' : '') +
    '</div>' + resources(lesson);

  if (submission) {
    const time = Date.parse(submission.submittedAt);
    const review = submission.review;
    const reviewedAt = Date.parse(review?.reviewedAt);
    const reviewContent = review
      ? '<section class="learn-material" aria-labelledby="learn-reviewed"><h2 id="learn-reviewed">تقييم الواجب</h2>' +
        '<p><strong>الدرجة ' + digits.format(review.score) + '٪</strong></p>' +
        (review.feedback ? '<p dir="auto">' + escape(review.feedback) + '</p>' : '') +
        (Number.isFinite(reviewedAt) ? '<p class="learn-helper"><time datetime="' + escape(review.reviewedAt) + '">' +
          submittedDate.format(reviewedAt) + ' · توقيت بغداد</time></p>' : '') + '</section>'
      : '';
    return description + (review
      ? notice('success', 'تم تصحيح الواجب', 'تقدر تقرأ الدرجة وملاحظات التصحيح.')
      : notice('success', 'تم استلام الواجب', 'قيد المراجعة والتصحيح.')) +
      reviewContent +
      '<section class="learn-material" aria-labelledby="learn-submitted"><h2 id="learn-submitted" tabindex="-1">تسليمك</h2>' +
      (Number.isFinite(time) ? '<p class="learn-helper"><time datetime="' + escape(submission.submittedAt) + '">' +
        submittedDate.format(time) + ' · توقيت بغداد</time></p>' : '') +
      '<pre class="learn-submitted-text" dir="auto">' + escape(submission.text) + '</pre></section>';
  }

  const draft = state.assignmentDrafts?.[lesson.id] || '';
  return description + '<form data-learn-assignment class="learn-assignment"><h2>تسليم الواجب</h2>' +
    '<label for="learn-assignment-text">اكتب إجابتك</label>' +
    '<textarea id="learn-assignment-text" name="answer" dir="auto" rows="7" maxlength="' + assignmentLimit +
    '" aria-describedby="learn-assignment-count" required>' + escape(draft) + '</textarea>' +
    '<div id="learn-assignment-count" class="learn-count"><bdi>' + digits.format(draft.length) +
    '</bdi> / <bdi>' + digits.format(assignmentLimit) + '</bdi></div>' +
    '<p class="learn-input-error" data-learn-assignment-error role="alert" hidden>أضف إجابة قبل إرسال الواجب.</p>' +
    '<div class="learn-actions"><button class="button button--primary" type="submit">أرسل الواجب' + icon('left') + '</button></div></form>';
}

export function lessonView({ course, lesson, state }) {
  let content;
  if (lesson.type === 'quiz') content = quizView(lesson, state);
  else if (lesson.type === 'assignment') content = assignmentView(lesson, state);
  else content = courseMaterial(lesson, state);

  return '<article id="lesson-workspace" class="learn-workspace" aria-labelledby="learn-title">' +
    viewHeader(lesson, state) +
    content + nav(course, lesson, state) + '</article>';
}

function focusAfterRender(selector, fallback) {
  requestAnimationFrame(() => {
    const workspace = document.querySelector('#lesson-workspace');
    const target = workspace?.querySelector(selector) || (fallback && workspace?.querySelector(fallback));
    target?.focus();
  });
}

function forLesson(update, record, id, value, options) {
  return update((draft) => {
    draft[record] ??= {};
    if (value === undefined) delete draft[record][id];
    else draft[record][id] = value;
  }, options);
}

function bindVideo(workspace, { lesson, getState, update, time, resumeAt }) {
  const video = workspace.querySelector('video');
  if (!video) return;
  const captionToggle = workspace.querySelector('[data-learn-captions]');
  if (captionToggle) {
    const track = video.querySelector('track')?.track || attachCaptionTrack(video, lesson.captionCues);
    if (track) {
      const syncCaptions = () => captionToggle.setAttribute('aria-pressed', String(track.mode === 'showing'));
      captionToggle.addEventListener('click', () => {
        track.mode = track.mode === 'showing' ? 'disabled' : 'showing';
        syncCaptions();
      });
      video.textTracks.addEventListener('change', syncCaptions);
      syncCaptions();
    } else captionToggle.hidden = true;
  }
  const error = workspace.querySelector('[data-learn-video-error]');
  const resume = workspace.querySelector('[data-learn-resume]');
  const transcriptPanel = workspace.querySelector('#panel-transcript');
  const cues = [...workspace.querySelectorAll('.learn-cue [data-learn-seek]')]
    .map(button => ({ time: Number(button.dataset.learnSeek), row: button.closest('.learn-cue') }));
  const learner = getState();
  const enrolled = learner.enrolled;
  const linkedTime = time && /^\d+$/.test(time) && Number.isSafeInteger(Number(time)) ? Number(time) : null;
  const resumeTime = Number(resumeAt);
  let checkpointReady = linkedTime === null && resumeTime < 3;
  let lastSaved = Number(learner.positions?.[lesson.id] || 0);
  let activeCue;

  bindVideoChapters(video, workspace.querySelector('.video-chapters'), time => {
    checkpointReady = true;
    jump(time);
  });

  function savePosition(force = false) {
    if (!checkpointReady || !video.isConnected || !enrolled || !video.readyState) return;
    const current = video.ended ? 0 : video.currentTime;
    if (!force && Math.abs(lastSaved - current) < 2) return;
    lastSaved = current;
    forLesson(update, 'positions', lesson.id, current, draftUpdate);
  }

  function highlightCurrentCue() {
    if (!transcriptPanel || transcriptPanel.hidden) return;
    const cue = cues.findLast(entry => entry.time <= video.currentTime);
    if (cue === activeCue) return;
    activeCue?.row.classList.remove('is-current');
    cue?.row.classList.add('is-current');
    activeCue = cue;
  }

  function jump(time, play = false) {
    if (!Number.isFinite(time)) return;
    const seek = () => {
      const duration = Number.isFinite(video.duration) ? video.duration : time;
      video.currentTime = Math.max(0, Math.min(time, duration));
      if (play) video.play().catch(() => video.focus());
    };
    if (video.readyState) seek();
    else video.addEventListener('loadedmetadata', seek, { once: true });
  }

  function showError() {
    error.hidden = false;
    video.controls = false;
    video.tabIndex = -1;
    if (resume) resume.hidden = true;
  }

  video.addEventListener('error', showError);
  if (video.error) showError();
  video.addEventListener('timeupdate', () => {
    savePosition();
    highlightCurrentCue();
  });
  const media = video.closest('.learn-media');
  video.addEventListener('waiting', () => { media.classList.add('is-buffering'); });
  for (const event of ['playing','canplay','error','pause']) video.addEventListener(event, () => media.classList.remove('is-buffering'));
  workspace.querySelector('#video-speed')?.addEventListener('change', event => { video.playbackRate = Number(event.target.value); });
  video.addEventListener('pause', () => savePosition(true));
  video.addEventListener('seeked', () => savePosition(true));
  video.addEventListener('ended', () => {
    if (checkpointReady && enrolled) forLesson(update, 'positions', lesson.id, 0, draftUpdate);
  });
  video.addEventListener('play', () => {
    checkpointReady = true;
    if (resume) resume.hidden = true;
  });
  const applyInitialPosition = () => {
    if (!video.isConnected) return;
    if (resume && lastSaved >= video.duration) resume.hidden = true;
    const canResume = Number.isFinite(resumeTime) && resumeTime >= 3 && resumeTime < video.duration;
    if (linkedTime !== null || canResume) {
      if (resume) resume.hidden = true;
      jump(linkedTime ?? resumeTime);
    } else checkpointReady = true;
  };
  if (video.readyState) applyInitialPosition();
  else video.addEventListener('loadedmetadata', applyInitialPosition, { once:true });

  workspace.addEventListener('click', (event) => {
    const control = event.target.closest('button');
    if (!control) return;
    if (control.hasAttribute('data-learn-video-retry')) {
      error.hidden = true;
      video.controls = true;
      video.removeAttribute('tabindex');
      video.load();
      if (resume) resume.hidden = false;
      video.focus();
    }
    if (control.hasAttribute('data-learn-open-transcript')) {
      const tab = workspace.querySelector('[data-lesson-tab="transcript"]');
      tab.click();
      tab.focus();
    }
    if (control.hasAttribute('data-learn-seek')) {
      checkpointReady = true;
      jump(Number(control.dataset.learnSeek), control.hasAttribute('data-learn-autoplay'));
    }
    if (control.hasAttribute('data-video-skip')) {
      checkpointReady = true;
      jump(video.currentTime + Number(control.dataset.videoSkip));
    }
  });
  return highlightCurrentCue;
}

export function bindLesson(root, handlers) {
  const workspace = root.matches('#lesson-workspace') ? root : root.querySelector('#lesson-workspace');
  if (!workspace) return;
  const { course, lesson, getState, update, refreshProgress } = handlers;
  const id = lesson.id;
  const highlightCurrentCue = bindVideo(workspace, handlers);
  const tabs = [...workspace.querySelectorAll('[data-lesson-tab]')];
  const panels = new Map(tabs.map(tab => [tab, workspace.querySelector('#' + tab.getAttribute('aria-controls'))]));
  let activeTab = tabs[0];
  function selectTab(button, animate = false) {
    if (activeTab === button) return;
    const prevRect = activeTab.getBoundingClientRect();
    activeTab.setAttribute('aria-selected', 'false');
    activeTab.tabIndex = -1;
    const previousPanel = panels.get(activeTab);
    const prevHeight = previousPanel.offsetHeight;
    previousPanel.hidden = true;
    previousPanel.removeAttribute('data-tab-entry');
    activeTab = button;
    button.setAttribute('aria-selected', 'true');
    button.tabIndex = 0;
    const panel = panels.get(button);
    panel.toggleAttribute('data-tab-entry', animate);
    panel.hidden = false;
    highlightCurrentCue?.();
    if (animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (typeof button.animate === 'function') {
        const nextRect = button.getBoundingClientRect();
        const dx = prevRect.left - nextRect.left;
        if (Math.abs(dx) > 1) {
          button.animate(
            [{ transform: `translateX(${dx.toFixed(1)}px)` }, { transform: 'translateX(0)' }],
            { duration: 220, easing: 'cubic-bezier(0.77, 0, 0.175, 1)' }
          );
        }
      }
      if (typeof panel.animate === 'function') {
        const nextHeight = panel.offsetHeight;
        if (prevHeight > 0 && nextHeight > 0 && Math.abs(prevHeight - nextHeight) > 4) {
          panel.style.overflow = 'hidden';
          const heightAnim = panel.animate(
            [{ height: prevHeight + 'px' }, { height: nextHeight + 'px' }],
            { duration: 220, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
          );
          const clean = () => {
            panel.style.overflow = '';
          };
          heightAnim.onfinish = clean;
          heightAnim.oncancel = clean;
        }
      }
    }
  }
  tabs.forEach((tab,index) => {
    tab.addEventListener('click', event => selectTab(tab, event.detail > 0));
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowLeft') next = (index + 1) % tabs.length;
      else if (event.key === 'ArrowRight') next = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      else return;
      event.preventDefault(); selectTab(tabs[next]); tabs[next].focus();
    });
  });
  const requestedTab = tabs.find(tab => tab.dataset.lessonTab === handlers.panel);
  if (requestedTab) selectTab(requestedTab);
  const sandbox = codeSandboxConfig(lesson);
  const codeView = workspace.querySelector('[data-code-view]');
  const codeStdout = workspace.querySelector('[data-code-stdout]');
  const codeOutputBox = workspace.querySelector('[data-code-output]');
  const codeDiag = workspace.querySelector('[data-code-diagnostic]');
  const socraticBox = workspace.querySelector('[data-socratic-box]');
  let activeCode = (codeView && 'value' in codeView ? codeView.value : codeView?.textContent) || lesson.code || '';
  let hintLevel = 0;

  const runButton = workspace.querySelector('[data-run-code]');
  let runPulseTimer;

  function runCodeSource(source) {
    if (!codeStdout) return;
    activeCode = source;
    if (runButton) {
      runButton.classList.add('is-running');
      runButton.setAttribute('aria-busy', 'true');
      clearTimeout(runPulseTimer);
      runPulseTimer = setTimeout(() => {
        runButton.classList.remove('is-running');
        runButton.removeAttribute('aria-busy');
      }, 180);
    }
    const evaluation = evaluatePythonSnippet(source);
    if (evaluation.ok) {
      if (codeDiag) { codeDiag.hidden = true; codeDiag.textContent = ''; }
      codeStdout.textContent = evaluation.stdout;
      codeStdout.dataset.tone = 'ok';
    } else {
      if (codeDiag) { codeDiag.hidden = false; codeDiag.textContent = evaluation.message; }
      codeStdout.textContent = `Line ${evaluation.line} Error`;
      codeStdout.dataset.tone = 'error';
    }
    if (codeOutputBox && typeof codeOutputBox.animate === 'function' &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const frames = evaluation.ok
        ? [{ backgroundColor: 'rgba(89, 184, 179, 0.22)' }, { backgroundColor: '#051327' }]
        : [{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(0)' }];
      codeOutputBox.animate(frames, { duration: evaluation.ok ? 280 : 220, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
    }
    return evaluation;
  }

  function applyPresetParam(val) {
    if (!sandbox || !codeView) return;
    const res = sandbox.render(val);
    if ('value' in codeView) codeView.value = res.code;
    else codeView.textContent = res.code;
    workspace.querySelectorAll('[data-code-param]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.codeParam) === Number(val)));
    });
    runCodeSource(res.code);
  }

  codeView?.addEventListener('input', () => {
    activeCode = codeView.value;
    workspace.querySelectorAll('[data-code-param]').forEach(btn => btn.setAttribute('aria-pressed', 'false'));
  });
  codeView?.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      runCodeSource(codeView.value);
    }
  });
  workspace.querySelectorAll('[data-code-param]').forEach(btn => {
    btn.addEventListener('click', () => applyPresetParam(Number(btn.dataset.codeParam)));
  });
  workspace.querySelector('[data-run-code]')?.addEventListener('click', () => {
    const current = codeView && 'value' in codeView ? codeView.value : activeCode;
    runCodeSource(current);
  });
  workspace.querySelector('[data-socratic-hint]')?.addEventListener('click', () => {
    if (!socraticBox) return;
    const current = codeView && 'value' in codeView ? codeView.value : activeCode;
    const evalRes = evaluatePythonSnippet(current);
    const hints = socraticHintsFor(lesson, evalRes, current);
    hintLevel = (hintLevel % hints.length) + 1;
    const item = hints[hintLevel - 1];
    socraticBox.hidden = false;
    socraticBox.innerHTML = `<div class="socratic-head"><div class="socratic-title-row"><strong>${escape(item.title)}</strong><span class="ai-label" title="محتوى إرشادي مولّد آلياً">تلميح آلي · <bdi dir="ltr">AI-assisted</bdi></span></div><span>الخطوة ${digits.format(item.step)} من ${digits.format(hints.length)}</span></div><pre class="socratic-text" dir="auto">${escape(item.text)}</pre>`;
  });

  const copy = workspace.querySelector('[data-copy-code]');
  let copyTimer;
  copy?.addEventListener('click', async () => {
    if (copy.hasAttribute('aria-busy')) return;
    const status = workspace.querySelector('[data-copy-status]');
    clearTimeout(copyTimer);
    copy.setAttribute('aria-busy', 'true');
    try {
      await navigator.clipboard.writeText(activeCode);
      if (!copy.isConnected) return;
      status.classList.add('learning-announcement');
      status.textContent = 'تم نسخ الكود.';
      copy.setAttribute('data-copied', '');
      copyTimer = setTimeout(() => {
        copy.removeAttribute('data-copied');
        status.textContent = '';
      }, 1800);
    } catch {
      if (!copy.isConnected) return;
      copy.removeAttribute('data-copied');
      status.classList.remove('learning-announcement');
      status.textContent = 'تعذّر النسخ. ظلّل الكود وانسخه من المثال.';
    } finally {
      copy.removeAttribute('aria-busy');
    }
  });
  const note = workspace.querySelector('#lesson-notes');
  const saveNote = () => {
    const saved = update(draft => { draft.notes ??= {}; draft.notes[id] = note.value; }, draftUpdate);
    const status = workspace.querySelector('#note-save-status');
    const message = saved ? 'تم الحفظ' : 'تعذّر الحفظ في المتصفح. انسخ ملاحظاتك.';
    if (status.textContent !== message) status.textContent = message;
    status.dataset.tone = saved ? 'success' : 'error';
    return saved;
  };
  note?.addEventListener('input',saveNote);
  workspace.querySelector('[data-note-time]')?.addEventListener('click', () => {
    const video = workspace.querySelector('video');
    if (!video) return;
    const stamp = '[' + formatTime(video.currentTime || 0) + '] ';
    if (note.value.length + stamp.length > note.maxLength) return;
    note.setRangeText(stamp,note.selectionStart,note.selectionEnd,'end'); saveNote(); note.focus();
  });
  const transcriptSearch = workspace.querySelector('#transcript-search');
  if (transcriptSearch) {
    const cues = [...workspace.querySelectorAll('[data-transcript-cue]')]
      .map(node => ({node, text: normalizeSearch(node.textContent)}));
    transcriptSearch.addEventListener('input', () => {
      const query = normalizeSearch(transcriptSearch.value);
      for (const {node, text} of cues) {
        const show = text.includes(query);
        if (node.hidden === show) node.hidden = !show;
      }
      workspace.querySelector('.transcript-empty').hidden = cues.some(({node}) => !node.hidden);
    });
    for (const control of workspace.querySelectorAll('[data-save-cue]')) {
      control.addEventListener('click', () => {
        const entry = lesson.transcript[Number(control.dataset.saveCue)];
        const caption = typeof entry === 'string' ? entry : entry.text;
        const prefix = assetUrl(lesson.video) && Number.isFinite(entry.time) ? `[${formatTime(entry.time)}] ` : '';
        const line = prefix + caption;
        if (note.value.split('\n').includes(line)) {
          toast('المقطع موجود بملاحظاتك');
          return;
        }
        const next = [note.value.trimEnd(), line].filter(Boolean).join('\n');
        if (next.length > noteLimit) {
          toast('الملاحظات ممتلئة. احذف جزءًا منها قبل الحفظ.', { tone: 'warning' });
          return;
        }
        note.value = next;
        const saved = saveNote();
        toast(saved ? 'انحفظ المقطع بملاحظاتك.' : 'تعذّر حفظ المقطع في المتصفح.',
          { tone: saved ? 'success' : 'error' });
      });
    }
  }

  workspace.addEventListener('click', (event) => {
    const control = event.target.closest('button');
    if (!control || !getState().enrolled) return;
    if (control.hasAttribute('data-learn-complete')) {
      const saved = forLesson(update, 'completed', id, true, { render: false });
      const state = getState();
      workspace.querySelector('.learn-stepnav').outerHTML = nav(course, lesson, state);
      if (saved && event.detail > 0) workspace.querySelector('.learn-complete')?.setAttribute('data-completion-feedback', '');
      refreshProgress(state);
      if (!saved) toast('تعذّر حفظ التقدّم في المتصفح.', { tone: 'error' });
      focusAfterRender('.learn-next', '#learn-title');
      return;
    }

    const action = control.dataset.learnQuiz;
    if (!action) return;
    const quizDraft = getState().quizDrafts?.[id];
    if (action === 'start') forLesson(update, 'quizDrafts', id, { stage: 'edit', answers: {} });
    if (action === 'edit') forLesson(update, 'quizDrafts', id, { ...quizDraft, stage: 'edit' });
    if (action === 'submit' && quizDraft?.stage === 'review') {
      const correctCount = lesson.questions.filter((question, index) => quizDraft.answers[index] === question.correct).length;
      const score = Math.round(correctCount * 100 / lesson.questions.length);
      const saved = update((draft) => {
        draft.attempts ??= {};
        const passed = score >= lesson.passPercent;
        draft.attempts[id] = {
          answers: quizDraft.answers, score, passed,
          count: (draft.attempts[id]?.count || 0) + 1,
          submittedAt: new Date().toISOString(),
        };
        if (passed) {
          draft.completed ??= {};
          draft.completed[id] = true;
        }
        delete draft.quizDrafts[id];
      });
      if (!saved) toast('نتيجة الاختبار متاحة لهالجلسة. تعذّر حفظها.', { tone: 'warning' });
    }
    focusAfterRender('#learn-quiz-stage');
  });

  workspace.addEventListener('change', (event) => {
    const input = event.target;
    if (input.type !== 'radio' || !input.form?.hasAttribute('data-learn-quiz-form')) return;
    const draft = getState().quizDrafts?.[id];
    if (!draft) return;
    const question = input.name.split('-').at(-1);
    forLesson(update, 'quizDrafts', id, {
      ...draft,
      answers: { ...draft.answers, [question]: Number(input.value) },
    }, draftUpdate);
  });

  workspace.addEventListener('input', (event) => {
    if (event.target.id !== 'learn-assignment-text') return;
    const input = event.target;
    const count = workspace.querySelector('#learn-assignment-count bdi');
    count.textContent = digits.format(input.value.length);
    input.removeAttribute('aria-invalid');
    workspace.querySelector('[data-learn-assignment-error]').hidden = true;
    forLesson(update, 'assignmentDrafts', id, input.value, draftUpdate);
  });

  workspace.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!getState().enrolled) return;
    const form = event.target;
    const values = new FormData(form);
    if (form.hasAttribute('data-learn-quiz-form')) {
      const answers = Object.fromEntries(lesson.questions.map((_, index) => [index, Number(values.get('question-' + index))]));
      forLesson(update, 'quizDrafts', id, { stage: 'review', answers });
      focusAfterRender('#learn-quiz-stage');
    }
    if (form.hasAttribute('data-learn-assignment')) {
      const text = String(values.get('answer') || '').trim();
      if (!text) {
        const input = form.elements.answer;
        input.setAttribute('aria-invalid', 'true');
        workspace.querySelector('[data-learn-assignment-error]').hidden = false;
        input.focus();
        return;
      }
      if (getState().submissions?.[id]) return;
      const saved = update((draft) => {
        draft.submissions ??= {};
        draft.completed ??= {};
        draft.submissions[id] = { text, submittedAt: new Date().toISOString(), status: 'submitted' };
        draft.completed[id] = true;
        if (draft.assignmentDrafts) delete draft.assignmentDrafts[id];
      });
      if (!saved) {
        const receipt = root.querySelector('#lesson-workspace .learn-notice');
        receipt.classList.replace('learn-notice--success', 'learn-notice--pending');
        receipt.querySelector('.learn-icon').outerHTML = icon('warning');
        receipt.querySelector('strong').textContent = 'تعذّر حفظ الواجب بالمتصفح';
        receipt.querySelector('p').textContent = 'انسخ إجابتك قبل ما تغادر الصفحة.';
      }
      focusAfterRender('#learn-submitted');
    }
  });
}
