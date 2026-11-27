export const FOOD_EMOJIS = [
  '🍜',
  '🍣',
  '🥩',
  '🍕',
  '🍔',
  '🌮',
  '🍛',
  '🥟',
  '☕',
  '🍰',
  '🍨',
  '🍺',
  '🦐',
  '🍽️',
];

export function suggestFoodEmoji(text: string): string {
  const lower = text.toLowerCase();
  if (/ramen|noodle|udon|soba|pho|pasta|拉麵|烏龍|麵/.test(lower)) return '🍜';
  if (/sushi|sashimi|omakase|壽司|刺身/.test(lower)) return '🍣';
  if (/steak|bbq|yakiniku|grill|kebab|meat|燒肉|牛排|烤肉/.test(lower)) return '🥩';
  if (/pizza|pizzeria|披薩/.test(lower)) return '🍕';
  if (/burger|sandwich|漢堡/.test(lower)) return '🍔';
  if (/taco|mexican|burrito/.test(lower)) return '🌮';
  if (/curry|indian|thai|咖哩/.test(lower)) return '🍛';
  if (/dumpling|dim.?sum|gyoza|chinese|cantonese|小籠包|餃子|點心/.test(lower)) return '🥟';
  if (/coffee|cafe|espresso|tea|matcha|咖啡|茶/.test(lower)) return '☕';
  if (/bakery|cake|dessert|pastry|donut|waffle|甜點|蛋糕|麵包/.test(lower)) return '🍰';
  if (/ice.?cream|gelato|冰/.test(lower)) return '🍨';
  if (/bar|izakaya|pub|beer|wine|cocktail|居酒屋|酒/.test(lower)) return '🍺';
  if (/seafood|fish|crab|oyster|海鮮|蟹/.test(lower)) return '🦐';
  return '🍽️';
}

export interface RestaurantEnrichment {
  cuisine?: string;
  openingHours?: string;
  phone?: string;
  website?: string;
  suggestedEmoji: string;
}

interface OverpassElement {
  tags?: {
    name?: string;
    cuisine?: string;
    opening_hours?: string;
    phone?: string;
    'contact:phone'?: string;
    website?: string;
    'contact:website'?: string;
  };
}

/**
 * Queries OpenStreetMap Overpass API (100% free, no API key) for food POI metadata
 * (cuisine, opening_hours, phone, website) near the selected coordinates.
 */
export async function enrichRestaurantFromOsm(
  name: string,
  lat: number,
  lng: number
): Promise<RestaurantEnrichment> {
  const fallback: RestaurantEnrichment = {
    suggestedEmoji: suggestFoodEmoji(name),
  };

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return fallback;
  }

  try {
    const query = `[out:json][timeout:4];(node["amenity"~"restaurant|cafe|fast_food|bar|pub|ice_cream|bakery"](around:75,${lat.toFixed(5)},${lng.toFixed(5)});way["amenity"~"restaurant|cafe|fast_food|bar|pub|ice_cream|bakery"](around:75,${lat.toFixed(5)},${lng.toFixed(5)}););out tags 8;`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      body: `data=${encodeURIComponent(query)}`,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) return fallback;
    const data = (await res.json()) as { elements?: OverpassElement[] };
    const elements = data.elements ?? [];
    if (elements.length === 0) return fallback;

    const lowerName = name.toLowerCase();
    // Prefer an element whose OSM name matches, otherwise take the first food POI with tags
    const best =
      elements.find(
        (el) =>
          el.tags?.name &&
          (el.tags.name.toLowerCase().includes(lowerName) ||
            lowerName.includes(el.tags.name.toLowerCase()))
      ) ?? elements[0];

    const tags = best?.tags;
    if (!tags) return fallback;

    const rawCuisine = tags.cuisine
      ?.split(/[;,]/)
      .map((s) => s.trim().replace(/_/g, ' '))
      .filter(Boolean)
      .slice(0, 2)
      .join(' · ');

    const phone = tags.phone || tags['contact:phone'];
    const website = tags.website || tags['contact:website'];

    return {
      cuisine: rawCuisine || undefined,
      openingHours: tags.opening_hours || undefined,
      phone: phone || undefined,
      website: website || undefined,
      suggestedEmoji: suggestFoodEmoji(`${name} ${rawCuisine ?? ''}`),
    };
  } catch {
    return fallback;
  }
}

export function formatFullAddress(
  address?: string,
  city?: string,
  country?: string
): string {
  const parts: string[] = [];
  const trimmed = (address ?? '').trim();
  if (trimmed) parts.push(trimmed);

  const lower = trimmed.toLowerCase();
  if (city && city.trim() && !lower.includes(city.trim().toLowerCase())) {
    parts.push(city.trim());
  }
  if (
    country &&
    country.trim() &&
    !lower.includes(country.trim().toLowerCase())
  ) {
    parts.push(country.trim());
  }
  return parts.join(', ');
}

export function buildGoogleMapsUrl(
  name: string,
  address: string,
  lat: number,
  lng: number
): string {
  const query = encodeURIComponent(
    [name, address].filter(Boolean).join(', ') || `${lat},${lng}`
  );
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

export const buildRestaurantGoogleMapsUrl = buildGoogleMapsUrl;
