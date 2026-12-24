import type { INodeProperties } from 'n8n-workflow';
import { idField } from '../../shared/idLocator';

const showOnlyForContactGetDeals = {
	operation: ['getDeals'],
	resource: ['contact'],
};

export const contactGetDealsDescription: INodeProperties[] = [
	...idField('contactId', showOnlyForContactGetDeals),
];
