import type { INodeProperties } from 'n8n-workflow';
import { JSON_BODY_VALUE } from '../../shared/jsonBody';

const showOnlyForDealCreate = {
	operation: ['create'],
	resource: ['deal'],
};

export const dealCreateDescription: INodeProperties[] = [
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
			show: showOnlyForDealCreate,
		},
		description:
			'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
	},
	{
		displayName: 'Contact ID',
		name: 'contactId',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: showOnlyForDealCreate,
		},
		description: 'Contact the deal is associated with',
		routing: {
			send: {
				type: 'body',
				property: 'contactId',
			},
		},
	},
	{
		displayName: 'Title',
		name: 'title',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: showOnlyForDealCreate,
		},
		routing: {
			send: {
				type: 'body',
				property: 'title',
			},
		},
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: {
			show: showOnlyForDealCreate,
		},
		options: [
			{
				displayName: 'Assigned User Name or ID',
				name: 'assignedUserId',
				type: 'options',
				typeOptions: {
					loadOptionsMethod: 'getOrgMembers',
				},
				default: '',
				description:
					'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
				routing: {
					send: {
						type: 'body',
						property: 'assignedUserId',
					},
				},
			},
			{
				displayName: 'Close Existing Deal',
				name: 'closeExistingDeal',
				type: 'options',
				options: [
					{ name: 'Mark as Won', value: 'won' },
					{ name: 'Mark as Lost', value: 'lost' },
				],
				default: 'lost',
				description:
					'A contact can have only one open deal. Set this to close the contact\'s current open deal as won or lost before creating this one; otherwise the API refuses with 409.',
				routing: {
					send: {
						type: 'body',
						property: 'closeExistingDeal',
					},
				},
			},
			{
				displayName: 'Currency',
				name: 'currency',
				type: 'string',
				placeholder: 'e.g. USD',
				default: '',
				description: '3-letter currency code',
				routing: {
					send: {
						type: 'body',
						property: 'currency',
					},
				},
			},
			{
				displayName: 'Expected Close Date',
				name: 'expectedCloseDate',
				type: 'dateTime',
				default: '',
				routing: {
					send: {
						type: 'body',
						property: 'expectedCloseDate',
						value: '={{ $value ? DateTime.fromISO(String($value)).toFormat("yyyy-MM-dd") : undefined }}',
					},
				},
			},
			{
				displayName: 'Metadata (JSON)',
				name: 'metadata',
				type: 'json',
				default: '{}',
				routing: {
					send: {
						type: 'body',
						property: 'metadata',
						value: JSON_BODY_VALUE,
					},
				},
			},
			{
				displayName: 'Stage Name or ID',
				name: 'stageId',
				type: 'options',
				typeOptions: {
					loadOptionsDependsOn: ['pipelineId'],
					loadOptionsMethod: 'getStages',
				},
				default: '',
				description: 'Defaults to the pipeline\'s first stage if omitted. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
				routing: {
					send: {
						type: 'body',
						property: 'stageId',
					},
				},
			},
			{
				displayName: 'Value',
				name: 'value',
				type: 'string',
				placeholder: 'e.g. 1000.00',
				default: '',
				routing: {
					send: {
						type: 'body',
						property: 'value',
					},
				},
			},
		],
	},
];
