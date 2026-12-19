export type Tone =
  | 'teal'
  | 'blue'
  | 'amber'
  | 'violet'
  | 'rose'
  | 'emerald'
  | 'slate'

export interface ToneStyle {
  chip: string // soft background + text, for icon chips and badges
  solid: string // solid fill, for bars
  stroke: string // hex, for SVG strokes
  glow: string // soft decorative blob
}

export const TONES: Record<Tone, ToneStyle> = {
  teal: {
    chip: 'bg-teal-50 text-teal-700',
    solid: 'bg-teal-500',
    stroke: '#14b8a6',
    glow: 'bg-teal-200/50',
  },
  blue: {
    chip: 'bg-sky-50 text-sky-700',
    solid: 'bg-sky-500',
    stroke: '#0ea5e9',
    glow: 'bg-sky-200/50',
  },
  amber: {
    chip: 'bg-amber-50 text-amber-700',
    solid: 'bg-amber-500',
    stroke: '#f59e0b',
    glow: 'bg-amber-200/50',
  },
  violet: {
    chip: 'bg-violet-50 text-violet-700',
    solid: 'bg-violet-500',
    stroke: '#8b5cf6',
    glow: 'bg-violet-200/50',
  },
  rose: {
    chip: 'bg-rose-50 text-rose-700',
    solid: 'bg-rose-500',
    stroke: '#f43f5e',
    glow: 'bg-rose-200/50',
  },
  emerald: {
    chip: 'bg-emerald-50 text-emerald-700',
    solid: 'bg-emerald-500',
    stroke: '#10b981',
    glow: 'bg-emerald-200/50',
  },
  slate: {
    chip: 'bg-slate-100 text-slate-600',
    solid: 'bg-slate-400',
    stroke: '#64748b',
    glow: 'bg-slate-200/60',
  },
}
