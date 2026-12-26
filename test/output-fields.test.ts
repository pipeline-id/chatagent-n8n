import { describe, expect, it } from 'vitest';
import type { IDataObject, IExecuteSingleFunctions, INodeExecutionData, INodeProperties } from 'n8n-workflow';
import { OUTPUT_ENTITIES, outputFields, shapeRecord, type OutputEntity } from '../nodes/ChatAgent/shared/outputFields';

const entities = Object.keys(OUTPUT_ENTITIES) as OutputEntity[];
const contact = { id: 'c1', displayName: 'Ani', metadata: {}, tags: [{ id: 't1', name: 'vip' }], avatarUrl: null };

describe('shapeRecord', () => {
	it.each(entities)('%s simplifies to at most 10 fields, ID first', (entity) => {
		const full = Object.fromEntries(OUTPUT_ENTITIES[entity].fields.map((key) => [key, key === 'tags' ? [] : key]));
		const keys = Object.keys(shapeRecord(full, entity, { mode: 'simplified' }));
		expect(keys.length).toBeLessThanOrEqual(10);
		expect(keys[0]).toBe(entity === 'messageHit' ? 'messageId' : 'id');
		// A typo in a simplified key would silently drop it.
		for (const key of keys) expect(OUTPUT_ENTITIES[entity].fields).toContain(key);
	});

	it('flattens contact tags to names', () => {
		expect(shapeRecord(contact, 'contact', { mode: 'simplified' })).toEqual({ id: 'c1', displayName: 'Ani', tags: ['vip'] });
	});

	it('shows an all-day task due date as dueAt', () => {
		const task = { id: 'a1', dueAt: null, dueDate: '2026-12-25' };
		expect(shapeRecord(task, 'activity', { mode: 'simplified' }).dueAt).toBe('2026-12-25');
	});

	it('raw returns the record untouched', () => {
		expect(shapeRecord(contact, 'contact', { mode: 'raw' })).toBe(contact);
	});

	it('selected fields always include the ID', () => {
		expect(shapeRecord(contact, 'contact', { mode: 'selected', fields: ['avatarUrl'] })).toEqual({ id: 'c1', avatarUrl: null });
		expect(shapeRecord(contact, 'contact', { mode: 'selected', fields: [] })).toEqual({ id: 'c1' });
	});

	it('selected fields on a message hit always include its messageId', () => {
		const hit = { messageId: 'm1', conversationId: 'v1', snippet: 'hi', cursor: 'x' };
		expect(shapeRecord(hit, 'messageHit', { mode: 'selected', fields: ['snippet'] })).toEqual({ messageId: 'm1', snippet: 'hi' });
	});

	it.each([['contact', 'customer'], ['company', 'company']] as const)('a simplified %s upsert stays within 10 fields, action included', (entity, wrapKey) => {
		const full = Object.fromEntries(OUTPUT_ENTITIES[entity].fields.map((key) => [key, key === 'tags' ? [] : key]));
		const keys = Object.keys(shapeRecord({ action: 'created', [wrapKey]: full }, entity, { mode: 'simplified' }, wrapKey));
		expect(keys).toHaveLength(10);
		expect(keys.slice(0, 2)).toEqual(['action', 'id']);
	});

	it('unwraps an upsert response but keeps its action', () => {
		const response: IDataObject = { action: 'updated', customer: contact };
		expect(shapeRecord(response, 'contact', { mode: 'simplified' }, 'customer')).toMatchObject({ action: 'updated', id: 'c1' });
		expect(shapeRecord(response, 'contact', { mode: 'raw' }, 'customer')).toBe(response);
	});
});

describe('outputFields', () => {
	const [simplify, output, picker] = outputFields('contact', { operation: ['get'] }, 3);
	const run = async (field: INodeProperties, params: IDataObject) => {
		const [action] = field.routing!.output!.postReceive as Array<
			(this: IExecuteSingleFunctions, items: INodeExecutionData[]) => Promise<INodeExecutionData[]>
		>;
		const context = { getNodeParameter: (name: string, fallback: unknown) => params[name] ?? fallback };
		return (await action.call(context as unknown as IExecuteSingleFunctions, [{ json: contact }]))[0].json;
	};

	it('shows Simplify to people and Output to AI tools, from the given version on', () => {
		const version = [{ _cnd: { gte: 3 } }];
		expect(simplify.displayOptions?.show).toEqual({ operation: ['get'], '@version': version, '@tool': [false] });
		expect(output.displayOptions?.show).toEqual({ operation: ['get'], '@version': version, '@tool': [true] });
		expect(picker.displayOptions?.show).toMatchObject({ '@tool': [true], output: ['selected'] });
	});

	it('applies the chosen mode', async () => {
		expect(await run(simplify, { simplify: false })).toEqual(contact);
		expect(await run(simplify, { simplify: true })).not.toHaveProperty('metadata');
		expect(await run(output, { output: 'selected', outputFields: ['metadata'] })).toEqual({ id: 'c1', metadata: {} });
	});
});
