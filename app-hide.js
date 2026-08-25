// ============================================================
// app-hide.js — Hide Page renderer and multi-step wizard logic (FIXED)
// ============================================================

function renderHidePage() {
    const s = APP.state;
    if (s.hideStep === 5) return renderHideResult();
    return `
  <div class="page-header">
    <h1>إخفاء البيانات داخل صورة</h1>
    <p>اختر صورة وأضف البيانات التي تريد إخفاءها.</p>
    <div class="step-indicator">
      ${[['اختر الصورة', 1], ['نوع البيانات', 2], ['إدخال البيانات', 3], ['التأكيد', 4]].map(([l, n]) =>
        `<div class="step-dot ${s.hideStep >= n ? 'active' : ''} ${s.hideStep === n ? 'current' : ''}">${n}<span>${l}</span></div>`
    ).join('<div class="step-line"></div>')}
    </div>
  </div>
  <div class="page-body">
    ${s.hideStep === 1 ? renderHideStep1() :
            s.hideStep === 2 ? renderHideStep2() :
                s.hideStep === 3 ? renderHideStep3() :
                    renderHideStep4()}
  </div>`;
}

function renderHideStep1() {
    const s = APP.state;
    return `
  <div class="wizard-card">
    <h2 class="wizard-title">الخطوة 1: اختر صورة الحاملة</h2>
    ${s.carrierImage ? `
    <div class="image-preview-box">
      <img src="${s.carrierImage.dataURL}" alt="الصورة المختارة" class="preview-img"/>
      <div class="image-info">
        <div class="info-row"><span>الاسم</span><span>${s.carrierImage.file.name}</span></div>
        <div class="info-row"><span>الحجم</span><span>${formatBytes(s.carrierImage.file.size)}</span></div>
        <div class="info-row"><span>الأبعاد</span><span>${s.carrierImage.width} × ${s.carrierImage.height} بكسل</span></div>
        <div class="info-row"><span>الطاقة الاستيعابية</span><span>${formatBytes(STEG.calculateCapacity(s.carrierImage.imageData))}</span></div>
      </div>
      <button class="btn-ghost btn-small" onclick="removeCarrierImage()">✕ إزالة الصورة</button>
    </div>
    <button class="btn-primary btn-full" onclick="goHideStep(2)">التالي ←</button>
    ` : `
    <div class="dropzone" id="carrier-drop" ondragover="onDragOver(event,'carrier-drop')" ondragleave="onDragLeave('carrier-drop')" ondrop="onDropCarrier(event)">
      <div class="dz-icon">🖼️</div>
      <p class="dz-main">اسحب الصورة إلى هنا</p>
      <p class="dz-sub">أو</p>
      <label class="btn-secondary" for="carrier-input">اختر صورة من جهازك</label>
      <input type="file" id="carrier-input" accept="image/png,image/jpeg,image/webp" class="sr-only" onchange="onCarrierFileInput(event)"/>
      <p class="dz-hint">PNG · JPG · WebP · الحد الأقصى 25 MB</p>
    </div>`}
  </div>`;
}

function renderHideStep2() {
    const s = APP.state;
    return `
  <div class="wizard-card">
    <h2 class="wizard-title">الخطوة 2: ما نوع البيانات التي تريد إخفاءها؟</h2>
    <div class="data-type-grid">
      ${[['text', '💬', 'نص', 'إخفاء رسالة أو نص سري داخل الصورة.'],
        ['file', '📁', 'ملف', 'إخفاء ملف داخل الصورة.'],
        ['url', '🔗', 'رابط', 'إخفاء رابط URL داخل الصورة.']].map(([t, i, n, d]) => `
      <button class="data-type-card ${s.dataType === t ? 'selected' : ''}" onclick="selectDataType('${t}')">
        <div class="dt-icon">${i}</div>
        <h3>${n}</h3>
        <p>${d}</p>
      </button>`).join('')}
    </div>
    <div class="wizard-nav">
      <button class="btn-ghost" onclick="goHideStep(1)">→ السابق</button>
      <button class="btn-primary" onclick="goHideStep(3)" ${!s.dataType ? 'disabled' : ''}>التالي ←</button>
    </div>
  </div>`;
}

function renderHideStep3() {
    const s = APP.state;
    const encSection = `
  <div class="encrypt-section">
    <div class="toggle-row">
      <div>
        <strong>تشفير البيانات قبل إخفائها</strong>
        <p class="muted">سيتم تشفير البيانات باستخدام AES-GCM قبل إخفائها داخل الصورة.</p>
      </div>
      <button class="toggle-switch ${s.encryptEnabled ? 'on' : ''}" onclick="toggleEncrypt()" role="switch" aria-checked="${s.encryptEnabled}"></button>
    </div>
    ${s.encryptEnabled ? `
    <div class="password-fields anim-fade">
      <label class="field-label" for="pw1">كلمة المرور</label>
      <div class="pw-wrap"><input type="password" id="pw1" class="text-input" placeholder="أدخل كلمة مرور قوية" oninput="APP.state.password=this.value"/><button class="pw-eye" onclick="togglePwVis('pw1')">👁</button></div>
      <label class="field-label" for="pw2">تأكيد كلمة المرور</label>
      <div class="pw-wrap"><input type="password" id="pw2" class="text-input" placeholder="أعد إدخال كلمة المرور" oninput="APP.state.pwConfirm=this.value"/><button class="pw-eye" onclick="togglePwVis('pw2')">👁</button></div>
    </div>` : ''}
  </div>`;

    let dataInput = '';
    if (s.dataType === 'text') {
        dataInput = `
    <label class="field-label" for="hidden-text">النص المراد إخفاؤه</label>
    <textarea id="hidden-text" class="text-area" rows="6" maxlength="500000" placeholder="اكتب النص الذي تريد إخفاءه هنا..." oninput="APP.state.hiddenText=this.value;document.getElementById('char-count').textContent=this.value.length">${s.hiddenText}</textarea>
    <p class="char-count">عدد الأحرف: <span id="char-count">${s.hiddenText.length}</span></p>`;
    } else if (s.dataType === 'file') {
        // ✅ حساب السعة بشكل صحيح
        let cap = 0;
        if (s.carrierImage && s.carrierImage.imageData) {
            cap = STEG.calculateCapacity(s.carrierImage.imageData) - STEG.HEADER_SIZE;
        }
        dataInput = `
    <div class="dropzone" id="file-drop" ondragover="onDragOver(event,'file-drop')" ondragleave="onDragLeave('file-drop')" ondrop="onDropHiddenFile(event)">
      ${s.hiddenFile ? `
      <div class="file-preview">
        <div class="file-icon">📄</div>
        <div class="file-info">
          <strong>${s.hiddenFile.file.name}</strong>
          <span>${formatBytes(s.hiddenFile.file.size)}</span>
          <span>${s.hiddenFile.file.type || 'unknown'}</span>
        </div>
        <button class="btn-ghost btn-small" onclick="APP.state.hiddenFile=null;renderAll()">✕</button>
      </div>
      <div class="capacity-bar">
        <label>الطاقة الاستيعابية</label>
        ${renderCapacityBar(s.hiddenFile.file.size, cap)}
      </div>` : `
      <div class="dz-icon">📁</div>
      <p class="dz-main">اسحب الملف الذي تريد إخفاءه هنا</p>
      <p class="dz-sub">أو</p>
      <label class="btn-secondary" for="file-input">اختر ملفًا</label>
      <input type="file" id="file-input" class="sr-only" onchange="onHiddenFileInput(event)"/>
      <p class="dz-hint">الحد الأقصى: ${formatBytes(cap)}</p>`}
    </div>`;
    } else if (s.dataType === 'url') {
        dataInput = `
    <label class="field-label" for="hidden-url">الرابط المراد إخفاؤه</label>
    <input type="url" id="hidden-url" class="text-input" placeholder="https://example.com" value="${s.hiddenURL}" oninput="onURLInput(this.value)"/>
    <div id="url-status" class="url-status"></div>`;
    }

    return `
  <div class="wizard-card">
    <h2 class="wizard-title">الخطوة 3: إدخال البيانات</h2>
    <div class="data-input-section">${dataInput}</div>
    ${encSection}
    <div class="wizard-nav">
      <button class="btn-ghost" onclick="goHideStep(2)">→ السابق</button>
      <button class="btn-primary" onclick="validateStep3AndNext()">التالي ←</button>
    </div>
  </div>`;
}

function renderCapacityBar(used, total) {
    // تجنب القسمة على صفر
    if (total <= 0) {
        return `<div class="cap-bar-wrap"><p class="error-msg">⚠ يرجى تحميل صورة أولاً.</p></div>`;
    }
    const pct = Math.min(100, Math.round((used / total) * 100));
    const color = pct > 90 ? 'var(--error)' : pct > 70 ? 'var(--warning)' : 'var(--accent)';
    return `
  <div class="cap-bar-wrap">
    <div class="cap-bar"><div class="cap-fill" style="width:${pct}%;background:${color}"></div></div>
    <div class="cap-labels"><span>${formatBytes(used)} مستخدم</span><span>${formatBytes(total)} متاح</span></div>
    ${pct >= 100 ? `<p class="error-msg">⚠ حجم البيانات أكبر من الطاقة الاستيعابية للصورة!</p>` : ''}
  </div>`;
}

function renderHideStep4() {
    const s = APP.state;
    const dataDesc = s.dataType === 'text' ? `نص | ${s.hiddenText.length} حرف`
        : s.dataType === 'file' ? `ملف | ${s.hiddenFile?.file.name}`
            : `رابط | ${s.hiddenURL}`;
    return `
  <div class="wizard-card">
    <h2 class="wizard-title">الخطوة 4: تأكيد العملية</h2>
    <div class="confirm-summary">
      <div class="info-row"><span>الصورة الحاملة</span><span>${s.carrierImage.file.name}</span></div>
      <div class="info-row"><span>نوع البيانات</span><span>${dataDesc}</span></div>
      <div class="info-row"><span>التشفير</span><span class="${s.encryptEnabled ? 'badge-on' : 'badge-off'}">${s.encryptEnabled ? 'مُفعّل' : 'غير مُفعّل'}</span></div>
    </div>
    <div id="processing-section">
      <button class="btn-primary btn-full btn-glow" onclick="startHideProcess()">
        <span>🔒 إخفاء البيانات</span>
      </button>
    </div>
    <div class="wizard-nav">
      <button class="btn-ghost" onclick="goHideStep(3)">→ السابق</button>
    </div>
  </div>`;
}

function renderHideResult() {
    const s = APP.state;
    return `
  <div class="page-header">
    <div class="success-checkmark" id="success-check">✓</div>
    <h1>تم إخفاء البيانات بنجاح</h1>
    <p>صورتك جاهزة للتحميل.</p>
  </div>
  <div class="result-section">
    <div class="result-images">
      <div class="result-img-card">
        <p>الصورة الأصلية</p>
        <img src="${s.carrierImage.dataURL}" alt="الصورة الأصلية"/>
      </div>
      <div class="result-img-card result-new">
        <p>الصورة الناتجة</p>
        <img src="${s.resultURL}" alt="الصورة الناتجة" id="result-img"/>
        <div class="result-glow"></div>
      </div>
    </div>
    <div class="result-info">
      <div class="info-row"><span>الصيغة</span><span>PNG (بدون فقدان)</span></div>
      <div class="info-row"><span>نوع البيانات المخفية</span><span>${s.dataType === 'text' ? 'نص' : s.dataType === 'file' ? 'ملف' : 'رابط'}</span></div>
      <div class="info-row"><span>التشفير</span><span>${s.encryptEnabled ? 'AES-GCM' : 'لا يوجد'}</span></div>
    </div>
    <div class="result-actions">
      <a href="${s.resultURL}" download="hidden_data_${Date.now()}.png" class="btn-primary" id="download-btn">⬇ تحميل الصورة الناتجة</a>
      <button class="btn-secondary" onclick="APP.resetHide();APP.navigate('hide')">إخفاء بيانات أخرى</button>
      <button class="btn-ghost" onclick="APP.navigate('extract')">استخراج البيانات</button>
    </div>
  </div>`;
}

// ---- Security & About pages ----
function renderSecurityPage() {
    return `
  <div class="page-header"><h1>الأمان والخصوصية</h1><p>فهم تقنية الإخفاء والتشفير</p></div>
  <div class="security-content">
    ${[
            ['🔍', 'ما هي تقنية Steganography؟', 'هي فن وعلم إخفاء المعلومات داخل وسائط أخرى كالصور والأصوات والفيديوهات، بحيث لا يلاحظ المراقب العادي وجود أي بيانات مخفية. تختلف عن التشفير في أنها تخفي وجود الرسالة، لا مجرد محتواها.'],
            ['🔐', 'ما الفرق بين الإخفاء والتشفير؟', 'الإخفاء يخفي وجود البيانات؛ التشفير يحمي محتواها. الجمع بينهما (كما تفعل هذه المنصة) يوفر حماية مضاعفة: حتى لو اكتُشفت البيانات المخفية، تظل محمية بالتشفير.'],
            ['🖼️', 'لماذا نستخدم PNG؟', 'PNG يستخدم ضغطًا بدون فقدان للبيانات (Lossless)، مما يعني أن البيانات المخفية في وحدات البكسل لا تتأثر بعد الحفظ. أما JPEG فيستخدم ضغطًا بفقدان للبيانات يدمر البيانات المخفية.'],
            ['⚠️', 'هل تصبح الصورة آمنة تمامًا؟', 'لا. إخفاء البيانات لا يوفر ضمانًا مطلقًا. توجد تقنيات Steganalysis يمكنها محاولة اكتشاف الأنماط غير الطبيعية في الصور. للحماية القصوى، استخدم التشفير مع الإخفاء.'],
            ['🧩', 'ماذا يحدث إذا تم تعديل الصورة؟', 'أي تعديل على الصورة (مثل إعادة الضغط أو القص) قد يدمر البيانات المخفية. المنصة تتحقق من سلامة البيانات عند الاستخراج وتُبلّغك إذا تعرضت للتلف.'],
            ['🛡️', 'كيف يعمل التشفير في المنصة؟', 'تستخدم المنصة خوارزمية AES-GCM مع اشتقاق المفتاح بواسطة PBKDF2 (100,000 تكرار). يتم كل ذلك داخل المتصفح باستخدام Web Crypto API القياسية.'],
        ].map(([i, t, d]) => `
    <div class="security-card anim-fade">
      <div class="sec-icon">${i}</div>
      <div><h3>${t}</h3><p>${d}</p></div>
    </div>`).join('')}
    <div class="steg-warning">
      <strong>⚠ تنبيه تقني</strong>
      <p>إخفاء البيانات لا يعني أن الصورة غير قابلة للتحليل. توجد تقنيات Steganalysis يمكن استخدامها لمحاولة اكتشاف الأنماط غير الطبيعية. للحماية الأفضل: استخدم التشفير دائمًا مع الإخفاء.</p>
    </div>
  </div>`;
}

function renderAboutPage() {
    return `
  <div class="page-header"><h1>حول المشروع</h1><p>الإخفاء والتشفير — HTAR</p></div>
  <div class="about-content">
    <div class="about-card">
      <h2>ما هذا المشروع؟</h2>
      <p>الإخفاء والتشفير هي منصة عربية تقنية تعليمية تهدف إلى إتاحة تقنية Steganography لمستخدمي اللغة العربية بواجهة سهلة وآمنة.</p>
      <p>جميع العمليات تتم داخل المتصفح دون رفع أي بيانات إلى خوادم خارجية.</p>
    </div>
    <div class="about-card">
      <h2>التقنيات المستخدمة</h2>
      <ul>
        <li>LSB Steganography (Least Significant Bit)</li>
        <li>AES-GCM Encryption (Web Crypto API)</li>
        <li>PBKDF2 Key Derivation</li>
        <li>CRC32 Integrity Verification</li>
        <li>HTML5 Canvas API</li>
        <li>File & Blob APIs</li>
      </ul>
    </div>
    <div class="about-card">
      <h2>إخلاء المسؤولية</h2>
      <p>هذه المنصة مشروع تعليمي وتقني. لا تستخدمها في أي نشاط غير مشروع. الإخفاء والتشفير لا يوفران أمانًا مطلقًا.</p>
    </div>
  </div>`;
}