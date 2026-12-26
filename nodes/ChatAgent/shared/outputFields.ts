import type {
	IDataObject,
	IDisplayOptions,
	IExecuteSingleFunctions,
	INodeExecutionData,
	INodeProperties,
} from 'n8n-workflow';

type Entity = {
	/** Every field chatagent-api returns, for the Selected Fields picker. */
	fields: string[];
	/** The key holding the record's ID, when it isn't `id`. */
	idKey?: string;
	/** The simplified shape: at most 10 fields, nested ones flattened. */
	simplify: (item: IDataObject) => IDataObject;
};

const pick = (item: IDataObject, keys: string[]): IDataObject =>
	Object.fromEntries(keys.filter((key) => item[key] !== undefined).map((key) => [key, item[key]]));

const picker = (keys: string[]) => (item: IDataObject) => pick(item, keys);

// Field names follow chatagent-api's response DTOs as of 2026-12.
export const OUTPUT_ENTITIES = {
	activity: {
		fields: [
			'activityType', 'assignedUserId', 'body', 'category', 'completedAt', 'contactId', 'createdAt',
			'createdByUserId', 'dealId', 'dueAt', 'dueDate', 'id', 'organizationId', 'outcome', 'pipelineId',
			'title', 'updatedAt',
		],
		// An all-day task has dueDate instead of dueAt.
		simplify: (item) => ({
			...pick(item, ['id', 'activityType', 'title', 'body']),
			dueAt: item.dueAt ?? item.dueDate ?? null,
			...pick(item, ['completedAt', 'assignedUserId', 'dealId', 'contactId', 'createdAt']),
		}),
	},
	address: {
		fields: [
			'city', 'companyId', 'contactId', 'country', 'createdAt', 'formattedAddress', 'geocodeStatus', 'id',
			'isPrimary', 'label', 'latitude', 'line1', 'line2', 'longitude', 'metadata', 'organizationId',
			'postalCode', 'state', 'updatedAt',
		],
		simplify: picker([
			'id', 'label', 'formattedAddress', 'line1', 'line2', 'city', 'state', 'postalCode', 'country', 'isPrimary',
		]),
	},
	company: {
		fields: [
			'contactCount', 'createdAt', 'customFields', 'domain', 'email', 'id', 'lastActivityAt', 'metadata',
			'name', 'openDeals', 'organizationId', 'ownerUserId', 'phone', 'updatedAt', 'websiteUrl',
		],
		simplify: picker([
			'id', 'name', 'domain', 'email', 'phone', 'websiteUrl', 'ownerUserId', 'contactCount', 'customFields', 'updatedAt',
		]),
	},
	contact: {
		fields: [
			'archivedAt', 'avatarUrl', 'channelIdentities', 'companyId', 'conversationSummary', 'createdAt',
			'customFields', 'displayName', 'email', 'firstTouchAttribution', 'handledBy', 'id', 'lastConversationId',
			'lastDealActivityAt', 'latestTouchAttribution', 'marketingConsent', 'metadata', 'organizationId',
			'overdueTaskCount', 'phone', 'primaryDeal', 'primaryDealId', 'source', 'tags', 'topics', 'updatedAt',
		],
		simplify: (item) => ({
			...pick(item, ['id', 'displayName', 'email', 'phone', 'companyId']),
			tags: ((item.tags as IDataObject[] | undefined) ?? []).map((tag) => tag.name) as string[],
			...pick(item, ['customFields', 'primaryDealId', 'lastConversationId', 'updatedAt']),
		}),
	},
	conversation: {
		fields: [
			'assignedUserId', 'autopilotState', 'canSendSessionMessage', 'channel', 'channelIdentity', 'channelType',
			'contactDisplayName', 'contactId', 'createdAt', 'deal', 'events', 'firstMessageAt', 'id', 'isUnread',
			'lastMessageAt', 'lastMessagePreview', 'messages', 'organizationId', 'primaryChannelAccountId',
			'readReceipts', 'sessionOpenUntil', 'source', 'status', 'unreadCount', 'updatedAt',
		],
		simplify: picker([
			'id', 'contactId', 'contactDisplayName', 'status', 'channelType', 'assignedUserId', 'unreadCount',
			'lastMessageAt', 'lastMessagePreview', 'sessionOpenUntil',
		]),
	},
	deal: {
		fields: [
			'assignedUserId', 'attribution', 'company', 'companyId', 'contact', 'contactId', 'createdAt', 'currency',
			'daysInStage', 'enteredStageAt', 'estimatedValue', 'expectedCloseDate', 'health', 'healthReasons', 'id',
			'lostReason', 'lostReasonDetail', 'lostReasonId', 'metadata', 'nextTask', 'organizationId', 'origin',
			'pipelineId', 'pipelineName', 'stageId', 'stageName', 'stageSortOrder', 'title', 'updatedAt', 'value',
			'valueBasis', 'valueLocked',
		],
		simplify: picker([
			'id', 'title', 'value', 'currency', 'pipelineId', 'stageId', 'stageName', 'contactId', 'assignedUserId',
			'expectedCloseDate',
		]),
	},
	message: {
		fields: [
			'attribution', 'contentJson', 'contentText', 'conversationId', 'createdAt', 'deliveryError', 'direction',
			'externalMessageId', 'hasStoredMedia', 'id', 'isDeleted', 'messageType', 'replyTo', 'senderType',
			'senderUserId', 'status',
		],
		simplify: picker([
			'id', 'direction', 'messageType', 'contentText', 'senderType', 'senderUserId', 'status', 'hasStoredMedia',
			'createdAt',
		]),
	},
	// A Search Messages hit. `cursor` only positions the web app's message list.
	messageHit: {
		fields: ['contactDisplayName', 'conversationId', 'createdAt', 'cursor', 'direction', 'messageId', 'snippet'],
		idKey: 'messageId',
		simplify: picker(['messageId', 'conversationId', 'contactDisplayName', 'direction', 'snippet', 'createdAt']),
	},
} satisfies Record<string, Entity>;

export type OutputEntity = keyof typeof OUTPUT_ENTITIES;

const idKeyOf = (entity: OutputEntity) => (OUTPUT_ENTITIES[entity] as Entity).idKey ?? 'id';

export type OutputMode = { mode: 'raw' } | { mode: 'simplified' } | { mode: 'selected'; fields: string[] };

/** Shape one API record. `wrapKey` is where an upsert response nests it. */
export function shapeRecord(
	record: IDataObject,
	entity: OutputEntity,
	output: OutputMode,
	wrapKey?: string,
): IDataObject {
	if (output.mode === 'raw') return record;
	const nested = wrapKey ? (record[wrapKey] as IDataObject | undefined) : undefined;
	const source = nested ?? record;
	if (output.mode === 'selected') {
		const idKey = idKeyOf(entity);
		const shaped = pick(source, [idKey, ...output.fields.filter((field) => field !== idKey)]);
		return nested ? { action: record.action, ...shaped } : shaped;
	}
	const simplified = OUTPUT_ENTITIES[entity].simplify(source);
	if (!nested) return simplified;
	// `action` takes the place of `updatedAt`, which is always "just now" after
	// an upsert, to stay within 10 fields.
	return {
		action: record.action,
		...pick(simplified, Object.keys(simplified).filter((key) => key !== 'updatedAt')),
	};
}

const titleCase = (key: string) =>
	key
		.replace(/([a-z])([A-Z0-9])/g, '$1 $2')
		.replace(/^./, (first) => first.toUpperCase())
		.replace(/\bId\b/g, 'ID')
		.replace(/\bUrl\b/g, 'URL');

/**
 * n8n's "Simplify" toggle, and its "Output" modes when the node runs as an AI
 * tool. Each field carries the shaping step itself, so a node version that
 * hides these fields keeps returning the raw response.
 */
export function outputFields(
	entity: OutputEntity,
	show: NonNullable<IDisplayOptions['show']>,
	minVersion: number,
	wrapKey?: string,
): INodeProperties[] {
	const shown = (tool: boolean) => ({
		...show,
		'@version': [{ _cnd: { gte: minVersion } }],
		'@tool': [tool],
	});

	async function simplifyOutput(this: IExecuteSingleFunctions, items: INodeExecutionData[]) {
		const mode = this.getNodeParameter('simplify', true) ? 'simplified' : 'raw';
		return items.map((item) => ({ ...item, json: shapeRecord(item.json, entity, { mode }, wrapKey) }));
	}

	async function toolOutput(this: IExecuteSingleFunctions, items: INodeExecutionData[]) {
		const mode = this.getNodeParameter('output', 'simplified') as OutputMode['mode'];
		const fields = mode === 'selected' ? (this.getNodeParameter('outputFields', []) as string[]) : [];
		return items.map((item) => ({ ...item, json: shapeRecord(item.json, entity, { mode, fields }, wrapKey) }));
	}

	return [
		{
			displayName: 'Simplify',
			name: 'simplify',
			type: 'boolean',
			default: true,
			displayOptions: { show: shown(false) },
			description: 'Whether to return a simplified version of the response instead of the raw data',
			routing: { output: { postReceive: [simplifyOutput] } },
		},
		{
			displayName: 'Output',
			name: 'output',
			type: 'options',
			options: [
				{ name: 'Raw', value: 'raw', description: 'All the available fields' },
				{ name: 'Selected Fields', value: 'selected', description: 'The ID and the fields you pick' },
				{ name: 'Simplified', value: 'simplified', description: 'The most useful fields only' },
			],
			default: 'simplified',
			displayOptions: { show: shown(true) },
			description: 'How much of each record to send to the AI Agent',
			routing: { output: { postReceive: [toolOutput] } },
		},
		{
			displayName: 'Fields',
			name: 'outputFields',
			type: 'multiOptions',
			options: OUTPUT_ENTITIES[entity].fields
				.filter((field) => field !== idKeyOf(entity))
				.map((field) => ({ name: titleCase(field), value: field })),
			default: [],
			displayOptions: { show: { ...shown(true), output: ['selected'] } },
			description: 'The fields to send to the AI Agent. The ID is always included.',
		},
	];
}
