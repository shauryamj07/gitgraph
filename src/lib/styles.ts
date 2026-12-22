import type { DiffStatus, NodeCategory } from './types';

export const CATEGORY_META: Record<
  NodeCategory,
  {
    label: string;
    shortLabel: string;
    accent: string;
    cardDarkStyle: string;
    cardLightStyle: string;
    headerClass: string;
    textClass: string;
    badgeClass: string;
    dotClass: string;
    pillActiveClass: string;
  }
> = {
  frontend: {
    label: 'Client / UI',
    shortLabel: 'Frontend',
    accent: '#3b82f6',
    cardDarkStyle:
      'dark:from-[#192338] dark:to-[#131b2b] dark:border-blue-400/35 dark:hover:border-blue-400/65',
    cardLightStyle:
      'from-[#ffffff] to-[#edf4ff] border-blue-500/25 hover:border-blue-500/55',
    headerClass: 'bg-transparent',
    textClass: 'text-blue-700 dark:text-blue-300',
    badgeClass:
      'bg-blue-500/10 text-blue-700 border-blue-500/25 dark:text-blue-300 dark:border-blue-400/25',
    dotClass: 'bg-blue-500 dark:bg-blue-400',
    pillActiveClass:
      'bg-blue-500/12 text-blue-800 border-blue-500/40 dark:text-blue-200 dark:border-blue-400/40',
  },
  backend: {
    label: 'API / Service',
    shortLabel: 'Backend',
    accent: '#10b981',
    cardDarkStyle:
      'dark:from-[#142926] dark:to-[#0f201d] dark:border-emerald-400/35 dark:hover:border-emerald-400/65',
    cardLightStyle:
      'from-[#ffffff] to-[#eafaf4] border-emerald-500/25 hover:border-emerald-500/55',
    headerClass: 'bg-transparent',
    textClass: 'text-emerald-700 dark:text-emerald-300',
    badgeClass:
      'bg-emerald-500/10 text-emerald-700 border-emerald-500/25 dark:text-emerald-300 dark:border-emerald-400/25',
    dotClass: 'bg-emerald-500 dark:bg-emerald-400',
    pillActiveClass:
      'bg-emerald-500/12 text-emerald-800 border-emerald-500/40 dark:text-emerald-200 dark:border-emerald-400/40',
  },
  database: {
    label: 'Storage / DB',
    shortLabel: 'DB',
    accent: '#f59e0b',
    cardDarkStyle:
      'dark:from-[#292114] dark:to-[#1f190f] dark:border-amber-400/35 dark:hover:border-amber-400/65',
    cardLightStyle:
      'from-[#ffffff] to-[#fef6e7] border-amber-500/30 hover:border-amber-500/60',
    headerClass: 'bg-transparent',
    textClass: 'text-amber-700 dark:text-amber-300',
    badgeClass:
      'bg-amber-500/10 text-amber-800 border-amber-500/25 dark:text-amber-300 dark:border-amber-400/25',
    dotClass: 'bg-amber-500 dark:bg-amber-400',
    pillActiveClass:
      'bg-amber-500/12 text-amber-900 border-amber-500/40 dark:text-amber-200 dark:border-amber-400/40',
  },
  ai: {
    label: 'AI / Engine',
    shortLabel: 'AI',
    accent: '#06b6d4',
    cardDarkStyle:
      'dark:from-[#132631] dark:to-[#0f1d26] dark:border-cyan-400/35 dark:hover:border-cyan-400/65',
    cardLightStyle:
      'from-[#ffffff] to-[#e9f9fc] border-cyan-500/25 hover:border-cyan-500/55',
    headerClass: 'bg-transparent',
    textClass: 'text-cyan-700 dark:text-cyan-300',
    badgeClass:
      'bg-cyan-500/10 text-cyan-700 border-cyan-500/25 dark:text-cyan-300 dark:border-cyan-400/25',
    dotClass: 'bg-cyan-500 dark:bg-cyan-400',
    pillActiveClass:
      'bg-cyan-500/12 text-cyan-800 border-cyan-500/40 dark:text-cyan-200 dark:border-cyan-400/40',
  },
  config: {
    label: 'Core / Config',
    shortLabel: 'Core',
    accent: '#6366f1',
    cardDarkStyle:
      'dark:from-[#1a1f36] dark:to-[#131729] dark:border-indigo-400/35 dark:hover:border-indigo-400/65',
    cardLightStyle:
      'from-[#ffffff] to-[#eff1fe] border-indigo-500/25 hover:border-indigo-500/55',
    headerClass: 'bg-transparent',
    textClass: 'text-indigo-700 dark:text-indigo-300',
    badgeClass:
      'bg-indigo-500/10 text-indigo-700 border-indigo-500/25 dark:text-indigo-300 dark:border-indigo-400/25',
    dotClass: 'bg-indigo-500 dark:bg-indigo-400',
    pillActiveClass:
      'bg-indigo-500/12 text-indigo-800 border-indigo-500/40 dark:text-indigo-200 dark:border-indigo-400/40',
  },
  external: {
    label: 'External',
    shortLabel: 'External',
    accent: '#f43f5e',
    cardDarkStyle:
      'dark:from-[#2c1722] dark:to-[#211119] dark:border-rose-400/35 dark:hover:border-rose-400/65',
    cardLightStyle:
      'from-[#ffffff] to-[#fff0f3] border-rose-500/25 hover:border-rose-500/55',
    headerClass: 'bg-transparent',
    textClass: 'text-rose-700 dark:text-rose-300',
    badgeClass:
      'bg-rose-500/10 text-rose-700 border-rose-500/25 dark:text-rose-300 dark:border-rose-400/25',
    dotClass: 'bg-rose-500 dark:bg-rose-400',
    pillActiveClass:
      'bg-rose-500/12 text-rose-800 border-rose-500/40 dark:text-rose-200 dark:border-rose-400/40',
  },
};

export const DIFF_META: Record<
  DiffStatus,
  { label: string; badgeClass: string; cardRingClass: string }
> = {
  added: {
    label: '+ Added',
    badgeClass:
      'bg-emerald-500/15 text-emerald-700 border-emerald-500/40 dark:text-emerald-300',
    cardRingClass: 'ring-2 ring-emerald-500/60',
  },
  modified: {
    label: '~ Modified',
    badgeClass:
      'bg-amber-500/15 text-amber-800 border-amber-500/40 dark:text-amber-300',
    cardRingClass: 'ring-2 ring-amber-500/60',
  },
  removed: {
    label: '- Removed',
    badgeClass:
      'bg-rose-500/15 text-rose-700 border-rose-500/40 dark:text-rose-300',
    cardRingClass: 'ring-2 ring-rose-500/60 border-dashed opacity-85',
  },
  unchanged: {
    label: 'Unchanged',
    badgeClass: 'bg-secondary text-muted-foreground border-border',
    cardRingClass: '',
  },
};
