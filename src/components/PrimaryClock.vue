<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Check, MapPin, Pencil, RotateCcw, X } from '@lucide/vue'
import { LOCATION_CATALOG } from '../data/locations'
import { detectBrowserTimeZone, isValidIanaZone } from '../services/timeEngine'
import type { ClockSnapshot } from '../types/clock'

const props = defineProps<{
  snapshot: ClockSnapshot
  primaryZone: string
  primaryLabel?: string
}>()

const emit = defineEmits<{
  (e: 'update-primary', payload: { zone: string; label?: string }): void
}>()

const isEditing = ref(false)
const draftZone = ref(props.primaryZone)
const draftLabel = ref(props.primaryLabel ?? '')
const errorMessage = ref('')

const detectedZone = detectBrowserTimeZone()
const isOverridden = computed(() => props.primaryZone !== detectedZone)

watch(
  () => [props.primaryZone, props.primaryLabel],
  ([zone, label]) => {
    if (!isEditing.value) {
      draftZone.value = String(zone ?? '')
      draftLabel.value = String(label ?? '')
    }
  },
)

const startEdit = () => {
  draftZone.value = props.primaryZone
  draftLabel.value = props.primaryLabel ?? ''
  errorMessage.value = ''
  isEditing.value = true
}

const cancelEdit = () => {
  errorMessage.value = ''
  isEditing.value = false
}

const saveEdit = () => {
  const candidateZone = draftZone.value.trim()
  if (!isValidIanaZone(candidateZone)) {
    errorMessage.value = 'Enter or choose a valid IANA timezone (for example, Africa/Nairobi or Europe/London).'
    return
  }

  const trimmedLabel = draftLabel.value.trim()
  emit('update-primary', {
    zone: candidateZone,
    label: trimmedLabel ? trimmedLabel : undefined,
  })
  errorMessage.value = ''
  isEditing.value = false
}

const resetToDetected = () => {
  const freshDetected = detectBrowserTimeZone()
  draftZone.value = freshDetected
  errorMessage.value = ''
  emit('update-primary', {
    zone: freshDetected,
    label: props.primaryLabel,
  })
}
</script>

<template>
  <section
    aria-label="Primary local clock"
    class="rounded-2xl border border-emerald-500/25 bg-[var(--bg-surface)] p-5 sm:p-6 shadow-lg shadow-black/15"
  >
    <div class="flex flex-wrap items-start justify-between gap-4">
      <div class="space-y-1.5">
        <div class="flex flex-wrap items-center gap-2">
          <span class="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-400">
            <MapPin class="h-3 w-3" />
            <span>{{ primaryLabel || 'Primary Clock' }}</span>
          </span>

          <span
            v-if="isOverridden"
            class="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[11px] text-amber-300"
          >
            Manual override
          </span>
          <span
            v-else
            class="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]"
          >
            Auto-detected
          </span>
        </div>

        <p class="font-mono text-xs text-[var(--text-secondary)]">
          {{ snapshot.ianaZone }} · {{ snapshot.offsetLabel }} · {{ snapshot.abbreviation }}
        </p>
      </div>

      <div class="flex items-center gap-2">
        <button
          v-if="isOverridden && !isEditing"
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          title="Reset to browser-detected timezone"
          @click="resetToDetected"
        >
          <RotateCcw class="h-3.5 w-3.5" />
          <span>Auto ({{ detectedZone.split('/').pop()?.replace('_', ' ') }})</span>
        </button>

        <button
          v-if="!isEditing"
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          @click="startEdit"
        >
          <Pencil class="h-3.5 w-3.5" />
          <span>Configure</span>
        </button>
      </div>
    </div>

    <!-- Live time readout -->
    <div class="mt-5 flex flex-wrap items-baseline justify-between gap-4 border-t border-[var(--border-subtle)] pt-5">
      <div>
        <p class="font-mono text-4xl sm:text-5xl font-semibold tracking-tight text-[var(--text-primary)]">
          {{ snapshot.timeFormatted }}
        </p>
        <p class="mt-1.5 text-sm text-[var(--text-secondary)]">
          {{ snapshot.dateFormatted }} · <span class="font-mono">{{ snapshot.relativeDay }}</span>
        </p>
      </div>

      <div class="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2">
        <span
          class="h-2.5 w-2.5 rounded-full"
          :class="
            snapshot.isBusinessHours
              ? 'bg-emerald-400 animate-live-dot'
              : snapshot.period === 'daytime'
                ? 'bg-amber-400'
                : 'bg-indigo-400'
          "
        />
        <span class="text-xs font-medium capitalize">
          {{ snapshot.isBusinessHours ? 'Business hours (09:00–17:00)' : `${snapshot.period} hours` }}
        </span>
      </div>
    </div>

    <!-- Inline primary timezone & label editor -->
    <div
      v-if="isEditing"
      class="mt-5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-4 space-y-3.5"
    >
      <div class="grid gap-3 sm:grid-cols-2">
        <div>
          <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1">
            Primary Label (optional)
          </label>
          <input
            v-model="draftLabel"
            type="text"
            placeholder="e.g., Home Base – Nairobi"
            class="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div>
          <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1">
            IANA Timezone
          </label>
          <input
            v-model="draftZone"
            type="text"
            list="primary-zone-options"
            placeholder="Africa/Nairobi"
            class="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-sm text-[var(--text-primary)] focus:border-emerald-500 focus:outline-none"
          />
          <datalist id="primary-zone-options">
            <option
              v-for="item in LOCATION_CATALOG"
              :key="item.id"
              :value="item.ianaZone"
            >
              {{ item.city }}, {{ item.country }}
            </option>
          </datalist>
        </div>
      </div>

      <p v-if="errorMessage" class="text-xs text-rose-400">
        {{ errorMessage }}
      </p>

      <div class="flex items-center justify-end gap-2">
        <button
          type="button"
          class="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          @click="cancelEdit"
        >
          <X class="h-3.5 w-3.5" />
          <span>Cancel</span>
        </button>
        <button
          type="button"
          class="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer"
          @click="saveEdit"
        >
          <Check class="h-3.5 w-3.5" />
          <span>Save Primary</span>
        </button>
      </div>
    </div>
  </section>
</template>