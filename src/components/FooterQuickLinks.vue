<script setup lang="ts">
import { ref } from 'vue'
import { ExternalLink, Link2, Plus, Trash2, X } from '@lucide/vue'
import type { QuickLink } from '../types/clock'

defineProps<{
  links: QuickLink[]
}>()

const emit = defineEmits<{
  (e: 'add-link', payload: { label: string; url: string }): void
  (e: 'remove-link', id: string): void
}>()

const isAdding = ref(false)
const labelInput = ref('')
const urlInput = ref('')
const errorMessage = ref('')

const normalizeUrl = (raw: string): string | null => {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`

  try {
    const parsed = new URL(withProtocol)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString()
    }
    return null
  } catch {
    return null
  }
}

const openForm = () => {
  errorMessage.value = ''
  isAdding.value = true
}

const cancelForm = () => {
  isAdding.value = false
  labelInput.value = ''
  urlInput.value = ''
  errorMessage.value = ''
}

const submitLink = () => {
  const cleanLabel = labelInput.value.trim()
  const cleanUrl = normalizeUrl(urlInput.value)

  if (!cleanLabel) {
    errorMessage.value = 'Add a short label (e.g., Docs, Slack, Claude).'
    return
  }

  if (!cleanUrl) {
    errorMessage.value = 'Enter a valid http or https link.'
    return
  }

  emit('add-link', { label: cleanLabel, url: cleanUrl })
  cancelForm()
}
</script>

<template>
  <div class="space-y-3 py-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="space-y-0.5">
        <div class="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
          <Link2 class="h-3.5 w-3.5 text-emerald-400" />
          <span>Quick Return Links</span>
        </div>
        <p class="text-[11px] text-[var(--text-muted)]">
          Jump back to workspaces you use alongside your clocks—saved in your browser so you never lose your place.
        </p>
      </div>

      <button
        v-if="!isAdding"
        type="button"
        class="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-emerald-500/40 hover:text-emerald-400 transition-colors cursor-pointer"
        @click="openForm"
      >
        <Plus class="h-3 w-3" />
        <span>Add link</span>
      </button>
    </div>

    <form
      v-if="isAdding"
      class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-2.5"
      @submit.prevent="submitLink"
    >
      <input
        v-model="labelInput"
        type="text"
        maxlength="28"
        placeholder="Name (e.g. Docs, Claude)"
        class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-emerald-500 focus:outline-none sm:w-44"
      />
      <input
        v-model="urlInput"
        type="text"
        placeholder="https://... or example.com"
        class="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)] focus:border-emerald-500 focus:outline-none"
      />
      <div class="flex items-center gap-1.5 justify-end">
        <button
          type="submit"
          class="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer"
        >
          Save
        </button>
        <button
          type="button"
          class="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          aria-label="Cancel adding link"
          @click="cancelForm"
        >
          <X class="h-3.5 w-3.5" />
        </button>
      </div>
    </form>

    <p v-if="errorMessage" class="text-[11px] text-rose-400">
      {{ errorMessage }}
    </p>

    <div v-if="links.length > 0" class="flex flex-wrap items-center gap-2">
      <div
        v-for="item in links"
        :key="item.id"
        class="group inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-emerald-500/40 transition-colors"
      >
        <a
          :href="item.url"
          target="_blank"
          rel="noopener noreferrer"
          :title="`Open ${item.label} (${item.url})`"
          class="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:text-emerald-400 transition-colors"
        >
          <span>{{ item.label }}</span>
          <ExternalLink class="h-3 w-3 text-[var(--text-muted)] group-hover:text-emerald-400" />
        </a>
        <button
          type="button"
          class="border-l border-[var(--border-subtle)] px-1.5 py-1 text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-400 rounded-r-lg transition-colors cursor-pointer"
          :aria-label="`Remove ${item.label}`"
          title="Remove shortcut"
          @click="$emit('remove-link', item.id)"
        >
          <Trash2 class="h-3 w-3" />
        </button>
      </div>
    </div>

    <p v-else class="text-[11px] text-[var(--text-muted)]">
      No shortcuts saved yet—click <strong class="font-medium text-[var(--text-secondary)]">Add link</strong> to pin tools you switch back to often.
    </p>
  </div>
</template>