import type { INodeProperties } from 'n8n-workflow';
import { idField } from '../../shared/idLocator';

const showOnlyForDealCreateTask = {
	operation: ['createTask'],
	resource: ['deal'],
};

export const dealCreateTaskDescription: INodeProperties[] = [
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
			show: showOnlyForDealCreateTask,
		},
		description:
			'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
	},
	...idField('dealId', showOnlyForDealCreateTask),
	{
		displayName: 'Title',
		name: 'title',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: showOnlyForDealCreateTask,
		},
		description: 'What needs to be done, up to 200 characters',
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
			show: showOnlyForDealCreateTask,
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
						value: '={{ $value || undefined }}',
					},
				},
			},
			{
				displayName: 'Details',
				name: 'body',
				type: 'string',
				typeOptions: {
					rows: 4,
				},
				default: '',
				routing: {
					send: {
						type: 'body',
						property: 'body',
					},
				},
			},
			{
				displayName: 'Due At',
				name: 'dueAt',
				type: 'dateTime',
				default: '',
				description: "When the task is due, in the workflow's timezone",
				routing: {
					send: {
						type: 'body',
						property: 'dueAt',
						// chatagent-api only accepts UTC ("Z") datetimes.
						value: '={{ $value ? DateTime.fromISO(String($value)).toUTC().toISO() : undefined }}',
					},
				},
			},
		],
	},
];
