import type { INodeProperties } from 'n8n-workflow';
import { idField } from '../../shared/idLocator';

const showOnlyForDealAddNote = {
	operation: ['addNote'],
	resource: ['deal'],
};

export const dealAddNoteDescription: INodeProperties[] = [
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
			show: showOnlyForDealAddNote,
		},
		description:
			'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
	},
	...idField('dealId', showOnlyForDealAddNote),
	{
		displayName: 'Note',
		name: 'body',
		type: 'string',
		typeOptions: {
			rows: 4,
		},
		default: '',
		required: true,
		displayOptions: {
			show: showOnlyForDealAddNote,
		},
		description: 'Note text, saved to the deal\'s activity history',
		routing: {
			send: {
				type: 'body',
				property: 'body',
			},
		},
	},
];
