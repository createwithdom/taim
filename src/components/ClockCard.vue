<script setup lang="ts">
import { Pencil, Trash2 } from '@lucide/vue'
import type { ClockSnapshot, SavedLocation } from '../types/clock'

defineProps<{
  location: SavedLocation
  snapshot: ClockSnapshot
}>()

defineEmits<{
  (e: 'edit', id: string): void
  (e: 'remove', id: string): void
}>()
</script>

<template>
  <article
    class="group flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 hover:border-[var(--border-strong)] transition-colors"
  >
    <div>
      <!-- Top row: custom label or city + offset diff + actions -->
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <h3 class="truncate text-base font-semibold text-[var(--text-primary)]">
            {{ location.customLabel || `${location.city}, ${location.country}` }}
          </h3>
          <p class="truncate text-xs text-[var(--text-secondary)]">
            <span v-if="location.customLabel">{{ location.city }}, {{ location.country }} · </span>
            <span class="font-mono">{{ snapshot.ianaZone }}</span>
          </p>
        </div>

        <div class="flex items-center gap-1 shrink-0">
          <button
            type="button"
            class="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            :aria-label="`Edit ${location.customLabel || location.city}`"
            title="Edit location or label"
            @click="$emit('edit', location.id)"
          >
            <Pencil class="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            class="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-400 transition-colors cursor-pointer"
            :aria-label="`Remove ${location.customLabel || location.city}`"
            title="Remove location"
            @click="$emit('remove', location.id)"
          >
            <Trash2 class="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <!-- Time readout -->
      <div class="mt-4 flex items-baseline justify-between gap-2">
        <p class="font-mono text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
          {{ snapshot.timeFormatted }}
        </p>

        <span
          class="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-xs font-medium text-[var(--text-secondary)]"
        >
          {{ snapshot.relativeOffsetLabel }}
        </span>
      </div>
    </div>

    <!-- Bottom row: date, relative day, timezone abbr, time-of-day indicator -->
    <div class="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
      <div class="flex items-center gap-1.5 text-[var(--text-secondary)]">
        <span>{{ snapshot.dateFormatted }}</span>
        <span
          v-if="snapshot.relativeDay !== 'Today'"
          class="rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold"
          :class="
            snapshot.relativeDay === 'Tomorrow'
              ? 'bg-amber-500/15 text-amber-300'
              : 'bg-indigo-500/15 text-indigo-300'
          "
        >
          {{ snapshot.relativeDay }}
        </span>
      </div>

      <div class="flex items-center gap-2">
        <span class="font-mono text-[11px] text-[var(--text-muted)]">
          {{ snapshot.abbreviation }}
        </span>
        <span
          class="h-2 w-2 rounded-full"
          :class="
            snapshot.isBusinessHours
              ? 'bg-emerald-400'
              : snapshot.period === 'daytime'
                ? 'bg-amber-400'
                : 'bg-indigo-400'
          "
          :title="
            snapshot.isBusinessHours
              ? 'Business hours'
              : snapshot.period === 'daytime'
                ? 'Daytime'
                : 'Nighttime'
          "
        />
      </div>
    </div>
  </article>
</template>