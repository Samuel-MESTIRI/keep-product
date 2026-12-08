<script setup lang="ts">
/**
 * Choix d'une destination en un toucher : une liste (regroupées par projet)
 * ou un projet. `current` : l'endroit actuel, affiché mais non choisissable.
 */
const open = defineModel<boolean>({ default: false })
const props = withDefaults(defineProps<{
  title: string
  kind?: 'board' | 'project'
  current?: number[]
}>(), { kind: 'board', current: () => [] })
const emit = defineEmits<{ pick: [id: number] }>()

const { data: projects } = useProjects()
const { data: boards } = useBoards()

const groups = computed(() =>
  projects.value
    .map(p => ({ project: p, boards: boards.value.filter(b => b.projectId === p.id) }))
    .filter(g => g.boards.length))

function pick(id: number) {
  if (props.current.includes(id)) return
  open.value = false
  emit('pick', id)
}
</script>

<template>
  <BottomSheet v-model="open" :title="title">
    <!-- Projets -->
    <ul v-if="kind === 'project'" class="card divide-y divide-line overflow-hidden">
      <li v-for="p in projects" :key="p.id">
        <button
          type="button"
          class="flex min-h-14 w-full items-center gap-3 px-4 text-left active:bg-surface-alt disabled:opacity-50"
          :disabled="current.includes(p.id)"
          @click="pick(p.id)"
        >
          <AppIcon :name="projectIcon(p.icon)" :size="22" class="text-accent" />
          <span class="flex-1 font-medium">{{ p.name }}</span>
          <span v-if="current.includes(p.id)" class="text-[13px] text-muted">ici</span>
          <AppIcon v-else name="chevron-right" :size="20" class="text-muted" />
        </button>
      </li>
    </ul>

    <!-- Listes, par projet -->
    <div v-else class="space-y-4">
      <section v-for="{ project, boards: list } in groups" :key="project.id">
        <h3 class="mb-2 flex items-center gap-1.5 text-[13px] font-semibold text-ink-2">
          <AppIcon :name="projectIcon(project.icon)" :size="16" class="text-accent" />
          {{ project.name }}
        </h3>
        <ul class="card divide-y divide-line overflow-hidden">
          <li v-for="b in list" :key="b.id">
            <button
              type="button"
              class="flex min-h-13 w-full items-center gap-3 px-4 text-left active:bg-surface-alt disabled:opacity-50"
              :disabled="current.includes(b.id)"
              @click="pick(b.id)"
            >
              <AppIcon :name="boardIcon(b.icon)" :size="20" class="text-ink-2" />
              <span class="flex-1 font-medium">{{ b.name }}</span>
              <span v-if="current.includes(b.id)" class="text-[13px] text-muted">déjà dedans</span>
              <span v-else class="text-[13px] text-muted">{{ b.count }}</span>
            </button>
          </li>
        </ul>
      </section>
      <p v-if="!groups.length" class="text-ink-2">
        Aucune liste pour l'instant : crée-en une depuis un projet.
      </p>
    </div>
  </BottomSheet>
</template>
