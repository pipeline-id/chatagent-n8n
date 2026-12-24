import type { INodeProperties } from 'n8n-workflow';
import { JSON_BODY_VALUE } from '../../shared/jsonBody';

const showOnlyForContactCreate = {
	operation: ['create'],
	resource: ['contact'],
};

export const contactCreateDescription: INodeProperties[] = [
	{
		displayName: 'Display Name',
		name: 'displayName',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: showOnlyForContactCreate,
		},
		description: 'Name shown for the contact',
		routing: {
			send: {
				type: 'body',
				property: 'displayName',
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
			show: showOnlyForContactCreate,
		},
		options: [
			{
				displayName: 'Allow Duplicate',
				name: 'acknowledgeIdentityMatch',
				type: 'boolean',
				default: false,
				description:
					'Whether to create the contact even when one with the same email or phone exists. Off: the API refuses with 409.',
				routing: {
					send: {
						type: 'body',
						property: 'acknowledgeIdentityMatch',
					},
				},
			},
			{
				displayName: 'Avatar URL',
				name: 'avatarUrl',
				type: 'string',
				default: '',
				routing: {
					send: {
						type: 'body',
						property: 'avatarUrl',
					},
				},
			},
			{
				displayName: 'Company ID',
				name: 'companyId',
				type: 'string',
				default: '',
				routing: {
					send: {
						type: 'body',
						property: 'companyId',
					},
				},
			},
			{
				displayName: 'Custom Fields (JSON)',
				name: 'customFields',
				type: 'json',
				default: '{}',
				routing: {
					send: {
						type: 'body',
						property: 'customFields',
						value: JSON_BODY_VALUE,
					},
				},
			},
			{
				displayName: 'Email',
				name: 'email',
				type: 'string',
				placeholder: 'e.g. name@email.com',
				default: '',
				routing: {
					send: {
						type: 'body',
						property: 'email',
					},
				},
			},
			{
				displayName: 'Phone',
				name: 'phone',
				type: 'string',
				placeholder: 'e.g. +6281234567890',
				description: 'Phone in E.164 format: + and country code, no spaces',
				default: '',
				routing: {
					send: {
						type: 'body',
						property: 'phone',
					},
				},
			},
			{
				displayName: 'Tag Names',
				name: 'tagNames',
				type: 'string',
				default: '',
				description: 'Comma-separated tag names to apply to the contact',
				routing: {
					send: {
						type: 'body',
						property: 'tagNames',
						value: '={{$value.split(",").map((tag) => tag.trim()).filter((tag) => tag)}}',
					},
				},
			},
		],
	},
];
