// Greffon d'exemple (voir ../CLAUDE.md) — insère un titre txt2tags à la date du jour
// (ISO) au curseur. Marche tel quel sur Android et web.
var Plugin = {
    version: "2026-11-28",
    name: { en: "Today's date", fr: "Date du jour" },
    description: {
        en: "Inserts a heading with today's date (ISO format) at the cursor.",
        fr: "Insère un titre avec la date du jour (format ISO) à la position du curseur."
    },
    action: function (text, cursor) {
        var today = new Date().toISOString().slice(0, 10);
        var heading = "== " + today + " ==\n";
        return text.slice(0, cursor) + heading + "{{cursor}}" + text.slice(cursor);
    }
};
