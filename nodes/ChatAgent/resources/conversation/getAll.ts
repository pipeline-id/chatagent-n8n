import type { INodeProperties } from 'n8n-workflow';
import { CURSOR_PAGINATION } from '../../shared/pagination';

const showOnlyForConversationGetMany = {
	operation: ['getAll'],
	resource: ['conversation'],
};

export const conversationGetManyDescription: INodeProperties[] = [
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		displayOptions: {
			show: showOnlyForConversationGetMany,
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
				...showOnlyForConversationGetMany,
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
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: {
			show: showOnlyForConversationGetMany,
		},
		options: [
			{
				displayName: 'Assignment',
				name: 'assignment',
				type: 'options',
				options: [
					{ name: 'All', value: 'all' },
					{ name: 'Mine', value: 'mine' },
					{ name: 'Unassigned', value: 'unassigned' },
				],
				default: 'all',
				routing: {
					send: {
						type: 'query',
						property: 'assignment',
					},
				},
			},
			{
				displayName: 'Channel Account ID',
				name: 'channelAccountId',
				type: 'string',
				default: '',
				routing: {
					send: {
						type: 'query',
						property: 'channelAccountId',
					},
				},
			},
			{
				displayName: 'Channel Type',
				name: 'channelType',
				type: 'options',
				options: [
					{ name: 'Instagram', value: 'instagram' },
					{ name: 'Web Chat', value: 'web_chat' },
					{ name: 'WhatsApp', value: 'whatsapp' },
				],
				default: 'whatsapp',
				routing: {
					send: {
						type: 'query',
						property: 'channelType',
					},
				},
			},
			{
				displayName: 'Contact ID',
				name: 'contactId',
				type: 'string',
				default: '',
				description: "Only return this contact's conversations",
				routing: {
					send: {
						type: 'query',
						property: 'contactId',
					},
				},
			},
			{
				displayName: 'Search',
				name: 'search',
				type: 'string',
				default: '',
				description: 'Free-text search over conversation contact/message content',
				routing: {
					send: {
						type: 'query',
						property: 'search',
					},
				},
			},
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				options: [
					{ name: 'Open', value: 'open' },
					{ name: 'Pending', value: 'pending' },
					{ name: 'Resolved', value: 'resolved' },
					{ name: 'Closed', value: 'closed' },
				],
				default: 'open',
				routing: {
					send: {
						type: 'query',
						property: 'status',
					},
				},
			},
			{
				displayName: 'Tag Name or ID',
				name: 'tagId',
				type: 'options',
				typeOptions: {
					loadOptionsMethod: 'getTags',
				},
				default: '',
				description:
					'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
				routing: {
					send: {
						type: 'query',
						property: 'tagId',
					},
				},
			},
			{
				displayName: 'Unread Only',
				name: 'unreadOnly',
				type: 'boolean',
				default: false,
				routing: {
					send: {
						type: 'query',
						property: 'unreadOnly',
					},
				},
			},
		],
	},
];
