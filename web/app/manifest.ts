import type { MetadataRoute } from 'next';
/* 폰 홈 화면에 추가했을 때의 이름과 그림 */
export default function manifest(): MetadataRoute.Manifest { return { name: 'Rule Keeper', short_name: 'Rule Keeper', description: 'AI 코딩 규칙 점검', lang: 'ko', start_url: '/', display: 'standalone', background_color: '#ffffff', theme_color: '#ffffff', icons: [{ src: '/img/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/img/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/img/icon-mask.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }; }
