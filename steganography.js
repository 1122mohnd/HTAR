// ============================================================
// الإخفاء والتشفير — Steganography Engine (FULLY FIXED)
// LSB (Least Significant Bit) encoding with versioned payload
// ============================================================

const STEG = (() => {
    // Magic signature bytes: "HTAR" for الإخفاء والتشفير
    const MAGIC = [0x48, 0x54, 0x41, 0x52]; // HTAR
    const VERSION = 0x01;
    const TYPE_TEXT = 0x00;
    const TYPE_FILE = 0x01;
    const TYPE_URL = 0x02;
    const FLAG_ENCRYPTED = 0x01;
    const HEADER_SIZE = 83;

    // ---- CRC32 ----
    const CRC32_TABLE = (() => {
        const t = new Uint32Array(256);
        for (let i = 0; i < 256; i++) {
            let c = i;
            for (let j = 0; j < 8; j++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
            t[i] = c;
        }
        return t;
    })();

    function crc32(buf) {
        let crc = 0xFFFFFFFF;
        for (let i = 0; i < buf.length; i++) crc = CRC32_TABLE[(crc ^ buf[i]) & 0xFF] ^ (crc >>> 8);
        return (crc ^ 0xFFFFFFFF) >>> 0;
    }

    // ---- Capacity ----
    function calculateCapacity(imageData) {
        if (!imageData || !imageData.data || imageData.data.length === 0) {
            return 0;
        }
        const pixels = imageData.width * imageData.height;
        return Math.floor((pixels * 3) / 8);
    }

    // ---- Build Header ----
    function buildHeader(type, flags, payloadBytes, filename) {
        const header = new Uint8Array(HEADER_SIZE);
        header[0] = MAGIC[0]; header[1] = MAGIC[1]; header[2] = MAGIC[2]; header[3] = MAGIC[3];
        header[4] = VERSION;
        header[5] = flags;
        header[6] = type;
        const len = payloadBytes.length;
        header[7] = (len >>> 24) & 0xFF;
        header[8] = (len >>> 16) & 0xFF;
        header[9] = (len >>> 8) & 0xFF;
        header[10] = (len) & 0xFF;
        header[11] = 0; header[12] = 0; header[13] = 0; header[14] = 0;
        const checksum = crc32(payloadBytes);
        header[15] = (checksum >>> 24) & 0xFF;
        header[16] = (checksum >>> 16) & 0xFF;
        header[17] = (checksum >>> 8) & 0xFF;
        header[18] = checksum & 0xFF;
        if (filename) {
            const fnBytes = new TextEncoder().encode(filename).slice(0, 64);
            header.set(fnBytes, 19);
        }
        return header;
    }

    // ---- Helper: Extract bytes from image data (OPTIMIZED) ----
    function extractBytesFromImage(imageData, startByte, numBytes, onProgress) {
        const data = imageData.data;
        const result = new Uint8Array(numBytes);
        const totalChannels = data.length;

        let bitPosition = startByte * 8;
        const totalBits = numBytes * 8;
        let processedBits = 0;

        for (let i = 0; i < numBytes; i++) {
            let byte = 0;
            for (let bit = 7; bit >= 0; bit--) {
                const idx = bitPosition + (7 - bit);
                const pixelIndex = Math.floor(idx / 3);
                const channelIndex = idx % 3;
                const dataIdx = pixelIndex * 4 + channelIndex;

                if (dataIdx >= totalChannels) {
                    throw new Error('DATA_OVERFLOW');
                }
                byte |= (data[dataIdx] & 1) << bit;

                processedBits++;
                if (onProgress && processedBits % 1024 === 0) {
                    onProgress(processedBits, totalBits);
                }
            }
            result[i] = byte;
            bitPosition += 8;
        }

        if (onProgress) {
            onProgress(totalBits, totalBits);
        }

        return result;
    }

    // ---- Helper: Embed bytes into image data (FIXED) ----
    function embedBytesIntoImage(imageData, bytes, startByte) {
        // ✅ الطريقة الصحيحة لنسخ بيانات الصورة
        const data = new Uint8ClampedArray(imageData.data);
        const totalChannels = data.length;
        let bitPosition = startByte * 8;

        for (let i = 0; i < bytes.length; i++) {
            const byte = bytes[i];
            for (let bit = 7; bit >= 0; bit--) {
                const bitVal = (byte >> bit) & 1;
                const idx = bitPosition + (7 - bit);
                const pixelIndex = Math.floor(idx / 3);
                const channelIndex = idx % 3;
                const dataIdx = pixelIndex * 4 + channelIndex;

                if (dataIdx >= totalChannels) {
                    throw new Error('DATA_OVERFLOW');
                }
                data[dataIdx] = (data[dataIdx] & 0xFE) | bitVal;
            }
            bitPosition += 8;
        }

        return new ImageData(data, imageData.width, imageData.height);
    }

    // ---- Encode (FIXED) ----
    function encode(imageData, type, payloadBytes, flags, filename) {
        if (!imageData || !imageData.data || imageData.data.length === 0) {
            throw new Error('INVALID_IMAGE_DATA');
        }
        if (!payloadBytes || payloadBytes.length === 0) {
            throw new Error('EMPTY_PAYLOAD');
        }

        const header = buildHeader(type, flags, payloadBytes, filename);
        const combined = new Uint8Array(header.length + payloadBytes.length);
        combined.set(header, 0);
        combined.set(payloadBytes, header.length);

        const capacity = calculateCapacity(imageData);
        if (combined.length > capacity) {
            throw new Error('CAPACITY_EXCEEDED');
        }

        return embedBytesIntoImage(imageData, combined, 0);
    }

    // ---- Detect ----
    function detectPayload(imageData) {
        try {
            const header = extractHeader(imageData);
            return header !== null;
        } catch { return false; }
    }

    // ---- Extract Header (OPTIMIZED) ----
    function extractHeader(imageData) {
        if (!imageData || !imageData.data || imageData.data.length === 0) {
            return null;
        }

        const maxIdx = Math.floor(((HEADER_SIZE * 8) - 1) / 3) * 4 + 2;
        if (maxIdx >= imageData.data.length) {
            return null;
        }

        try {
            const headerBytes = extractBytesFromImage(imageData, 0, HEADER_SIZE);

            if (headerBytes[0] !== MAGIC[0] || headerBytes[1] !== MAGIC[1] ||
                headerBytes[2] !== MAGIC[2] || headerBytes[3] !== MAGIC[3]) {
                return null;
            }

            const version = headerBytes[4];
            const flags = headerBytes[5];
            const type = headerBytes[6];
            const length = (headerBytes[7] << 24) | (headerBytes[8] << 16) |
                (headerBytes[9] << 8) | headerBytes[10];
            const storedCRC = (headerBytes[15] << 24) | (headerBytes[16] << 16) |
                (headerBytes[17] << 8) | headerBytes[18];
            const filenameBytes = headerBytes.slice(19, 83);
            const nullIdx = filenameBytes.indexOf(0);
            const filename = new TextDecoder().decode(
                nullIdx >= 0 ? filenameBytes.slice(0, nullIdx) : filenameBytes
            );

            return { version, flags, type, length, storedCRC, filename };
        } catch {
            return null;
        }
    }

    // ---- Decode (OPTIMIZED) ----
    function decode(imageData, onProgress) {
        if (!imageData || !imageData.data || imageData.data.length === 0) {
            throw new Error('INVALID_IMAGE_DATA');
        }

        const header = extractHeader(imageData);
        if (!header) throw new Error('NO_PAYLOAD');

        const { flags, type, length, storedCRC, filename } = header;
        if (length < 0 || length > 50 * 1024 * 1024) throw new Error('INVALID_LENGTH');

        const totalBits = (HEADER_SIZE + length) * 8;
        const maxDataIdx = Math.floor((totalBits - 1) / 3) * 4 + 2;
        if (maxDataIdx >= imageData.data.length) {
            throw new Error('INSUFFICIENT_DATA');
        }

        const payloadBytes = extractBytesFromImage(imageData, HEADER_SIZE, length, onProgress);

        const computedCRC = crc32(payloadBytes);
        if (computedCRC !== storedCRC) throw new Error('INTEGRITY_FAILED');

        return { type, flags, payloadBytes, filename };
    }

    return {
        TYPE_TEXT, TYPE_FILE, TYPE_URL,
        FLAG_ENCRYPTED,
        calculateCapacity,
        encode,
        decode,
        detectPayload,
        extractHeader,
        crc32,
        HEADER_SIZE
    };
})();