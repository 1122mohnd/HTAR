// ============================================================
// app-extract.js — Extract Page renderer and logic (MOBILE OPTIMIZED)
// ============================================================

function renderExtractPage() {
    const s = APP.state;
    return `
  <div class="page-header">
    <h1>استخراج البيانات المخفية</h1>
    <p>اختر صورة تحتوي على بيانات مخفية.</p>
  </div>
  <div class="page-body">
    ${!s.extractImage ? renderExtractDrop() :
            !s.extractedPayload ? renderExtractAnalyzing() :
                renderExtractResult()}
  </div>`;
}

function renderExtractDrop() {
    return `
  <div class="wizard-card">
    <div class="dropzone" id="extract-drop" ondragover="onDragOver(event,'extract-drop')" ondragleave="onDragLeave('extract-drop')" ondrop="onDropExtract(event)">
      <div class="dz-icon">🔍</div>
      <p class="dz-main">اسحب الصورة إلى هنا</p>
      <p class="dz-sub">أو</p>
      <label class="btn-secondary" for="extract-input">اختر صورة من جهازك</label>
      <input type="file" id="extract-input" accept="image/png,image/jpeg,image/webp" class="sr-only" onchange="onExtractFileInput(event)"/>
      <p class="dz-hint">PNG · JPG · WebP</p>
    </div>
  </div>`;
}

function renderExtractAnalyzing() {
    return `
  <div class="wizard-card text-center">
    <div class="scanner-wrapper" id="scanner-wrap">
      <img src="${APP.state.extractImage.dataURL}" alt="الصورة المحللة" class="scan-preview-img"/>
      <div class="scan-overlay">
        <div class="scan-line-anim" id="scan-anim-line"></div>
        <div class="scan-particles" id="scan-particles"></div>
      </div>
    </div>
    <div class="scan-status" id="scan-status">
      <div class="loader-dots"><span></span><span></span><span></span></div>
      <p id="scan-status-text">جاري تحليل الصورة...</p>
      <div class="progress-container" id="progress-container" style="margin-top: 1rem; display: none;">
        <div class="progress-bar-wrap">
          <div class="progress-bar-bg">
            <div class="progress-bar-fill" id="progress-bar-fill" style="width: 0%;"></div>
          </div>
          <div class="progress-info" id="progress-info">
            <span id="progress-percent">0%</span>
            <span id="progress-time">الوقت المتبقي: جاري الحساب...</span>
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

function renderExtractResult() {
    const s = APP.state;
    const p = s.extractedPayload;

    if (!p || !p.found) return `
  <div class="wizard-card text-center">
    <div class="result-icon-big">🔎</div>
    <h2>لم يتم اكتشاف بيانات مخفية</h2>
    <p class="muted">لم يتم اكتشاف بيانات مخفية باستخدام طريقة التحليل الحالية.</p>
    <p class="muted">تأكد من أن الصورة تم إنشاؤها بواسطة هذه المنصة.</p>
    <button class="btn-primary" onclick="APP.resetExtract();renderAll()">تجربة صورة أخرى</button>
  </div>`;

    const typeLabel = p.type === STEG.TYPE_TEXT ? 'نص' : p.type === STEG.TYPE_FILE ? 'ملف' : 'رابط';
    const encLabel = (p.flags & STEG.FLAG_ENCRYPTED) ? 'نعم' : 'لا';

    if ((p.flags & STEG.FLAG_ENCRYPTED) && !p.decrypted) return `
  <div class="wizard-card">
    <div class="detected-badge">✓ تم العثور على بيانات مخفية</div>
    <div class="payload-info">
      <div class="info-row"><span>نوع البيانات</span><span>${typeLabel}</span></div>
      <div class="info-row"><span>حجم البيانات</span><span>${formatBytes(p.length)}</span></div>
      <div class="info-row"><span>التشفير</span><span class="badge-on">نعم</span></div>
    </div>
    <div class="pw-section">
      <p class="pw-notice">🔒 هذه البيانات محمية بكلمة مرور.</p>
      <label class="field-label" for="extract-pw">أدخل كلمة المرور</label>
      <div class="pw-wrap">
        <input type="password" id="extract-pw" class="text-input" placeholder="كلمة المرور" onkeydown="if(event.key==='Enter')decryptAndExtract()"/>
        <button class="pw-eye" onclick="togglePwVis('extract-pw')">👁</button>
      </div>
      <div id="decrypt-error" class="error-msg hidden"></div>
      <button class="btn-primary btn-full" onclick="decryptAndExtract()">🔓 فك التشفير واستخراج البيانات</button>
    </div>
    <button class="btn-ghost" onclick="APP.resetExtract();renderAll()">→ العودة</button>
  </div>`;

    const hasRawBytes = p.rawBytes && p.rawBytes.length > 0;

    return `
  <div class="wizard-card">
    <div class="success-checkmark small" id="success-check">✓</div>
    <h2 style="text-align:center">تم استخراج البيانات بنجاح</h2>
    <div class="payload-info">
      <div class="info-row"><span>نوع البيانات</span><span>${typeLabel}</span></div>
      <div class="info-row"><span>الحجم</span><span>${formatBytes(p.length || 0)}</span></div>
      <div class="info-row"><span>التشفير</span><span class="${encLabel === 'نعم' ? 'badge-on' : 'badge-off'}">${encLabel}</span></div>
      <div class="info-row"><span>سلامة البيانات</span><span class="badge-on">✓ سليمة</span></div>
    </div>
    ${hasRawBytes ?
            (p.type === STEG.TYPE_TEXT ? renderExtractedText(p) :
                p.type === STEG.TYPE_FILE ? renderExtractedFile(p) :
                    renderExtractedURL(p))
            :
            `<div class="extracted-text-box">
        <div class="ext-text-header">
          <span>⚠ لم يتم استخراج البيانات</span>
        </div>
        <div class="extracted-text" style="color:var(--warning);">
          حدث خطأ أثناء استخراج البيانات. يرجى المحاولة مرة أخرى.
        </div>
      </div>`
        }
    <button class="btn-ghost" onclick="APP.resetExtract();renderAll()" style="margin-top:1rem">استخراج بيانات جديدة</button>
  </div>`;
}

function renderExtractedText(p) {
    try {
        if (!p.rawBytes || p.rawBytes.length === 0) {
            return `<div class="error-msg">⚠ لا توجد بيانات نصية لعرضها.</div>`;
        }
        const text = new TextDecoder().decode(p.rawBytes);
        return `
  <div class="extracted-text-box">
    <div class="ext-text-header">
      <span>النص المستخرج</span>
      <button class="btn-icon" onclick="copyText('extracted-text','copy-text-btn')" id="copy-text-btn" title="نسخ">📋 نسخ</button>
    </div>
    <pre id="extracted-text" class="extracted-text">${escHtml(text)}</pre>
    <button class="btn-secondary" onclick="downloadText('${encodeURIComponent(text)}')">⬇ حفظ النص</button>
  </div>`;
    } catch (err) {
        console.error('Render extracted text error:', err);
        return `<div class="error-msg">⚠ تعذر عرض النص المستخرج: ${err.message}</div>`;
    }
}

function renderExtractedFile(p) {
    return `
  <div class="extracted-file-box">
    <div class="file-icon big">📄</div>
    <div class="file-info">
      <strong>${escHtml(p.filename || 'ملف مستخرج')}</strong>
      <span>${formatBytes(p.rawBytes?.length || 0)}</span>
    </div>
    <button class="btn-primary" onclick="downloadExtractedFile()">⬇ تحميل الملف</button>
  </div>`;
}

function renderExtractedURL(p) {
    try {
        if (!p.rawBytes || p.rawBytes.length === 0) {
            return `<div class="error-msg">⚠ لا توجد بيانات رابط لعرضها.</div>`;
        }
        const url = new TextDecoder().decode(p.rawBytes);
        const safeURL = sanitizeURL(url);
        return `
  <div class="extracted-url-box">
    <p class="field-label">الرابط المستخرج</p>
    <code class="url-code" id="url-code">${escHtml(url)}</code>
    <div class="url-actions">
      <button class="btn-icon" onclick="copyText('url-code','copy-url-btn')" id="copy-url-btn">📋 نسخ الرابط</button>
      ${safeURL ? `<button class="btn-secondary" onclick="openExternalURL('${encodeURIComponent(url)}')">↗ فتح الرابط</button>` : `<p class="error-msg">⚠ الرابط يحتوي على نمط غير آمن ولن يُفتح.</p>`}
    </div>
    ${safeURL ? `<p class="muted small">سيتم فتح الرابط في نافذة جديدة خارج التطبيق.</p>` : ''}
  </div>`;
    } catch (err) {
        console.error('Render extracted URL error:', err);
        return `<div class="error-msg">⚠ تعذر عرض الرابط المستخرج: ${err.message}</div>`;
    }
}

// ---- Extract Handlers (OPTIMIZED FOR MOBILE) ----
function onExtractFileInput(ev) {
    const file = ev.target.files[0];
    if (file) loadExtractImage(file);
}

function onDropExtract(ev) {
    ev.preventDefault();
    onDragLeave('extract-drop');
    const file = ev.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) loadExtractImage(file);
    else APP.toast('يرجى اختيار ملف صورة صالح.', 'error');
}

function loadExtractImage(file) {
    if (file.size > 25 * 1024 * 1024) {
        APP.toast('حجم الصورة يتجاوز الحد المسموح (25 MB).', 'error');
        return;
    }
    
    // ✅ إظهار رسالة للمستخدم على الهواتف
    const isMobile = isMobileDevice();
    if (isMobile && file.size > 5 * 1024 * 1024) {
        APP.toast('⚠ الصورة كبيرة الحجم. قد يستغرق التحليل بعض الوقت على الهواتف.', 'warning');
    }
    
    const reader = new FileReader();
    reader.onload = e => {
        const img = new Image();
        img.onload = () => {
            // ✅ للاستخراج: نحافظ على الأبعاد الأصلية لعدم فقدان البيانات
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0);
            const imageData = ctx.getImageData(0, 0, img.width, img.height);

            APP.state.extractImage = {
                file,
                dataURL: e.target.result,
                imageData: imageData,
                width: img.width,
                height: img.height
            };
            APP.state.extractedPayload = null;
            renderAll();

            // ✅ استخدام requestAnimationFrame + setTimeout لتجنب تجمد المتصفح
            requestAnimationFrame(() => {
                setTimeout(() => {
                    analyzeExtractImage(APP.state.extractImage.imageData);
                }, 100);
            });
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

// ---- Progress Tracking ----
let extractStartTime = 0;

function updateExtractProgress(processed, total) {
    const percent = Math.min(100, Math.round((processed / total) * 100));
    const elapsed = (Date.now() - extractStartTime) / 1000;

    const fill = document.getElementById('progress-bar-fill');
    const percentEl = document.getElementById('progress-percent');
    const timeEl = document.getElementById('progress-time');
    const container = document.getElementById('progress-container');
    const statusText = document.getElementById('scan-status-text');

    if (container) container.style.display = 'block';
    if (fill) fill.style.width = percent + '%';
    if (percentEl) percentEl.textContent = percent + '%';

    if (statusText) {
        statusText.textContent = `جاري استخراج البيانات... ${percent}%`;
    }

    if (timeEl && percent > 0 && percent < 100) {
        const remainingTime = (elapsed / percent) * (100 - percent);
        timeEl.textContent = `⏱ الوقت المتبقي: ${formatTime(remainingTime)}`;
    } else if (percent >= 100) {
        timeEl.textContent = '✅ اكتمل الاستخراج!';
    } else {
        timeEl.textContent = '⏳ جاري الحساب...';
    }
}

function formatTime(seconds) {
    if (seconds < 60) {
        return Math.round(seconds) + ' ثانية';
    } else if (seconds < 3600) {
        const mins = Math.floor(seconds / 60);
        const secs = Math.round(seconds % 60);
        return mins + ' دقيقة ' + secs + ' ثانية';
    } else {
        const hrs = Math.floor(seconds / 3600);
        const mins = Math.round((seconds % 3600) / 60);
        return hrs + ' ساعة ' + mins + ' دقيقة';
    }
}

async function analyzeExtractImage(imageData) {
    if (!imageData || !imageData.data || imageData.data.length === 0) {
        APP.state.extractedPayload = { found: false };
        renderAll();
        APP.toast('بيانات الصورة غير صالحة للتحليل.', 'error');
        return;
    }

    // ✅ إظهار شريط التقدم فوراً
    const container = document.getElementById('progress-container');
    if (container) container.style.display = 'block';

    if (!APP.state.reducedMotion) startScanAnimation();

    await sleep(300);
    extractStartTime = Date.now();

    try {
        // ✅ استخدام setTimeout لتقسيم المعالجة الثقيلة
        await new Promise(resolve => {
            setTimeout(async () => {
                try {
                    const header = STEG.extractHeader(imageData);

                    if (!header) {
                        APP.state.extractedPayload = { found: false };
                        renderAll();
                        APP.toast('لم يتم العثور على بيانات مخفية في هذه الصورة.', 'info');
                        resolve();
                        return;
                    }

                    APP.state.extractedPayload = {
                        found: true,
                        type: header.type,
                        flags: header.flags,
                        length: header.length,
                        filename: header.filename,
                        decrypted: false,
                        rawBytes: null,
                        imageData: imageData
                    };

                    if (!(header.flags & STEG.FLAG_ENCRYPTED)) {
                        try {
                            // ✅ استخراج البيانات مع شريط التقدم
                            const result = STEG.decode(imageData, (processed, total) => {
                                updateExtractProgress(processed, total);
                            });

                            APP.state.extractedPayload.rawBytes = result.payloadBytes;
                            APP.state.extractedPayload.decrypted = true;
                            APP.addHistory({ op: 'extract', type: header.type === STEG.TYPE_TEXT ? 'نص' : header.type === STEG.TYPE_FILE ? 'ملف' : 'رابط' });
                            APP.toast('تم استخراج البيانات بنجاح!', 'success');
                        } catch (decodeErr) {
                            console.warn('Decode error:', decodeErr);
                            APP.state.extractedPayload.found = false;
                            APP.toast('تعذر استخراج البيانات من الصورة: ' + decodeErr.message, 'error');
                        }
                    } else {
                        APP.toast('تم العثور على بيانات مشفرة. أدخل كلمة المرور.', 'info');
                    }
                    
                    renderAll();
                    if (!APP.state.reducedMotion) setTimeout(() => animateSuccessCheck(), 200);
                    resolve();
                } catch (err) {
                    console.error('Analysis error:', err);
                    APP.state.extractedPayload = { found: false };
                    APP.toast('حدث خطأ أثناء تحليل الصورة: ' + err.message, 'error');
                    renderAll();
                    resolve();
                }
            }, 50);
        });
    } catch (err) {
        console.error('Analysis error:', err);
        APP.state.extractedPayload = { found: false };
        APP.toast('حدث خطأ أثناء تحليل الصورة: ' + err.message, 'error');
        renderAll();
    }
}

async function decryptAndExtract() {
    const pw = document.getElementById('extract-pw')?.value;
    const errEl = document.getElementById('decrypt-error');

    if (!pw) {
        if (errEl) { errEl.textContent = 'يرجى إدخال كلمة المرور.'; errEl.classList.remove('hidden'); }
        return;
    }

    if (errEl) errEl.classList.add('hidden');

    const container = document.getElementById('progress-container');
    if (container) container.style.display = 'block';

    const statusText = document.getElementById('scan-status-text');
    if (statusText) statusText.textContent = 'جاري فك التشفير...';

    extractStartTime = Date.now();

    try {
        const imageData = APP.state.extractImage?.imageData;
        if (!imageData) {
            throw new Error('NO_IMAGE_DATA');
        }

        const result = STEG.decode(imageData, (processed, total) => {
            updateExtractProgress(processed, total);
        });

        if (!result || !result.payloadBytes) {
            throw new Error('NO_PAYLOAD');
        }

        const percentEl = document.getElementById('progress-percent');
        const timeEl = document.getElementById('progress-time');
        if (percentEl) percentEl.textContent = '⏳ جاري فك التشفير...';
        if (timeEl) timeEl.textContent = 'جاري فك التشفير باستخدام AES-GCM...';

        const decrypted = await CRYPTO.decrypt(result.payloadBytes, pw);

        APP.state.extractedPayload.rawBytes = decrypted;
        APP.state.extractedPayload.decrypted = true;
        APP.addHistory({ op: 'extract', type: 'مشفر' });

        const fill = document.getElementById('progress-bar-fill');
        if (fill) fill.style.width = '100%';
        if (percentEl) percentEl.textContent = '✅ اكتمل!';
        if (timeEl) timeEl.textContent = '✅ تم فك التشفير بنجاح!';

        renderAll();
        setTimeout(() => animateSuccessCheck(), 200);
        APP.toast('تم فك التشفير بنجاح!', 'success');

    } catch (err) {
        console.error('Decryption error:', err);
        if (errEl) {
            if (err.message === 'DECRYPTION_FAILED' || err.message === 'NO_PAYLOAD' || err.message === 'NO_IMAGE_DATA') {
                errEl.textContent = 'تعذر فك تشفير البيانات. تحقق من كلمة المرور أو تأكد من وجود بيانات مشفرة في الصورة.';
            } else {
                errEl.textContent = 'حدث خطأ: ' + (err.message || 'تعذر فك تشفير البيانات');
            }
            errEl.classList.remove('hidden');
        }
        APP.toast('فشل فك التشفير. تحقق من كلمة المرور.', 'error');
    }
}

function downloadExtractedFile() {
    const p = APP.state.extractedPayload;
    if (!p?.rawBytes || p.rawBytes.length === 0) {
        APP.toast('لا توجد بيانات للتحميل.', 'error');
        return;
    }
    const blob = new Blob([p.rawBytes]);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = p.filename || 'extracted_file';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    APP.toast('تم تحميل الملف.', 'success');
}

function openExternalURL(encoded) {
    const url = decodeURIComponent(encoded);
    const safe = sanitizeURL(url);
    if (!safe) { APP.toast('الرابط غير آمن.', 'error'); return; }
    if (confirm(`سيتم فتح الرابط التالي في نافذة جديدة:\n${url}\n\nهل تريد المتابعة؟`)) {
        window.open(url, '_blank', 'noopener,noreferrer');
    }
}

function startScanAnimation() {
    const wrap = document.getElementById('scanner-wrap');
    if (!wrap) return;
    const line = document.getElementById('scan-anim-line');
    if (line) {
        line.style.animation = 'scanLine 1.8s ease-in-out';
    }
    spawnScanParticles();
}

function spawnScanParticles() {
    const container = document.getElementById('scan-particles');
    if (!container) return;
    const bits = ['0', '1', '01', '10', '11', '00'];
    for (let i = 0; i < 20; i++) {
        setTimeout(() => {
            const p = document.createElement('span');
            p.className = 'scan-bit';
            p.textContent = bits[Math.floor(Math.random() * bits.length)];
            p.style.left = Math.random() * 90 + '%';
            p.style.top = Math.random() * 90 + '%';
            p.style.animationDuration = (0.5 + Math.random()) + 's';
            container.appendChild(p);
            setTimeout(() => p.remove(), 1500);
        }, i * 80);
    }
}
