import type { SavedLocation, ThemeMode, UserPreferences } from '../types/clock'
import { detectBrowserTimeZone, resolveSafeZone } from './timeEngine'

export const STORAGE_KEY = 'taim_preferences_v1'
export const STORAGE_VERSION = 1

export function getDefaultSavedLocations(primaryZone: string): SavedLocation[] {
  const defaults: SavedLocation[] = [
    {
      id: 'default-nairobi',
      ianaZone: 'Africa/Nairobi',
      city: 'Nairobi',
      country: 'Kenya',
      customLabel: 'My Office – Nairobi',
    },
    {
      id: 'default-lagos',
      ianaZone: 'Africa/Lagos',
      city: 'Lagos',
      country: 'Nigeria',
      customLabel: 'Office Team – Lagos',
    },
    {
      id: 'default-johannesburg',
      ianaZone: 'Africa/Johannesburg',
      city: 'Johannesburg',
      country: 'South Africa',
      customLabel: 'Johannesburg Office',
    },
    {
      id: 'default-dubai',
      ianaZone: 'Asia/Dubai',
      city: 'Dubai',
      country: 'United Arab Emirates',
      customLabel: 'UAE Partner',
    },
    {
      id: 'default-london',
      ianaZone: 'Europe/London',
      city: 'London',
      country: 'United Kingdom',
      customLabel: 'UK Client',
    },
    {
      id: 'default-amsterdam',
      ianaZone: 'Europe/Amsterdam',
      city: 'Amsterdam',
      country: 'Netherlands',
      customLabel: 'My Sister – Netherlands',
    },
  ]

  // Keep saved locations helpful even if primaryZone matches one of them
  return defaults.filter((loc) => loc.ianaZone !== primaryZone || defaults.length <= 6)
}

export function createDefaultPreferences(): UserPreferences {
  const primaryZone = detectBrowserTimeZone()
  return {
    version: STORAGE_VERSION,
    hasVisitedDashboard: false,
    primaryZone,
    savedLocations: getDefaultSavedLocations(primaryZone),
    theme: 'dark',
    showSeconds: true,
    use24Hour: false,
  }
}

export function loadPreferences(): UserPreferences {
  const defaults = createDefaultPreferences()

  if (typeof window === 'undefined' || !window.localStorage) {
    return defaults
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaults

    const parsed = JSON.parse(raw) as Partial<UserPreferences>
    if (!parsed || typeof parsed !== 'object') return defaults

    const primaryZone =
      typeof parsed.primaryZone === 'string'
        ? resolveSafeZone(parsed.primaryZone)
        : defaults.primaryZone

    const theme: ThemeMode = parsed.theme === 'light' ? 'light' : 'dark'

    const savedLocations: SavedLocation[] = Array.isArray(parsed.savedLocations)
      ? parsed.savedLocations
          .filter(
            (item): item is SavedLocation =>
              Boolean(item) &&
              typeof item.id === 'string' &&
              typeof item.ianaZone === 'string' &&
              typeof item.city === 'string' &&
              typeof item.country === 'string',
          )
          .map((item) => ({
            id: item.id,
            ianaZone: resolveSafeZone(item.ianaZone),
            city: item.city,
            country: item.country,
            customLabel:
              typeof item.customLabel === 'string' && item.customLabel.trim()
                ? item.customLabel.trim()
                : undefined,
          }))
      : defaults.savedLocations

    return {
      version: STORAGE_VERSION,
      hasVisitedDashboard: Boolean(parsed.hasVisitedDashboard),
      primaryZone,
      primaryLabel:
        typeof parsed.primaryLabel === 'string' && parsed.primaryLabel.trim()
          ? parsed.primaryLabel.trim()
          : undefined,
      savedLocations,
      theme,
      showSeconds:
        typeof parsed.showSeconds === 'boolean'
          ? parsed.showSeconds
          : defaults.showSeconds,
      use24Hour:
        typeof parsed.use24Hour === 'boolean'
          ? parsed.use24Hour
          : defaults.use24Hour,
    }
  } catch {
    return defaults
  }
}

export function savePreferences(prefs: UserPreferences): void {
  if (typeof window === 'undefined' || !window.localStorage) return

  try {
    const payload: UserPreferences = {
      ...prefs,
      version: STORAGE_VERSION,
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}