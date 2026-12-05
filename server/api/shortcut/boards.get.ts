/**
 * Listes de l'utilisateur pour le Raccourci, sous la forme { "Maison · Salon": 1, … } :
 * on en tire les noms (« Toutes les clés ») pour « Choisir dans la liste », et
 * le nom choisi est renvoyé tel quel à /api/shortcut/add?board=…
 */
export default defineEventHandler(async (event) => {
  const user = await requireTokenUser(event)
  const { choices } = await shortcutChoices(await useDb(), user.id)
  return choices
})
