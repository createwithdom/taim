import { DateTime } from 'luxon';
import type { QuickLink, SavedLocation, UserPreferences } from '../types/clock';

const STORAGE_KEY = 'taim:preferences:v2';

export function detectBrowserTimeZone(): string {
  try {
    const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (detected && DateTime.local().setZone(detected).isValid) {
      return detected;
    }
  } catch {
    // Fallback below
  }
  return 'UTC';
}

export function getDefaultSavedLocations(primaryZone: string): SavedLocation[] {
  const starterPool: SavedLocation[] = [
    {
      id: 'starter-nairobi',
      city: 'Nairobi',
      country: 'Kenya',
      ianaZone: 'Africa/Nairobi',
      customLabel: 'East Africa Hub',
    },
    {
      id: 'starter-london',
      city: 'London',
      country: 'United Kingdom',
      ianaZone: 'Europe/London',
      customLabel: 'UK Team',
    },
    {
      id: 'starter-dubai',
      city: 'Dubai',
      country: 'United Arab Emirates',
      ianaZone: 'Asia/Dubai',
      customLabel: 'Gulf Office',
    },
    {
      id: 'starter-new-york',
      city: 'New York',
      country: 'United States',
      ianaZone: 'America/New_York',
      customLabel: 'US East',
    },
  ];

  const filtered = starterPool.filter((item) => item.ianaZone !== primaryZone);
  return filtered.slice(0, 3);
}

export function getDefaultQuickLinks(): QuickLink[] {
  return [
    { id: 'ql-meet', label: 'Google Meet', url: 'https://meet.google.com' },
    { id: 'ql-calendar', label: 'Google Calendar', url: 'https://calendar.google.com' },
    { id: 'ql-github', label: 'GitHub', url: 'https://github.com' },
    { id: 'ql-claude', label: 'Claude', url: 'https://claude.ai' },
    { id: 'ql-chatgpt', label: 'ChatGPT', url: 'https://chatgpt.com' },
    { id: 'ql-gemini', label: 'Gemini', url: 'https://gemini.google.com' },
    { id: 'ql-copilot', label: 'Copilot', url: 'https://copilot.microsoft.com' },
    { id: 'ql-perplexity', label: 'Perplexity', url: 'https://www.perplexity.ai' },
    { id: 'ql-deepseek', label: 'DeepSeek', url: 'https://chat.deepseek.com' },
  ];
}

export function getDefaultPreferences(): UserPreferences {
  const primaryZone = detectBrowserTimeZone();
  return {
    version: 2,
    primaryZone,
    primaryLabel: undefined,
    use24Hour: false,
    showSeconds: true,
    theme: 'dark',
    savedLocations: getDefaultSavedLocations(primaryZone),
    quickLinks: getDefaultQuickLinks(),
    hasVisitedDashboard: false,
  };
}

export function loadPreferences(): UserPreferences {
  const fallback = getDefaultPreferences();

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return fallback;
    }

    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    const primaryZone =
      typeof parsed.primaryZone === 'string' &&
      DateTime.local().setZone(parsed.primaryZone).isValid
        ? parsed.primaryZone
        : fallback.primaryZone;

    const savedLocations = Array.isArray(parsed.savedLocations)
      ? parsed.savedLocations.filter(
          (loc): loc is SavedLocation =>
            Boolean(loc) &&
            typeof loc.id === 'string' &&
            typeof loc.city === 'string' &&
            typeof loc.country === 'string' &&
            typeof loc.ianaZone === 'string' &&
            DateTime.local().setZone(loc.ianaZone).isValid,
        )
      : fallback.savedLocations;

    const quickLinks = Array.isArray(parsed.quickLinks)
      ? parsed.quickLinks.filter(
          (link): link is QuickLink =>
            Boolean(link) &&
            typeof link.id === 'string' &&
            typeof link.label === 'string' &&
            typeof link.url === 'string',
        )
      : fallback.quickLinks;

    return {
      version: typeof parsed.version === 'number' ? parsed.version : 2,
      primaryZone,
      primaryLabel:
        typeof parsed.primaryLabel === 'string' && parsed.primaryLabel.trim()
          ? parsed.primaryLabel.trim()
          : undefined,
      use24Hour:
        typeof parsed.use24Hour === 'boolean' ? parsed.use24Hour : fallback.use24Hour,
      showSeconds:
        typeof parsed.showSeconds === 'boolean' ? parsed.showSeconds : fallback.showSeconds,
      theme: parsed.theme === 'light' || parsed.theme === 'dark' ? parsed.theme : fallback.theme,
      savedLocations,
      quickLinks,
      hasVisitedDashboard:
        typeof parsed.hasVisitedDashboard === 'boolean'
          ? parsed.hasVisitedDashboard
          : fallback.hasVisitedDashboard,
    };
  } catch {
    return fallback;
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}