import type { ImageMetadata } from 'astro';
import raw from './linkedin.json';

/**
 * Posts do LinkedIn (só autorais, sem repost). O JSON e as imagens em
 * src/assets/linkedin/ são gerados por scripts/update-linkedin.mjs, rodado
 * no build do deploy (sem commit). O que está no repo é só o fallback.
 * Não editar à mão.
 */
type RawPost = {
  id: string;
  url: string;
  date: string;
  text: string;
  image?: string | null;
};

export type LinkedInPost = {
  id: string;
  url: string;
  date: Date;
  text: string;
  image?: ImageMetadata;
};

const images = import.meta.glob<ImageMetadata>('/src/assets/linkedin/*.{jpg,jpeg,png,webp}', {
  eager: true,
  import: 'default',
});

export const MAX_LINKEDIN_POSTS = 6;

export const linkedinPosts: LinkedInPost[] = (raw as RawPost[])
  .map((p) => ({
    id: p.id,
    url: p.url,
    date: new Date(p.date),
    text: p.text,
    image: p.image ? images[`/src/assets/linkedin/${p.image}`] : undefined,
  }))
  .sort((a, b) => b.date.getTime() - a.date.getTime())
  .slice(0, MAX_LINKEDIN_POSTS);
