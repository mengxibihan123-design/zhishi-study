import vinext from 'vinext';
import { defineConfig } from 'vite';
import { configureToolEnvironment } from './scripts/tool-environment.mjs';

export default defineConfig(async () => {
  configureToolEnvironment(process.cwd());
  const { cloudflare } = await import('@cloudflare/vite-plugin');
  return {
    server: { host: '127.0.0.1' },
    plugins: [
      vinext(),
      cloudflare({
        viteEnvironment: { name: 'rsc', childEnvironments: ['ssr'] },
        inspectorPort: false,
        config: {
          name: 'zhishi-study',
          main: './worker/index.ts',
          compatibility_flags: ['nodejs_compat'],
          // Only a local placeholder. Configure a separate database for trusted deployments.
          d1_databases: [{
            binding: 'DB',
            database_name: 'zhishi-local',
            database_id: '00000000-0000-4000-8000-000000000000',
          }],
        },
      }),
    ],
  };
});
