import { copyFileSync, cpSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

const pagesBuild = process.env.GITHUB_PAGES === 'true';
const copyStaticAssets: Plugin = {
  name: 'copy-mercenary-static-assets',
  closeBundle() {
    const dist = resolve(process.cwd(), 'dist');
    mkdirSync(resolve(dist, 'models'), { recursive: true });
    cpSync(resolve(process.cwd(), 'models'), resolve(dist, 'models'), { recursive: true });
    const rolesOutput = resolve(dist, 'web/assets/roles.json');
    mkdirSync(resolve(dist, 'web/assets'), { recursive: true });
    copyFileSync(resolve(process.cwd(), 'web/assets/roles.json'), rolesOutput);
  },
};

export default defineConfig({
  base: pagesBuild ? '/mercenary/' : '/',
  plugins: [copyStaticAssets],
  server: {
    allowedHosts: ['4173-ixekn9uaf5lyrxxu98rxu-32b74e78.us5.manus.computer'],
  },
});
