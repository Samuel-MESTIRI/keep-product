<script setup lang="ts">
/**
 * Choix des listes d'un produit, regroupées par projet (titre de projet
 * affiché dès qu'il y en a plusieurs). `creatable` : bouton « + Liste » par projet.
 */
const selected = defineModel<number[]>({ required: true })
defineProps<{ creatable?: boolean }>()
const emit = defineEmits<{ toggle: [ids: number[]], create: [projectId: number] }>()

const { data: projects } = useProjects()
const { data: boards } = useBoards()

const groups = computed(() =>
  projects.value.map(p => ({ project: p, boards: boards.value.filter(b => b.projectId === p.id) })))

function toggle(id: number) {
  selected.value = selected.value.includes(id) ? selected.value.filter(b => b !== id) : [...selected.value, id]
  emit('toggle', selected.value)
}
</script>

<template>
  <div class="space-y-4">
    <div v-for="{ project, boards: list } in groups" :key="project.id">
      <p v-if="groups.length > 1" class="mb-2 flex items-center gap-1.5 text-[13px] font-semibold text-ink-2">
        <AppIcon :name="projectIcon(project.icon)" :size="16" class="text-accent" />
        {{ project.name }}
      </p>
      <div class="flex flex-wrap gap-2">
        <BoardChip
          v-for="b in list"
          :key="b.id"
          :label="b.name"
          :board="b.icon"
          :active="selected.includes(b.id)"
          @click="toggle(b.id)"
        />
        <BoardChip
          v-if="creatable"
          :label="groups.length > 1 ? 'Liste' : 'Nouvelle liste'"
          icon="plus"
          class="border-dashed! text-primary!"
          @click="emit('create', project.id)"
        />
      </div>
    </div>
  </div>
</template>
