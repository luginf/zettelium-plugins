// Greffon d'exemple (voir ../CLAUDE.md) - insère au curseur un modèle de note "Références"
// avec un nouvel id Zettelkasten (idAAAAMMJJxHHMMSS, heure locale).
var Plugin = {
    version: "2026-11-28",
    name: { en: "References template", fr: "Modèle Références" },
    description: {
        en: "Inserts a References note template with a fresh Zettelkasten id at the cursor.",
        fr: "Insère un modèle de note Références avec un nouvel id Zettelkasten à la position du curseur."
    },
    action: function (text, cursor) {
        function p(n) { return (n < 10 ? "0" : "") + n; }
        var d = new Date();
        var id = "id" + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) +
            "x" + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
        var bar = "%----------------";
        var tpl = "== Références == \n\n" +
            bar + "\n" + id + "\n" + bar + "\n\n" +
            "Voir également :\n- {{cursor}}\n- \n\n\n#tag\n\n\n%EOF\n";
        return text.slice(0, cursor) + tpl + text.slice(cursor);
    }
};
