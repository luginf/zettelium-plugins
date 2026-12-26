// Greffon d'exemple (voir ../CLAUDE.md) - insère au curseur un modèle de note "Références"
// avec un nouvel id Zettelkasten (idAAAAMMJJxHHMMSS, heure locale). Le modèle est modifiable
// dans les options du greffon. "Automatique" suit le balisage de l'éditeur (paramètre `markup`,
// absent des anciens Zettelium : txt2tags). Les options sont enregistrées dans zettelium.json,
// donc conservées quand le greffon est mis à jour. Marqueurs : {{id}}, {{cursor}}.
var TPL_T2T = "== Références == \n\n" +
    "%----------------\n{{id}}\n%----------------\n\n" +
    "Voir également :\n- {{cursor}}\n- \n\n\n#tag\n\n\n%EOF\n";
// Même modèle, seul le titre change.
var TPL_MD = TPL_T2T.replace("== Références == ", "## Références");

var Plugin = {
    version: "2026-12-26",
    name: { en: "References template", fr: "Modèle Références" },
    description: {
        en: "Inserts a References note template with a fresh Zettelkasten id at the cursor. The templates can be edited in the plugin options.",
        fr: "Insère un modèle de note Références avec un nouvel id Zettelkasten à la position du curseur. Les modèles sont modifiables dans les options du greffon."
    },
    options: [
        { key: "active", type: "choice", default: "auto",
          label: { en: "Active template", fr: "Modèle actif" },
          choices: [
              { id: "auto", label: { en: "Automatic (editor markup)", fr: "Automatique (balisage de l'éditeur)" } },
              { id: "txt2tags", label: "txt2tags" },
              { id: "markdown", label: "Markdown" },
              { id: "custom", label: { en: "Custom", fr: "Personnalisé" } }
          ] },
        { key: "txt2tags", type: "longtext", default: TPL_T2T,
          label: { en: "txt2tags template ({{id}} = new id, {{cursor}} = cursor)", fr: "Modèle txt2tags ({{id}} = nouvel id, {{cursor}} = curseur)" } },
        { key: "markdown", type: "longtext", default: TPL_MD,
          label: { en: "Markdown template", fr: "Modèle Markdown" } },
        { key: "custom", type: "longtext", default: "{{id}}\n{{cursor}}\n",
          label: { en: "Custom template (kept in zettelium.json when the plugin is updated)", fr: "Modèle personnalisé (gardé dans zettelium.json lors des mises à jour)" } }
    ],
    action: function (text, cursor, selection, choice, lang, noteName, options, markup) {
        function p(n) { return (n < 10 ? "0" : "") + n; }
        var d = new Date();
        var id = "id" + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) +
            "x" + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
        var o = options || {};
        var active = o.active || "auto";
        if (active === "auto") active = markup === "markdown" ? "markdown" : "txt2tags";
        var tpl = (o[active] || TPL_T2T).split("{{id}}").join(id);
        return text.slice(0, cursor) + tpl + text.slice(cursor);
    }
};
