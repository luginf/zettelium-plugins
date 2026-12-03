// Zettelium pomodoro plugin: work / break cycles shown in the editor while you write.
var Plugin = {
    version: "2026-12-03",
    name: { en: "Pomodoro", fr: "Pomodoro", es: "Pomodoro", de: "Pomodoro" },
    description: {
        en: "Starts a pomodoro timer in the editor: 4 work periods separated by short breaks, then a long break, repeated. Click the timer to pause it, the cross to stop it.",
        fr: "Lance un minuteur pomodoro dans l'éditeur : 4 périodes de travail séparées par des pauses courtes, puis une pause longue, en boucle. Un clic sur le minuteur le met en pause, la croix l'arrête.",
        es: "Inicia un temporizador pomodoro en el editor: 4 periodos de trabajo separados por pausas cortas, luego una pausa larga, en bucle. Un clic en el temporizador lo pausa, la cruz lo detiene.",
        de: "Startet einen Pomodoro-Timer im Editor: 4 Arbeitsphasen mit kurzen Pausen, dann eine lange Pause, in Schleife. Ein Klick auf den Timer pausiert ihn, das Kreuz beendet ihn."
    },
    choices: [
        { id: "25", label: { en: "25 min work, 5 min break (long break 15 min)", fr: "25 min de travail, 5 min de pause (pause longue 15 min)", es: "25 min de trabajo, 5 min de pausa (pausa larga 15 min)", de: "25 Min. Arbeit, 5 Min. Pause (lange Pause 15 Min.)" } },
        { id: "50", label: { en: "50 min work, 10 min break (long break 30 min)", fr: "50 min de travail, 10 min de pause (pause longue 30 min)", es: "50 min de trabajo, 10 min de pausa (pausa larga 30 min)", de: "50 Min. Arbeit, 10 Min. Pause (lange Pause 30 Min.)" } },
        { id: "15", label: { en: "15 min work, 3 min break (long break 10 min)", fr: "15 min de travail, 3 min de pause (pause longue 10 min)", es: "15 min de trabajo, 3 min de pausa (pausa larga 10 min)", de: "15 Min. Arbeit, 3 Min. Pause (lange Pause 10 Min.)" } }
    ],
    texts: {
        en: { work: "Work", pause: "Break", long: "Long break" },
        fr: { work: "Travail", pause: "Pause", long: "Pause longue" },
        es: { work: "Trabajo", pause: "Pausa", long: "Pausa larga" },
        de: { work: "Arbeit", pause: "Pause", long: "Lange Pause" }
    },
    action: function (text, cursor, selection, choice, lang) {
        var t = Plugin.texts[lang] || Plugin.texts.en;
        var plans = { "25": [25, 5, 15], "50": [50, 10, 30], "15": [15, 3, 10] };
        var p = plans[choice] || plans["25"];
        var phases = [];
        for (var i = 1; i <= 4; i++) {
            phases.push({ seconds: p[0] * 60, label: t.work + " " + i + "/4" });
            phases.push(i < 4 ? { seconds: p[1] * 60, label: t.pause } : { seconds: p[2] * 60, label: t.long });
        }
        return { timer: { title: "Pomodoro", repeat: true, phases: phases } };
    }
};
