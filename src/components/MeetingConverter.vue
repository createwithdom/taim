<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { DateTime } from 'luxon'
import {
  AlertTriangle,
  ArrowLeftRight,
  CalendarClock,
  Check,
  Copy,
  Sparkles,
} from '@lucide/vue'
import { LOCATION_CATALOG } from '../data/locations'
import { convertMeetingTime } from '../services/timeEngine'
import type { SavedLocation } from '../types/clock'

interface ZoneOption {
  key: string
  group: 'My Time' | 'Saved Clocks' | 'More Locations'
  label: string
  sublabel: string
  ianaZone: string
}

const props = defineProps<{
  primaryZone: string
  primaryLabel?: string
  savedLocations: SavedLocation[]
  use24Hour: boolean
}>()

const quickSlots = ['08:00', '09:00', '11:00', '14:00', '16:00', '19:00']

const zoneOptions = computed<ZoneOption[]>(() => {
  const options: ZoneOption[] = [
    {
      key: 'primary',
      group: 'My Time',
      label: props.primaryLabel ? `My Time · ${props.primaryLabel}` : 'My Time (Primary)',
      sublabel: props.primaryZone,
      ianaZone: props.primaryZone,
    },
  ]

  for (const loc of props.savedLocations) {
    options.push({
      key: `saved:${loc.id}`,
      group: 'Saved Clocks',
      label: loc.customLabel || `${loc.city}, ${loc.country}`,
      sublabel: `${loc.city}, ${loc.country} · ${loc.ianaZone}`,
      ianaZone: loc.ianaZone,
    })
  }

  const savedZones = new Set(props.savedLocations.map((l) => l.ianaZone))
  for (const item of LOCATION_CATALOG) {
    if (item.ianaZone !== props.primaryZone && !savedZones.has(item.ianaZone)) {
      options.push({
        key: `catalog:${item.id}`,
        group: 'More Locations',
        label: `${item.city}, ${item.country}`,
        sublabel: item.ianaZone,
        ianaZone: item.ianaZone,
      })
    }
  }

  return options
})

const nowInPrimary = computed(() =>
  DateTime.now().setZone(props.primaryZone || 'UTC'),
)

const selectedSourceKey = ref<string>('primary')
const selectedDestinationKey = ref<string>('')
const meetingDateIso = ref<string>(nowInPrimary.value.toISODate() || '2026-01-01')
const meetingTime24 = ref<string>('10:00')
const swapSpinCount = ref<number>(0)

watch(
  zoneOptions,
  (options) => {
    if (!options.length) return

    if (!options.some((o) => o.key === selectedSourceKey.value)) {
      selectedSourceKey.value = options[0]!.key
    }

    if (!options.some((o) => o.key === selectedDestinationKey.value)) {
      const firstSavedOther = options.find(
        (o) => o.group === 'Saved Clocks' && o.ianaZone !== props.primaryZone,
      )
      const fallbackOther = options.find((o) => o.ianaZone !== props.primaryZone)
      selectedDestinationKey.value =
        firstSavedOther?.key ?? fallbackOther?.key ?? options[0]!.key
    }
  },
  { immediate: true },
)

const sourceOption = computed<ZoneOption>(() => {
  return (
    zoneOptions.value.find((o) => o.key === selectedSourceKey.value) ??
    zoneOptions.value[0]!
  )
})

const destinationOption = computed<ZoneOption>(() => {
  return (
    zoneOptions.value.find((o) => o.key === selectedDestinationKey.value) ??
    zoneOptions.value[1] ??
    zoneOptions.value[0]!
  )
})

const swapZones = () => {
  swapSpinCount.value += 1
  const prevSource = selectedSourceKey.value
  selectedSourceKey.value = selectedDestinationKey.value
  selectedDestinationKey.value = prevSource
}

const shiftDateDays = (days: number) => {
  const base = DateTime.fromISO(meetingDateIso.value, { zone: 'utc' })
  const validBase = base.isValid
    ? base
    : DateTime.now().setZone(sourceOption.value.ianaZone).startOf('day')
  const shifted = validBase.plus({ days })
  const iso = shifted.toISODate()
  if (iso) {
    meetingDateIso.value = iso
  }
}

const resetDateToToday = () => {
  const todayIso = DateTime.now().setZone(sourceOption.value.ianaZone).toISODate()
  if (todayIso) {
    meetingDateIso.value = todayIso
  }
}

const conversionResult = computed(() => {
  if (!sourceOption.value || !destinationOption.value) return null
  return convertMeetingTime({
    sourceZone: sourceOption.value.ianaZone,
    sourceLabel: sourceOption.value.label,
    destinationZone: destinationOption.value.ianaZone,
    destinationLabel: destinationOption.value.label,
    dateIso: meetingDateIso.value,
    time24: meetingTime24.value,
    use24Hour: props.use24Hour,
  })
})

const parseFormattedMinutes = (formatted: string) => {
  const raw = formatted.trim()
  const isPm = /\bPM\b/i.test(raw)
  const isAm = /\bAM\b/i.test(raw)
  const clean = raw.replace(/\s*(AM|PM)\s*/i, '')
  const [hStr, mStr] = clean.split(':')
  let h = Number(hStr ?? 0)
  const m = Number(mStr ?? 0)
  if (isAm && h === 12) h = 0
  if (isPm && h < 12) h += 12
  return Math.max(0, Math.min(1440, h * 60 + m))
}

const sourceMarkerPct = computed(() => {
  if (!conversionResult.value) return 0
  return (parseFormattedMinutes(conversionResult.value.sourceTimeFormatted) / 1440) * 100
})

const destMarkerPct = computed(() => {
  if (!conversionResult.value) return 0
  return (parseFormattedMinutes(conversionResult.value.destinationTimeFormatted) / 1440) * 100
})

const businessStartPct = (540 / 1440) * 100
const businessWidthPct = ((1020 - 540) / 1440) * 100

const copiedState = ref<'idle' | 'copied' | 'error'>('idle')
let copyResetTimeout: number | undefined

const copySummary = async () => {
  const text = conversionResult.value?.shareText
  if (!text) return

  if (copyResetTimeout !== undefined) {
    window.clearTimeout(copyResetTimeout)
  }

  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
    } else {
      const textarea = document.createElement('textarea')
      textarea.value = text
      textarea.setAttribute('readonly', '')
      textarea.style.position = 'fixed'
      textarea.style.left = '-9999px'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
    }
    copiedState.value = 'copied'
  } catch {
    copiedState.value = 'error'
  }

  copyResetTimeout = window.setTimeout(() => {
    copiedState.value = 'idle'
  }, 2000)
}

onUnmounted(() => {
  if (copyResetTimeout !== undefined) {
    window.clearTimeout(copyResetTimeout)
  }
})
</script>

<template>
  <section
    aria-label="Meeting time converter"
    class="clock-card-surface rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-xs p-5 sm:p-6 shadow-xl shadow-black/20 space-y-6"
  >
    <!-- Section header -->
    <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
      <div class="flex items-center gap-2.5">
        <span class="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
          <CalendarClock class="h-4 w-4" />
        </span>
        <div>
          <h2 class="text-base font-semibold tracking-tight">
            Meeting Time Converter
          </h2>
          <p class="text-xs text-[var(--text-secondary)]">
            Test times, compare 24-hour day positions, and copy shareable schedules.
          </p>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-1.5 text-xs">
        <button
          type="button"
          class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-secondary)] hover:border-emerald-500/40 hover:text-emerald-400 transition-colors cursor-pointer"
          @click="resetDateToToday"
        >
          Today
        </button>
        <button
          type="button"
          class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-secondary)] hover:border-emerald-500/40 hover:text-emerald-400 transition-colors cursor-pointer"
          @click="shiftDateDays(1)"
        >
          +1d
        </button>
        <button
          type="button"
          class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-secondary)] hover:border-emerald-500/40 hover:text-emerald-400 transition-colors cursor-pointer"
          @click="shiftDateDays(7)"
        >
          +7d
        </button>
      </div>
    </div>

    <!-- Quick meeting time slot pills -->
    <div class="flex flex-wrap items-center gap-2">
      <span class="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--text-muted)] mr-1">
        <Sparkles class="h-3 w-3 text-emerald-400" />
        Quick slots:
      </span>
      <button
        v-for="slot in quickSlots"
        :key="slot"
        type="button"
        class="rounded-lg border px-2.5 py-1 font-mono text-xs transition-all cursor-pointer"
        :class="
          meetingTime24 === slot
            ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300 font-semibold'
            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
        "
        @click="meetingTime24 = slot"
      >
        {{ slot }}
      </button>
    </div>

    <!-- Controls: Source, Date, Time, Swap, Destination -->
    <div class="grid gap-4 lg:grid-cols-12 lg:items-end">
      <!-- Source -->
      <div class="lg:col-span-4 space-y-1.5">
        <label for="meeting-source" class="block text-xs font-medium text-[var(--text-secondary)]">
          From (Source)
        </label>
        <select
          id="meeting-source"
          v-model="selectedSourceKey"
          class="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-emerald-500 focus:outline-none"
        >
          <option
            v-for="opt in zoneOptions"
            :key="`src-${opt.key}`"
            :value="opt.key"
          >
            {{ opt.label }} ({{ opt.ianaZone }})
          </option>
        </select>
      </div>

      <!-- Date & Time -->
      <div class="lg:col-span-3 grid grid-cols-2 gap-2.5">
        <div class="space-y-1.5">
          <label for="meeting-date" class="block text-xs font-medium text-[var(--text-secondary)]">
            Date
          </label>
          <input
            id="meeting-date"
            v-model="meetingDateIso"
            type="date"
            class="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2.5 font-mono text-xs text-[var(--text-primary)] focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div class="space-y-1.5">
          <label for="meeting-time" class="block text-xs font-medium text-[var(--text-secondary)]">
            Time
          </label>
          <input
            id="meeting-time"
            v-model="meetingTime24"
            type="time"
            class="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2.5 font-mono text-xs text-[var(--text-primary)] focus:border-emerald-500 focus:outline-none"
          />
        </div>
      </div>

      <!-- Swap button -->
      <div class="lg:col-span-1 flex lg:justify-center">
        <button
          type="button"
          class="inline-flex h-10 w-full lg:w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-emerald-500/40 hover:text-emerald-400 active:scale-95 transition-all cursor-pointer"
          title="Swap source and destination"
          aria-label="Swap source and destination timezones"
          @click="swapZones"
        >
          <ArrowLeftRight
            class="h-4 w-4 transition-transform duration-300"
            :style="{ transform: `rotate(${swapSpinCount * 180}deg)` }"
          />
        </button>
      </div>

      <!-- Destination -->
      <div class="lg:col-span-4 space-y-1.5">
        <label for="meeting-destination" class="block text-xs font-medium text-[var(--text-secondary)]">
          To (Destination)
        </label>
        <select
          id="meeting-destination"
          v-model="selectedDestinationKey"
          class="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-emerald-500 focus:outline-none"
        >
          <option
            v-for="opt in zoneOptions"
            :key="`dst-${opt.key}`"
            :value="opt.key"
          >
            {{ opt.label }} ({{ opt.ianaZone }})
          </option>
        </select>
      </div>
    </div>

    <!-- Conversion Result -->
    <div
      v-if="conversionResult"
      :key="`${conversionResult.sourceTimeFormatted}-${conversionResult.destinationTimeFormatted}-${conversionResult.relativeDay}`"
      class="animate-result-pop rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 p-4 sm:p-5 space-y-4"
    >
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          <span class="rounded-md bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-0.5 font-mono text-xs font-medium text-emerald-400">
            {{ conversionResult.offsetDifferenceSummary }}
          </span>
          <span
            v-if="conversionResult.relativeDay !== 'Today'"
            class="rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold"
            :class="
              conversionResult.relativeDay === 'Tomorrow'
                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                : 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30'
            "
          >
            {{ conversionResult.relativeDay }} in destination
          </span>
        </div>

        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all cursor-pointer"
          :class="
            copiedState === 'copied'
              ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
              : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-emerald-500/40'
          "
          @click="copySummary"
        >
          <Check v-if="copiedState === 'copied'" class="h-3.5 w-3.5 text-emerald-400" />
          <Copy v-else class="h-3.5 w-3.5 text-[var(--text-secondary)]" />
          <span>
            {{
              copiedState === 'copied'
                ? 'Copied summary'
                : copiedState === 'error'
                  ? 'Copy unavailable'
                  : 'Copy summary'
            }}
          </span>
        </button>
      </div>

      <!-- Side-by-side comparison -->
      <div class="grid gap-3.5 sm:grid-cols-2">
        <div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <p class="text-xs font-medium text-[var(--text-secondary)] truncate">
            {{ conversionResult.sourceLabel }}
          </p>
          <p class="mt-1.5 font-mono text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
            {{ conversionResult.sourceTimeFormatted }}
          </p>
          <p class="mt-1 text-xs text-[var(--text-muted)]">
            {{ conversionResult.sourceDateFormatted }} · <span class="font-mono">{{ conversionResult.sourceAbbreviation }}</span>
          </p>
        </div>

        <div class="rounded-xl border border-emerald-500/30 bg-[var(--bg-surface)] p-4 shadow-sm shadow-emerald-500/5">
          <div class="flex items-center justify-between gap-2">
            <p class="text-xs font-medium text-emerald-400 truncate">
              {{ conversionResult.destinationLabel }}
            </p>
            <span
              v-if="conversionResult.relativeDay !== 'Today'"
              class="font-mono text-[11px] text-amber-300 shrink-0"
            >
              {{ conversionResult.relativeDay }}
            </span>
          </div>
          <p class="mt-1.5 font-mono text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
            {{ conversionResult.destinationTimeFormatted }}
          </p>
          <p class="mt-1 text-xs text-[var(--text-muted)]">
            {{ conversionResult.destinationDateFormatted }} · <span class="font-mono">{{ conversionResult.destinationAbbreviation }}</span>
          </p>
        </div>
      </div>

      <!-- Visual 24-hour position bar comparing source (slate/amber) vs destination (emerald) -->
      <div class="space-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 p-3">
        <div class="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
          <span>24h day position (09:00–17:00 business band shaded)</span>
          <span class="font-mono">
            <span class="text-amber-300">● Source</span> · <span class="text-emerald-400">● Dest</span>
          </span>
        </div>
        <div class="relative h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
          <div
            class="absolute top-0 bottom-0 bg-emerald-500/20"
            :style="{ left: `${businessStartPct}%`, width: `${businessWidthPct}%` }"
          />
          <div
            class="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 h-3 w-3 rounded-full border-2 border-[var(--bg-surface)] bg-amber-400 transition-all duration-300"
            :style="{ left: `${sourceMarkerPct}%` }"
            title="Source time position"
          />
          <div
            class="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 h-3.5 w-3.5 rounded-full border-2 border-[var(--bg-surface)] bg-emerald-400 shadow-xs shadow-emerald-400 transition-all duration-300"
            :style="{ left: `${destMarkerPct}%` }"
            title="Destination time position"
          />
        </div>
      </div>

      <!-- Shareable summary line -->
      <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3.5 py-2.5 font-mono text-xs text-[var(--text-secondary)]">
        <span class="whitespace-pre-line">{{ conversionResult.shareText }}</span>
      </div>

      <!-- DST transition alert if applicable -->
      <div
        v-if="conversionResult.dstNotice"
        class="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200"
      >
        <AlertTriangle class="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
        <span>{{ conversionResult.dstNotice.message }}</span>
      </div>
    </div>

    <p
      v-else
      class="rounded-xl border border-dashed border-[var(--border-subtle)] p-4 text-xs text-[var(--text-muted)]"
    >
      Choose a valid date and time to calculate the converted meeting schedule.
    </p>
  </section>
</template>