import type { NextConfig } from 'next';
/* 이 앱이 글을 보낼 수 있는 곳을 로그인 서버 하나로 막는다. 다른 사이트 안에 끼워 넣는 것도 막는다 */
const db = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://vvnbwfkmjaxgwjfrrbvk.supabase.co';
const csp = ["default-src 'self'", "script-src 'self' 'unsafe-inline'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "font-src 'self' data:", `connect-src 'self' ${db}`, "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'"].join('; ');
const headers = [{ key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }, { key: 'X-Frame-Options', value: 'DENY' }, { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  ...(process.env.NODE_ENV === 'production' ? [{ key: 'Content-Security-Policy', value: csp }] : [])];
/* 옛 주소로 들어오면 새 주소로 보낸다. 로그인은 새 주소로만 돌아올 수 있다 */
const config: NextConfig = { poweredByHeader: false, headers: async () => [{ source: '/:path*', headers }], redirects: async () => [{ source: '/:path*', has: [{ type: 'host', value: 'rule-drawer.vercel.app' }], destination: 'https://rule-keeper.vercel.app/:path*', permanent: false }] };
export default config;
