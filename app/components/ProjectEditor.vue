<script setup lang="ts">
import type { ProjectIcon } from '#shared/utils/constants'

export interface ProjectDraft { id: number | null, name: string, icon: ProjectIcon }

/** Feuille de création / modification d'un projet. `project` : null pour fermer. */
const project = defineModel<ProjectDraft | null>({ default: null })
const emit = defineEmits<{ saved: [project: { id: number }, created: boolean], deleted: [id: number] }>()

const toast = useToast()
const { confirm } = useConfirm()
const saving = ref(false)

const iconLabel = computed(() => PROJECT_ICONS.find(i => i.id === project.value?.icon)?.label ?? '')

async function save() {
  if (!project.value) return
  const { id, name, icon } = project.value
  if (!name.trim()) {
    toast.error('Donne un nom au projet')
    return
  }
  saving.value = true
  try {
    const saved = await $fetch(id ? `/api/projects/${id}` : '/api/projects', { method: id ? 'PATCH' : 'POST', body: { name, icon } })
    project.value = null
    await refreshNuxtData('projects')
    emit('saved', saved, !id)
  }
  catch (e) {
    toast.error(errorMessage(e))
  }
  finally {
    saving.value = false
  }
}

async function remove() {
  if (!project.value?.id) return
  const { id, name } = project.value
  const ok = await confirm({
    title: `Supprimer « ${name} » ?`,
    message: 'Ses listes sont supprimées. Les produits sont conservés dans « Produits ».',
    confirmLabel: 'Supprimer le projet',
    danger: true,
  })
  if (!ok) return
  try {
    await $fetch(`/api/projects/${id}`, { method: 'DELETE' })
    project.value = null
    await refreshCollections()
    emit('deleted', id)
  }
  catch (e) {
    toast.error(errorMessage(e))
  }
}
</script>

<template>
  <BottomSheet :model-value="!!project" :title="project?.id ? 'Modifier le projet' : 'Nouveau projet'" @update:model-value="project = null">
    <form v-if="project" class="space-y-5" @submit.prevent="save">
      <div>
        <label for="project-name" class="label">Nom</label>
        <input id="project-name" v-model="project.name" class="field" maxlength="40" placeholder="Maison, Appart Lyon, Maison de vacances…">
      </div>
      <fieldset>
        <legend class="label">
          Icône <span class="font-normal text-ink-2">· {{ iconLabel }}</span>
        </legend>
        <div class="grid grid-cols-5 gap-2">
          <button
            v-for="icon in PROJECT_ICONS"
            :key="icon.id"
            type="button"
            class="flex aspect-square items-center justify-center rounded-md border-2 transition active:scale-90"
            :class="project.icon === icon.id ? 'border-primary bg-primary-soft text-primary' : 'border-transparent bg-surface-alt text-ink-2'"
            :aria-label="icon.label"
            :title="icon.label"
            :aria-pressed="project.icon === icon.id"
            @click="project.icon = icon.id"
          >
            <AppIcon :name="projectIcon(icon.id)" :size="28" />
          </button>
        </div>
      </fieldset>
      <div class="sticky bottom-0 -mx-5 space-y-1 bg-bg px-5 pt-3">
        <AppButton type="submit" :loading="saving">
          {{ project.id ? 'Enregistrer' : 'Créer le projet' }}
        </AppButton>
        <AppButton v-if="project.id" variant="ghost" icon="trash" class="text-danger!" @click="remove">
          Supprimer le projet
        </AppButton>
      </div>
    </form>
  </BottomSheet>
</template>
