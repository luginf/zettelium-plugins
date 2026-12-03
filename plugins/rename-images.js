// Zettelium: rename every image of the current note. The plugin only asks; the app builds the
// names, asks the user for each image, renames the files and updates the links. Needs a Zettelium with image support.
var Plugin = {
    version: "2026-11-29",
    name: { en: "Rename images", fr: "Renommer les images", es: "Renombrar imágenes", de: "Bilder umbenennen" },
    description: {
        en: "Renames all the images of the note (note name, note ID or free name, plus a number) and updates the links.",
        fr: "Renomme toutes les images de la note (nom de la note, ID ou nom libre, avec indice) et met à jour les liens.",
        es: "Renombra todas las imágenes de la nota (nombre, ID o nombre libre, más número) y actualiza los enlaces.",
        de: "Benennt alle Bilder der Notiz um (Notizname, ID oder freier Name, plus Nummer) und passt die Links an."
    },
    choices: [
        { id: "note", label: { en: "Note name + number", fr: "Nom de la note + indice", es: "Nombre de la nota + número", de: "Notizname + Nummer" } },
        { id: "id", label: { en: "Note ID + number", fr: "ID de la note + indice", es: "ID de la nota + número", de: "Notiz-ID + Nummer" } },
        { id: "free", label: { en: "Free name + number", fr: "Nom libre + indice", es: "Nombre libre + número", de: "Freier Name + Nummer" } }
    ],
    action: function (text, cursor, selection, choice) {
        return { renameImages: choice || "note" };
    }
};
