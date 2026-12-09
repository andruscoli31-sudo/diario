// Serve la cartella legacy/ (rilascio interno 4.1) senza plugin, per i test end-to-end della fase 0.
import { defineConfig } from 'vite';
export default defineConfig({ root: 'legacy', server: { port: 4174 } });
