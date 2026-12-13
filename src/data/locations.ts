import type { LocationCatalogItem } from '../types/clock'

export const LOCATION_CATALOG: LocationCatalogItem[] = [
  {
    id: 'nairobi-ke',
    city: 'Nairobi',
    country: 'Kenya',
    ianaZone: 'Africa/Nairobi',
    aliases: ['east africa time', 'eat', 'kenya', 'ruiru'],
    region: 'East Africa',
  },
  {
    id: 'lagos-ng',
    city: 'Lagos',
    country: 'Nigeria',
    ianaZone: 'Africa/Lagos',
    aliases: ['west africa time', 'wat', 'nigeria', 'abuja'],
    region: 'West Africa',
  },
  {
    id: 'johannesburg-za',
    city: 'Johannesburg',
    country: 'South Africa',
    ianaZone: 'Africa/Johannesburg',
    aliases: ['south africa', 'sast', 'cape town', 'pretoria'],
    region: 'Southern Africa',
  },
  {
    id: 'dubai-ae',
    city: 'Dubai',
    country: 'United Arab Emirates',
    ianaZone: 'Asia/Dubai',
    aliases: ['uae', 'united arab emirates', 'abu dhabi', 'gst'],
    region: 'Middle East',
  },
  {
    id: 'london-gb',
    city: 'London',
    country: 'United Kingdom',
    ianaZone: 'Europe/London',
    aliases: ['uk', 'united kingdom', 'britain', 'gmt', 'bst', 'england'],
    region: 'Europe',
  },
  {
    id: 'amsterdam-nl',
    city: 'Amsterdam',
    country: 'Netherlands',
    ianaZone: 'Europe/Amsterdam',
    aliases: ['netherlands', 'holland', 'cet', 'cest', 'rotterdam'],
    region: 'Europe',
  },
  {
    id: 'kigali-rw',
    city: 'Kigali',
    country: 'Rwanda',
    ianaZone: 'Africa/Kigali',
    aliases: ['rwanda', 'cat'],
    region: 'East Africa',
  },
  {
    id: 'kampala-ug',
    city: 'Kampala',
    country: 'Uganda',
    ianaZone: 'Africa/Kampala',
    aliases: ['uganda', 'eat'],
    region: 'East Africa',
  },
  {
    id: 'dar-es-salaam-tz',
    city: 'Dar es Salaam',
    country: 'Tanzania',
    ianaZone: 'Africa/Dar_es_Salaam',
    aliases: ['tanzania', 'eat'],
    region: 'East Africa',
  },
  {
    id: 'accra-gh',
    city: 'Accra',
    country: 'Ghana',
    ianaZone: 'Africa/Accra',
    aliases: ['ghana', 'gmt'],
    region: 'West Africa',
  },
  {
    id: 'cairo-eg',
    city: 'Cairo',
    country: 'Egypt',
    ianaZone: 'Africa/Cairo',
    aliases: ['egypt', 'eet', 'eest'],
    region: 'North Africa',
  },
  {
    id: 'paris-fr',
    city: 'Paris',
    country: 'France',
    ianaZone: 'Europe/Paris',
    aliases: ['france', 'cet', 'cest'],
    region: 'Europe',
  },
  {
    id: 'berlin-de',
    city: 'Berlin',
    country: 'Germany',
    ianaZone: 'Europe/Berlin',
    aliases: ['germany', 'cet', 'cest'],
    region: 'Europe',
  },
  {
    id: 'zurich-ch',
    city: 'Zurich',
    country: 'Switzerland',
    ianaZone: 'Europe/Zurich',
    aliases: ['switzerland', 'cet', 'cest', 'geneva'],
    region: 'Europe',
  },
  {
    id: 'new-york-us',
    city: 'New York',
    country: 'United States',
    ianaZone: 'America/New_York',
    aliases: ['usa', 'us', 'nyc', 'est', 'edt', 'eastern'],
    region: 'North America',
  },
  {
    id: 'chicago-us',
    city: 'Chicago',
    country: 'United States',
    ianaZone: 'America/Chicago',
    aliases: ['usa', 'us', 'cst', 'cdt', 'central'],
    region: 'North America',
  },
  {
    id: 'los-angeles-us',
    city: 'Los Angeles',
    country: 'United States',
    ianaZone: 'America/Los_Angeles',
    aliases: ['usa', 'us', 'la', 'san francisco', 'pst', 'pdt', 'pacific'],
    region: 'North America',
  },
  {
    id: 'toronto-ca',
    city: 'Toronto',
    country: 'Canada',
    ianaZone: 'America/Toronto',
    aliases: ['canada', 'est', 'edt'],
    region: 'North America',
  },
  {
    id: 'sao-paulo-br',
    city: 'São Paulo',
    country: 'Brazil',
    ianaZone: 'America/Sao_Paulo',
    aliases: ['brazil', 'sao paulo', 'brt'],
    region: 'South America',
  },
  {
    id: 'mumbai-in',
    city: 'Mumbai',
    country: 'India',
    ianaZone: 'Asia/Kolkata',
    aliases: ['india', 'bangalore', 'bengaluru', 'delhi', 'ist'],
    region: 'Asia',
  },
  {
    id: 'singapore-sg',
    city: 'Singapore',
    country: 'Singapore',
    ianaZone: 'Asia/Singapore',
    aliases: ['singapore', 'sgt'],
    region: 'Asia',
  },
  {
    id: 'tokyo-jp',
    city: 'Tokyo',
    country: 'Japan',
    ianaZone: 'Asia/Tokyo',
    aliases: ['japan', 'jst'],
    region: 'Asia',
  },
  {
    id: 'sydney-au',
    city: 'Sydney',
    country: 'Australia',
    ianaZone: 'Australia/Sydney',
    aliases: ['australia', 'aest', 'aedt', 'melbourne'],
    region: 'Oceania',
  },
]

export function searchLocations(query: string): LocationCatalogItem[] {
  const normalized = query.trim().toLowerCase()
  if (!normalized) {
    return LOCATION_CATALOG
  }

  return LOCATION_CATALOG.filter((item) => {
    const haystack = [
      item.city,
      item.country,
      item.ianaZone,
      item.region ?? '',
      ...(item.aliases ?? []),
    ]
      .join(' ')
      .toLowerCase()

    return haystack.includes(normalized)
  })
}