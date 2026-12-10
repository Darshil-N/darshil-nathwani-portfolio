// Per-page title, description, canonical and robots, for a single-page app whose index.html carries
// only the home page's. Each route calls useSEO; tags are updated in place (and shared tags like
// og:title follow along, so link previews of a route read right when they run the page).
import { useEffect } from 'react';

export const SITE = 'https://darshilnathwani.netlify.app';

type SEO = {
  title: string;
  description: string;
  /** path, e.g. "/projects" */
  path: string;
  /** keep the page out of search results (404s and the like) */
  noindex?: boolean;
};

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = content;
}

export function useSEO({ title, description, path, noindex }: SEO) {
  useEffect(() => {
    const url = `${SITE}${path}`;
    document.title = title;
    setMeta('name', 'description', description);
    setMeta('name', 'robots', noindex ? 'noindex,follow' : 'index,follow,max-image-preview:large');
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:url', url);
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', description);
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = url;
  }, [title, description, path, noindex]);
}

export const HOME_SEO: SEO = {
  title: 'Darshil Nathwani — AI Engineer & Full-Stack Developer',
  description:
    'Darshil Nathwani: AI engineer and full-stack developer in Bengaluru. IEEE TENCON 2026 published researcher (Drishti-AI), React and React Native apps live on the App Store and Play Store. Information Science at DSCE.',
  path: '/',
};
