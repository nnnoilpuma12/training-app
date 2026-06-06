import type { ReactElement } from 'react'

export type Icon = (color: string, size?: number) => ReactElement

/** 細線・幾何のみのアイコン群（プロトタイプ Ic 由来）。 */
export const Ic = {
  back: (c: string, s = 24) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none"><path d="M15 5l-7 7 7 7" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
  ),
  chevR: (c: string, s = 20) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none"><path d="M9 5l7 7-7 7" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
  ),
  search: (c: string, s = 20) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="7" stroke={c} strokeWidth="2" /><path d="M16.5 16.5L21 21" stroke={c} strokeWidth="2" strokeLinecap="round" /></svg>
  ),
  plus: (c: string, s = 22) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke={c} strokeWidth="2.4" strokeLinecap="round" /></svg>
  ),
  minus: (c: string, s = 22) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none"><path d="M5 12h14" stroke={c} strokeWidth="2.4" strokeLinecap="round" /></svg>
  ),
  home: (c: string, s = 24) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none"><path d="M4 10.5L12 4l8 6.5M6 9.5V20h12V9.5" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
  ),
  chart: (c: string, s = 24) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none"><path d="M4 4v16h16" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><path d="M7 14l4-4 3 3 4-6" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
  ),
  cal: (c: string, s = 24) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none"><rect x="4" y="5" width="16" height="16" rx="2.5" stroke={c} strokeWidth="2" /><path d="M4 9h16M8 3v4M16 3v4" stroke={c} strokeWidth="2" strokeLinecap="round" /></svg>
  ),
  check: (c: string, s = 24) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none"><path d="M5 12.5l4.5 4.5L19 7" stroke={c} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
  ),
  spark: (c: string, s = 22) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none"><path d="M12 3l1.8 6.2L20 11l-6.2 1.8L12 19l-1.8-6.2L4 11l6.2-1.8L12 3z" fill={c} /></svg>
  ),
  dumbbell: (c: string, s = 22) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none"><path d="M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10" stroke={c} strokeWidth="2" strokeLinecap="round" /></svg>
  ),
  del: (c: string, s = 22) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none"><path d="M5 7h14M9 7V5h6v2M7 7l1 12h8l1-12" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
  ),
  bksp: (c: string, s = 24) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none"><path d="M9 5h11v14H9L3 12 9 5z" stroke={c} strokeWidth="2" strokeLinejoin="round" /><path d="M12 9.5l5 5M17 9.5l-5 5" stroke={c} strokeWidth="2" strokeLinecap="round" /></svg>
  ),
}
