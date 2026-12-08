import { and, eq, inArray } from 'drizzle-orm'

/**
 * Range plusieurs produits d'un coup (déplacer, ajouter à une liste, retirer
 * d'une liste). Seuls les produits et listes de l'utilisateur sont touchés.
 */
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const { productIds, mode, fromBoardId, toBoardId } = await readValid(event, productMoveSchema)
  const db = await useDb()

  const [target] = toBoardId ? await ownBoardIds(db, user.id, [toBoardId]) : []
  if (mode !== 'remove' && !target) throw createError({ statusCode: 400, statusMessage: 'Liste introuvable' })

  const products = await db.select({ id: schema.products.id }).from(schema.products)
    .where(and(eq(schema.products.userId, user.id), inArray(schema.products.id, [...new Set(productIds)])))
  const ids = products.map(p => p.id)
  if (!ids.length) throw createError({ statusCode: 404, statusMessage: 'Produits introuvables' })

  await db.transaction(async (tx) => {
    if (mode === 'remove' || (mode === 'move' && fromBoardId)) {
      await tx.delete(schema.productBoards)
        .where(and(inArray(schema.productBoards.productId, ids), eq(schema.productBoards.boardId, fromBoardId!)))
    }
    else if (mode === 'move') {
      // Sans liste d'origine : le produit quitte toutes ses listes
      await tx.delete(schema.productBoards).where(inArray(schema.productBoards.productId, ids))
    }
    if (target) {
      await tx.insert(schema.productBoards)
        .values(ids.map(productId => ({ productId, boardId: target })))
        .onConflictDoNothing()
    }
  })

  return { count: ids.length }
})
