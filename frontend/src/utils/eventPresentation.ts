import { EventItem } from '../types';

export interface CategoryMeta {
  key: string;
  label: string;
  shortLabel: string;
  badgeClass: string;
  glowGradient: string;
  accentHex: string;
  secondaryHex: string;
  tagline: string;
}

export const EVENT_CATEGORIES: CategoryMeta[] = [
  {
    key: 'concert',
    label: 'Music & Concerts',
    shortLabel: 'Concerts',
    badgeClass: 'bg-fuchsia-500/15 text-fuchsia-300 ring-1 ring-fuchsia-400/30',
    glowGradient: 'from-fuchsia-600/40 via-violet-600/30 to-cyan-500/20',
    accentHex: '#d946ef',
    secondaryHex: '#22d3ee',
    tagline: 'Spatial acoustics, laser stages, and unforgettable live performances.',
  },
  {
    key: 'conference',
    label: 'Technology Conferences',
    shortLabel: 'Tech & AI',
    badgeClass: 'bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-400/30',
    glowGradient: 'from-cyan-500/35 via-indigo-600/30 to-violet-600/25',
    accentHex: '#22d3ee',
    secondaryHex: '#8b5cf6',
    tagline: 'Keynotes, engineering craft summits, and frontier technology showcases.',
  },
  {
    key: 'sports',
    label: 'Sports',
    shortLabel: 'Sports',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30',
    glowGradient: 'from-emerald-500/35 via-teal-600/25 to-cyan-500/20',
    accentHex: '#10b981',
    secondaryHex: '#22d3ee',
    tagline: 'Championship stadium nights, high-voltage rivalries, and prime seating.',
  },
  {
    key: 'theatre',
    label: 'Theatre',
    shortLabel: 'Theatre',
    badgeClass: 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/30',
    glowGradient: 'from-amber-500/35 via-rose-600/25 to-violet-600/20',
    accentHex: '#f59e0b',
    secondaryHex: '#a855f7',
    tagline: 'Orchestral premieres, stage drama, and grand auditorium productions.',
  },
  {
    key: 'entertainment',
    label: 'Entertainment',
    shortLabel: 'Entertainment',
    badgeClass: 'bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/30',
    glowGradient: 'from-violet-600/40 via-purple-600/30 to-pink-500/20',
    accentHex: '#8b5cf6',
    secondaryHex: '#ec4899',
    tagline: 'Immersive festivals, visual art spectacles, and late-night showcases.',
  },
  {
    key: 'workshops',
    label: 'Workshops',
    shortLabel: 'Workshops',
    badgeClass: 'bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/30',
    glowGradient: 'from-sky-500/35 via-indigo-500/25 to-cyan-400/20',
    accentHex: '#38bdf8',
    secondaryHex: '#818cf8',
    tagline: 'Hands-on masterclasses, creative labs, and small-group mentorship.',
  },
];

const FALLBACK_CATEGORY: CategoryMeta = EVENT_CATEGORIES[4];

export function getCategoryMeta(category: string): CategoryMeta {
  const normalized = category.trim().toLowerCase();
  return (
    EVENT_CATEGORIES.find(
      (item) =>
        item.key === normalized ||
        item.label.toLowerCase() === normalized ||
        item.shortLabel.toLowerCase() === normalized
    ) || FALLBACK_CATEGORY
  );
}

export function buildEventDescription(event: EventItem): string {
  const meta = getCategoryMeta(event.category);
  return `Experience ${event.name} live at ${event.venue}. Curated under ${meta.label} (${event.eventCode}), this experience delivers ${meta.tagline.toLowerCase()}`;
}

export function formatCurrency(amount: number): string {
  return `$${amount.toFixed(2)}`;
}
