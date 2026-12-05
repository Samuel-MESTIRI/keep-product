import { and, eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const id = intParam(event)
  const input = await readValid(event, projectSchema)
  const db = await useDb()
  const [project] = await db.update(schema.projects).set(input)
    .where(and(eq(schema.projects.id, id), eq(schema.projects.userId, user.id)))
    .returning()
  if (!project) notFound('Projet')
  const { userId: _userId, ...rest } = project
  return rest
})
