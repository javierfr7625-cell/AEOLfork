import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { readStored, writeStored } from './lib/storage';
import type { TestStatus } from './lib/status';

export type ThemeName = 'light' | 'dark' | 'orange';

// Los mismos colores que src/index.css de la web.
const light = {
  isDark: false,
  window: '#f5f5f7',
  sidebar: '#e9e9ed',
  card: '#ffffff',
  control: '#ffffff',
  fill: 'rgba(0,0,0,0.055)',
  fillPressed: 'rgba(0,0,0,0.12)',
  sep: 'rgba(0,0,0,0.1)',
  edge: 'rgba(0,0,0,0.16)',
  label: '#1d1d1f',
  label2: '#5f5f64',
  accent: '#0071e3',
  accentText: '#0062c4',
  accentSoft: 'rgba(0,113,227,0.1)',
  okText: '#18702f',
  okSoft: '#e6f6ea',
  badText: '#c0180c',
  badSoft: '#fdebea',
  warnText: '#8a4b00',
  mid: '#c8c8cd',
};
export type Colors = typeof light;

export const THEMES: Record<ThemeName, Colors> = {
  light,
  dark: {
    isDark: true,
    window: '#000000',
    sidebar: '#0d0d0e',
    card: '#121213',
    control: '#2c2c2e',
    fill: 'rgba(255,255,255,0.09)',
    fillPressed: 'rgba(255,255,255,0.18)',
    sep: 'rgba(255,255,255,0.15)',
    edge: 'rgba(255,255,255,0.22)',
    label: '#ffffff',
    label2: '#aeaeb4',
    accent: '#0a74e6',
    accentText: '#64b0ff',
    accentSoft: 'rgba(10,132,255,0.2)',
    okText: '#63db82',
    okSoft: '#10301a',
    badText: '#ff8f87',
    badSoft: '#3d1614',
    warnText: '#ffbd59',
    mid: '#5c5c61',
  },
  orange: {
    isDark: true,
    window: '#1a1613',
    sidebar: '#231d18',
    card: '#2e261f',
    control: '#54453a',
    fill: 'rgba(255,205,160,0.08)',
    fillPressed: 'rgba(255,205,160,0.18)',
    sep: 'rgba(255,205,160,0.13)',
    edge: 'rgba(255,205,160,0.2)',
    label: '#f8f2ec',
    label2: '#c4b5a7',
    accent: '#b65c14',
    accentText: '#eea066',
    accentSoft: 'rgba(214,120,45,0.22)',
    okText: '#7fdc92',
    okSoft: '#223a26',
    badText: '#ff988d',
    badSoft: '#4b2323',
    warnText: '#f7cd6a',
    mid: '#67676c',
  },
};

/** Colores iguales en los tres temas. */
export const SYS = {
  asphalt: '#35353a',
  ok: '#1c8238',
  bad: '#d32f24',
  blue: '#0a84ff',
  green: '#30b454',
  red: '#ff453a',
  orange: '#ff9500',
  purple: '#a550d8',
  gray: '#8e8e93',
};

export const statusText = (c: Colors, status: TestStatus) =>
  status === 'perfect' ? c.okText : status === 'failed' ? c.badText : c.label2;

interface ThemeContextValue {
  name: ThemeName;
  colors: Colors;
  setTheme: (name: ThemeName) => void;
}
const ThemeContext = createContext<ThemeContextValue | null>(null);

function readTheme(): ThemeName {
  const stored = readStored('tema');
  return stored === 'dark' || stored === 'orange' ? stored : 'light';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [name, setName] = useState<ThemeName>(readTheme);
  const setTheme = useCallback((next: ThemeName) => {
    setName(next);
    writeStored('tema', next);
  }, []);
  const value = useMemo(() => ({ name, colors: THEMES[name], setTheme }), [name, setTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme necesita ThemeProvider');
  return value;
}

export const useColors = () => useTheme().colors;
