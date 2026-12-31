import type { MetadataRoute } from 'next';
export default function sitemap(): MetadataRoute.Sitemap { return ['', '/check', '/edit', '/convert', '/guide', '/privacy'].map(p => ({ url: `https://rule-keeper.vercel.app${p}` })); }
