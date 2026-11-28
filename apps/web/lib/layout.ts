import { serverApi } from './api';

export type NavigationItem = { key: string; location: string; label: string; href: string };
export type PublicLayout = {
  settings: Record<string, any>;
  navigation: NavigationItem[];
  publishedPaths: string[];
};

export function getPublicLayout() {
  return serverApi<PublicLayout>('/public/layout');
}
