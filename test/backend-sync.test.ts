import { describe, expect, it } from 'vitest';
import type { INodeProperties, INodePropertyOptions } from 'n8n-workflow';
import { contactDescription } from '../nodes/ChatAgent/resources/contact';
import { companyDescription } from '../nodes/ChatAgent/resources/company';
import { conversationDescription } from '../nodes/ChatAgent/resources/conversation';
import { dealDescription } from '../nodes/ChatAgent/resources/deal';
import { JSON_BODY_VALUE } from '../nodes/ChatAgent/shared/jsonBody';

type Send = { type?: string; property?: string; value?: unknown };

function operation(description: INodeProperties[], value: string) {
	const operations = description.find((f) => f.name === 'operation')?.options as INodePropertyOptions[];
	return operations.find((o) => o.value === value);
}

function fieldsFor(description: INodeProperties[], op: string) {
	return description.filter((f) => (f.displayOptions?.show?.operation as string[] | undefined)?.includes(op));
}

function sendOf(field: INodeProperties | INodePropertyOptions | undefined): Send | undefined {
	return (field as { routing?: { send?: Send } })?.routing?.send;
}

function collectionOption(description: INodeProperties[], op: string, collection: string, name: string) {
	const options = fieldsFor(description, op).find((f) => f.name === collection)?.options as INodeProperties[];
	return options?.find((o) => o.name === name);
}

// @lat: [[nodes#Testing#Backend contract sync]]
describe('chatagent-api contract as of 2026-12', () => {
	it.each([
		['contact', contactDescription, '/contacts/upsert', ['email', 'phone']],
		['company', companyDescription, '/companies/upsert', ['domain', 'name']],
	] as const)('%s Create or Update posts to the upsert route and omits blank match fields', (_r, description, url, matchFields) => {
		expect(operation([...description], 'upsert')?.routing?.request).toEqual({ method: 'POST', url });
		for (const name of matchFields) {
			const field = fieldsFor([...description], 'upsert').find((f) => f.name === name);
			expect(sendOf(field)).toEqual({
				type: 'body',
				property: name,
				value: '={{ String($value ?? "").trim() || undefined }}',
			});
		}
	});

	it('Contact Delete sends force as a "true"/"false" query string', () => {
		const force = fieldsFor(contactDescription, 'delete').find((f) => f.name === 'force');
		expect(sendOf(force)).toEqual({ type: 'query', property: 'force', value: '={{ $value ? "true" : "false" }}' });
	});

	it('Contact Create can acknowledge an existing email/phone match', () => {
		const option = collectionOption(contactDescription, 'create', 'additionalFields', 'acknowledgeIdentityMatch');
		expect(sendOf(option)).toEqual({ type: 'body', property: 'acknowledgeIdentityMatch' });
	});

	it('Deal Create closes an existing open deal instead of sending the ignored force flag', () => {
		const names = (fieldsFor(dealDescription, 'create').find((f) => f.name === 'additionalFields')
			?.options as INodeProperties[]).map((o) => o.name);
		expect(names).toContain('closeExistingDeal');
		expect(names).not.toContain('force');
		expect(names).not.toContain('companyId');
		const option = collectionOption(dealDescription, 'create', 'additionalFields', 'closeExistingDeal');
		expect((option?.options as INodePropertyOptions[]).map((o) => o.value)).toEqual(['won', 'lost']);
	});

	it('Deal Update no longer sends companyId, which the API derives from the contact', () => {
		expect(collectionOption(dealDescription, 'update', 'updateFields', 'companyId')).toBeUndefined();
	});

	it('Deal Move sends lost-reason fields, with reasons loaded per pipeline', () => {
		for (const name of ['lostReason', 'lostReasonId', 'lostReasonDetail']) {
			expect(sendOf(collectionOption(dealDescription, 'move', 'additionalFields', name))).toEqual({
				type: 'body',
				property: name,
			});
		}
		const reason = collectionOption(dealDescription, 'move', 'additionalFields', 'lostReasonId');
		expect(reason?.typeOptions).toEqual({ loadOptionsMethod: 'getLostReasons', loadOptionsDependsOn: ['pipelineId', 'additionalFields.targetPipelineId'] });
	});

	it('Conversation Add Note posts { body } to the notes route', () => {
		expect(operation(conversationDescription, 'addNote')?.routing?.request).toEqual({
			method: 'POST',
			url: '=/conversations/{{encodeURIComponent(String($parameter.conversationId).trim())}}/notes',
		});
		const body = fieldsFor(conversationDescription, 'addNote').find((f) => f.name === 'body');
		expect(sendOf(body)).toEqual({ type: 'body', property: 'body' });
	});

	const dealActivitiesUrl =
		'=/pipelines/{{encodeURIComponent(String($parameter.pipelineId).trim())}}/deals/{{encodeURIComponent(String($parameter.dealId).trim())}}/activities';

	// The activities schema is strict: any extra body key is a 400.
	it.each([
		['addNote', 'note', ['body']],
		['createTask', 'task', ['title', 'assignedUserId', 'body', 'dueAt']],
	])('Deal %s posts a %s with only keys the strict schema accepts', (op, activityType, keys) => {
		expect(operation(dealDescription, op)?.routing?.request).toEqual({
			method: 'POST',
			url: dealActivitiesUrl,
			body: { activityType },
		});
		const sent = fieldsFor(dealDescription, op)
			.flatMap((f) => (f.type === 'collection' ? (f.options as INodeProperties[]) : [f]))
			.map((f) => sendOf(f)?.property)
			.filter(Boolean);
		expect(sent).toEqual(keys);
	});

	it('Create Task converts Due At to UTC, the only offset the API accepts', () => {
		expect(sendOf(collectionOption(dealDescription, 'createTask', 'additionalFields', 'dueAt'))?.value).toBe(
			'={{ $value ? DateTime.fromISO(String($value)).toUTC().toISO() : undefined }}',
		);
	});

	it.each([
		['deal getActivities', dealDescription, 'getActivities', dealActivitiesUrl, 100],
		['conversation searchMessages', conversationDescription, 'searchMessages', '/conversations/search/messages', 50],
	] as const)('%s unwraps data.items and stays within the API page limit', (_n, description, op, url, max) => {
		const routing = operation([...description], op)?.routing;
		expect(routing?.request).toEqual({ method: 'GET', url });
		expect(routing?.output?.postReceive).toEqual([{ type: 'rootProperty', properties: { property: 'data.items' } }]);
		const fields = fieldsFor([...description], op);
		expect(fields.find((f) => f.name === 'limit')?.typeOptions?.maxValue).toBe(max);
		expect(sendOf(fields.find((f) => f.name === 'returnAll'))?.value).toBe(String(max));
	});

	it('Contact Get Deals lists one contact across pipelines', () => {
		expect(operation(contactDescription, 'getDeals')?.routing?.request).toEqual({
			method: 'GET',
			url: '=/contacts/{{encodeURIComponent(String($parameter.contactId).trim())}}/deals',
		});
	});

	it('Conversation Get Messages keeps Direction on v1/v2 only, so a saved "newer" still sends it', () => {
		const direction = fieldsFor(conversationDescription, 'getMessages').filter((f) => f.name === 'direction');
		expect(direction).toHaveLength(1);
		expect(direction[0].displayOptions?.show?.['@version']).toEqual([1, 2]);
		expect(sendOf(direction[0])).toEqual({ type: 'query', property: 'direction' });
	});

	it('Search Messages offers Simplify and Output like the other record operations', () => {
		const names = fieldsFor(conversationDescription, 'searchMessages').map((f) => f.name);
		expect(names).toEqual(expect.arrayContaining(['simplify', 'output', 'outputFields']));
	});

	it('Conversation Get Many filters by contact and channel type', () => {
		expect(sendOf(collectionOption(conversationDescription, 'getAll', 'filters', 'contactId'))).toEqual({
			type: 'query',
			property: 'contactId',
		});
		const channel = collectionOption(conversationDescription, 'getAll', 'filters', 'channelType');
		expect((channel?.options as INodePropertyOptions[]).map((o) => o.value).sort()).toEqual([
			'instagram',
			'web_chat',
			'whatsapp',
		]);
	});

	it('every JSON body field parses the editor string into an object', () => {
		const all = [...contactDescription, ...companyDescription, ...dealDescription];
		const jsonFields = all
			.flatMap((f) => (f.type === 'collection' ? (f.options as INodeProperties[]) : [f]))
			.filter((f) => f.type === 'json');
		expect(jsonFields.length).toBeGreaterThan(0);
		for (const field of jsonFields) expect(sendOf(field)?.value).toBe(JSON_BODY_VALUE);
	});

	// Mirror of JSON_BODY_VALUE's semantics; the expression itself runs in n8n.
	function parseJsonBody(value: unknown) {
		return typeof value === 'string' ? JSON.parse(value || '{}') : value;
	}

	it('JSON body semantics: string parsed, empty becomes {}, object passes through', () => {
		expect(parseJsonBody('{"a":1}')).toEqual({ a: 1 });
		expect(parseJsonBody('')).toEqual({});
		expect(parseJsonBody({ b: 2 })).toEqual({ b: 2 });
	});
});
