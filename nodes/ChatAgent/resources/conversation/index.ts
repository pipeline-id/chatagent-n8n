import type { INodeProperties } from 'n8n-workflow';
import { outputFields } from '../../shared/outputFields';
import { conversationSearchMessagesDescription } from './searchMessages';
import { conversationAddNoteDescription } from './addNote';
import { conversationGetDescription } from './get';
import { conversationGetManyDescription } from './getAll';
import { conversationGetMessagesDescription } from './getMessages';
import { conversationSendMessageDescription } from './sendMessage';
import { conversationUpdateStatusDescription } from './updateStatus';
import { conversationAssignDescription } from './assign';
import { conversationClaimDescription } from './claim';
import { conversationMarkReadDescription } from './markRead';
import { conversationRetryMessageDescription } from './retryMessage';
import { conversationUnreadCountDescription } from './unreadCount';

const showOnlyForConversations = {
	resource: ['conversation'],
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

export const conversationDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: showOnlyForConversations,
		},
		options: [
			{
				name: 'Add Note',
				value: 'addNote',
				action: 'Add note to conversation',
				description:
					"Save a note to the activity history of the conversation's contact. Nothing is sent to the contact.",
				routing: {
					request: {
						method: 'POST',
						url: '=/conversations/{{encodeURIComponent(String($parameter.conversationId).trim())}}/notes',
					},
					output: {
						postReceive: [
							{
								type: 'rootProperty',
								properties: {
									property: 'data',
								},
							},
						],
					},
				},
			},
			{
				name: 'Get',
				value: 'get',
				action: 'Get conversation',
				description: 'Get a single conversation by ID',
				routing: {
					request: {
						method: 'GET',
						url: '=/conversations/{{encodeURIComponent(String($parameter.conversationId).trim())}}',
					},
					...unwrapData,
				},
			},
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many conversations',
				description: "List the organization's inbox conversations",
				routing: {
					request: {
						method: 'GET',
						url: '/conversations',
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
				name: 'Get Messages',
				value: 'getMessages',
				action: 'Get conversation messages',
				description:
					'List the messages in a conversation, most recent first. Use this to see prior messages and any promises made before deciding what to do next.',
				routing: {
					request: {
						method: 'GET',
						url: '=/conversations/{{encodeURIComponent(String($parameter.conversationId).trim())}}/messages',
					},
					output: {
						postReceive: [
							{
								type: 'rootProperty',
								properties: {
									property: 'data.messages',
								},
							},
						],
					},
				},
			},
			{
				name: 'Send Message',
				value: 'sendMessage',
				action: 'Send conversation message',
				description:
					'Send a message on an existing conversation. By default it is a text sent to the customer over the channel the conversation uses (e.g. WhatsApp); set Message Type to Internal for a message only the team sees in the inbox.',
				routing: {
					request: {
						method: 'POST',
						url: '=/conversations/{{encodeURIComponent(String($parameter.conversationId).trim())}}/messages',
					},
					output: {
						postReceive: [
							{
								type: 'rootProperty',
								properties: {
									property: 'data.message',
								},
							},
						],
					},
				},
			},
			{
				name: 'Update Status',
				value: 'updateStatus',
				action: 'Update conversation status',
				description: 'Change a conversation status (open/pending/resolved/closed)',
				routing: {
					request: {
						method: 'PATCH',
						url: '=/conversations/{{encodeURIComponent(String($parameter.conversationId).trim())}}',
					},
					...unwrapData,
				},
			},
			{
				name: 'Assign',
				value: 'assign',
				action: 'Assign conversation',
				description: 'Assign a conversation to a user, or unassign it',
				routing: {
					request: {
						method: 'PATCH',
						url: '=/conversations/{{encodeURIComponent(String($parameter.conversationId).trim())}}/assign',
					},
					...unwrapData,
				},
			},
			{
				name: 'Claim',
				value: 'claim',
				action: 'Claim conversation',
				description: 'Assign an unassigned conversation to the current API user',
				routing: {
					request: {
						method: 'POST',
						url: '=/conversations/{{encodeURIComponent(String($parameter.conversationId).trim())}}/claim',
					},
					...unwrapData,
				},
			},
			{
				name: 'Mark as Read',
				value: 'markRead',
				action: 'Mark conversation as read',
				description: 'Mark all unread messages in a conversation as read',
				routing: {
					request: {
						method: 'POST',
						url: '=/conversations/{{encodeURIComponent(String($parameter.conversationId).trim())}}/read',
					},
					...unwrapData,
				},
			},
			{
				name: 'Retry Message',
				value: 'retryMessage',
				action: 'Retry conversation message',
				description: 'Re-send a previously failed outbound message',
				routing: {
					request: {
						method: 'POST',
						url: '=/conversations/{{encodeURIComponent(String($parameter.conversationId).trim())}}/messages/{{encodeURIComponent(String($parameter.messageId).trim())}}/retry',
					},
					// Same double-wrapped { data: { message: {...} } } as Send Message
					output: {
						postReceive: [
							{
								type: 'rootProperty',
								properties: {
									property: 'data.message',
								},
							},
						],
					},
				},
			},
			{
				name: 'Get Unread Count',
				value: 'unreadCount',
				action: 'Get unread conversation count',
				description: 'Number of unread messages across the organization inbox',
				routing: {
					request: {
						method: 'GET',
						url: '/conversations/unread-count',
					},
					...unwrapData,
				},
			},
			{
				name: 'Search Messages',
				value: 'searchMessages',
				action: 'Search conversation messages',
				description: 'Find messages containing a text across all conversations',
				routing: {
					request: {
						method: 'GET',
						url: '/conversations/search/messages',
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
	...conversationAddNoteDescription,
	...conversationGetDescription,
	...conversationGetManyDescription,
	...conversationGetMessagesDescription,
	...conversationSendMessageDescription,
	...conversationUpdateStatusDescription,
	...conversationAssignDescription,
	...conversationClaimDescription,
	...conversationMarkReadDescription,
	...conversationRetryMessageDescription,
	...conversationUnreadCountDescription,
	...conversationSearchMessagesDescription,
	...outputFields('conversation', { ...showOnlyForConversations, operation: ['get', 'getAll', 'updateStatus', 'assign', 'claim'] }, 3),
	...outputFields('message', { ...showOnlyForConversations, operation: ['getMessages', 'sendMessage', 'retryMessage'] }, 3),
	...outputFields('messageHit', { ...showOnlyForConversations, operation: ['searchMessages'] }, 3),
	...outputFields('activity', { ...showOnlyForConversations, operation: ['addNote'] }, 3),
];
