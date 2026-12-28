import type { INodeProperties } from 'n8n-workflow';
import { outputFields } from '../../shared/outputFields';
import { contactGetDealsDescription } from './getDeals';
import { contactCreateDescription } from './create';
import { contactGetDescription } from './get';
import { contactGetManyDescription } from './getAll';
import { contactUpdateDescription } from './update';
import { contactDeleteDescription } from './deleteContact';
import { contactUpsertDescription } from './upsert';
import { contactSearchDescription } from './search';

const showOnlyForContacts = {
	resource: ['contact'],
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

export const contactDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: showOnlyForContacts,
		},
		options: [
			{
				name: 'Create',
				value: 'create',
				action: 'Create contact',
				description:
					'Create a new contact. Fails with 409 when a contact with the same email or phone already exists — use Create or Update (Upsert) to update that contact instead.',
				routing: {
					request: {
						method: 'POST',
						url: '/contacts',
					},
					...unwrapData,
				},
			},
			{
				name: 'Get',
				value: 'get',
				action: 'Get contact',
				description: 'Get a single contact by ID',
				routing: {
					request: {
						method: 'GET',
						url: '=/contacts/{{encodeURIComponent(String($parameter.contactId).trim())}}',
					},
					...unwrapData,
				},
			},
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many contacts',
				description: "List an organization's contacts",
				routing: {
					request: {
						method: 'GET',
						url: '/contacts',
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
				name: 'Search',
				value: 'search',
				action: 'Search contacts',
				description:
					'Search contacts by name, email, or phone. Use this to find an existing customer before creating a new one or before acting on their record.',
				routing: {
					request: {
						method: 'GET',
						url: '/contacts',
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
				action: 'Update contact',
				description: 'Update an existing contact',
				routing: {
					request: {
						method: 'PATCH',
						url: '=/contacts/{{encodeURIComponent(String($parameter.contactId).trim())}}',
					},
					...unwrapData,
				},
			},
			{
				name: 'Create or Update',
				value: 'upsert',
				action: 'Create or update contact',
				description: 'Create a new record, or update the current one if it already exists (upsert)',
				routing: {
					request: {
						method: 'POST',
						url: '/contacts/upsert',
					},
					...unwrapData,
				},
			},
			{
				name: 'Delete',
				value: 'delete',
				action: 'Delete contact',
				description:
					'Delete a contact permanently. Fails with 409 when the contact still has conversations, deals or other records, unless Force is on.',
				routing: {
					request: {
						method: 'DELETE',
						url: '=/contacts/{{encodeURIComponent(String($parameter.contactId).trim())}}',
					},
					...unwrapData,
				},
			},
			{
				name: 'Get Deals',
				value: 'getDeals',
				action: 'Get contact deals',
				description: 'List the deals of one contact across all pipelines',
				routing: {
					request: {
						method: 'GET',
						url: '=/contacts/{{encodeURIComponent(String($parameter.contactId).trim())}}/deals',
					},
					...unwrapData,
				},
			},
		],
		default: 'getAll',
	},
	...contactCreateDescription,
	...contactGetDescription,
	...contactGetManyDescription,
	...contactUpdateDescription,
	...contactDeleteDescription,
	...contactUpsertDescription,
	...contactGetDealsDescription,
	...contactSearchDescription,
	...outputFields('contact', { ...showOnlyForContacts, operation: ['create', 'get', 'getAll', 'search', 'update'] }, 3),
	...outputFields('contact', { ...showOnlyForContacts, operation: ['upsert'] }, 3, 'customer'),
	...outputFields('deal', { ...showOnlyForContacts, operation: ['getDeals'] }, 3),
];
