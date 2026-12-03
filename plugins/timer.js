// Zettelium timer plugin: stopwatch or countdown shown in the editor while you write.
var Plugin = {
    version: "2026-12-03",
    name: { en: "Stopwatch / timer", fr: "Chronomètre / minuteur", es: "Cronómetro / temporizador", de: "Stoppuhr / Timer" },
    description: {
        en: "Starts a stopwatch or a countdown in the editor. To choose any duration, select it in the note first (for example 90, 1:30 (m:ss), 1h30, 45s) and pick \"Selected duration\". Click the timer to pause it, the cross to stop it.",
        fr: "Lance un chronomètre ou un compte à rebours dans l'éditeur. Pour une durée libre, la sélectionner d'abord dans la note (par exemple 90, 1:30 (m:ss), 1h30, 45s) puis choisir « Durée sélectionnée ». Un clic sur le minuteur le met en pause, la croix l'arrête.",
        es: "Inicia un cronómetro o una cuenta atrás en el editor. Para una duración libre, selecciónela primero en la nota (por ejemplo 90, 1:30 (m:ss), 1h30, 45s) y elija «Duración seleccionada». Un clic en el temporizador lo pausa, la cruz lo detiene.",
        de: "Startet eine Stoppuhr oder einen Countdown im Editor. Für eine freie Dauer diese zuerst in der Notiz markieren (z. B. 90, 1:30 (m:ss), 1h30, 45s) und „Markierte Dauer“ wählen. Ein Klick auf den Timer pausiert ihn, das Kreuz beendet ihn."
    },
    choices: [
        { id: "stopwatch", label: { en: "Stopwatch", fr: "Chronomètre", es: "Cronómetro", de: "Stoppuhr" } },
        { id: "selection", label: { en: "Selected duration", fr: "Durée sélectionnée", es: "Duración seleccionada", de: "Markierte Dauer" } },
        { id: "1", label: "1 min" },
        { id: "3", label: "3 min" },
        { id: "5", label: "5 min" },
        { id: "10", label: "10 min" },
        { id: "15", label: "15 min" },
        { id: "20", label: "20 min" },
        { id: "30", label: "30 min" },
        { id: "45", label: "45 min" },
        { id: "60", label: "1 h" }
    ],
    texts: {
        en: { stopwatch: "Stopwatch", timer: "Timer", bad: "Select a duration first, for example 90 (minutes), 1:30 (m:ss), 1h30 or 45s." },
        fr: { stopwatch: "Chronomètre", timer: "Minuteur", bad: "Sélectionnez d'abord une durée, par exemple 90 (minutes), 1:30 (m:ss), 1h30 ou 45s." },
        es: { stopwatch: "Cronómetro", timer: "Temporizador", bad: "Seleccione primero una duración, por ejemplo 90 (minutos), 1:30 (m:ss), 1h30 o 45s." },
        de: { stopwatch: "Stoppuhr", timer: "Timer", bad: "Markieren Sie zuerst eine Dauer, z. B. 90 (Minuten), 1:30 (m:ss), 1h30 oder 45s." }
    },
    // Seconds from "90" (minutes), "1:30" (m:ss), "1:02:03" (h:mm:ss), "1h30", "2h", "45s", "10m30s"; 0 if invalid.
    parseDuration: function (s) {
        s = String(s || "").trim().toLowerCase().replace(/\s+/g, "");
        var m;
        if (/^\d+([.,]\d+)?$/.test(s)) return Math.round(parseFloat(s.replace(",", ".")) * 60);
        if ((m = /^(\d+):(\d{1,2})(?::(\d{1,2}))?$/.exec(s))) {
            return m[3] != null ? (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]) : (+m[1]) * 60 + (+m[2]);
        }
        if (!/^(\d+(h|min|mn|m|s))+\d*$/.test(s)) return 0;
        var total = 0, last = "", re = /(\d+)(h|min|mn|m|s)?/g;
        while ((m = re.exec(s))) {
            // Bare number after "h" = minutes, after "m" = seconds.
            var unit = m[2] || (last === "h" ? "m" : last ? "s" : "m");
            total += (+m[1]) * (unit === "h" ? 3600 : unit === "s" ? 1 : 60);
            last = unit === "min" || unit === "mn" ? "m" : unit;
        }
        return total;
    },
    action: function (text, cursor, selection, choice, lang) {
        var t = Plugin.texts[lang] || Plugin.texts.en;
        if (choice === "stopwatch" || !choice) return { timer: { title: t.stopwatch, phases: [] } };
        var seconds = choice === "selection" ? Plugin.parseDuration(selection) : (+choice) * 60;
        if (!(seconds > 0) || seconds > 100 * 3600) return { message: t.bad };
        return { timer: { title: t.timer, phases: [{ seconds: seconds, label: t.timer }] } };
    }
};
