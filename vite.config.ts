import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// Relative paths, so the build also works from a subfolder.
export default defineConfig({ base: './', plugins: [vue()] })
