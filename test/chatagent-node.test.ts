import { describe, expect, it } from 'vitest';
import type { INodeProperties, INodePropertyOptions } from 'n8n-workflow';
import { ChatAgent } from '../nodes/ChatAgent/ChatAgent.node';
import { contactDescription } from '../nodes/ChatAgent/resources/contact';
import packageJson from '../package.json';

describe('ChatAgent node description', () => {
	const node = new ChatAgent();
	const { description } = node;

	it('declares required credential', () => {
		expect(description.credentials).toEqual([{ name: 'chatAgentApi', required: true }]);
	});

	it('is usable as an AI Agent tool', () => {
		expect(description.usableAsTool).toBe(true);
	});

	it('reads baseURL from the credential, not hardcoded', () => {
		// Exact expression asserted (see pagination.test.ts for the pattern);
		// an empty or trailing-slash Base URL must not break request URLs.
		expect(description.requestDefaults?.baseURL).toBe(
			'={{ (String($credentials.baseUrl || "").trim() || "https://api.chatagent.so").replace(/\\/+$/, "") }}',
		);
	});

	it('defaults to node v2 (resource locator IDs) and still loads v1', () => {
		expect(description.version).toEqual([1, 2, 3]);
		expect(description.defaultVersion).toBe(3);
	});

	it('offers org members as a dynamic User ID dropdown for Assign', () => {
		expect(typeof node.methods?.loadOptions?.getOrgMembers).toBe('function');
	});


	it('exposes every resource in the Resource dropdown', () => {
		const resourceField = description.properties.find((p) => p.name === 'resource');
		const values = (resourceField?.options as Array<{ value: string }>).map((o) => o.value);
		expect(values.sort()).toEqual(['company', 'contact', 'conversation', 'deal', 'pipeline']);
	});
});

// @lat: [[nodes#Single regular node]]
describe('package node list', () => {
	it('registers one regular node next to the trigger', () => {
		expect(packageJson.n8n.nodes).toEqual([
			'dist/nodes/ChatAgent/ChatAgent.node.js',
			'dist/nodes/ChatAgentTrigger/ChatAgentTrigger.node.js',
		]);
	});
});

describe('Contact Search operation', () => {
	const operations = contactDescription.find((p) => p.name === 'operation')?.options as INodePropertyOptions[];
	const search = operations.find((o) => o.value === 'search') as INodePropertyOptions & {
		routing?: { request?: unknown; output?: { postReceive?: unknown[] } };
	};
	const fields = contactDescription.filter(
		(p) => (p.displayOptions?.show?.operation as string[] | undefined)?.includes('search'),
	);
	const field = (name: string) => fields.find((p) => p.name === name) as INodeProperties;

	it('lists contacts and unwraps data.items', () => {
		expect(search.routing?.request).toEqual({ method: 'GET', url: '/contacts' });
		expect(search.routing?.output?.postReceive).toEqual([
			{ type: 'rootProperty', properties: { property: 'data.items' } },
		]);
	});

	it('sends a required Query as the search param, and a Limit of at most 100', () => {
		expect(field('query').required).toBe(true);
		expect(field('query').routing?.send).toEqual({ type: 'query', property: 'search' });
		expect(field('limit').routing?.send).toEqual({ type: 'query', property: 'limit' });
		expect(field('limit').typeOptions).toEqual({ minValue: 1, maxValue: 100 });
	});

	it('asks for nothing but Query and Limit, plus the output options', () => {
		expect(fields.map((p) => p.name).sort()).toEqual(['limit', 'output', 'outputFields', 'query', 'simplify']);
	});
});
