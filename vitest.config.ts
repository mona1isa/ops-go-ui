import { resolve } from 'path';
import vue from '@vitejs/plugin-vue';
import vueSetupExtend from 'vite-plugin-vue-setup-extend-plus';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [vue(), vueSetupExtend()],
	resolve: {
		alias: {
			'/@': resolve(__dirname, './src'),
		},
	},
	define: {
		__VUE_I18N_LEGACY_API__: JSON.stringify(false),
		__VUE_I18N_FULL_INSTALL__: JSON.stringify(false),
		__INTLIFY_PROD_DEVTOOLS__: JSON.stringify(false),
		__NEXT_VERSION__: JSON.stringify(process.env.npm_package_version),
		__NEXT_NAME__: JSON.stringify(process.env.npm_package_name),
	},
	test: {
		environment: 'jsdom',
		globals: true,
		setupFiles: ['./tests/setup.ts'],
		include: ['tests/**/*.spec.ts'],
		css: false,
	},
});
