import type { IN8nRequestOperations } from 'n8n-workflow';

type GenericPagination = Extract<IN8nRequestOperations['pagination'], { type: 'generic' }>;
type PageRequest = GenericPagination['properties']['request'];

// Two facts about n8n's generic pagination shape these expressions:
// - it evaluates `request` before the first call too, when `$response` is empty;
// - it replaces the request's whole `qs` with the one built here, so the
//   operation's own filters and limit have to be spread back in.
// `$request` is always the original request, never the previous page's.

/** `{ items, total, page, limit }` lists: contacts and companies. */
export const PAGE_PAGINATION: IN8nRequestOperations = {
	pagination: {
		type: 'generic',
		properties: {
			continue:
				'={{ $response.body.data.page * $response.body.data.limit < $response.body.data.total }}',
			request: {
				qs: '={{ ({ ...$request.qs, page: Number($response.body?.data?.page ?? 0) + 1 }) }}',
			} as unknown as PageRequest,
		},
	},
};

/** `{ hasMore, nextCursor }` lists: conversations, messages, deals and activities. */
export const CURSOR_PAGINATION: IN8nRequestOperations = {
	pagination: {
		type: 'generic',
		properties: {
			continue: '={{ $response.body.data.hasMore }}',
			request: {
				qs: '={{ ({ ...$request.qs, cursor: $response.body?.data?.nextCursor ?? undefined }) }}',
			} as unknown as PageRequest,
		},
	},
};
