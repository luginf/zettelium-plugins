// Greffon d'exemple (voir ../CLAUDE.md, "Contrat v2") - affiche la sélection courante en
// QR code ou en code-barres Code 128, sans toucher à la note. Illustre trois extensions du
// contrat : `Plugin.choices` (choix demandé à l'utilisateur après sélection du greffon),
// `action(text, cursor, selection, choice)` et un retour `{display: ...}` / `{message: ...}`
// au lieu d'un simple texte de remplacement. JS pur, sans dépendance : tourne tel quel sur
// Android (QuickJS), web (Worker) et desktop (GraalJS).
// Textes localisés : `name`, `description` et les `label` des choix peuvent être une chaîne ou un
// objet {en: "...", fr: "..."} (l'hôte prend la langue de l'application, sinon `en`) ; `action`
// reçoit la langue en 5e paramètre pour ses propres messages.
var Plugin = {
    version: "2026-11-28",
    name: { en: "Barcodes", fr: "Code-barres" },
    description: {
        en: "Shows the selection as a QR code, a Code 128 or an EAN-13 barcode.",
        fr: "Affiche la sélection en QR code, en Code 128 ou en code-barres EAN-13."
    },
    // Sélection vide : l'hôte passe le contenu du presse-papiers à la place.
    clipboardFallback: true,
    choices: [
        { id: "qr", label: "QR code" },
        { id: "code128", label: "Code 128" },
        { id: "ean13", label: "EAN-13" }
    ],
    action: function (text, cursor, selection, choice, lang) {
        var fr = lang === "fr";
        if (!selection) return { message: fr ? "Sélectionnez du texte ou copiez-le d'abord." : "Select or copy some text first." };
        var caption = selection.length > 80 ? selection.slice(0, 77) + "..." : selection;
        try {
            if (choice === "ean13") {
                var ean = Ean13.encode(selection, fr);
                return { display: { kind: "bars", title: "EAN-13", caption: ean.digits, modules: [ean.modules, ean.guards] } };
            }
            if (choice === "code128") {
                return { display: { kind: "bars", title: "Code 128", caption: caption, modules: [Code128.encode(selection, fr)] } };
            }
            return { display: { kind: "matrix", title: "QR code", caption: caption, modules: Qr.encode(selection, fr) } };
        } catch (e) {
            return { message: String(e && e.message ? e.message : e) };
        }
    }
};

// ---------------------------------------------------------------------------------------
// Code 128 (jeux A/B/C, bascule automatique). encode() renvoie une chaîne de modules
// "1"/"0" (1 = barre) ; la zone de silence est ajoutée par l'hôte.
var Code128 = (function () {
    var PATTERNS = (
        "212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 " +
        "221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 " +
        "221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 " +
        "212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 " +
        "231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 " +
        "231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 " +
        "314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 " +
        "112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 " +
        "111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 " +
        "214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 " +
        "114131 311141 411131 211412 211214 211232 2331112"
    ).split(" ");
    var START_A = 103, START_B = 104, START_C = 105, STOP = 106;
    var SWITCH_C = 99, SWITCH_B = 100, SWITCH_A = 101;

    function isDigit(c) { return c >= 48 && c <= 57; }

    function digitRun(codes, i) {
        var n = 0;
        while (i + n < codes.length && isDigit(codes[i + n])) n++;
        return n;
    }

    function encode(text, fr) {
        var codes = [];
        for (var k = 0; k < text.length; k++) {
            var c = text.charCodeAt(k);
            if (c > 127) throw new Error(fr ? "Code 128 : seuls les caractères ASCII sont supportés." : "Code 128: only ASCII characters are supported.");
            codes.push(c);
        }
        if (codes.length === 0) throw new Error(fr ? "Rien à encoder." : "Nothing to encode.");
        var values = [];
        var set = null; // 'A' | 'B' | 'C'
        var i = 0;
        while (i < codes.length) {
            var run = digitRun(codes, i);
            if (set !== "C" && run >= 4) {
                // Série impaire : le premier chiffre part dans le jeu courant (ou B au début).
                if (run % 2 === 1) {
                    if (set === null) { set = "B"; values.push(START_B); }
                    values.push(codes[i] - 32);
                    i++;
                }
                values.push(set === null ? START_C : SWITCH_C);
                set = "C";
            }
            if (set === "C") {
                if (i + 1 < codes.length && isDigit(codes[i]) && isDigit(codes[i + 1])) {
                    values.push((codes[i] - 48) * 10 + (codes[i + 1] - 48));
                    i += 2;
                    continue;
                }
                set = null; // on quitte C, le jeu A/B est choisi ci-dessous
                var back = codes[i] < 32 ? "A" : "B";
                values.push(back === "A" ? SWITCH_A : SWITCH_B);
                set = back;
            }
            var ch = codes[i];
            if (set === null) {
                // Début : A si un caractère de contrôle précède le premier minuscule.
                var firstOnly = 0;
                for (var j = i; j < codes.length; j++) {
                    if (codes[j] < 32) { firstOnly = 1; break; }
                    if (codes[j] >= 96) { firstOnly = 2; break; }
                }
                set = firstOnly === 1 ? "A" : "B";
                values.push(set === "A" ? START_A : START_B);
            }
            if (set === "A" && ch >= 96) { set = "B"; values.push(SWITCH_B); }
            else if (set === "B" && ch < 32) { set = "A"; values.push(SWITCH_A); }
            values.push(ch < 32 ? ch + 64 : ch - 32);
            i++;
        }
        var sum = values[0];
        for (var p = 1; p < values.length; p++) sum += values[p] * p;
        values.push(sum % 103);
        values.push(STOP);
        var out = "";
        for (var v = 0; v < values.length; v++) {
            var widths = PATTERNS[values[v]];
            for (var w = 0; w < widths.length; w++) {
                out += new Array(Number(widths.charAt(w)) + 1).join(w % 2 === 0 ? "1" : "0");
            }
        }
        return out;
    }

    return { encode: encode, PATTERNS: PATTERNS };
})();

// ---------------------------------------------------------------------------------------
// EAN-13 : 12 chiffres (clé de contrôle calculée) ou 13 (clé vérifiée). Les trois repères
// (début 101, milieu 01010, fin 101) encadrent les deux groupes de 6 chiffres. `guards` marque
// leurs barres : renvoyé en 2e ligne de `modules`, l'hôte les trace plus longues que les autres.
var Ean13 = (function () {
    var L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
    var PARITY = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];

    function complement(bits) {
        return bits.split("").map(function (b) { return b === "1" ? "0" : "1"; }).join("");
    }

    function reverse(bits) { return bits.split("").reverse().join(""); }

    function checkDigit(twelve) {
        var sum = 0;
        for (var i = 0; i < 12; i++) sum += Number(twelve.charAt(i)) * (i % 2 === 0 ? 1 : 3);
        return (10 - sum % 10) % 10;
    }

    function encode(text, fr) {
        var digits = text.replace(/[\s-]/g, "");
        if (!/^[0-9]{12,13}$/.test(digits)) {
            throw new Error(fr ? "EAN-13 : 12 ou 13 chiffres attendus." : "EAN-13: 12 or 13 digits expected.");
        }
        var check = checkDigit(digits);
        if (digits.length === 13 && Number(digits.charAt(12)) !== check) {
            throw new Error(fr ? "EAN-13 : clé de contrôle invalide (attendue : " + check + ")." : "EAN-13: invalid check digit (expected " + check + ").");
        }
        digits = digits.slice(0, 12) + check;
        var parity = PARITY[Number(digits.charAt(0))];
        var out = "101";
        for (var i = 1; i <= 6; i++) {
            var code = L[Number(digits.charAt(i))];
            out += parity.charAt(i - 1) === "L" ? code : reverse(complement(code));
        }
        out += "01010";
        for (var j = 7; j <= 12; j++) out += complement(L[Number(digits.charAt(j))]);
        out += "101";
        var guards = out.split("").map(function (b, k) {
            return b === "1" && (k < 3 || (k >= 45 && k < 50) || k >= 92) ? "1" : "0";
        }).join("");
        return { modules: out, guards: guards, digits: digits.charAt(0) + " " + digits.slice(1, 7) + " " + digits.slice(7) };
    }

    return { encode: encode };
})();

// ---------------------------------------------------------------------------------------
// QR code : mode octets (UTF-8), niveau de correction M, versions 1 à 40. encode() renvoie
// les lignes de la matrice ("1" = module sombre) ; la zone de silence est ajoutée par l'hôte.
var Qr = (function () {
    var ECC_PER_BLOCK = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28];
    var NUM_BLOCKS = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49];

    function utf8(str) {
        var bytes = [];
        for (var i = 0; i < str.length; i++) {
            var c = str.charCodeAt(i);
            if (c >= 0xD800 && c < 0xDC00 && i + 1 < str.length) {
                var d = str.charCodeAt(i + 1);
                if (d >= 0xDC00 && d < 0xE000) { c = 0x10000 + ((c - 0xD800) << 10) + (d - 0xDC00); i++; }
            }
            if (c < 0x80) bytes.push(c);
            else if (c < 0x800) bytes.push(0xC0 | (c >> 6), 0x80 | (c & 63));
            else if (c < 0x10000) bytes.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
            else bytes.push(0xF0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
        }
        return bytes;
    }

    function rawModules(ver) {
        var result = (16 * ver + 128) * ver + 64;
        if (ver >= 2) {
            var n = Math.floor(ver / 7) + 2;
            result -= (25 * n - 10) * n - 55;
            if (ver >= 7) result -= 36;
        }
        return result;
    }

    function dataCodewords(ver) {
        return Math.floor(rawModules(ver) / 8) - ECC_PER_BLOCK[ver] * NUM_BLOCKS[ver];
    }

    function gfMul(x, y) {
        var z = 0;
        for (var i = 7; i >= 0; i--) {
            z = (z << 1) ^ ((z >>> 7) * 0x11D);
            z ^= ((y >>> i) & 1) * x;
        }
        return z;
    }

    function rsDivisor(degree) {
        var result = [];
        for (var i = 0; i < degree - 1; i++) result.push(0);
        result.push(1);
        var root = 1;
        for (var a = 0; a < degree; a++) {
            for (var j = 0; j < degree; j++) {
                result[j] = gfMul(result[j], root);
                if (j + 1 < degree) result[j] ^= result[j + 1];
            }
            root = gfMul(root, 2);
        }
        return result;
    }

    function rsRemainder(data, divisor) {
        var result = divisor.map(function () { return 0; });
        data.forEach(function (b) {
            var factor = b ^ result.shift();
            result.push(0);
            divisor.forEach(function (coef, i) { result[i] ^= gfMul(coef, factor); });
        });
        return result;
    }

    function addEccAndInterleave(data, ver) {
        var numBlocks = NUM_BLOCKS[ver], eccLen = ECC_PER_BLOCK[ver];
        var rawCw = Math.floor(rawModules(ver) / 8);
        var numShort = numBlocks - rawCw % numBlocks;
        var shortLen = Math.floor(rawCw / numBlocks);
        var blocks = [], divisor = rsDivisor(eccLen);
        for (var i = 0, k = 0; i < numBlocks; i++) {
            var dat = data.slice(k, k + shortLen - eccLen + (i < numShort ? 0 : 1));
            k += dat.length;
            var ecc = rsRemainder(dat, divisor);
            if (i < numShort) dat.push(0);
            blocks.push(dat.concat(ecc));
        }
        var result = [];
        for (var c = 0; c < blocks[0].length; c++) {
            for (var b = 0; b < blocks.length; b++) {
                if (c !== shortLen - eccLen || b >= numShort) result.push(blocks[b][c]);
            }
        }
        return result;
    }

    function alignmentPositions(ver) {
        if (ver === 1) return [];
        var n = Math.floor(ver / 7) + 2;
        var size = ver * 4 + 17;
        var step = ver === 32 ? 26 : Math.ceil((ver * 4 + 4) / (n * 2 - 2)) * 2;
        var result = [6];
        for (var pos = size - 7; result.length < n; pos -= step) result.splice(1, 0, pos);
        return result;
    }

    function maskTest(mask, x, y) {
        switch (mask) {
            case 0: return (x + y) % 2 === 0;
            case 1: return y % 2 === 0;
            case 2: return x % 3 === 0;
            case 3: return (x + y) % 3 === 0;
            case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
            case 5: return x * y % 2 + x * y % 3 === 0;
            case 6: return (x * y % 2 + x * y % 3) % 2 === 0;
            default: return ((x + y) % 2 + x * y % 3) % 2 === 0;
        }
    }

    function penalty(m, size) {
        var score = 0, dark = 0, x, y, i;
        for (var pass = 0; pass < 2; pass++) {
            for (var a = 0; a < size; a++) {
                var line = [];
                for (var b = 0; b < size; b++) line.push(pass === 0 ? m[a][b] : m[b][a]);
                var run = 1;
                for (i = 1; i < size; i++) {
                    if (line[i] === line[i - 1]) {
                        run++;
                        if (run === 5) score += 3; else if (run > 5) score++;
                    } else run = 1;
                }
                for (i = 0; i + 10 < size; i++) {
                    var s = "";
                    for (var t = 0; t < 11; t++) s += line[i + t] ? "1" : "0";
                    if (s === "10111010000" || s === "00001011101") score += 40;
                }
            }
        }
        for (y = 0; y < size; y++) {
            for (x = 0; x < size; x++) {
                if (m[y][x]) dark++;
                if (x + 1 < size && y + 1 < size && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) score += 3;
            }
        }
        var total = size * size;
        score += (Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10;
        return score;
    }

    function build(codewords, ver, mask) {
        var size = ver * 4 + 17, m = [], fn = [], x, y, i;
        for (y = 0; y < size; y++) {
            m.push([]); fn.push([]);
            for (x = 0; x < size; x++) { m[y].push(false); fn[y].push(false); }
        }
        function setFn(px, py, dark) { m[py][px] = dark; fn[py][px] = true; }
        for (i = 0; i < size; i++) { setFn(6, i, i % 2 === 0); setFn(i, 6, i % 2 === 0); }
        function finder(cx, cy) {
            for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
                var dist = Math.max(Math.abs(dx), Math.abs(dy)), xx = cx + dx, yy = cy + dy;
                if (xx >= 0 && xx < size && yy >= 0 && yy < size) setFn(xx, yy, dist !== 2 && dist !== 4);
            }
        }
        finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
        var pos = alignmentPositions(ver), n = pos.length;
        for (i = 0; i < n; i++) for (var j = 0; j < n; j++) {
            if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) continue;
            for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) {
                setFn(pos[i] + dx, pos[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
            }
        }
        // Format (niveau M = 00) puis version : les zones sont réservées avant les données.
        var data = (0 << 3) | mask, rem = data;
        for (i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
        var bits = ((data << 10) | rem) ^ 0x5412;
        function bit(v, k) { return ((v >>> k) & 1) !== 0; }
        for (i = 0; i <= 5; i++) setFn(8, i, bit(bits, i));
        setFn(8, 7, bit(bits, 6)); setFn(8, 8, bit(bits, 7)); setFn(7, 8, bit(bits, 8));
        for (i = 9; i < 15; i++) setFn(14 - i, 8, bit(bits, i));
        for (i = 0; i < 8; i++) setFn(size - 1 - i, 8, bit(bits, i));
        for (i = 8; i < 15; i++) setFn(8, size - 15 + i, bit(bits, i));
        setFn(8, size - 8, true);
        if (ver >= 7) {
            var r = ver;
            for (i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25);
            var vbits = (ver << 12) | r;
            for (i = 0; i < 18; i++) {
                var a = size - 11 + i % 3, b = Math.floor(i / 3);
                setFn(a, b, bit(vbits, i)); setFn(b, a, bit(vbits, i));
            }
        }
        var k = 0;
        for (var right = size - 1; right >= 1; right -= 2) {
            if (right === 6) right = 5;
            for (var vert = 0; vert < size; vert++) {
                for (var jj = 0; jj < 2; jj++) {
                    var px = right - jj, upward = ((right + 1) & 2) === 0;
                    var py = upward ? size - 1 - vert : vert;
                    if (!fn[py][px] && k < codewords.length * 8) {
                        m[py][px] = bit(codewords[k >>> 3], 7 - (k & 7));
                        k++;
                    }
                }
            }
        }
        for (y = 0; y < size; y++) for (x = 0; x < size; x++) {
            if (!fn[y][x] && maskTest(mask, x, y)) m[y][x] = !m[y][x];
        }
        return m;
    }

    // `forcedMask` (0-7) sert aux tests ; absent, le masque de pénalité minimale est choisi.
    function matrix(text, forcedMask, fr) {
        var bytes = utf8(text), ver = 0, i;
        for (var v = 1; v <= 40; v++) {
            var ccBits = v <= 9 ? 8 : 16;
            if (4 + ccBits + 8 * bytes.length <= dataCodewords(v) * 8) { ver = v; break; }
        }
        if (ver === 0) throw new Error(fr ? "Texte trop long pour un QR code." : "Text too long for a QR code.");
        var bits = [];
        function push(value, count) { for (var b = count - 1; b >= 0; b--) bits.push((value >>> b) & 1); }
        push(4, 4);
        push(bytes.length, ver <= 9 ? 8 : 16);
        bytes.forEach(function (byte) { push(byte, 8); });
        var capacity = dataCodewords(ver) * 8;
        push(0, Math.min(4, capacity - bits.length));
        while (bits.length % 8 !== 0) bits.push(0);
        var data = [];
        for (i = 0; i < bits.length; i += 8) {
            var byteValue = 0;
            for (var b = 0; b < 8; b++) byteValue = (byteValue << 1) | bits[i + b];
            data.push(byteValue);
        }
        for (var pad = 0xEC; data.length < dataCodewords(ver); pad ^= 0xEC ^ 0x11) data.push(pad);
        var codewords = addEccAndInterleave(data, ver);
        if (forcedMask !== undefined) return build(codewords, ver, forcedMask);
        var best = null, bestScore = Infinity;
        for (var mask = 0; mask < 8; mask++) {
            var candidate = build(codewords, ver, mask), score = penalty(candidate, ver * 4 + 17);
            if (score < bestScore) { best = candidate; bestScore = score; }
        }
        return best;
    }

    function encode(text, fr) {
        return matrix(text, undefined, fr).map(function (row) {
            return row.map(function (dark) { return dark ? "1" : "0"; }).join("");
        });
    }

    return { encode: encode, matrix: matrix, dataCodewords: dataCodewords };
})();
