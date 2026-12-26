import type { INodeProperties } from 'n8n-workflow';
import { CURSOR_PAGINATION } from '../../shared/pagination';
import { idField } from '../../shared/idLocator';

const showOnlyForConversationGetMessages = {
	operation: ['getMessages'],
	resource: ['conversation'],
};

export const conversationGetMessagesDescription: INodeProperties[] = [
	...idField('conversationId', showOnlyForConversationGetMessages),
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		displayOptions: {
			show: showOnlyForConversationGetMessages,
		},
		default: false,
		description: 'Whether to return all results or only up to a given limit',
		routing: {
			send: {
				paginate: '={{$value}}',
				type: 'query',
				property: 'limit',
				value: '100',
			},
			operations: CURSOR_PAGINATION,
		},
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		displayOptions: {
			show: {
				...showOnlyForConversationGetMessages,
				returnAll: [false],
			},
		},
		typeOptions: {
			minValue: 1,
			maxValue: 100,
		},
		default: 50,
		description: 'Max number of results to return',
		routing: {
			send: {
				type: 'query',
				property: 'limit',
			},
		},
	},
	{
		// Dropped in v3: without a cursor, which the node never has, the API
		// answers "newer" with an empty page. Kept on v1/v2 so a saved "newer"
		// doesn't start returning the conversation's messages.
		displayName: 'Direction',
		name: 'direction',
		type: 'options',
		displayOptions: {
			show: {
				...showOnlyForConversationGetMessages,
				'@version': [1, 2],
			},
		},
		options: [
			{ name: 'Older', value: 'older' },
			{ name: 'Newer', value: 'newer' },
		],
		default: 'older',
		description: 'Direction to page messages in. Newer always returns no messages; use Older.',
		routing: {
			send: {
				type: 'query',
				property: 'direction',
			},
		},
	},
];
