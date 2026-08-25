// ============================================================
// app-state.js — Global state, toast, theme, routing
// ============================================================

const APP = (() => {
    // ---- State ----
    const state = {
        theme: localStorage.getItem('theme') || 'dark',
        reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        currentPage: 'home',
        // Hide wizard state
        hideStep: 1,
        carrierImage: null,        // { file, dataURL, imageData, width, height }
        dataType: null,            // 'text' | 'file' | 'url'
        hiddenText: '',
        hiddenFile: null,          // { file, bytes }
        hiddenURL: '',
        encryptEnabled: false,
        password: '',
        resultBlob: null,
        resultURL: '',
        // Extract state
        extractImage: null,
        extractedPayload: null,
        history: JSON.parse(localStorage.getItem('htar_history') || '[]')
    };

    // ---- Theme ----
    function applyTheme() {
        document.documentElement.setAttribute('data-theme', state.theme);
        localStorage.setItem('theme', state.theme);
    }

    function toggleTheme() {
        state.theme = state.theme === 'dark' ? 'light' : 'dark';
        applyTheme();
        renderAll();
    }

    // ---- Toast ----
    function toast(msg, type = 'info', duration = 3500) {
        const container = document.getElementById('toast-container');
        if (!container) return;
        const el = document.createElement('div');
        el.className = `toast toast-${type}`;
        const icon = { success: '✓', error: '✕', info: 'ℹ', warning: '⚠' }[type] || 'ℹ';
        el.innerHTML = `<span class="toast-icon">${icon}</span><span>${msg}</span>`;
        container.appendChild(el);
        requestAnimationFrame(() => el.classList.add('toast-show'));
        setTimeout(() => {
            el.classList.remove('toast-show');
            setTimeout(() => el.remove(), 400);
        }, duration);
    }

    // ---- Routing ----
    function navigate(page) {
        state.currentPage = page;
        renderAll();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // ---- History ----
    function addHistory(entry) {
        state.history.unshift({ ...entry, time: Date.now() });
        if (state.history.length > 20) state.history = state.history.slice(0, 20);
        localStorage.setItem('htar_history', JSON.stringify(state.history));
    }

    function clearHistory() {
        state.history = [];
        localStorage.removeItem('htar_history');
        toast('تم مسح السجل', 'success');
        renderAll();
    }

    // ---- Reset hide wizard ----
    function resetHide() {
        state.hideStep = 1;
        state.carrierImage = null;
        state.dataType = null;
        state.hiddenText = '';
        state.hiddenFile = null;
        state.hiddenURL = '';
        state.encryptEnabled = false;
        state.password = '';
        state.resultBlob = null;
        if (state.resultURL) { URL.revokeObjectURL(state.resultURL); state.resultURL = ''; }
    }

    function resetExtract() {
        state.extractImage = null;
        state.extractedPayload = null;
    }

    return { state, applyTheme, toggleTheme, toast, navigate, addHistory, clearHistory, resetHide, resetExtract };
})();
