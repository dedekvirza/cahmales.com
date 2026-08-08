// Schema generator (FAQ, Article, HowTo, BreadcrumbList, WebApplication)
export type FAQ = { question: string; answer: string };
export type ArticleMeta = {
  title: string;
  description: string;
  published_at?: string;
  updated_at?: string;
  url?: string;
  image?: string;
};
export type HowToStep = { name: string; text: string };

export function articleSchema(data: ArticleMeta) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: data.title,
    description: data.description,
    author: { '@type': 'Organization', name: 'Cahmales' },
    publisher: {
      '@type': 'Organization',
      name: 'Cahmales',
      logo: { '@type': 'ImageObject', url: 'https://cahmales.com/logo.png' }
    },
    datePublished: data.published_at,
    dateModified: data.updated_at,
    mainEntityOfPage: data.url
  };
}

export function faqSchema(faqs: FAQ[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer }
    }))
  };
}

export function howtoSchema(steps: HowToStep[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: steps[0]?.name,
    step: steps.map((s, i) => ({
      '@type': 'HowToStep',
      position: i + 1,
      name: s.name,
      text: s.text
    }))
  };
}

export function webAppSchema(opts: { name: string; description: string; url: string }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: opts.name,
    description: opts.description,
    url: opts.url,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Any',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'IDR' }
  };
}

export function breadcrumbSchema(items: Array<{ name: string; url: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: item.url
    }))
  };
}