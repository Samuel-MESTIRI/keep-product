/**
 * Navigation entre les fiches produit par glissement (swipe).
 *
 * - Contexte : la suite de produits affichée par la dernière page parcourue
 *   (une liste, l'onglet Produits avec ses filtres). La fiche d'un produit
 *   fait défiler cette suite, dans le même ordre.
 * - Cache : les fiches voisines sont chargées à l'avance, pour que la suivante
 *   s'affiche dès la fin du geste (puis est rafraîchie en arrière-plan).
 */

export interface BrowseContext {
  ids: number[]
  /** Nom affiché à côté de la position (« Salon », « Produits »…) */
  label: string | null
}

export const useBrowseContext = () => useState<BrowseContext | null>('browse-context', () => null)

/** Sens d'arrivée de la fiche affichée après un swipe : 1 depuis la droite, -1 depuis la gauche. */
export const useSwipeEnter = () => useState<-1 | 0 | 1>('swipe-enter', () => 0)

/** Une page de liste déclare la suite de produits qu'elle affiche. */
export function provideBrowseContext(source: () => BrowseContext) {
  const ctx = useBrowseContext()
  watchEffect(() => (ctx.value = source()))
}

// Fiches préchargées (navigateur uniquement), par clé useFetch « product-<id> »
const cache = new Map<string, unknown>()

export const cachedProduct = (key: string) => cache.get(key)

export function prefetchProduct(id: number | undefined) {
  if (!import.meta.client || !id) return
  const key = `product-${id}`
  if (cache.has(key)) return
  cache.set(key, undefined)
  $fetch(`/api/products/${id}`)
    .then((product) => {
      cache.set(key, product)
      const src = productImage(product)
      if (src) {
        const img = new Image()
        img.referrerPolicy = 'no-referrer'
        img.src = src
      }
    })
    .catch(() => cache.delete(key))
}

/** Après une modification, une fiche préchargée n'est plus à jour. */
export const forgetProduct = (id: number) => cache.delete(`product-${id}`)
