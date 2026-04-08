import {defineConfig} from 'vite';
import {federation} from '@module-federation/vite';

export default defineConfig({
	plugins: [
		federation({
			name: 'remote',
			manifest: true,
			dts: false,
			filename: 'remoteEntry.js',
			exposes: {
				'./moduleA': './src/moduleA',
				'./moduleB': './src/moduleB',
				'./moduleC': './src/moduleC',
				'./moduleD': './src/moduleD',
				'./moduleE': './src/moduleE',
				'./moduleF': './src/moduleF',
			},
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
