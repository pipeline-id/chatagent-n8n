import type { INodeProperties } from 'n8n-workflow';
import { JSON_BODY_VALUE } from '../../shared/jsonBody';
import { idField } from '../../shared/idLocator';

const showOnlyForCompanyUpdate = {
	operation: ['update'],
	resource: ['company'],
};

export const companyUpdateDescription: INodeProperties[] = [
	...idField('companyId', showOnlyForCompanyUpdate),
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: {
			show: showOnlyForCompanyUpdate,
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
				displayName: 'Domain',
				name: 'domain',
				type: 'string',
				default: '',
				routing: {
					send: {
						type: 'body',
						property: 'domain',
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
				displayName: 'Name',
				name: 'name',
				type: 'string',
				default: '',
				routing: {
					send: {
						type: 'body',
						property: 'name',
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
