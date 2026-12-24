import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { openAiSession } from './server';

export default defineConfig(({ mode }) => ({
  plugins: [react(), openAiSession(loadEnv(mode, process.cwd(), 'OPENAI_'))],
  resolve: { dedupe: ['react', 'react-dom', 'three'] },
}));
