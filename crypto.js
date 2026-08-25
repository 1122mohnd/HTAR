// ============================================================
// الإخفاء والتشفير — Crypto Module
// AES-GCM encryption + PBKDF2 key derivation via Web Crypto API
// ============================================================

const CRYPTO = (() => {
    const ITERATIONS = 100000;
    const KEY_LENGTH = 256;
    const SALT_LENGTH = 16;
    const IV_LENGTH = 12;

    async function deriveKey(password, salt) {
        const enc = new TextEncoder();
        const keyMaterial = await crypto.subtle.importKey(
            'raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']
        );
        return crypto.subtle.deriveKey(
            { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
            keyMaterial,
            { name: 'AES-GCM', length: KEY_LENGTH },
            false,
            ['encrypt', 'decrypt']
        );
    }

    // Returns Uint8Array: [salt(16) | iv(12) | ciphertext]
    async function encrypt(plainBytes, password) {
        const salt = crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
        const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
        const key = await deriveKey(password, salt);
        const cipherBuf = await crypto.subtle.encrypt(
            { name: 'AES-GCM', iv }, key, plainBytes
        );
        const cipherBytes = new Uint8Array(cipherBuf);
        const result = new Uint8Array(SALT_LENGTH + IV_LENGTH + cipherBytes.length);
        result.set(salt, 0);
        result.set(iv, SALT_LENGTH);
        result.set(cipherBytes, SALT_LENGTH + IV_LENGTH);
        return result;
    }

    // Expects Uint8Array: [salt(16) | iv(12) | ciphertext]
    async function decrypt(encBytes, password) {
        if (encBytes.length < SALT_LENGTH + IV_LENGTH + 1) throw new Error('INVALID_ENCRYPTED_DATA');
        const salt = encBytes.slice(0, SALT_LENGTH);
        const iv = encBytes.slice(SALT_LENGTH, SALT_LENGTH + IV_LENGTH);
        const cipher = encBytes.slice(SALT_LENGTH + IV_LENGTH);
        const key = await deriveKey(password, salt);
        try {
            const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher);
            return new Uint8Array(plainBuf);
        } catch {
            throw new Error('DECRYPTION_FAILED');
        }
    }

    return { encrypt, decrypt };
})();
