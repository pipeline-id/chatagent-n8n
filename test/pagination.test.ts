import { describe, expect, it } from 'vitest';
import type { INodeProperties } from 'n8n-workflow';
import { ChatAgent } from '../nodes/ChatAgent/ChatAgent.node';
import { CURSOR_PAGINATION, PAGE_PAGINATION } from '../nodes/ChatAgent/shared/pagination';

/**
 * The expressions run in n8n's engine, and this repo's lint rules ban eval, so
 * each one is pinned as source next to a pure-JS mirror. The mirror is driven
 * by `n8nGenericPagination`, a copy of the loop in n8n-core's routing-node.ts:
 * `request` is evaluated before every call (the first included), and its `qs`
 * replaces the original one.
 */
type Qs = Record<string, unknown>;
type Body = { data: Record<string, unknown> };
type Pagination = { pagination: { properties: { continue: string; request: { qs: string } } } };

function n8nGenericPagination(
	original: Qs,
	nextQs: (request: { qs: Qs }, response: { body?: Body }) => Qs,
	shouldContinue: (body: Body) => boolean,
	api: (qs: Qs) => Body,
): Qs[] {
	const sent: Qs[] = [];
	let response: { body?: Body } = {};
	do {
		const qs = nextQs({ qs: original }, response);
		sent.push(qs);
		if (sent.length > 10) throw new Error('endless pagination');
		response = { body: api(qs) };
	} while (shouldContinue(response.body!));
	return sent;
}

describe('page-based pagination (contacts, companies)', () => {
	const { properties } = (PAGE_PAGINATION as unknown as Pagination).pagination;

	it('pins the expressions mirrored below', () => {
		expect(properties.continue).toBe(
			'={{ $response.body.data.page * $response.body.data.limit < $response.body.data.total }}',
		);
		expect(properties.request.qs).toBe(
			'={{ ({ ...$request.qs, page: Number($response.body?.data?.page ?? 0) + 1 }) }}',
		);
	});

	const run = (total: number) =>
		n8nGenericPagination(
			{ limit: '100', search: 'ani' },
			(request, response) => ({ ...request.qs, page: Number(response.body?.data?.page ?? 0) + 1 }),
			({ data }) => Number(data.page) * Number(data.limit) < Number(data.total),
			(qs) => ({ data: { page: Number(qs.page), limit: Number(qs.limit), total } }),
		);

	it('starts at page 1, advances to the last page and keeps the filters', () => {
		expect(run(250)).toEqual([1, 2, 3].map((page) => ({ limit: '100', search: 'ani', page })));
	});

	it('makes one request when everything fits on a page', () => {
		expect(run(100)).toHaveLength(1);
	});
});

describe('cursor-based pagination (conversations, messages, deals, activities)', () => {
	const { properties } = (CURSOR_PAGINATION as unknown as Pagination).pagination;

	it('pins the expressions mirrored below', () => {
		expect(properties.continue).toBe('={{ $response.body.data.hasMore }}');
		expect(properties.request.qs).toBe(
			'={{ ({ ...$request.qs, cursor: $response.body?.data?.nextCursor ?? undefined }) }}',
		);
	});

	it('sends no cursor first, then follows nextCursor and keeps the filters', () => {
		const next: Record<string, string | null> = { first: 'A', A: 'B', B: null };
		const sent = n8nGenericPagination(
			{ limit: '50', q: 'harga' },
			(request, response) => ({ ...request.qs, cursor: response.body?.data?.nextCursor ?? undefined }),
			({ data }) => Boolean(data.hasMore),
			(qs) => {
				const nextCursor = next[String(qs.cursor ?? 'first')];
				return { data: { hasMore: nextCursor !== null, nextCursor } };
			},
		);
		expect(sent).toEqual([undefined, 'A', 'B'].map((cursor) => ({ limit: '50', q: 'harga', cursor })));
	});
});

describe('every Return All field', () => {
	const fields = new ChatAgent().description.properties.filter((f: INodeProperties) => f.name === 'returnAll');

	it.each(fields.map((f) => [`${f.displayOptions?.show?.resource} ${f.displayOptions?.show?.operation}`, f] as const))(
		'%s uses the shared pagination for its response shape',
		(name, field) => {
			const expected = /^(contact|company) /.test(name) ? PAGE_PAGINATION : CURSOR_PAGINATION;
			expect(field.routing?.operations).toBe(expected);
		},
	);
});
