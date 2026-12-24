import type { INodeProperties } from 'n8n-workflow';
import { JSON_BODY_VALUE } from '../../shared/jsonBody';
import { idField } from '../../shared/idLocator';

const showOnlyForDealUpdate = {
	operation: ['update'],
	resource: ['deal'],
};

export const dealUpdateDescription: INodeProperties[] = [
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
			show: showOnlyForDealUpdate,
		},
		description:
			'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
	},
	...idField('dealId', showOnlyForDealUpdate),
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: {
			show: showOnlyForDealUpdate,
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
				displayName: 'Title',
				name: 'title',
				type: 'string',
				default: '',
				routing: {
					send: {
						type: 'body',
						property: 'title',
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
