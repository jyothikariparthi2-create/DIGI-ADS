/**
 * Update or create meta tags for Open Graph and Twitter Cards.
 * Used for social sharing and SEO.
 */
export function updateMetaTags(meta: {
  title?: string;
  description?: string;
  image?: string;
  url?: string;
  type?: string;
}): void {
  const tags = [
    { property: 'og:title', content: meta.title },
    { property: 'og:description', content: meta.description },
    { property: 'og:image', content: meta.image },
    { property: 'og:url', content: meta.url },
    { property: 'og:type', content: meta.type || 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: meta.title },
    { name: 'twitter:description', content: meta.description },
    { name: 'twitter:image', content: meta.image },
    { name: 'description', content: meta.description },
  ];

  tags.forEach(({ property, name, content }) => {
    if (!content) return;

    const selector = property ? `meta[property="${property}"]` : `meta[name="${name}"]`;
    let element = document.querySelector<HTMLMetaElement>(selector);

    if (!element) {
      element = document.createElement('meta');
      if (property) element.setAttribute('property', property);
      if (name) element.setAttribute('name', name);
      document.head.appendChild(element);
    }

    element.setAttribute('content', content);
  });
}

/**
 * Remove meta tags on unmount.
 */
export function cleanupMetaTags(): void {
  const selectors = [
    'meta[property^="og:"]',
    'meta[name^="twitter:"]',
    'meta[name="description"]',
  ];

  selectors.forEach(selector => {
    document.querySelectorAll(selector).forEach(el => el.remove());
  });
}
