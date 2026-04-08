import {merge} from 'lodash-es';
import {camelCase} from 'change-case';

/**
 * Tiny service that imports from TWO shared singletons (lodash-es + change-case).
 * When multiple exposed modules import this file, Rollup code-splits it into
 * its own chunk with loadShare TLA imports for both shared deps.
 */
export function createService(name: string, endpoints: Record<string, string>) {
	const normalized: Record<string, string> = {};
	for (const [key, value] of Object.entries(endpoints)) {
		normalized[camelCase(key)] = value;
	}
	return merge({__service: name}, normalized);
}

export const optionValues = createService('option_values', {
	list: '/api/option_values',
	fetch: '/api/option_values/:id',
	create: '/api/option_values',
	update: '/api/option_values/:id',
	destroy: '/api/option_values/:id',
});
