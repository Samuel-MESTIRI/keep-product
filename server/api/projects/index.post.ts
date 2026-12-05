import { eq, max } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const input = await readValid(event, projectSchema)
  const db = await useDb()
  const [last] = await db.select({ position: max(schema.projects.position) }).from(schema.projects).where(eq(schema.projects.userId, user.id))
  const [project] = await db.insert(schema.projects)
    .values({ ...input, userId: user.id, position: (last?.position ?? -1) + 1 })
    .returning()
  const { userId: _userId, ...rest } = project!
  return rest
})
