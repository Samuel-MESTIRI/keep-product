import { and, count, eq } from 'drizzle-orm'

/**
 * Supprime un projet et ses listes. Les produits sont conservés (ils restent
 * dans « Produits » et dans les listes des autres projets). Le dernier projet
 * ne peut pas être supprimé : une liste a toujours besoin d'un projet.
 */
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const id = intParam(event)
  const db = await useDb()
  const [{ total } = { total: 0 }] = await db.select({ total: count() }).from(schema.projects).where(eq(schema.projects.userId, user.id))
  if (total <= 1) {
    throw createError({ statusCode: 409, statusMessage: 'Dernier projet', message: 'Garde au moins un projet : renomme-le plutôt.' })
  }
  const [deleted] = await db.delete(schema.projects)
    .where(and(eq(schema.projects.id, id), eq(schema.projects.userId, user.id)))
    .returning({ id: schema.projects.id })
  if (!deleted) notFound('Projet')
  return { ok: true }
})
