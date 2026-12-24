import type { INodeProperties } from 'n8n-workflow';
import { JSON_BODY_VALUE } from '../../shared/jsonBody';

const showOnlyForCompanyUpsert = {
	operation: ['upsert'],
	resource: ['company'],
};

// chatagent-api rejects an empty domain/name; a blank field is sent as
// `undefined`, which JSON serialization drops.
const OMIT_IF_BLANK = '={{ String($value ?? "").trim() || undefined }}';

export const companyUpsertDescription: INodeProperties[] = [
	{
		displayName: 'Set at least one of Domain or Name. Domain is matched first, then name.',
		name: 'upsertNotice',
		type: 'notice',
		default: '',
		displayOptions: {
			show: showOnlyForCompanyUpsert,
		},
	},
	{
		displayName: 'Domain',
		name: 'domain',
		type: 'string',
		placeholder: 'e.g. example.com',
		default: '',
		displayOptions: {
			show: showOnlyForCompanyUpsert,
		},
		description: 'Company domain to match on (lowercased before matching)',
		routing: {
			send: {
				type: 'body',
				property: 'domain',
				value: OMIT_IF_BLANK,
			},
		},
	},
	{
		displayName: 'Name',
		name: 'name',
		type: 'string',
		default: '',
		displayOptions: {
			show: showOnlyForCompanyUpsert,
		},
		description:
			'Company name, matched case-insensitively when no company matches the domain. Required when a new company is created.',
		routing: {
			send: {
				type: 'body',
				property: 'name',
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
			show: showOnlyForCompanyUpsert,
		},
		options: [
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
				displayName: 'Website URL',
				name: 'websiteUrl',
				type: 'string',
				default: '',
				routing: {
					send: {
						type: 'body',
						property: 'websiteUrl',
					},
				},
			},
		],
	},
];
