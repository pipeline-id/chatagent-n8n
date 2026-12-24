import type { INodeProperties } from 'n8n-workflow';
import { idField } from '../../shared/idLocator';

const showOnlyForConversationAddNote = {
	operation: ['addNote'],
	resource: ['conversation'],
};

export const conversationAddNoteDescription: INodeProperties[] = [
	...idField('conversationId', showOnlyForConversationAddNote),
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
			show: showOnlyForConversationAddNote,
		},
		description: "Note text, saved to the activity history of the conversation's contact",
		routing: {
			send: {
				type: 'body',
				property: 'body',
			},
		},
	},
];
