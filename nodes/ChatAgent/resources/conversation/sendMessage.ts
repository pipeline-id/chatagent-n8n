import type { INodeProperties } from 'n8n-workflow';
import { idField } from '../../shared/idLocator';

const showOnlyForConversationSendMessage = {
	operation: ['sendMessage'],
	resource: ['conversation'],
};

export const conversationSendMessageDescription: INodeProperties[] = [
	...idField('conversationId', showOnlyForConversationSendMessage),
	{
		displayName: 'Content',
		name: 'contentText',
		type: 'string',
		typeOptions: {
			rows: 3,
		},
		default: '',
		required: true,
		displayOptions: {
			show: showOnlyForConversationSendMessage,
		},
		description: 'Text of the message. It is sent to the customer unless Message Type is Internal.',
		routing: {
			send: {
				type: 'body',
				property: 'contentText',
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
			show: showOnlyForConversationSendMessage,
		},
		options: [
			{
				displayName: 'Message Type',
				name: 'messageType',
				type: 'options',
				options: [
					{ name: 'Text', value: 'text', description: 'Sent to the contact over the channel' },
					{ name: 'Internal', value: 'internal', description: 'Internal message in the inbox thread, visible to the team only and not sent to the contact' },
				],
				default: 'text',
				description: 'Whether the message goes to the customer (Text) or stays in the team inbox (Internal)',
				routing: {
					send: {
						type: 'body',
						property: 'messageType',
					},
				},
			},
			{
				displayName: 'Reply To Message ID',
				name: 'replyToMessageId',
				type: 'string',
				default: '',
				routing: {
					send: {
						type: 'body',
						property: 'replyToMessageId',
					},
				},
			},
		],
	},
];
