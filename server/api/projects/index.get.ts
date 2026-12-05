import { asc, desc, eq } from 'drizzle-orm'

/**
 * Projets avec leur nombre de listes et de produits, leur budget et 4 photos
 * pour la couverture. Un produit rangé dans deux listes du même projet n'est
 * compté qu'une fois.
 */
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const db = await useDb()
  const [projects, boards, links] = await Promise.all([
    db.select().from(schema.projects).where(eq(schema.projects.userId, user.id))
      .orderBy(asc(schema.projects.position), asc(schema.projects.id)),
    db.select({ id: schema.boards.id, projectId: schema.boards.projectId }).from(schema.boards)
      .where(eq(schema.boards.userId, user.id)),
    db.select({
      boardId: schema.productBoards.boardId,
      productId: schema.products.id,
      image: schema.products.image,
      remoteImage: schema.products.remoteImage,
      price: schema.products.price,
      quantity: schema.products.quantity,
      purchased: schema.products.purchased,
    }).from(schema.productBoards)
      .innerJoin(schema.products, eq(schema.products.id, schema.productBoards.productId))
      .where(eq(schema.products.userId, user.id))
      .orderBy(desc(schema.productBoards.createdAt)),
  ])

  return projects.map(({ userId: _userId, ...project }) => {
    const boardIds = new Set(boards.filter(b => b.projectId === project.id).map(b => b.id))
    const items = [...new Map(links.filter(l => boardIds.has(l.boardId)).map(l => [l.productId, l])).values()]
    const sum = (list: typeof items) => list.reduce((s, i) => s + (i.price ?? 0) * i.quantity, 0)
    return {
      ...project,
      boardCount: boardIds.size,
      count: items.length,
      total: sum(items),
      remaining: sum(items.filter(i => !i.purchased)),
      covers: items
        .map(i => (i.image ? `/images/${i.image}-thumb.webp` : i.remoteImage))
        .filter((src): src is string => !!src)
        .slice(0, 4),
    }
  })
})
