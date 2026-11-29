#!/usr/bin/env python3
"""Builds plugins/chess.js from chess.template.html and chess-engine.js."""
import json
import pathlib

here = pathlib.Path(__file__).resolve().parent
engine = (here / "chess-engine.js").read_text(encoding="utf-8")
engine = engine.replace('if (typeof module !== "undefined") module.exports = Chess;\n', "")
page = (here / "chess.template.html").read_text(encoding="utf-8").replace("/*ENGINE*/", engine)
assert page.count("</script") == 1

out = """// Zettelium chess plugin: play against the device, four levels, nothing is saved.
// GENERATED FILE: edit tools/chess.template.html or tools/chess-engine.js, then run tools/build-chess.py.
var Plugin = {
    name: { en: "Chess", fr: "Échecs", es: "Ajedrez", de: "Schach" },
    description: {
        en: "Play chess against the computer or the phone, with four levels. The game is not saved.",
        fr: "Jouer aux échecs contre l'ordinateur ou le téléphone, quatre niveaux. La partie n'est pas sauvegardée.",
        es: "Jugar al ajedrez contra el ordenador o el teléfono, con cuatro niveles. La partida no se guarda.",
        de: "Schach gegen den Computer oder das Telefon, vier Stufen. Die Partie wird nicht gespeichert."
    },
    action: function (text, cursor, selection, choice, lang) {
        var title = Plugin.name[lang] || Plugin.name.en;
        return { display: { kind: "html", title: title, html: Plugin.page.replace("__LANG__", lang || "en") } };
    }
};
Plugin.page = """ + json.dumps(page, ensure_ascii=False) + ";\n"

dest = here.parent / "plugins" / "chess.js"
dest.write_text(out, encoding="utf-8")
print("wrote", dest, len(out), "chars")
