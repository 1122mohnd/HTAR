// ============================================================
// app-render.js — Page renderers for each section (FIXED)
// ============================================================
function isMobileDevice() {
    return window.innerWidth < 768 || /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}
function renderAll() {
    const { state } = APP;
    try {
        APP.applyTheme();
        renderNav();
        const main = document.getElementById('main-content');
        if (!main) return;

        switch (state.currentPage) {
            case 'home': main.innerHTML = renderHome(); initHome(); break;
            case 'hide': main.innerHTML = renderHidePage(); initHide(); break;
            case 'extract': main.innerHTML = renderExtractPage(); initExtract(); break;
            case 'security': main.innerHTML = renderSecurityPage(); break;
            case 'about': main.innerHTML = renderAboutPage(); break;
            default: main.innerHTML = renderHome(); initHome();
        }
    } catch (err) {
        console.error('Render error:', err);
        APP.toast('حدث خطأ في عرض الصفحة: ' + err.message, 'error');
    }
}

// ---- NAV ----
function renderNav() {
    const { state } = APP;
    const nav = document.getElementById('navbar');
    if (!nav) return;
    const links = [
        ['home', 'الرئيسية'], ['hide', 'إخفاء البيانات'], ['extract', 'استخراج البيانات'],
        ['security', 'الأمان والخصوصية'], ['about', 'حول المشروع']
    ];
    nav.innerHTML = `
    <div class="nav-inner">
      <button class="logo-btn" onclick="APP.navigate('home')" aria-label="الصفحة الرئيسية">
        <span class="logo-icon">⬡</span>
        <span class="logo-text">الإخفاء والتشفير</span>
        <span class="logo-sub">HTAR</span>
      </button>
      <div class="nav-links" id="nav-links">
        ${links.map(([p, l]) => `<button class="nav-link ${state.currentPage === p ? 'active' : ''}" onclick="APP.navigate('${p}')">${l}</button>`).join('')}
      </div>
      <div class="nav-actions">
        <button class="theme-btn" onclick="APP.toggleTheme()" title="تغيير المظهر" aria-label="تغيير المظهر">
          <span id="theme-icon">${state.theme === 'dark' ? '☀️' : '🌙'}</span>
        </button>
        <button class="cta-btn" onclick="APP.navigate('hide')">ابدأ الآن</button>
        <button class="hamburger" id="hamburger" onclick="toggleMobileMenu()" aria-label="القائمة">☰</button>
      </div>
    </div>
    <div class="mobile-menu hidden" id="mobile-menu">
      ${links.map(([p, l]) => `<button class="mobile-link" onclick="APP.navigate('${p}');toggleMobileMenu()">${l}</button>`).join('')}
    </div>`;
}

function toggleMobileMenu() {
    const m = document.getElementById('mobile-menu');
    if (m) m.classList.toggle('hidden');
}

// ---- HOME ----
function renderHome() {
    return `
  <section class="hero">
    <div class="hero-bg-particles" id="particles-canvas-wrap"></div>
    <div class="hero-content">
      <div class="badge">🔒 الإخفاء والتشفير — Steganography & Encryption</div>
      <h1 class="hero-title">أخفِ بياناتك داخل الصور بذكاء</h1>
      <p class="hero-sub">منصة عربية حديثة لإخفاء النصوص والملفات والروابط داخل الصور واستخراجها بسهولة — معالجة محلية كاملة في متصفحك.</p>
      <div class="hero-btns">
        <button class="btn-primary" onclick="APP.navigate('hide')">ابدأ الآن</button>
        <button class="btn-ghost" onclick="document.getElementById('how-it-works').scrollIntoView({behavior:'smooth'})">كيف تعمل؟</button>
      </div>
      <p class="hero-privacy">🔒 تتم معالجة ملفاتك محليًا على جهازك قدر الإمكان، ولا يتم رفعها إلى الخادم.</p>
    </div>
    <div class="hero-visual" id="hero-visual">${renderHeroVisual()}</div>
  </section>

  <section class="trust-bar">
    <div class="trust-item"><span>🔒</span><span>معالجة محلية</span></div>
    <div class="trust-item"><span>🛡️</span><span>تشفير اختياري AES-GCM</span></div>
    <div class="trust-item"><span>🧩</span><span>تحقق من سلامة البيانات</span></div>
    <div class="trust-item"><span>🚫</span><span>لا حساب مطلوب</span></div>
  </section>

  <section class="how-it-works" id="how-it-works">
    <h2 class="section-title">كيف تعمل المنصة؟</h2>
    <p class="section-sub">ثلاث خطوات بسيطة لإخفاء بياناتك</p>
    <div class="steps-grid">
      <div class="step-card anim-fade">
        <div class="step-num">01</div>
        <div class="step-icon">🖼️</div>
        <h3>اختر الصورة</h3>
        <p>ارفع صورة بصيغة PNG أو JPG أو WebP تكون حاملة للبيانات.</p>
      </div>
      <div class="step-card anim-fade" style="animation-delay:.15s">
        <div class="step-num">02</div>
        <div class="step-icon">📦</div>
        <h3>أضف البيانات</h3>
        <p>اختر نوع البيانات (نص، ملف، رابط) وأدخلها مع خيار التشفير.</p>
      </div>
      <div class="step-card anim-fade" style="animation-delay:.3s">
        <div class="step-num">03</div>
        <div class="step-icon">⬇️</div>
        <h3>احصل على الصورة</h3>
        <p>حمّل الصورة الناتجة التي تحتوي على بياناتك المخفية.</p>
      </div>
    </div>
  </section>

  <section class="features-section">
    <h2 class="section-title">مميزات المنصة</h2>
    <div class="features-grid">
      ${[
            ['💬', 'إخفاء النصوص', 'أخفِ رسائلك وملاحظاتك داخل الصور.'],
            ['📁', 'إخفاء الملفات', 'ضمّن أي ملف داخل صورة واحدة.'],
            ['🔗', 'إخفاء الروابط', 'احتفظ بالروابط المهمة داخل الصور.'],
            ['🔍', 'استخراج البيانات', 'اكتشف واستخرج البيانات المخفية بسهولة.'],
            ['🔐', 'تشفير AES-GCM', 'شفّر البيانات قبل إخفائها لحماية مضاعفة.'],
            ['⚡', 'معالجة محلية', 'كل شيء يتم في متصفحك دون رفع الصور.'],
        ].map(([i, t, d]) => `
      <div class="feature-card anim-fade">
        <div class="feature-icon">${i}</div>
        <h3>${t}</h3>
        <p>${d}</p>
      </div>`).join('')}
    </div>
  </section>

  <section class="privacy-section">
    <div class="privacy-inner">
      <div class="privacy-text">
        <h2>الخصوصية أولًا</h2>
        <p>تصميم المنصة يضع خصوصيتك في المقام الأول. جميع عمليات الإخفاء والاستخراج تتم داخل متصفحك مباشرة.</p>
        <ul class="privacy-list">
          <li>✓ لا يتم رفع صورك إلى أي خادم</li>
          <li>✓ لا يتم تخزين كلمات المرور</li>
          <li>✓ لا يتم الاحتفاظ بمحتوى البيانات المخفية</li>
          <li>✓ لا يلزمك إنشاء حساب</li>
        </ul>
      </div>
      <div class="privacy-diagram">
        <div class="priv-box local">جهازك</div>
        <div class="priv-arrow">←</div>
        <div class="priv-box proc">معالجة محلية</div>
        <div class="priv-arrow">←</div>
        <div class="priv-box result">النتيجة</div>
      </div>
    </div>
  </section>

  ${renderFAQ()}

  <section class="cta-section">
    <h2>ابدأ الآن مجانًا</h2>
    <p>لا حساب، لا رسوم، لا رفع للخادم.</p>
    <div class="hero-btns">
      <button class="btn-primary" onclick="APP.navigate('hide')">إخفاء البيانات</button>
      <button class="btn-secondary" onclick="APP.navigate('extract')">استخراج البيانات</button>
    </div>
  </section>`;
}

function renderHeroVisual() {
    return `
  <div class="hero-image-card">
    <div class="hero-img-frame">
      <div class="img-grid-lines"></div>
      <div class="hero-img-icon">🖼️</div>
      <div class="scan-line" id="hero-scan"></div>
    </div>
    <div class="data-particles">
      <div class="dp dp1">نص</div>
      <div class="dp dp2">ملف</div>
      <div class="dp dp3">رابط</div>
      <div class="dp dp4">01</div>
    </div>
    <div class="hero-result-badge">✓ تم إخفاء البيانات</div>
  </div>`;
}

function renderFAQ() {
    const items = [
        ['ما هي تقنية Steganography؟', 'هي تقنية لإخفاء وجود البيانات بداخل ملف آخر كالصور، بحيث لا يتغير مظهر الصورة بشكل ملحوظ.'],
        ['هل يمكنني إخفاء ملف داخل صورة؟', 'نعم، تدعم المنصة إخفاء الملفات النصية والثنائية داخل صور PNG.'],
        ['هل أحتاج إلى إنشاء حساب؟', 'لا، جميع الوظائف الأساسية تعمل دون الحاجة إلى حساب.'],
        ['هل يتم رفع صوري إلى الخادم؟', 'لا. جميع عمليات الإخفاء والاستخراج تتم داخل متصفحك مباشرة.'],
        ['لماذا يفضل استخدام PNG؟', 'PNG يستخدم ضغطًا بدون فقدان للبيانات، مما يحافظ على البيانات المخفية بعد الحفظ.'],
        ['ماذا يحدث إذا فقدت كلمة المرور؟', 'لا يمكن استرداد كلمة المرور أو البيانات المشفرة. احتفظ بكلمة المرور في مكان آمن.'],
        ['ما الفرق بين التشفير والإخفاء؟', 'الإخفاء يخفي وجود البيانات، والتشفير يحمي محتواها. الجمع بينهما يوفر حماية مضاعفة.'],
        ['هل يمكن اكتشاف البيانات المخفية؟', 'توجد تقنيات Steganalysis يمكنها محاولة اكتشاف الأنماط غير الطبيعية. الإخفاء لا يوفر ضمانًا مطلقًا ضد الاكتشاف.'],
    ];
    return `
  <section class="faq-section">
    <h2 class="section-title">الأسئلة الشائعة</h2>
    <div class="faq-list">
      ${items.map(([q, a], i) => `
      <div class="faq-item" id="faq-${i}">
        <button class="faq-q" onclick="toggleFAQ(${i})" aria-expanded="false">
          <span>${q}</span><span class="faq-arrow">▼</span>
        </button>
        <div class="faq-a hidden">${a}</div>
      </div>`).join('')}
    </div>
  </section>`;
}

function toggleFAQ(i) {
    const item = document.getElementById(`faq-${i}`);
    if (!item) return;
    const ans = item.querySelector('.faq-a');
    const btn = item.querySelector('.faq-q');
    const arr = item.querySelector('.faq-arrow');
    if (!ans || !btn || !arr) return;
    const open = !ans.classList.contains('hidden');
    ans.classList.toggle('hidden', open);
    btn.setAttribute('aria-expanded', String(!open));
    arr.style.transform = open ? '' : 'rotate(180deg)';
}

// ✅ إضافة دالة initIdle (كانت مفقودة)
function initIdle() {
    // هذه الدالة كانت مفقودة وتسبب الخطأ
    // يمكن أن تكون فارغة أو تحتوي على أي تهيئة إضافية
    console.log('تم تهيئة الصفحة بنجاح');
}

function initHome() {
    try {
        if (!APP.state.reducedMotion) {
            // تأكد من وجود العناصر قبل استدعاء الدوال
            if (document.getElementById('particles-canvas-wrap')) {
                initParticles();
            }
            if (document.getElementById('hero-scan')) {
                startHeroScan();
            }
            if (document.querySelector('.dp')) {
                animateDataParticles();
            }
        }
        setupScrollAnimations();
        // استدعاء initIdle
        initIdle();
    } catch (err) {
        console.warn('Home initialization error:', err);
    }
}

function initHide() {
    // أي تهيئة إضافية لصفحة الإخفاء
    try {
        initIdle();
    } catch (err) {
        console.warn('Hide initialization error:', err);
    }
}

function initExtract() {
    // أي تهيئة إضافية لصفحة الاستخراج
    try {
        initIdle();
    } catch (err) {
        console.warn('Extract initialization error:', err);
    }
}
