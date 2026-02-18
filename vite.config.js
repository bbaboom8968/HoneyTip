import { defineConfig } from 'vite';

export default defineConfig({
    // 기본 설정
    server: {
        port: 3000,
        open: true, // 서버 시작 시 브라우저 자동 열기
    },
    build: {
        outDir: 'dist',
        assetsDir: 'assets',
        emptyOutDir: false,
        sourcemap: true,
        minify: false,

        rollupOptions: {
            input: {
                main: 'index.html',
            },
        },
    }
});
