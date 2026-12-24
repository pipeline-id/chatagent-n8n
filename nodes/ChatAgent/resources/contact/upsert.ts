import type { INodeProperties } from 'n8n-workflow';
import { JSON_BODY_VALUE } from '../../shared/jsonBody';

const showOnlyForContactUpsert = {
	operation: ['upsert'],
	resource: ['contact'],
};

// Empty strings would fail chatagent-api's `z.email()` / E.164 checks, so a
// blank match field is sent as `undefined`, which JSON serialization drops.
const OMIT_IF_BLANK = '={{ String($value ?? "").trim() || undefined }}';

export const contactUpsertDescription: INodeProperties[] = [
	{
		displayName: 'Set at least one of Email or Phone. Phone is matched first, then email.',
		name: 'upsertNotice',
		type: 'notice',
		default: '',
		displayOptions: {
			show: showOnlyForContactUpsert,
		},
	},
	{
		displayName: 'Email',
		name: 'email',
		type: 'string',
		placeholder: 'e.g. name@email.com',
		default: '',
		displayOptions: {
			show: showOnlyForContactUpsert,
		},
		description: 'Email to match on (case-insensitive) when no contact matches the phone',
		routing: {
			send: {
				type: 'body',
				property: 'email',
				value: OMIT_IF_BLANK,
			},
		},
	},
	{
		displayName: 'Phone',
		name: 'phone',
		type: 'string',
		placeholder: 'e.g. +6281234567890',
		default: '',
		displayOptions: {
			show: showOnlyForContactUpsert,
		},
		description: 'Phone in E.164 format (+ and country code). Matched before email.',
		routing: {
			send: {
				type: 'body',
				property: 'phone',
				value: OMIT_IF_BLANK,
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
			show: showOnlyForContactUpsert,
		},
		options: [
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
				displayName: 'Display Name',
				name: 'displayName',
				type: 'string',
				default: '',
				description: 'Required when no contact matches and a new one is created',
				routing: {
					send: {
						type: 'body',
						property: 'displayName',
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
