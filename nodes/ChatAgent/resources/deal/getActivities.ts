import type { INodeProperties } from 'n8n-workflow';
import { CURSOR_PAGINATION } from '../../shared/pagination';
import { idField } from '../../shared/idLocator';

const showOnlyForDealGetActivities = {
	operation: ['getActivities'],
	resource: ['deal'],
};

export const dealGetActivitiesDescription: INodeProperties[] = [
	{
		displayName: 'Pipeline Name or ID',
		name: 'pipelineId',
		type: 'options',
		typeOptions: {
			loadOptionsMethod: 'getPipelines',
		},
		default: '',
		required: true,
		displayOptions: {
			show: showOnlyForDealGetActivities,
		},
		description:
			'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
	},
	...idField('dealId', showOnlyForDealGetActivities),
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		displayOptions: {
			show: showOnlyForDealGetActivities,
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
				...showOnlyForDealGetActivities,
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
		displayName: 'Include Logged Activities',
		name: 'includeLoggedActivities',
		type: 'boolean',
		default: false,
		displayOptions: {
			show: showOnlyForDealGetActivities,
		},
		description: 'Whether to also return logged work activities, such as calls and visits, besides notes and tasks',
		routing: {
			send: {
				type: 'query',
				property: 'includeLoggedActivities',
				value: '={{ $value ? "true" : "false" }}',
			},
		},
	},
];
