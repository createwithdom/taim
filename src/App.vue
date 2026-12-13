<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import DashboardView from './components/DashboardView.vue'
import LandingView from './components/LandingView.vue'
import {
  getDefaultSavedLocations,
  loadPreferences,
  savePreferences,
} from './services/storage'
import type { SavedLocation, UserPreferences } from './types/clock'

const prefs = ref<UserPreferences>(loadPreferences())
const showLanding = ref<boolean>(!prefs.value.hasVisitedDashboard)

const applyThemeToDocument = (mode: UserPreferences['theme']) => {
  const root = document.documentElement
  if (mode === 'dark') {
    root.classList.add('dark')
  } else {
    root.classList.remove('dark')
  }
}

watch(
  () => prefs.value.theme,
  (mode) => {
    applyThemeToDocument(mode)
    savePreferences(prefs.value)
  },
  { immediate: true },
)

watch(
  prefs,
  (nextPrefs) => {
    savePreferences(nextPrefs)
  },
  { deep: true },
)

onMounted(() => {
  applyThemeToDocument(prefs.value.theme)
})

const toggleTheme = () => {
  prefs.value.theme = prefs.value.theme === 'dark' ? 'light' : 'dark'
}

const toggle24Hour = () => {
  prefs.value.use24Hour = !prefs.value.use24Hour
}

const toggleSeconds = () => {
  prefs.value.showSeconds = !prefs.value.showSeconds
}

const openDashboard = () => {
  prefs.value.hasVisitedDashboard = true
  showLanding.value = false
}

const openLanding = () => {
  showLanding.value = true
}

const updatePrimary = (payload: { zone: string; label?: string }) => {
  prefs.value.primaryZone = payload.zone
  prefs.value.primaryLabel = payload.label
}

const setLocationAsPrimary = (location: SavedLocation) => {
  prefs.value.primaryZone = location.ianaZone
  prefs.value.primaryLabel = location.customLabel ?? `${location.city}, ${location.country}`
}

const upsertLocation = (payload: {
  id?: string
  city: string
  country: string
  ianaZone: string
  customLabel?: string
}) => {
  if (payload.id) {
    const idx = prefs.value.savedLocations.findIndex((item) => item.id === payload.id)
    if (idx !== -1) {
      const updated: SavedLocation = {
        id: payload.id,
        city: payload.city,
        country: payload.country,
        ianaZone: payload.ianaZone,
        customLabel: payload.customLabel,
      }
      prefs.value.savedLocations[idx] = updated
      return
    }
  }

  const newLocation: SavedLocation = {
    id: `loc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    city: payload.city,
    country: payload.country,
    ianaZone: payload.ianaZone,
    customLabel: payload.customLabel,
  }
  prefs.value.savedLocations.unshift(newLocation)
}

const removeLocation = (id: string) => {
  prefs.value.savedLocations = prefs.value.savedLocations.filter((item) => item.id !== id)
}

const restoreDefaults = () => {
  prefs.value.savedLocations = getDefaultSavedLocations(prefs.value.primaryZone)
}

const addQuickLink = (payload: { label: string; url: string }) => {
  prefs.value.quickLinks.push({
    id: `ql-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    label: payload.label,
    url: payload.url,
  })
}

const removeQuickLink = (id: string) => {
  prefs.value.quickLinks = prefs.value.quickLinks.filter((item) => item.id !== id)
}
</script>

<template>
  <LandingView
    v-if="showLanding"
    :theme="prefs.theme"
    :primary-zone="prefs.primaryZone"
    :quick-links="prefs.quickLinks"
    @open-dashboard="openDashboard"
    @toggle-theme="toggleTheme"
    @add-quick-link="addQuickLink"
    @remove-quick-link="removeQuickLink"
  />

  <DashboardView
    v-else
    :preferences="prefs"
    @toggle-theme="toggleTheme"
    @toggle-24h="toggle24Hour"
    @toggle-seconds="toggleSeconds"
    @open-landing="openLanding"
    @update-primary="updatePrimary"
    @set-primary="setLocationAsPrimary"
    @upsert-location="upsertLocation"
    @remove-location="removeLocation"
    @restore-defaults="restoreDefaults"
    @add-quick-link="addQuickLink"
    @remove-quick-link="removeQuickLink"
  />
</template>