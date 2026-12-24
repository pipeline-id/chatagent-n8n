import type { INodeProperties } from 'n8n-workflow';
import { idField } from '../../shared/idLocator';

const showOnlyForContactDelete = {
	operation: ['delete'],
	resource: ['contact'],
};

export const contactDeleteDescription: INodeProperties[] = [
	...idField('contactId', showOnlyForContactDelete),
	{
		displayName: 'Force',
		name: 'force',
		type: 'boolean',
		default: false,
		displayOptions: {
			show: showOnlyForContactDelete,
		},
		description:
			'Whether to permanently delete the contact together with its conversations, messages, deals and activities. Off: the API refuses with 409 when such records exist.',
		routing: {
			send: {
				type: 'query',
				property: 'force',
				value: '={{ $value ? "true" : "false" }}',
			},
		},
	},
];
