import type { NextConfig } from 'next';
/* 옛 주소로 들어오면 새 주소로 보낸다. 로그인은 새 주소로만 돌아올 수 있다 */
const config: NextConfig = { redirects: async () => [{ source: '/:path*', has: [{ type: 'host', value: 'rule-drawer.vercel.app' }], destination: 'https://rule-keeper.vercel.app/:path*', permanent: false }] };
export default config;
