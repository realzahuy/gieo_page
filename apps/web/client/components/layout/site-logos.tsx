'use client';

import { createContext, useContext, type ReactNode } from 'react';

/** The logos set under Admin › Cài đặt, for every Logo on the page. */
export type SiteLogos = { name: string; light: string | null; dark: string | null };

const SiteLogosContext = createContext<SiteLogos>({ name: 'GIEO', light: null, dark: null });

export function SiteLogosProvider({ logos, children }: { logos: SiteLogos; children: ReactNode }) {
  return <SiteLogosContext.Provider value={logos}>{children}</SiteLogosContext.Provider>;
}

export function useSiteLogos() {
  return useContext(SiteLogosContext);
}
