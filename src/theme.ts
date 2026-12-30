import { defineTheme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral';

const family = 'Archivo Variable';
const fallbacks = "'Noto Sans Devanagari Variable', 'Noto Sans Gujarati Variable', system-ui, sans-serif";
/** Astryx draws from the same tokens as the rest of the site (src/styles.css). */
export const tarajuTheme = defineTheme({
  name: 'taraju',
  extends: neutralTheme,
  typography: { scale: { base: 16, ratio: 1.2 }, body: { family, fallbacks }, heading: { family, fallbacks } },
  radius: { base: 4, multiplier: 1 },
  tokens: {
    '--size-element-lg': '46px',
    '--color-accent': 'var(--action)', '--color-on-accent': 'var(--on-action)', '--color-accent-muted': 'var(--accent-wash)',
    '--color-text-accent': 'var(--accent-ink)', '--color-icon-accent': 'var(--accent-ink)',
    '--color-background-body': 'var(--ground)', '--color-background-surface': 'var(--sheet)', '--color-background-card': 'var(--sheet)',
    '--color-background-popover': 'var(--sheet)', '--color-background-muted': 'var(--field)',
    '--color-text-primary': 'var(--ink)', '--color-text-secondary': 'var(--ink-soft)',
    '--color-border': 'var(--line)', '--color-border-emphasized': 'var(--line-strong)',
    '--color-info': 'var(--ink-soft)', '--color-info-muted': 'var(--field)', '--color-on-info-muted': 'var(--ink)', '--color-text-info': 'var(--ink)',
    '--color-success': 'var(--safe)', '--color-warning': 'var(--careful)', '--color-error': 'var(--act)',
    '--color-text-success': 'var(--safe)', '--color-text-warning': 'var(--careful)', '--color-text-error': 'var(--act)',
    '--color-success-muted': 'var(--safe-wash)', '--color-warning-muted': 'var(--careful-wash)', '--color-error-muted': 'var(--act-wash)',
    '--color-on-success-muted': 'var(--safe)', '--color-on-warning-muted': 'var(--careful)', '--color-on-error-muted': 'var(--act)',
  },
});
