import { defineConfig } from 'vite';

export default defineConfig({
    build: {
        minify: 'terser',
        rollupOptions: {
            output: {
                manualChunks: {
                    phaser: ['phaser']
                }
            }
        }
    },
    resolve: {
        alias: {
            '@': '/src'
        }
    }
});
