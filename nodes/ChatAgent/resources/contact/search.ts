import type { INodeProperties } from 'n8n-workflow';

const showOnlyForContactSearch = {
	operation: ['search'],
	resource: ['contact'],
};

// One required query and a limit, so an AI Agent can find a contact without
// working through Get Many's filters and pagination.
export const contactSearchDescription: INodeProperties[] = [
	{
		displayName: 'Query',
		name: 'query',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: showOnlyForContactSearch,
		},
		description: 'Free-text search over contact name, email, or phone',
		routing: {
			send: {
				type: 'query',
				property: 'search',
			},
		},
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		displayOptions: {
			show: showOnlyForContactSearch,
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
];
