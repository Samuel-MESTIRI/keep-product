import type { NuxtApp } from '#app'

/**
 * Cache « stale-while-revalidate » pour useFetch : en revenant sur une page,
 * les données déjà chargées s'affichent tout de suite, puis `revalidate()`
 * les rafraîchit en arrière-plan. Usage :
 *
 *   const { data, refresh } = await useFetch('/api/recipes', { key: 'recipes', ...swr })
 *   revalidate(refresh)
 */
// Le cache ne sert qu'au premier affichage (« initial ») : toute demande de
// rafraîchissement va au serveur, y compris refreshNuxtData() (« refresh:hook »),
// utilisé après un ajout, un déplacement ou une suppression.
export const swr = {
  getCachedData: (key: string, app: NuxtApp, ctx: { cause: string }) =>
    ctx.cause === 'initial' ? app.payload.data[key] : undefined,
}

export function revalidate(refresh: () => Promise<unknown>) {
  const nuxtApp = useNuxtApp()
  // Juste après le rendu serveur les données sont fraîches : inutile de recharger.
  if (import.meta.client && !nuxtApp.isHydrating) onMounted(() => refresh())
}
