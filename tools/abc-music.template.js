// ABC music plugin for Zettelium (see ../CLAUDE.md, "ABC study" and "Contract v2"). Shows an ABC
// notation tune as a score and plays it. The page is rendered by the host in an isolated HTML
// view (display kind "html"): abcjs draws the score, a tiny oscillator synth plays it (no
// soundfont, no network).
//
// GENERATED FILE: edit tools/abc-music.template.js and run tools/build-abc-music.py, which
// embeds abcjs (MIT, https://www.abcjs.net/) at the end of this file.
//
// The tablature mode (score only / guitar / mandolin-violin) and the zoom are controls of the page.
//
// Usage: select an ABC tune (or put the cursor inside a tune: a block that starts with an
// "X:" line and ends at the first blank line or code fence), then run the plugin.
var Plugin = {
    name: { en: "ABC music", fr: "Partition ABC" },
    description: {
        en: "Shows the ABC notation tune at the cursor (or the selection) as a score and plays it.",
        fr: "Affiche en partition la tablature ABC sous le curseur (ou la sélection) et la joue."
    },
    action: function (text, cursor, selection, choice, lang) {
        var fr = lang === "fr";
        var abc = selection && selection.trim() ? selection : findTune(text, cursor);
        if (!abc) {
            return { message: fr
                ? "Sélectionnez de l'ABC, ou placez le curseur dans une partition (bloc commençant par X:)."
                : "Select some ABC, or put the cursor inside a tune (a block starting with X:)." };
        }
        abc = abc.replace(/\r/g, "").trim();
        var hasX = /^X:/m.test(abc), hasK = /^K:/m.test(abc);
        if (!hasK) {
            if (hasX) return { message: fr ? "Champ K: (tonalité) manquant." : "Missing K: (key) field." };
            abc = "X:1\nK:C\n" + abc;
        } else if (!hasX) {
            abc = "X:1\n" + abc;
        }
        var title = /^T:\s*(.+)$/m.exec(abc);
        var labels = fr
            ? { play: "Lecture", pause: "Pause", stop: "Arrêt", tempo: "Tempo", error: "Partition illisible.", transpose: "Transposer",
                modes: { score: "Partition seule", guitar: "+ tablature guitare", violin: "+ tablature mandoline / violon", whistle: "+ tablature tin whistle (Ré)", whistleC: "+ tablature tin whistle (Do)", ocarina12: "+ tablature ocarina 12 trous (La)", ocarina6: "+ tablature ocarina 6 trous (Do)" } }
            : { play: "Play", pause: "Pause", stop: "Stop", tempo: "Tempo", error: "Unreadable tune.", transpose: "Transpose",
                modes: { score: "Score only", guitar: "+ guitar tablature", violin: "+ mandolin / violin tablature", whistle: "+ tin whistle tablature (D)", whistleC: "+ tin whistle tablature (C)", ocarina12: "+ 12-hole ocarina tablature (A)", ocarina6: "+ 6-hole ocarina tablature (C)" } };
        return { display: { kind: "html", title: title ? title[1] : "ABC", html: page(abc, labels) } };
    }
};

// Tune around the cursor: from the nearest "X:" line above to the next blank line or fence.
function findTune(text, cursor) {
    var lines = text.split("\n"), pos = 0, cursorLine = 0, i;
    for (i = 0; i < lines.length; i++) {
        if (cursor <= pos + lines[i].length) { cursorLine = i; break; }
        pos += lines[i].length + 1;
        cursorLine = i;
    }
    var start = -1;
    for (i = cursorLine; i >= 0; i--) {
        if (/^X:/.test(lines[i])) { start = i; break; }
        if (i < cursorLine && (lines[i].trim() === "" || /^```/.test(lines[i]))) break;
    }
    if (start < 0) return null;
    var end = start + 1;
    while (end < lines.length && lines[end].trim() !== "" && !/^```/.test(lines[end])) end++;
    if (cursorLine >= end) return null;
    return lines.slice(start, end).join("\n");
}

function page(abc, labels) {
    // Data goes through JSON with "<" escaped so it can never close the script element.
    var data = function (v) { return JSON.stringify(v).replace(/</g, "\\u003c"); };
    return "<style>"
        + "body{font-family:sans-serif;margin:0;padding:8px;background:#fff;color:#000}"
        + "#bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px}"
        + "button{font-size:16px;padding:10px 16px;border:1px solid #888;border-radius:6px;background:#eee}"
        + "select{font-size:16px;padding:9px 6px}#trans{display:flex;gap:4px}#tempo{flex:1;min-width:120px}#err{color:#b00;display:none}"
        + "</style>"
        + "<div id=bar><button id=play></button><button id=stop></button><select id=tab></select><button id=zout>-</button><button id=zin>+</button>"
        + "<span id=trans><button id=odn></button><button id=tdn></button><button id=tval></button><button id=tup></button><button id=oup></button></span>"
        + "<label>" + labels.tempo + " <input id=tempo type=range min=50 max=150 value=100 step=5></label></div>"
        + "<p id=err></p><div id=paper></div>"
        + "<script>" + ABCJS_SOURCE + "</script>"
        + "<script>(" + app.toString() + ")(" + data(abc) + "," + data(labels) + ")</script>";
}

// Runs inside the host's HTML view (not in the plugin sandbox).
function app(abc, L) {
    var $ = function (id) { return document.getElementById(id); };
    var playBtn = $("play"), stopBtn = $("stop"), tempoInput = $("tempo");
    playBtn.textContent = L.play;
    stopBtn.textContent = L.stop;
    // Tablature (abcjs): mandolin and violin share the same tuning (G D A E).
    var tabs = {
        guitar: [{ instrument: "guitar", label: "Guitar (%T)", tuning: ["E,", "A,", "D", "G", "B", "e"] }],
        violin: [{ instrument: "violin", label: "Mandolin / violin (%T)", tuning: ["G,", "D", "A", "e"] }]
    };
    // Tin whistle (D or C) tablature: abcjs has none, so each note gets a text annotation below it with a
    // column of holes (top to bottom). Holes: closed = filled circle, open = empty circle; first line
    // marks the octave. The fingerings are the same for every key; only the lowest note
    // changes: D whistle = ABC "D" (MIDI 62), C whistle = ABC "C" (MIDI 60); second octave 12 semitones
    // higher. Only the major scale plus the flat seventh (cross fingering) is known: other notes show "?".
    var WHISTLE = { 0: "111111", 2: "111110", 4: "111100", 5: "111000", 7: "110000", 9: "100000", 10: "011000", 11: "000000" };
    function whistleText(midi, base) {
        var octave = Math.floor((midi - base) / 12);
        var rel = midi - base - 12 * octave;
        var holes = WHISTLE[rel];
        if (octave < 0 || octave > 1 || !holes) return "?";
        if (octave === 1 && rel === 0) holes = "011111";
        var lines = [octave === 1 ? "+" : "\u00b7"];
        for (var i = 0; i < 6; i++) lines.push(holes.charAt(i) === "1" ? "\u25cf" : "\u25cb");
        return lines.join("\\n");
    }
    // Ocarina tablatures (12 holes: STL Ocarina chart; 6 holes: C ocarina chart; absolute pitches). Each note gets a small hole diagram: closed = filled circle, open =
    // empty circle, half-covered = half circle. Notes outside the charts show "?".
    var NBSP = "\u00a0", ON = "\u25cf", OFF = "\u25cb", HALF = "\u25d0", ON_SMALL = "\u2022", OFF_SMALL = "\u25e6";
    // 12 holes, per MIDI pitch (A4 to F6), as 12 digits in the order L1 L2 L3 L4 Ls Rs R1 R2 R3 R4 Th Pk
    // (L = left hand 4 holes, s = small hole, R = right hand 4 holes, Th/Pk = lower holes).
    var OCARINA12 = {
        69: "111111111111", 70: "111110111111", 71: "111101111111", 72: "111100111111", 73: "111101110111",
        74: "111100110111", 75: "111101100111", 76: "111100100111", 77: "111100000111", 78: "111100010011",
        79: "111100000011", 80: "110100010011", 81: "110100000011", 82: "100100010011", 83: "100100000011",
        84: "000100000011", 85: "000100010010", 86: "000100000010", 87: "000100010000", 88: "000100000000",
        89: "000000000000"
    };
    // The 12-hole ocarina lowest note (all holes closed) is the A below middle C (A3), an octave under
    // the A4 of the STL chart.
    var OCARINA12_SHIFT = 12;
    // The diagrams are drawn as SVG after rendering (decorateOcarina): the annotation only carries a
    // token ("\u03a9" + kind + ":" + table key) plus blank lines that reserve the vertical space.
    var TOKEN = "\u03a9";
    function reserved(token, lines) {
        var out = token;
        for (var i = 1; i < lines; i++) out += "\\n" + NBSP;
        return out;
    }
    function ocarina12Text(midi) {
        var key = midi + OCARINA12_SHIFT;
        return OCARINA12[key] ? reserved(TOKEN + "12:" + key, 7) : "?";
    }
    // 6 holes (C5 to E6): 4 front holes (top-left, top-right, bottom-left, bottom-right; 2 = half) then
    // the two thumb holes.
    var OCARINA6 = {
        72: "1111" + "11", 73: "1211" + "11", 74: "1011" + "11", 75: "1112" + "11", 76: "1110" + "11",
        77: "1010" + "11", 78: "1101" + "11", 79: "0011" + "11", 80: "0110" + "11", 81: "0010" + "11",
        82: "0001" + "11", 83: "0100" + "11", 84: "0000" + "11", 85: "0001" + "10", 86: "0000" + "10",
        87: "0001" + "00", 88: "0000" + "00"
    };
    function ocarina6Text(midi) {
        return OCARINA6[midi] ? reserved(TOKEN + "6:" + midi, 5) : "?";
    }
    var SVGNS = "http://www.w3.org/2000/svg";
    function svgEl(name, attrs) {
        var e = document.createElementNS(SVGNS, name);
        for (var k in attrs) e.setAttribute(k, attrs[k]);
        return e;
    }
    // state: "1" closed, "0" open, "2" half covered (left half filled).
    function hole(g, cx, cy, r, state) {
        g.appendChild(svgEl("circle", { cx: cx, cy: cy, r: r, fill: state === "1" ? "#000" : "#fff", stroke: "#000", "stroke-width": 0.8 }));
        if (state === "2") {
            g.appendChild(svgEl("path", { d: "M " + cx + " " + (cy - r) + " A " + r + " " + r + " 0 0 0 " + cx + " " + (cy + r) + " Z", fill: "#000" }));
        }
    }
    function line(g, x1, y1, x2, y2) {
        g.appendChild(svgEl("line", { x1: x1, y1: y1, x2: x2, y2: y2, stroke: "#000", "stroke-width": 0.8 }));
    }
    // Diagram of one note, origin = top left of the box. Holes of a hand are close together, the two
    // columns are staggered, the small holes sit between them, a line separates the lower holes.
    function ocarina12Diagram(h) {
        var g = svgEl("g", {}), Xl = 6, Xr = 17, P = 7.5, R = 3;
        g.appendChild(svgEl("rect", { x: 0.4, y: 0.4, width: 23.2, height: 55.2, rx: 3, fill: "none", stroke: "#000", "stroke-width": 0.8 }));
        // right hand R3 R2 R1 R4 (indexes 8 7 6 9), left hand L4 L3 L2 L1 (3 2 1 0)
        [8, 7, 6, 9].forEach(function (i, n) { hole(g, Xr, 6 + n * P, R, h.charAt(i)); });
        [3, 2, 1, 0].forEach(function (i, n) { hole(g, Xl, 9 + n * P, R, h.charAt(i)); });
        hole(g, 11.9, 19.6, 1.7, h.charAt(5));  // Rs: just touches the 3rd right hole
        hole(g, 11.1, 25.3, 1.7, h.charAt(4));  // Ls: just touches the 3rd left hole
        line(g, 0.4, 39, 23.6, 39);
        hole(g, Xr, 45, R, h.charAt(10));       // Th (right)
        hole(g, Xl, 48.5, R, h.charAt(11));     // Pk (left)
        return g;
    }
    function ocarina6Diagram(h) {
        var g = svgEl("g", {}), R = 3.2;
        g.appendChild(svgEl("rect", { x: 0.4, y: 0.4, width: 23.2, height: 31.2, rx: 3, fill: "none", stroke: "#000", "stroke-width": 0.8 }));
        hole(g, 6, 6, R, h.charAt(0)); hole(g, 17, 6, R, h.charAt(1));
        hole(g, 6, 13.5, R, h.charAt(2)); hole(g, 17, 13.5, R, h.charAt(3));
        line(g, 0.4, 20, 23.6, 20);
        hole(g, 6, 26, 2.2, h.charAt(4)); hole(g, 17, 26, 2.2, h.charAt(5));
        return g;
    }
    // Replaces the token annotations (and the blank lines reserving their space) by SVG diagrams.
    function decorateOcarina() {
        var notes = document.querySelectorAll("#paper svg g.abcjs-note"), jobs = [], lowest = {};
        Array.prototype.forEach.call(notes, function (note) {
            var token = null, mine = [];
            Array.prototype.forEach.call(note.querySelectorAll("text.abcjs-annotation"), function (t) {
                var c = t.textContent;
                if (c.charAt(0) === TOKEN) { token = c; mine.push(t); }
                else if (c.replace(/\u00a0/g, "") === "") mine.push(t);
            });
            var m = token && /^\u03a9(\d+):(\d+)$/.exec(token);
            var h = m && (m[1] === "12" ? OCARINA12[m[2]] : OCARINA6[m[2]]);
            if (!h) return;
            var top = Infinity;
            mine.forEach(function (t) { top = Math.min(top, Number(t.getAttribute("y"))); });
            var line = (/abcjs-l(\d+)/.exec(note.getAttribute("class")) || [0, 0])[1];
            // Annotations follow the pitch: align all the diagrams of a staff line on the lowest one.
            lowest[line] = Math.max(lowest[line] === undefined ? -Infinity : lowest[line], top);
            jobs.push({ note: note, mine: mine, kind: m[1], h: h, line: line, x: Number(mine[0].getAttribute("x")) });
        });
        jobs.forEach(function (job) {
            var diagram = job.kind === "12" ? ocarina12Diagram(job.h) : ocarina6Diagram(job.h), s = 1.05;
            // Note head centre is about 5 units right of the annotation origin; the box is 24 wide.
            diagram.setAttribute("transform", "translate(" + (job.x + 5 - 12 * s) + "," + (lowest[job.line] - 6) + ") scale(" + s + ")");
            job.mine.forEach(function (t) { t.parentNode.removeChild(t); });
            job.note.appendChild(diagram);
        });
    }
    // Annotation text per tablature mode that is drawn by this page (abcjs has none for these).
    var NOTE_TEXT = {
        whistle: function (m) { return whistleText(m, 62); },
        whistleC: function (m) { return whistleText(m, 60); },
        ocarina12: ocarina12Text,
        ocarina6: ocarina6Text
    };
    function annotatedAbc(source, textFor, shift) {
        var first = ABCJS.parseOnly(source)[0];
        if (!first) return source;
        var pitchAt = {};
        first.setUpAudio({}).tracks.forEach(function (track) {
            track.forEach(function (n) {
                if (n.cmd === "note" && pitchAt[n.startChar] === undefined) pitchAt[n.startChar] = n.pitch;
            });
        });
        var out = source;
        Object.keys(pitchAt).map(Number).sort(function (a, b) { return b - a; }).forEach(function (pos) {
            out = out.slice(0, pos) + '"_' + textFor(pitchAt[pos] + shift) + '"' + out.slice(pos);
        });
        // Monospace so the circles line up in columns.
        return "%%annotationfont monospace 8\n" + out;
    }

    var tabSelect = $("tab");
    ["score", "guitar", "violin", "whistle", "whistleC", "ocarina12", "ocarina6"].forEach(function (id) {
        var option = document.createElement("option");
        option.value = id;
        option.textContent = L.modes[id];
        tabSelect.appendChild(option);
    });
    tabSelect.value = "score";

    // Zoom = staff width: a wider staff fits more measures per line with smaller notes.
    var zoomSteps = [0.5, 0.65, 0.8, 1, 1.25, 1.6, 2, 2.5, 3.2], zoomIndex = 3;

    // Live transposition in semitones: the score (and tablatures) are redrawn, playback follows.
    var transpose = 0;
    function updateTranspose() {
        $("tval").textContent = (transpose > 0 ? "+" : "") + transpose;
        $("trans").title = L.transpose;
    }
    $("odn").textContent = "-8";
    $("oup").textContent = "+8";
    $("odn").title = $("oup").title = "Octave";
    $("tdn").textContent = "-1";
    $("tup").textContent = "+1";
    updateTranspose();

    function draw() {
        var params = { responsive: "resize", add_classes: true, staffwidth: Math.round(740 * zoomSteps[zoomIndex]) };
        if (transpose) params.visualTranspose = transpose;
        if (tabs[tabSelect.value]) params.tablature = tabs[tabSelect.value];
        try {
            var rendered = ABCJS.renderAbc("paper", NOTE_TEXT[tabSelect.value] ? annotatedAbc(abc, NOTE_TEXT[tabSelect.value], transpose) : abc, params);
            if (tabSelect.value === "ocarina12" || tabSelect.value === "ocarina6") decorateOcarina();
            return rendered;
        } catch (e) { return []; }
    }

    var tunes = draw();
    if (!tunes.length || !tunes[0] || !tunes[0].lines || !tunes[0].lines.length) {
        $("err").textContent = L.error;
        $("err").style.display = "block";
        $("bar").style.display = "none";
        return;
    }
    var tune = tunes[0];
    var ctx = null, timing = null, state = "stopped", lastEls = [];

    function highlight(els) {
        lastEls.forEach(function (el) { el.style.fill = ""; });
        lastEls = [];
        (els || []).forEach(function (group) {
            (group || []).forEach(function (el) { el.style.fill = "#c00"; lastEls.push(el); });
        });
    }

    function setState(next) {
        state = next;
        playBtn.textContent = next === "playing" ? L.pause : L.play;
    }

    function schedule(speed) {
        var seq = tune.setUpAudio({ midiTranspose: transpose });
        var whole = 4 * 60 / (seq.tempo || 120) / speed;
        var t0 = ctx.currentTime + 0.1;
        seq.tracks.forEach(function (track) {
            track.forEach(function (n) {
                if (n.cmd !== "note") return;
                var start = t0 + n.start * whole, dur = Math.max(0.05, n.duration * whole);
                var osc = ctx.createOscillator(), gain = ctx.createGain();
                osc.type = "triangle";
                osc.frequency.value = 440 * Math.pow(2, (n.pitch - 69) / 12);
                var peak = Math.max(0.02, Math.min(0.3, (n.volume || 90) / 127 * 0.25));
                gain.gain.setValueAtTime(0.0001, start);
                gain.gain.linearRampToValueAtTime(peak, start + 0.01);
                gain.gain.exponentialRampToValueAtTime(peak * 0.4, start + dur * 0.7);
                gain.gain.linearRampToValueAtTime(0.0001, start + dur);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(start);
                osc.stop(start + dur + 0.05);
            });
        });
    }

    function stop() {
        if (timing) { timing.stop(); timing = null; }
        if (ctx) { ctx.close(); ctx = null; }
        highlight(null);
        setState("stopped");
    }

    function play() {
        if (state === "playing") {
            ctx.suspend();
            timing.pause();
            setState("paused");
            return;
        }
        if (state === "paused") {
            ctx.resume();
            timing.start();
            setState("playing");
            return;
        }
        var speed = Number(tempoInput.value) / 100;
        var Ctx = window.AudioContext || window.webkitAudioContext;
        ctx = new Ctx();
        schedule(speed);
        timing = new ABCJS.TimingCallbacks(tune, {
            qpm: tune.getBpm ? tune.getBpm() * speed : undefined,
            eventCallback: function (ev) {
                if (!ev) { stop(); return "end"; }
                highlight(ev.elements);
            }
        });
        timing.start();
        setState("playing");
    }

    playBtn.onclick = play;
    stopBtn.onclick = stop;
    tempoInput.onchange = stop;
    // Switching the tablature mode redraws the score (playback is stopped first).
    function redraw() {
        stop();
        tunes = draw();
        if (tunes.length) tune = tunes[0];
    }
    tabSelect.onchange = redraw;
    function shiftBy(delta) {
        transpose = Math.max(-24, Math.min(24, transpose + delta));
        updateTranspose();
        redraw();
    }
    $("odn").onclick = function () { shiftBy(-12); };
    $("oup").onclick = function () { shiftBy(12); };
    $("tdn").onclick = function () { shiftBy(-1); };
    $("tup").onclick = function () { shiftBy(1); };
    $("tval").onclick = function () { shiftBy(-transpose); };
    // "-" zooms out (wider staff, smaller notes), "+" zooms in.
    $("zout").onclick = function () { if (zoomIndex < zoomSteps.length - 1) { zoomIndex++; redraw(); } };
    $("zin").onclick = function () { if (zoomIndex > 0) { zoomIndex--; redraw(); } };
}

// The abcjs bundle (a string) is appended below by tools/build-abc-music.py.
