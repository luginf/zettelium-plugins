// Crée une note dérivée de la note courante : "maison.bricolage.plomberie" propose
// "maison.bricolage.plomberie01", avec "plomberie01" sélectionné.
var Plugin = {
    version: "2026-11-29",
    name: { en: "New derived note", fr: "Créer une note dérivée" },
    description: {
        en: "New note keeping the beginning of the current note name.",
        fr: "Nouvelle note qui garde le début du nom de la note courante."
    },
    action: function (text, cursor, selection, choice, lang, noteName) {
        if (!noteName) {
            return { message: lang === "fr" ? "Greffon non pris en charge sur cette plateforme." : "Plugin not supported on this platform." };
        }
        return { newNote: { name: noteName + "01", selectStart: noteName.lastIndexOf(".") + 1 } };
    }
};
