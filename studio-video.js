import { esc, icon, normalizeSearch, number, videoTime } from './ui.js';

const maxBytes = 200 * 1024 * 1024;
const maxCaptionBytes = 128 * 1024;
const types = { mp4: 'video/mp4', webm: 'video/webm' };

export function isUploadUrl(url) {
  return /^\/media\/[a-f0-9-]{36}\.(mp4|webm)$/.test(url || '');
}

async function readCaptionCues(file) {
  const source = new TextDecoder('utf-8', {fatal: true}).decode(await file.arrayBuffer());
  const url = URL.createObjectURL(new Blob([source], {type: 'text/vtt'}));
  const video = document.createElement('video');
  const track = document.createElement('track');
  video.append(track);
  let timer;
  try {
    const cues = await new Promise((resolve, reject) => {
      track.onload = () => resolve(Array.from(track.track.cues || []));
      track.onerror = () => reject(new Error('Invalid WebVTT'));
      timer = setTimeout(() => reject(new Error('Could not read WebVTT')), 5000);
      track.src = url;
      track.track.mode = 'hidden';
    });
    return cues.flatMap(cue => {
      const text = cue.getCueAsHTML().textContent.trim();
      return text && cue.startTime >= 0 && Number.isFinite(cue.endTime) && cue.endTime > cue.startTime
        ? [{time: cue.startTime, end: cue.endTime, text}] : [];
    });
  } finally {
    clearTimeout(timer);
    URL.revokeObjectURL(url);
  }
}

export function attachCaptionTrack(video, cues, track) {
  if (!track && (!Array.isArray(cues) || !cues.length || typeof VTTCue !== 'function')) return null;
  track ||= video.addTextTrack('captions', 'العربية', 'ar');
  const showing = track.mode === 'showing';
  track.mode = 'hidden';
  for (const cue of Array.from(track.cues || [])) track.removeCue(cue);
  for (const {time, end, text} of cues || []) {
    const cueText = text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    track.addCue(new VTTCue(time, end, cueText));
  }
  track.mode = showing && cues?.length ? 'showing' : 'disabled';
  return track;
}

function chapterRow(chapter) {
  return `<div class="studio-chapter" data-chapter-row>
    <label class="studio-field"><span>وقت البداية</span><input type="text" data-chapter-time dir="ltr" maxlength="10" placeholder="00:00" value="${chapter ? videoTime(chapter.time) : ''}"></label>
    <label class="studio-field"><span>عنوان الفصل</span><input type="text" data-chapter-title dir="auto" maxlength="100" value="${esc(chapter?.title)}"></label>
    <button class="studio-button" type="button" data-chapter-remove aria-label="أزل هذا الفصل">أزل</button>
  </div>`;
}

function parseChapterTime(value) {
  const normalized = normalizeSearch(value);
  if (!/^(?:\d+:)?\d+:[0-5]\d$/.test(normalized)) return null;
  const parts = normalized.split(':').map(Number);
  if (parts.length === 3 && parts[1] >= 60) return null;
  const seconds = parts.reduce((total, part) => total * 60 + part, 0);
  return Number.isSafeInteger(seconds) ? seconds : null;
}

export function videoChapterControls(chapters) {
  const timed = Array.isArray(chapters) ? chapters.filter(chapter => Number.isFinite(chapter?.time) && chapter.time >= 0) : [];
  if (!timed.length) return '';
  return `<div class="video-chapters" role="group" aria-label="فصول الفيديو"><span class="video-chapters-title">الفصول</span>${timed.map(({time, title}) => {
    const current = time === 0 ? ' aria-current="true"' : '';
    return `<button type="button" class="video-chapter-pill${current ? ' is-active' : ''}" data-chapter-seek="${time}"${current}>${title ? `<span dir="auto">${esc(title)}</span>` : ''}<bdi dir="ltr">${videoTime(time)}</bdi></button>`;
  }).join('')}</div>`;
}

export function bindVideoChapters(video, group, jump) {
  if (!group) return;
  const buttons = [...group.querySelectorAll('[data-chapter-seek]')];
  let active = group.querySelector('[aria-current]');
  let pendingTime;

  function setActive(current) {
    if (current === active) return;
    active?.classList.remove('is-active');
    active?.removeAttribute('aria-current');
    active = current;
    active?.classList.add('is-active');
    active?.setAttribute('aria-current', 'true');
  }

  function syncCurrent() {
    setActive(buttons.findLast(button => !button.hidden && Number(button.dataset.chapterSeek) <= video.currentTime));
  }

  function syncDuration() {
    const duration = video.duration;
    for (const button of buttons) {
      button.hidden = Number.isFinite(duration) && Number(button.dataset.chapterSeek) >= duration;
    }
    group.hidden = buttons.every(button => button.hidden);
    if (pendingTime !== undefined && video.readyState) {
      if (!Number.isFinite(duration) || pendingTime < duration) video.currentTime = pendingTime;
      pendingTime = undefined;
    }
    syncCurrent();
  }

  group.addEventListener('click', event => {
    const button = event.target.closest('[data-chapter-seek]');
    if (!button || button.hidden) return;
    const time = Number(button.dataset.chapterSeek);
    setActive(button);
    if (jump) jump(time);
    else if (video.readyState) video.currentTime = time;
    else {
      pendingTime = time;
      video.preload = 'metadata';
    }
  });
  video.addEventListener('loadedmetadata', syncDuration);
  video.addEventListener('durationchange', syncDuration);
  video.addEventListener('timeupdate', syncCurrent);
  video.addEventListener('seeked', syncCurrent);
  syncDuration();
}

export function videoFields({ url, videoName = '', captionFile, chapters = [] }, visible) {
  const saved = isUploadUrl(url) ? url : '';
  return `<section class="studio-video" data-video-fields ${visible ? '' : 'hidden'}>
    <div class="studio-video-header">
      <div><h3>فيديو المحاضرة</h3><p id="studio-video-limit">MP4 أو WebM · حتى 200 MB</p></div>
      <label class="studio-button studio-upload-pick">
        ${icon('upload')}<span data-video-pick-text>${saved ? 'بدّل المقطع' : 'اختر مقطع فيديو'}</span>
        <input type="file" data-video-pick accept=".mp4,.webm,video/mp4,video/webm" aria-describedby="studio-video-limit">
      </label>
    </div>
    <div class="studio-upload-status" data-video-status-wrap hidden>
      <p role="status" data-video-status></p>
      <button class="studio-button" type="button" data-video-cancel hidden>ألغِ الرفع</button>
      <button class="studio-button" type="button" data-video-retry hidden>أعد الرفع</button>
      <div class="studio-upload-meter" data-video-meter role="progressbar" aria-label="تقدّم رفع المقطع" hidden><span></span></div>
    </div>
    <div class="studio-video-file" data-video-file ${saved ? '' : 'hidden'}>
      <video class="studio-video-player" controls playsinline preload="metadata" aria-label="معاينة فيديو المحاضرة"${saved ? ' src="' + esc(saved) + '"' : ''}></video>
      <div><bdi data-video-name>${esc(saved ? videoName || 'المقطع المرفوع' : '')}</bdi>
        <button class="studio-button" type="button" data-video-remove>أزل المقطع</button>
      </div>
    </div>
    <input type="hidden" name="uploadUrl" value="${esc(saved)}">
    <input type="hidden" name="videoName" value="${esc(saved ? videoName : '')}">
    <div class="studio-captions">
      <div class="studio-video-header">
        <div><h3>الترجمة العربية</h3><p><bdi lang="en">.vtt</bdi></p></div>
        <label class="studio-button studio-upload-pick">
          ${icon('upload')}<span data-caption-pick-label>${captionFile ? 'بدّل ملف الترجمة' : 'أضف ملف ترجمة'}</span>
          <input type="file" data-caption-pick accept=".vtt,text/vtt" aria-label="ملف الترجمة العربية بصيغة WebVTT">
        </label>
      </div>
      <div class="studio-upload-status" data-caption-status-box ${captionFile ? '' : 'hidden'}>
        <p data-caption-status role="status" dir="auto">${captionFile ? esc(captionFile.name) + ' · ' + number(captionFile.cues.length) + ' مقطع' : ''}</p>
        <button class="studio-button" type="button" data-caption-remove ${captionFile ? '' : 'hidden'}>أزل الترجمة</button>
      </div>
    </div>
    <fieldset class="studio-chapters">
      <legend>فصول الفيديو</legend>
      <div class="studio-chapter-list" data-chapter-list>${chapters.map(chapterRow).join('')}</div>
      <p id="studio-chapter-error" role="alert" hidden></p>
      <button class="studio-button" type="button" data-chapter-add>أضف فصلاً</button>
    </fieldset>
  </section>`;
}

export function bindVideoUpload(form, markChanged, syncExitWarning, initialCaptions = null) {
  const field = form?.querySelector('[data-video-fields]');
  if (!field) return null;
  const picker = field.querySelector('[data-video-pick]');
  const pickerText = field.querySelector('[data-video-pick-text]');
  const typeField = form.elements.type;
  const statusBox = field.querySelector('[data-video-status-wrap]');
  const status = field.querySelector('[data-video-status]');
  const cancel = field.querySelector('[data-video-cancel]');
  const retry = field.querySelector('[data-video-retry]');
  const meter = field.querySelector('[data-video-meter]');
  const bar = meter.firstElementChild;
  const fileBox = field.querySelector('[data-video-file]');
  const player = fileBox.querySelector('video');
  const save = form.querySelector('button:not([type])');
  const captionPicker = field.querySelector('[data-caption-pick]');
  const captionPickerLabel = field.querySelector('[data-caption-pick-label]');
  const captionStatus = field.querySelector('[data-caption-status]');
  const captionStatusBox = field.querySelector('[data-caption-status-box]');
  const captionRemove = field.querySelector('[data-caption-remove]');
  const chapterList = field.querySelector('[data-chapter-list]');
  const chapterAdd = field.querySelector('[data-chapter-add]');
  const chapterError = field.querySelector('#studio-chapter-error');
  let captionFile = initialCaptions;
  let captionTrack = attachCaptionTrack(player, captionFile?.cues);
  let readingCaptions = false;
  let closed = false;
  let request;
  let retryFile;

  function clearChapterError() {
    const invalid = chapterList.querySelector('[aria-invalid="true"]');
    invalid?.removeAttribute('aria-invalid');
    invalid?.removeAttribute('aria-describedby');
    chapterError.hidden = true;
  }

  function failChapter(input, message) {
    chapterError.textContent = message;
    chapterError.hidden = false;
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', chapterError.id);
    input.focus();
    return null;
  }

  function readChapters() {
    clearChapterError();
    const chapters = [];
    const times = new Set();
    const duration = form.elements.url.value.trim() ? NaN : player.duration;
    for (const row of chapterList.children) {
      const start = row.querySelector('[data-chapter-time]');
      const label = row.querySelector('[data-chapter-title]');
      const raw = start.value.trim();
      const title = label.value.trim();
      if (!raw && !title) continue;
      const time = parseChapterTime(raw);
      if (time === null) return failChapter(start, 'اكتب وقت البداية مثل 02:35 أو 01:02:35.');
      if (times.has(time)) return failChapter(start, 'كل فصل يحتاج توقيت بداية مختلف.');
      if (Number.isFinite(duration) && time >= duration) return failChapter(start, 'خلّي وقت البداية قبل نهاية الفيديو.');
      if (!title) return failChapter(label, 'اكتب عنوان الفصل.');
      times.add(time);
      chapters.push({time, title});
    }
    return chapters.sort((a,b) => a.time - b.time);
  }

  chapterAdd.addEventListener('click', () => {
    clearChapterError();
    chapterList.insertAdjacentHTML('beforeend', chapterRow());
    chapterList.lastElementChild.querySelector('input').focus();
  });
  chapterList.addEventListener('input', () => {
    clearChapterError();
    form.elements.url.setCustomValidity('');
  });
  chapterList.addEventListener('click', event => {
    const row = event.target.closest('[data-chapter-remove]')?.closest('[data-chapter-row]');
    if (!row) return;
    const next = (row.nextElementSibling || row.previousElementSibling)?.querySelector('input');
    clearChapterError();
    form.elements.url.setCustomValidity('');
    row.remove();
    (next || chapterAdd).focus();
    markChanged();
  });

  function syncEditor() {
    picker.disabled = Boolean(request);
    captionPicker.disabled = captionRemove.disabled = readingCaptions;
    typeField.disabled = save.disabled = Boolean(request) || readingCaptions;
    syncExitWarning();
  }

  function showCaptionStatus(message, tone = '') {
    captionStatusBox.hidden = false;
    captionStatusBox.dataset.tone = tone;
    captionStatus.textContent = message;
  }

  function updateCaptions(file) {
    captionFile = file;
    captionTrack = attachCaptionTrack(player, file?.cues, captionTrack);
    captionPickerLabel.textContent = file ? 'بدّل ملف الترجمة' : 'أضف ملف ترجمة';
    captionRemove.hidden = !file;
    form.elements.url.setCustomValidity('');
    markChanged();
  }

  captionPicker.addEventListener('change', async () => {
    const file = captionPicker.files[0];
    captionPicker.value = '';
    if (!file) return;
    if (!/\.vtt$/i.test(file.name) || !file.size || file.size > maxCaptionBytes) {
      showCaptionStatus('اختر ملف WebVTT بصيغة .vtt وحجم لحد 128 KB.', 'error');
      return;
    }
    readingCaptions = true;
    syncEditor();
    showCaptionStatus('جارٍ قراءة ملف الترجمة…');
    try {
      const cues = await readCaptionCues(file);
      if (closed) return;
      if (!cues.length) throw new Error('Missing captions');
      updateCaptions({name: file.name, cues});
      showCaptionStatus(file.name + ' · ' + number(cues.length) + ' مقطع');
    } catch {
      if (!closed) showCaptionStatus('تعذّرت قراءة الترجمة. اختر ملف WebVTT بترميز UTF-8 وبي مقاطع موقّتة.', 'error');
    } finally {
      readingCaptions = false;
      if (!closed) syncEditor();
    }
  });

  captionRemove.addEventListener('click', () => {
    captionPicker.focus();
    updateCaptions(null);
    showCaptionStatus('انشال ملف الترجمة. احفظ التعديل.');
  });

  function showStatus(message, tone = '') {
    statusBox.hidden = false;
    statusBox.dataset.tone = tone;
    status.textContent = message;
  }

  function selectClip(url, name = '') {
    form.elements.uploadUrl.value = url;
    form.elements.videoName.value = name;
    if (url) player.src = url;
    else player.removeAttribute('src');
    player.load();
    fileBox.querySelector('[data-video-name]').textContent = name;
    pickerText.textContent = url ? 'بدّل المقطع' : 'اختر مقطع فيديو';
    fileBox.hidden = !url;
    markChanged();
  }

  function finish(message, tone) {
    request = null;
    syncEditor();
    const returnFocus = document.activeElement === cancel;
    cancel.hidden = meter.hidden = true;
    retry.hidden = !retryFile;
    showStatus(message, tone);
    if (returnFocus) (retryFile ? retry : picker).focus();
  }

  function upload(file) {
    if (!file || request) return;

    const ext = file.name.split('.').pop().toLowerCase();
    if (!Object.hasOwn(types, ext) || !file.size) return showStatus('اختر ملف MP4 أو WebM صالح.', 'error');
    if (file.size > maxBytes) return showStatus('حجم المقطع أكبر من 200 MB.', 'error');
    const xhr = request = new XMLHttpRequest();
    retryFile = null;
    syncEditor();
    retry.hidden = true;
    cancel.hidden = false;
    showStatus('جارٍ رفع المقطع…');
    cancel.focus({ preventScroll: true });
    bar.style.transform = 'scaleX(0)';
    meter.removeAttribute('aria-valuenow');
    meter.removeAttribute('aria-valuetext');
    meter.hidden = false;

    function showProgress(percent) {
      meter.setAttribute('aria-valuenow', String(percent));
      meter.setAttribute('aria-valuetext', number(percent) + '٪');
      bar.style.transform = 'scaleX(' + percent / 100 + ')';
    }
    xhr.upload.onprogress = event => {
      if (event.lengthComputable && event.total > 0) {
        showProgress(Math.min(99, Math.round(event.loaded / event.total * 100)));
      }
    };
    xhr.upload.onload = () => {
      showProgress(100);
      status.textContent = 'جارٍ التحقق من المقطع…';
    };
    xhr.onload = () => {
      if (xhr.status === 201 && isUploadUrl(xhr.response?.url)) {
        selectClip(xhr.response.url, file.name);
        form.elements.url.value = '';
        form.elements.url.setCustomValidity('');
        finish('اكتمل الرفع. احفظ المحاضرة حتى ينضاف المقطع.', 'success');
      } else if (xhr.status === 415) finish('صيغة الملف ما تطابق محتوى المقطع.', 'error');
      else if (xhr.status === 413) finish('حجم المقطع أكبر من 200 MB.', 'error');
      else {
        if (xhr.status >= 500) retryFile = file;
        finish('تعذّر رفع المقطع.', 'error');
      }
    };
    xhr.onerror = () => {
      retryFile = file;
      finish('انقطع الاتصال أثناء الرفع.', 'error');
    };
    xhr.onabort = () => finish('ألغيت رفع المقطع.');
    xhr.open('POST', '/api/studio/video');
    xhr.responseType = 'json';
    xhr.setRequestHeader('Content-Type', types[ext]);
    xhr.send(file);
  }

  picker.addEventListener('change', () => {
    const file = picker.files[0];
    picker.value = '';
    if (file) {
      retryFile = null;
      retry.hidden = true;
      upload(file);
    }
  });

  retry.addEventListener('click', () => upload(retryFile));
  cancel.addEventListener('click', () => request?.abort());
  player.addEventListener('error', () => {
    if (player.hasAttribute('src') && !request) {
      showStatus('تعذّر تشغيل المقطع. اختر فيديو آخر بصيغة مدعومة.', 'error');
    }
  });
  field.querySelector('[data-video-remove]').addEventListener('click', () => {
    if (request) return;
    retryFile = null;
    retry.hidden = true;
    picker.focus();
    selectClip('');
    showStatus('أزلنا المقطع من المحاضرة. احفظ التعديل.');
  });

  return {
    get busy() { return Boolean(request) || readingCaptions; },
    get captionFile() { return captionFile; },
    readChapters,
    close() {
      closed = true;
      if (!request) return;
      request.onabort = null;
      request.abort();
      request = null;
    },
  };
}
