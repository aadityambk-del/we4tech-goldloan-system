import type { ReactNode } from 'react';
import { Theme } from '@astryxdesign/core/theme';
import { tarajuTheme } from './theme';
/** A dark ink-blue band. Everything inside it, Astryx parts too, uses the dark colours in both modes. */
export function Deep({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={'deep ' + className}><Theme theme={tarajuTheme} mode="dark">{children}</Theme></div>;
}
