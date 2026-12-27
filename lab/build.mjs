// Builds the rhyme tester into one HTML file: npm run lab
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { build } from 'esbuild';

const out = await build({
  entryPoints: ['lab/lab.ts'], bundle: true, write: false, format: 'iife', charset: 'utf8',
  target: 'es2022', treeShaking: true,
});
const code = out.outputFiles[0].text.replaceAll('</script', '<\\/script');
const html = readFileSync('lab/lab.html', 'utf8').replace('/*CODE*/', () => code);
mkdirSync('lab/dist', { recursive: true });
writeFileSync('lab/dist/index.html', html);
