import {defineConfig} from 'vite';
import {federation} from '@module-federation/vite';

export default defineConfig({
	plugins: [
		federation({
			name: 'host',
			manifest: true,
			dts: false,
			shared: {
				'lodash-es': {singleton: true},
				'change-case': {singleton: true},
			},
		}),
	],
	build: {
		target: 'chrome89',
	},
});
