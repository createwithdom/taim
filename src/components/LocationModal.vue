<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { MapPin, Plus, Search, X } from '@lucide/vue'
import { LOCATION_CATALOG, searchLocations } from '../data/locations'
import { isValidIanaZone } from '../services/timeEngine'
import type { LocationCatalogItem, SavedLocation } from '../types/clock'

const props = defineProps<{
  isOpen: boolean
  editingLocation: SavedLocation | null
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (
    e: 'save',
    payload: {
      id?: string
      city: string
      country: string
      ianaZone: string
      customLabel?: string
    },
  ): void
}>()

const searchQuery = ref('')
const selectedCatalogItem = ref<LocationCatalogItem | null>(LOCATION_CATALOG[0] ?? null)
const customIanaZone = ref('')
const customCity = ref('')
const customCountry = ref('')
const customLabel = ref('')
const useCustomZone = ref(false)
const formError = ref('')

const matchingLocations = computed(() => searchLocations(searchQuery.value))

watch(
  () => [props.isOpen, props.editingLocation],
  ([open, editing]) => {
    if (!open) return
    formError.value = ''
    searchQuery.value = ''

    const loc = editing as SavedLocation | null
    if (loc) {
      customLabel.value = loc.customLabel ?? ''
      const matched = LOCATION_CATALOG.find(
        (item) =>
          item.ianaZone === loc.ianaZone &&
          item.city.toLowerCase() === loc.city.toLowerCase(),
      )
      if (matched) {
        useCustomZone.value = false
        selectedCatalogItem.value = matched
        customIanaZone.value = ''
        customCity.value = ''
        customCountry.value = ''
      } else {
        useCustomZone.value = true
        selectedCatalogItem.value = null
        customIanaZone.value = loc.ianaZone
        customCity.value = loc.city
        customCountry.value = loc.country
      }
    } else {
      useCustomZone.value = false
      selectedCatalogItem.value = LOCATION_CATALOG[0] ?? null
      customIanaZone.value = ''
      customCity.value = ''
      customCountry.value = ''
      customLabel.value = ''
    }
  },
  { immediate: true },
)

const chooseCatalogItem = (item: LocationCatalogItem) => {
  useCustomZone.value = false
  selectedCatalogItem.value = item
  formError.value = ''
}

const handleSubmit = () => {
  const trimmedLabel = customLabel.value.trim()

  if (useCustomZone.value) {
    const zone = customIanaZone.value.trim()
    if (!isValidIanaZone(zone)) {
      formError.value = 'Enter a valid IANA timezone (e.g., Europe/Berlin or America/New_York).'
      return
    }
    const city = customCity.value.trim() || zone.split('/').pop()?.replaceAll('_', ' ') || zone
    const country = customCountry.value.trim() || 'Custom Zone'

    emit('save', {
      id: props.editingLocation?.id,
      city,
      country,
      ianaZone: zone,
      customLabel: trimmedLabel ? trimmedLabel : undefined,
    })
    emit('close')
    return
  }

  if (!selectedCatalogItem.value) {
    formError.value = 'Select a location from the list or switch to custom IANA zone.'
    return
  }

  emit('save', {
    id: props.editingLocation?.id,
    city: selectedCatalogItem.value.city,
    country: selectedCatalogItem.value.country,
    ianaZone: selectedCatalogItem.value.ianaZone,
    customLabel: trimmedLabel ? trimmedLabel : undefined,
  })
  emit('close')
}
</script>

<template>
  <div
    v-if="isOpen"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
    role="dialog"
    aria-modal="true"
    :aria-label="editingLocation ? 'Edit location' : 'Add location'"
  >
    <div class="w-full max-w-lg rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 sm:p-6 shadow-2xl space-y-4">
      <!-- Header -->
      <div class="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3.5">
        <div>
          <h2 class="text-lg font-semibold text-[var(--text-primary)]">
            {{ editingLocation ? 'Edit Saved Location' : 'Add World Clock' }}
          </h2>
          <p class="text-xs text-[var(--text-secondary)]">
            Search cities, countries, or regions—IANA timezone is assigned automatically.
          </p>
        </div>

        <button
          type="button"
          class="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
          aria-label="Close modal"
          @click="emit('close')"
        >
          <X class="h-4 w-4" />
        </button>
      </div>

      <!-- Custom label field -->
      <div>
        <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1">
          Custom Label (optional)
        </label>
        <input
          v-model="customLabel"
          type="text"
          placeholder="e.g., My Office – Nairobi, UK Client, My Sister – Netherlands"
          class="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-emerald-500 focus:outline-none"
        />
      </div>

      <!-- Mode switch: Catalog search vs Custom IANA -->
      <div class="flex items-center gap-2 text-xs">
        <button
          type="button"
          class="rounded-lg px-3 py-1.5 font-medium transition-colors cursor-pointer"
          :class="
            !useCustomZone
              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/35'
              : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
          "
          @click="useCustomZone = false"
        >
          Search Locations
        </button>
        <button
          type="button"
          class="rounded-lg px-3 py-1.5 font-medium transition-colors cursor-pointer"
          :class="
            useCustomZone
              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/35'
              : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
          "
          @click="useCustomZone = true"
        >
          Custom IANA Zone
        </button>
      </div>

      <!-- Catalog Search -->
      <div v-if="!useCustomZone" class="space-y-2.5">
        <div class="relative">
          <Search class="h-4 w-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search Nairobi, Lagos, UAE, UK, Netherlands..."
            class="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-9 pr-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div class="max-h-52 overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] divide-y divide-[var(--border-subtle)]">
          <button
            v-for="item in matchingLocations"
            :key="item.id"
            type="button"
            class="w-full flex items-center justify-between px-3.5 py-2.5 text-left text-xs transition-colors cursor-pointer"
            :class="
              selectedCatalogItem?.id === item.id
                ? 'bg-emerald-500/15 text-[var(--text-primary)]'
                : 'hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
            "
            @click="chooseCatalogItem(item)"
          >
            <div class="flex items-center gap-2 min-w-0">
              <MapPin
                class="h-3.5 w-3.5 shrink-0"
                :class="selectedCatalogItem?.id === item.id ? 'text-emerald-400' : 'text-[var(--text-muted)]'"
              />
              <span class="font-medium text-[var(--text-primary)] truncate">
                {{ item.city }}, {{ item.country }}
              </span>
            </div>
            <span class="font-mono text-[11px] text-[var(--text-muted)] shrink-0 ml-2">
              {{ item.ianaZone }}
            </span>
          </button>

          <p
            v-if="matchingLocations.length === 0"
            class="px-3.5 py-6 text-center text-xs text-[var(--text-muted)]"
          >
            No matching locations found. Try another search or switch to Custom IANA Zone.
          </p>
        </div>
      </div>

      <!-- Custom IANA Zone Input -->
      <div v-else class="grid gap-3 sm:grid-cols-2">
        <div class="sm:col-span-2">
          <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1">
            IANA Timezone Identifier
          </label>
          <input
            v-model="customIanaZone"
            type="text"
            placeholder="e.g., Europe/Lisbon or America/Chicago"
            class="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 font-mono text-sm text-[var(--text-primary)] focus:border-emerald-500 focus:outline-none"
          />
        </div>
        <div>
          <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1">
            City Name (optional)
          </label>
          <input
            v-model="customCity"
            type="text"
            placeholder="Lisbon"
            class="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-emerald-500 focus:outline-none"
          />
        </div>
        <div>
          <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1">
            Country / Region (optional)
          </label>
          <input
            v-model="customCountry"
            type="text"
            placeholder="Portugal"
            class="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-emerald-500 focus:outline-none"
          />
        </div>
      </div>

      <p v-if="formError" class="text-xs text-rose-400">
        {{ formError }}
      </p>

      <!-- Footer actions -->
      <div class="flex items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] pt-4">
        <button
          type="button"
          class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          @click="emit('close')"
        >
          Cancel
        </button>
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer"
          @click="handleSubmit"
        >
          <Plus v-if="!editingLocation" class="h-3.5 w-3.5" />
          <span>{{ editingLocation ? 'Save Changes' : 'Add Clock' }}</span>
        </button>
      </div>
    </div>
  </div>
</template>