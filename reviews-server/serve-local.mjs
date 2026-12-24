import { Miniflare } from 'miniflare';
const mf = new Miniflare({ modules: true, scriptPath: 'dist/worker.js', compatibilityDate: '2025-09-01', d1Databases: ['DB'], port: 8787,
  bindings: { ADMIN_TOKEN: 'test-admin-token-0123456789abcdef', ALLOWED_ORIGINS: 'http://localhost:8765' } });
console.log('ready', String(await mf.ready));
