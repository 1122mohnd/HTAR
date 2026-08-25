// ============================================================
// app-logic.js — Event handlers, hide process, utilities (MOBILE OPTIMIZED)
// ============================================================

// ---- Utility ----
function formatBytes(b) {
    if (b < 1024) return b + ' بايت';
    if (b < 1024 * 1024) return (b / 1024).toFixed(1) + ' KB';
    return (b / (1024 * 1024)).toFixed(2) + ' MB';
}

function escHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function sanitizeURL(url) {
    try {
        const u = new URL(url);
        return ['http:', 'https:'].includes(u.protocol) ? url : null;
    } catch { return null; }
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function showError(id, msg) {
    const el = document.getElementById(id);
    if (el) { el.textContent = msg; el.classList.remove('hidden'); }
}

function togglePwVis(id) {
    const el = document.getElementById(id);
    if (el) el.type = el.type === 'password' ? 'text' : 'password';
}

async function copyText(srcId, btnId) {
    try {
        const el = document.getElementById(srcId);
        if (!el) return;
        const text = el.tagName === 'CODE' ? el.textContent : el.textContent;
        await navigator.clipboard.writeText(text);
        const btn = document.getElementById(btnId);
        if (btn) { const orig = btn.textContent; btn.textContent = '✓ تم النسخ'; setTimeout(() => { btn.textContent = orig; }, 2000); }
        APP.toast('تم نسخ النص.', 'success');
    } catch (err) {
        APP.toast('تعذر نسخ النص: ' + err.message, 'error');
    }
}

function downloadText(encoded) {
    try {
        const text = decodeURIComponent(encoded);
        const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'extracted_text.txt';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 3000);
        APP.toast('تم حفظ النص.', 'success');
    } catch (err) {
        APP.toast('تعذر حفظ النص: ' + err.message, 'error');
    }
}

// ---- Detect Mobile ----
function isMobileDevice() {
    return window.innerWidth < 768 || /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

// ---- Drag & Drop ----
function onDragOver(ev, zoneId) {
    ev.preventDefault();
    document.getElementById(zoneId)?.classList.add('dz-active');
}
function onDragLeave(zoneId) {
    document.getElementById(zoneId)?.classList.remove('dz-active');
}

// ---- Carrier image (OPTIMIZED FOR MOBILE) ----
function onDropCarrier(ev) {
    ev.preventDefault();
    onDragLeave('carrier-drop');
    const file = ev.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) loadCarrierImage(file);
    else APP.toast('يرجى اختيار ملف صورة صالح.', 'error');
}

function onCarrierFileInput(ev) {
    const file = ev.target.files[0];
    if (file) loadCarrierImage(file);
}

function loadCarrierImage(file) {
    const validTypes = ['image/png', 'image/webp', 'image/jpeg', 'image/jpg'];
    if (!validTypes.includes(file.type)) {
        APP.toast('نوع الصورة غير مدعوم. يرجى استخدام PNG, JPG, أو WebP.', 'error');
        return;
    }

    if (file.size > 25 * 1024 * 1024) {
        APP.toast('حجم الصورة يتجاوز 25 MB.', 'error');
        return;
    }

    const reader = new FileReader();
    reader.onload = e => {
        const img = new Image();
        img.onload = () => {
            // ✅ تحسين للهواتف: تقليل الأبعاد إذا كانت الصورة كبيرة
            let width = img.width;
            let height = img.height;
            
            const isMobile = isMobileDevice();
            const maxDim = isMobile ? 2048 : 4096;
            
            // فقط للصور الكبيرة جداً نقوم بتصغيرها (للإخفاء فقط)
            const isExtractPage = APP.state.currentPage === 'extract';
            
            let wasResized = false;
            if (!isExtractPage && (width > maxDim || height > maxDim)) {
                if (width > height) {
                    height = Math.round((height * maxDim) / width);
                    width = maxDim;
                } else {
                    width = Math.round((width * maxDim) / height);
                    height = maxDim;
                }
                wasResized = true;
            }

            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);
            const imageData = ctx.getImageData(0, 0, width, height);

            const capacity = STEG.calculateCapacity(imageData);
            if (capacity < STEG.HEADER_SIZE + 10) {
                APP.toast('الصورة صغيرة جداً. الحد الأدنى 100×100 بكسل.', 'error');
                return;
            }

            APP.state.carrierImage = {
                file: file,
                dataURL: e.target.result,
                imageData: imageData,
                width: width,
                height: height,
                originalWidth: img.width,
                originalHeight: img.height,
                wasResized: wasResized
            };
            
            renderAll();
            const resizeMsg = wasResized ? 
                ` (تم تصغيرها من ${img.width}×${img.height} إلى ${width}×${height} لتوفير الذاكرة)` : '';
            APP.toast('✅ تم تحميل الصورة بنجاح! السعة: ' + formatBytes(capacity) + resizeMsg, 'success');
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

function removeCarrierImage() {
    APP.state.carrierImage = null;
    renderAll();
}

// ---- Hidden file ----
function onDropHiddenFile(ev) {
    ev.preventDefault();
    onDragLeave('file-drop');
    const file = ev.dataTransfer.files[0];
    if (file) loadHiddenFile(file);
}

function onHiddenFileInput(ev) {
    const file = ev.target.files[0];
    if (file) loadHiddenFile(file);
}

function loadHiddenFile(file) {
    try {
        if (!APP.state.carrierImage || !APP.state.carrierImage.imageData) {
            APP.toast('يرجى تحميل صورة حاملة أولاً.', 'warning');
            return;
        }

        const cap = STEG.calculateCapacity(APP.state.carrierImage.imageData) - STEG.HEADER_SIZE;
        if (file.size > 10 * 1024 * 1024) {
            APP.toast('الملف يتجاوز الحد الأقصى (10 MB).', 'error');
            return;
        }
        if (file.size > cap) {
            APP.toast(`حجم الملف (${formatBytes(file.size)}) يتجاوز الطاقة الاستيعابية للصورة (${formatBytes(cap)}).`, 'error');
            return;
        }
        const reader = new FileReader();
        reader.onload = e => {
            APP.state.hiddenFile = { file, bytes: new Uint8Array(e.target.result) };
            renderAll();
            APP.toast('تم تحميل الملف بنجاح!', 'success');
        };
        reader.readAsArrayBuffer(file);
    } catch (err) {
        APP.toast('حدث خطأ أثناء تحميل الملف: ' + err.message, 'error');
    }
}

// ---- URL Validation ----
function onURLInput(val) {
    APP.state.hiddenURL = val;
    const statusEl = document.getElementById('url-status');
    if (!statusEl) return;
    if (!val) { statusEl.innerHTML = ''; return; }
    const safe = sanitizeURL(val);
    statusEl.innerHTML = safe
        ? '<span class="badge-on">✓ الرابط صالح</span>'
        : '<span class="badge-off">✕ يرجى إدخال رابط صحيح (http أو https).</span>';
}

// ---- Data Type ----
function selectDataType(type) {
    APP.state.dataType = type;
    renderAll();
}

// ---- Encryption Toggle ----
function toggleEncrypt() {
    APP.state.encryptEnabled = !APP.state.encryptEnabled;
    APP.state.password = '';
    APP.state.pwConfirm = '';
    renderAll();
}

// ---- Step Navigation ----
function goHideStep(n) {
    APP.state.hideStep = n;
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function validateStep3AndNext() {
    const s = APP.state;

    if (!s.carrierImage || !s.carrierImage.imageData) {
        APP.toast('يرجى تحميل صورة حاملة أولاً.', 'warning');
        return;
    }

    const fileType = s.carrierImage.file.type;
    if (fileType === 'image/jpeg' || fileType === 'image/jpg') {
        APP.toast('⚠ تنبيه: صيغة JPG/JPEG قد تتسبب في تلف البيانات المخفية. يُفضل استخدام PNG.', 'warning');
    }

    if (s.dataType === 'text') {
        if (!s.hiddenText || !s.hiddenText.trim()) {
            APP.toast('يرجى إدخال نص للإخفاء.', 'warning');
            return;
        }
        const textBytes = new TextEncoder().encode(s.hiddenText);
        const cap = STEG.calculateCapacity(s.carrierImage.imageData) - STEG.HEADER_SIZE;
        if (textBytes.length > cap) {
            APP.toast(`النص كبير جداً (${formatBytes(textBytes.length)}) يتجاوز السعة (${formatBytes(cap)}).`, 'error');
            return;
        }
    } else if (s.dataType === 'file') {
        if (!s.hiddenFile) {
            APP.toast('يرجى اختيار ملف للإخفاء.', 'warning');
            return;
        }
        const cap = STEG.calculateCapacity(s.carrierImage.imageData) - STEG.HEADER_SIZE;
        if (s.hiddenFile.file.size > cap) {
            APP.toast(`حجم الملف (${formatBytes(s.hiddenFile.file.size)}) يتجاوز الطاقة الاستيعابية للصورة (${formatBytes(cap)}).`, 'error');
            return;
        }
    } else if (s.dataType === 'url') {
        if (!sanitizeURL(s.hiddenURL)) {
            APP.toast('يرجى إدخال رابط صحيح (http أو https).', 'error');
            return;
        }
    } else {
        APP.toast('يرجى اختيار نوع البيانات.', 'warning');
        return;
    }

    if (s.encryptEnabled) {
        const pw1 = document.getElementById('pw1')?.value || '';
        const pw2 = document.getElementById('pw2')?.value || '';
        if (!pw1) { APP.toast('يرجى إدخال كلمة مرور.', 'warning'); return; }
        if (pw1.length < 4) { APP.toast('كلمة المرور يجب أن تكون 4 أحرف على الأقل.', 'warning'); return; }
        if (pw1 !== pw2) { APP.toast('كلمتا المرور غير متطابقتين.', 'error'); return; }
        s.password = pw1;
    }
    goHideStep(4);
}

// ---- Main Hide Process ----
async function startHideProcess() {
    const s = APP.state;
    const procSection = document.getElementById('processing-section');
    
    if (procSection) {
        procSection.innerHTML = renderProcessingAnimation();
    }

    await sleep(300);

    try {
        if (!s.carrierImage || !s.carrierImage.imageData) {
            throw new Error('No carrier image loaded');
        }

        let payloadBytes;
        let filename = '';
        let type;

        updateProcessStage(0);
        await sleep(400);

        if (s.dataType === 'text') {
            payloadBytes = new TextEncoder().encode(s.hiddenText);
            type = STEG.TYPE_TEXT;
        } else if (s.dataType === 'file') {
            if (!s.hiddenFile || !s.hiddenFile.bytes) {
                throw new Error('No file loaded');
            }
            payloadBytes = s.hiddenFile.bytes;
            filename = s.hiddenFile.file.name;
            type = STEG.TYPE_FILE;
        } else if (s.dataType === 'url') {
            payloadBytes = new TextEncoder().encode(s.hiddenURL);
            type = STEG.TYPE_URL;
        } else {
            throw new Error('No data type selected');
        }

        updateProcessStage(1);
        await sleep(500);

        let flags = 0;
        if (s.encryptEnabled) {
            try {
                payloadBytes = await CRYPTO.encrypt(payloadBytes, s.password);
                flags = STEG.FLAG_ENCRYPTED;
            } catch (cryptoErr) {
                console.error('Crypto error:', cryptoErr);
                throw new Error('Encryption failed: ' + cryptoErr.message);
            }
        }

        updateProcessStage(2);
        await sleep(300);

        const cap = STEG.calculateCapacity(s.carrierImage.imageData);
        const totalSize = payloadBytes.length + STEG.HEADER_SIZE;

        if (totalSize > cap) {
            throw new Error(`CAPACITY_EXCEEDED: ${formatBytes(totalSize)} > ${formatBytes(cap)}`);
        }

        updateProcessStage(3);
        await sleep(600);

        let resultImageData;
        try {
            resultImageData = STEG.encode(
                s.carrierImage.imageData,
                type,
                payloadBytes,
                flags,
                filename
            );
        } catch (encodeErr) {
            console.error('Encode error:', encodeErr);
            throw new Error('Embedding failed: ' + encodeErr.message);
        }

        updateProcessStage(4);
        await sleep(400);

        const canvas = document.createElement('canvas');
        canvas.width = resultImageData.width;
        canvas.height = resultImageData.height;
        const ctx = canvas.getContext('2d');
        ctx.putImageData(resultImageData, 0, 0);

        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
        if (!blob) {
            throw new Error('Failed to create image blob');
        }

        if (s.resultURL) URL.revokeObjectURL(s.resultURL);
        s.resultURL = URL.createObjectURL(blob);
        s.resultBlob = blob;

        APP.addHistory({ op: 'hide', type: s.dataType, encrypted: s.encryptEnabled });
        s.hideStep = 5;

        updateProcessStage(5);
        await sleep(400);
        renderAll();
        setTimeout(() => animateSuccessCheck(), 300);
        APP.toast('✅ تم إخفاء البيانات بنجاح!', 'success');

    } catch (err) {
        console.error('Hide process error:', err);

        let msg = 'حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.';
        let details = '';
        let errorCode = err.message || '';

        if (errorCode.includes('CAPACITY_EXCEEDED')) {
            msg = '⚠ الصورة لا تحتوي على مساحة كافية لإخفاء هذه البيانات. استخدم صورة أكبر.';
            details = 'نصيحة: استخدم صورة أكبر أو قلل حجم البيانات.';
        } else if (errorCode.includes('No carrier image loaded')) {
            msg = '⚠ يرجى تحميل صورة حاملة أولاً.';
        } else if (errorCode.includes('No file loaded')) {
            msg = '⚠ يرجى اختيار ملف للإخفاء.';
        } else if (errorCode.includes('No data type selected')) {
            msg = '⚠ يرجى اختيار نوع البيانات.';
        } else if (errorCode.includes('Encryption failed')) {
            msg = '🔒 فشل التشفير. تأكد من كلمة المرور.';
        } else if (errorCode.includes('Embedding failed')) {
            msg = '⚠ فشل تضمين البيانات. تأكد من أن الصورة بصيغة PNG.';
            details = 'نصيحة: استخدم صورة PNG بدلاً من JPG.';
        } else if (errorCode.includes('INVALID_IMAGE_DATA')) {
            msg = '⚠ بيانات الصورة غير صالحة. حاول استخدام صورة PNG.';
            details = 'نصيحة: تأكد من أن الصورة سليمة وبصيغة PNG.';
        } else if (errorCode.includes('DATA_OVERFLOW')) {
            msg = '⚠ تجاوزت البيانات حدود الصورة. استخدم صورة أكبر.';
            details = 'نصيحة: استخدم صورة بدقة أعلى (أكبر من 200×200 بكسل).';
        }

        if (procSection) {
            procSection.innerHTML = `
            <div class="error-state">
                <div class="error-icon">✕</div>
                <p style="color: var(--error); font-weight: 600; margin-bottom: 0.5rem;">${msg}</p>
                ${details ? `<p style="color: var(--muted); font-size: 0.85rem; margin-bottom: 1rem;">${details}</p>` : ''}
                <button class="btn-primary" onclick="goHideStep(4)">إعادة المحاولة</button>
            </div>`;
        }
        APP.toast(msg, 'error');
    }
}

function renderProcessingAnimation() {
    const stages = ['قراءة البيانات', 'تشفير البيانات', 'فحص السعة', 'تضمين البيانات', 'تصدير الصورة', 'اكتمال'];
    return `
  <div class="process-anim" id="process-anim">
    <div class="process-title">جاري إخفاء البيانات...</div>
    ${stages.map((s, i) => `
    <div class="process-stage" id="stage-${i}">
      <div class="stage-dot"></div>
      <div class="stage-label">${s}</div>
      <div class="stage-check hidden">✓</div>
    </div>`).join('')}
    <div class="process-progress"><div class="process-fill" id="process-fill"></div></div>
  </div>`;
}

function updateProcessStage(idx) {
    try {
        for (let i = 0; i < idx; i++) {
            const st = document.getElementById(`stage-${i}`);
            if (st) { st.classList.add('done'); st.querySelector('.stage-check')?.classList.remove('hidden'); }
        }
        const cur = document.getElementById(`stage-${idx}`);
        if (cur) cur.classList.add('current');
        const fill = document.getElementById('process-fill');
        if (fill) fill.style.width = Math.round((idx / 5) * 100) + '%';
    } catch (err) {
        console.warn('Update process stage error:', err);
    }
}

// ---- Animations ----
let particleInterval;

function initParticles() {
    const wrap = document.getElementById('particles-canvas-wrap');
    if (!wrap) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'particles-canvas';
    wrap.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    let W, H, pts = [];

    function resize() {
        W = canvas.width = wrap.offsetWidth || window.innerWidth;
        H = canvas.height = wrap.offsetHeight || 400;
    }
    resize();
    window.addEventListener('resize', resize);

    for (let i = 0; i < 55; i++) {
        pts.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .4, vy: (Math.random() - .5) * .4, r: Math.random() * 2 + 1 });
    }

    function draw() {
        ctx.clearRect(0, 0, W, H);
        pts.forEach(p => {
            p.x += p.vx; p.y += p.vy;
            if (p.x < 0) p.x = W; if (p.x > W) p.x = 0;
            if (p.y < 0) p.y = H; if (p.y > H) p.y = 0;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(56,189,248,0.35)';
            ctx.fill();
        });
        pts.forEach((a, i) => {
            for (let j = i + 1; j < pts.length; j++) {
                const b = pts[j];
                const d = Math.hypot(a.x - b.x, a.y - b.y);
                if (d < 90) {
                    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
                    ctx.strokeStyle = `rgba(56,189,248,${0.12 * (1 - d / 90)})`;
                    ctx.lineWidth = 0.6; ctx.stroke();
                }
            }
        });
        requestAnimationFrame(draw);
    }
    draw();
}

function startHeroScan() {
    const line = document.getElementById('hero-scan');
    if (!line) return;
    let up = true, pos = 0;
    function tick() {
        pos += up ? 0.8 : -0.8;
        if (pos >= 100) up = false;
        if (pos <= 0) up = true;
        line.style.top = pos + '%';
        requestAnimationFrame(tick);
    }
    tick();
}

function animateDataParticles() {
    const dps = document.querySelectorAll('.dp');
    dps.forEach((dp, i) => {
        dp.style.animation = `dpFloat ${2.5 + i * 0.5}s ease-in-out infinite`;
    });
}

function animateSuccessCheck() {
    const el = document.getElementById('success-check');
    if (el) { el.classList.add('animated'); }
}

function setupScrollAnimations() {
    if (APP.state.reducedMotion) return;
    const obs = new IntersectionObserver(entries => {
        entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('in-view'); });
    }, { threshold: 0.1 });
    document.querySelectorAll('.anim-fade').forEach(el => obs.observe(el));
}
