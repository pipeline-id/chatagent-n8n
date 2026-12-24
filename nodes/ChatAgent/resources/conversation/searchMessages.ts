import type { INodeProperties } from 'n8n-workflow';
import { CURSOR_PAGINATION } from '../../shared/pagination';

const showOnlyForConversationSearchMessages = {
	operation: ['searchMessages'],
	resource: ['conversation'],
};

export const conversationSearchMessagesDescription: INodeProperties[] = [
	{
		displayName: 'Query',
		name: 'query',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: showOnlyForConversationSearchMessages,
		},
		description: 'Text to look for in messages, at least 3 characters',
		routing: {
			send: {
				type: 'query',
				property: 'q',
			},
		},
	},
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		displayOptions: {
			show: showOnlyForConversationSearchMessages,
		},
		default: false,
		description: 'Whether to return all results or only up to a given limit',
		routing: {
			send: {
				paginate: '={{$value}}',
				type: 'query',
				property: 'limit',
				value: '50',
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
				...showOnlyForConversationSearchMessages,
				returnAll: [false],
			},
		},
		typeOptions: {
			minValue: 1,
			maxValue: 50,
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
];
