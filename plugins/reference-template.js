// Greffon d'exemple (voir ../CLAUDE.md) - insère au curseur un modèle de note "Références"
// avec un nouvel id Zettelkasten (idAAAAMMJJxHHMMSS, heure locale). Le modèle est modifiable
// dans les options du greffon (trois modèles, dont un actif). Marqueurs : {{id}}, {{cursor}}.
var TPL_T2T = "== Références == \n\n" +
    "%----------------\n{{id}}\n%----------------\n\n" +
    "Voir également :\n- {{cursor}}\n- \n\n\n#tag\n\n\n%EOF\n";
var TPL_MD = "# Références\n\n" +
    "<!-- {{id}} -->\n\n" +
    "Voir également :\n\n- {{cursor}}\n- \n\n\n#tag\n";

var Plugin = {
    version: "2026-12-22",
    name: { en: "References template", fr: "Modèle Références" },
    description: {
        en: "Inserts a References note template with a fresh Zettelkasten id at the cursor. The templates can be edited in the plugin options.",
        fr: "Insère un modèle de note Références avec un nouvel id Zettelkasten à la position du curseur. Les modèles sont modifiables dans les options du greffon."
    },
    options: [
        { key: "active", type: "choice", default: "txt2tags",
          label: { en: "Active template", fr: "Modèle actif" },
          choices: [
              { id: "txt2tags", label: "txt2tags" },
              { id: "markdown", label: "Markdown" },
              { id: "custom", label: { en: "Other", fr: "Autre" } }
          ] },
        { key: "txt2tags", type: "longtext", default: TPL_T2T,
          label: { en: "txt2tags template ({{id}} = new id, {{cursor}} = cursor)", fr: "Modèle txt2tags ({{id}} = nouvel id, {{cursor}} = curseur)" } },
        { key: "markdown", type: "longtext", default: TPL_MD,
          label: { en: "Markdown template", fr: "Modèle Markdown" } },
        { key: "custom", type: "longtext", default: "{{id}}\n{{cursor}}\n",
          label: { en: "Other template", fr: "Autre modèle" } }
    ],
    action: function (text, cursor, selection, choice, lang, noteName, options) {
        function p(n) { return (n < 10 ? "0" : "") + n; }
        var d = new Date();
        var id = "id" + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) +
            "x" + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
        var o = options || {};
        var tpl = (o[o.active || "txt2tags"] || TPL_T2T).split("{{id}}").join(id);
        return text.slice(0, cursor) + tpl + text.slice(cursor);
    }
};
