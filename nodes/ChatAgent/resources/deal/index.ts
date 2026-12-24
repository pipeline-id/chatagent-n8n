import type { INodeProperties } from 'n8n-workflow';
import { outputFields } from '../../shared/outputFields';
import { dealAddNoteDescription } from './addNote';
import { dealCreateTaskDescription } from './createTask';
import { dealGetActivitiesDescription } from './getActivities';
import { dealCreateDescription } from './create';
import { dealGetDescription } from './get';
import { dealGetManyDescription } from './getAll';
import { dealUpdateDescription } from './update';
import { dealMoveDescription } from './move';
import { dealDeleteDescription } from './deleteDeal';

const showOnlyForDeals = {
	resource: ['deal'],
};

const unwrapData = {
	output: {
		postReceive: [
			{
				type: 'rootProperty' as const,
				properties: {
					property: 'data',
				},
			},
		],
	},
};

export const dealDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: showOnlyForDeals,
		},
		options: [
			{
				name: 'Create',
				value: 'create',
				action: 'Create deal',
				description: 'Create a new deal in a pipeline',
				routing: {
					request: {
						method: 'POST',
						url: '=/pipelines/{{encodeURIComponent(String($parameter.pipelineId).trim())}}/deals',
					},
					...unwrapData,
				},
			},
			{
				name: 'Get',
				value: 'get',
				action: 'Get deal',
				description: 'Get a single deal by ID',
				routing: {
					request: {
						method: 'GET',
						url: '=/pipelines/{{encodeURIComponent(String($parameter.pipelineId).trim())}}/deals/{{encodeURIComponent(String($parameter.dealId).trim())}}',
					},
					...unwrapData,
				},
			},
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many deals',
				description: 'List the deals in a pipeline',
				routing: {
					request: {
						method: 'GET',
						url: '=/pipelines/{{encodeURIComponent(String($parameter.pipelineId).trim())}}/deals',
					},
					output: {
						postReceive: [
							{
								type: 'rootProperty',
								properties: {
									property: 'data.items',
								},
							},
						],
					},
				},
			},
			{
				name: 'Update',
				value: 'update',
				action: 'Update deal',
				description: 'Update an existing deal',
				routing: {
					request: {
						method: 'PATCH',
						url: '=/pipelines/{{encodeURIComponent(String($parameter.pipelineId).trim())}}/deals/{{encodeURIComponent(String($parameter.dealId).trim())}}',
					},
					...unwrapData,
				},
			},
			{
				name: 'Move',
				value: 'move',
				action: 'Move deal',
				description: 'Move a deal to a different stage or pipeline',
				routing: {
					request: {
						method: 'PATCH',
						url: '=/pipelines/{{encodeURIComponent(String($parameter.pipelineId).trim())}}/deals/{{encodeURIComponent(String($parameter.dealId).trim())}}/move',
					},
					...unwrapData,
				},
			},
			{
				name: 'Delete',
				value: 'delete',
				action: 'Delete deal',
				description: 'Delete a deal permanently',
				routing: {
					request: {
						method: 'DELETE',
						url: '=/pipelines/{{encodeURIComponent(String($parameter.pipelineId).trim())}}/deals/{{encodeURIComponent(String($parameter.dealId).trim())}}',
					},
					...unwrapData,
				},
			},
			{
				name: 'Add Note',
				value: 'addNote',
				action: 'Add note to deal',
				description: 'Save a note to the activity history of a deal',
				routing: {
					request: {
						method: 'POST',
						url: '=/pipelines/{{encodeURIComponent(String($parameter.pipelineId).trim())}}/deals/{{encodeURIComponent(String($parameter.dealId).trim())}}/activities',
						body: { activityType: 'note' },
					},
					...unwrapData,
				},
			},
			{
				name: 'Create Task',
				value: 'createTask',
				action: 'Create task on deal',
				description: 'Create a follow-up task on a deal, optionally with a due date and an assignee',
				routing: {
					request: {
						method: 'POST',
						url: '=/pipelines/{{encodeURIComponent(String($parameter.pipelineId).trim())}}/deals/{{encodeURIComponent(String($parameter.dealId).trim())}}/activities',
						body: { activityType: 'task' },
					},
					...unwrapData,
				},
			},
			{
				name: 'Get Activities',
				value: 'getActivities',
				action: 'Get deal activities',
				description: 'List the notes and tasks of a deal',
				routing: {
					request: {
						method: 'GET',
						url: '=/pipelines/{{encodeURIComponent(String($parameter.pipelineId).trim())}}/deals/{{encodeURIComponent(String($parameter.dealId).trim())}}/activities',
					},
					output: {
						postReceive: [
							{
								type: 'rootProperty',
								properties: {
									property: 'data.items',
								},
							},
						],
					},
				},
			},
		],
		default: 'getAll',
	},
	...dealCreateDescription,
	...dealGetDescription,
	...dealGetManyDescription,
	...dealUpdateDescription,
	...dealMoveDescription,
	...dealDeleteDescription,
	...dealAddNoteDescription,
	...dealCreateTaskDescription,
	...dealGetActivitiesDescription,
	...outputFields('deal', { ...showOnlyForDeals, operation: ['create', 'get', 'getAll', 'update', 'move'] }, 3),
	...outputFields('activity', { ...showOnlyForDeals, operation: ['addNote', 'createTask', 'getActivities'] }, 3),
];
