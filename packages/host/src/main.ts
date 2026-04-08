import {init, loadRemote} from '@module-federation/enhanced/runtime';

const output = document.getElementById('output')!;

function log(msg: string) {
	output.textContent += msg + '\n';
}

init({
	name: 'host',
	remotes: [
		{
			name: 'remote',
			type: 'module',
			entry: 'http://localhost:3001/remoteEntry.js',
		},
	],
});

const moduleNames = ['moduleA', 'moduleB', 'moduleC', 'moduleD', 'moduleE', 'moduleF'];

async function loadModules() {
	log('Loading ' + moduleNames.length + ' modules in parallel...\n');

	const results = await Promise.allSettled(
		moduleNames.map((name) => loadRemote<{default: unknown}>(`remote/${name}`)),
	);

	let failures = 0;
	for (const [i, result] of results.entries()) {
		const name = moduleNames[i];
		if (result.status === 'fulfilled' && result.value?.default) {
			log(`✅ ${name}: ${JSON.stringify(result.value.default)}`);
		} else if (result.status === 'fulfilled') {
			log(`❌ ${name}: loaded but no default export`);
			failures++;
		} else {
			console.error(`Failed to load module: ${name}`, result.reason);
			log(`❌ ${name}: ${result.reason}`);
			failures++;
		}
	}

	log(`\n${failures === 0 ? '✅ All modules loaded' : `❌ ${failures} module(s) failed`}`);
}

loadModules();
