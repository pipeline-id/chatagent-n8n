// Test-only: runs the templates' Code nodes. This file is never published.
// eslint-disable-next-line @n8n/community-nodes/no-restricted-imports
import { createContext, runInContext } from 'node:vm';
import type { INodeProperties } from 'n8n-workflow';
import { describe, expect, it } from 'vitest';
import { ChatAgent } from '../nodes/ChatAgent/ChatAgent.node';
import leadForm from '../templates/lead-form-to-crm-deal.json';
import pipelineSnapshot from '../templates/daily-pipeline-snapshot-google-sheets.json';
import companyEnrichment from '../templates/new-contact-company-enrichment.json';
import notionHandover from '../templates/won-deal-notion-handover.json';
import stalledDeals from '../templates/stalled-deal-next-step-tasks.json';
import telegramLeads from '../templates/telegram-sales-lead-logger.json';
import replyWindow from '../templates/whatsapp-reply-window-alerts.json';

type Json = Record<string, unknown>;
type TemplateNode = {
	name: string;
	type: string;
	typeVersion: number;
	position: [number, number];
	parameters: Json;
	credentials?: unknown;
};
type Template = {
	name: string;
	nodes: TemplateNode[];
	connections: Record<string, Record<string, Array<Array<{ node: string }>>>>;
	pinData: Json;
};

const TEMPLATES = {
	'lead-form-to-crm-deal': leadForm,
	'daily-pipeline-snapshot-google-sheets': pipelineSnapshot,
	'new-contact-company-enrichment': companyEnrichment,
	'won-deal-notion-handover': notionHandover,
	'stalled-deal-next-step-tasks': stalledDeals,
	'telegram-sales-lead-logger': telegramLeads,
	'whatsapp-reply-window-alerts': replyWindow,
} as unknown as Record<string, Template>;
const load = (slug: string) => TEMPLATES[slug];
/** Templates built from n8n's own nodes only, so they also run on n8n Cloud. */
const WITHOUT_CHATAGENT = ['telegram-sales-lead-logger'];

const CHATAGENT = 'n8n-nodes-chatagent.chatAgent';
const STICKY = 'n8n-nodes-base.stickyNote';
const properties = new ChatAgent().description.properties;
const words = (text: string) => text.split(/\s+/).filter(Boolean).length;

/** Whether n8n would show a ChatAgent field for these parameters. */
function isShown(property: INodeProperties, parameters: Json, version: number): boolean {
	return Object.entries(property.displayOptions?.show ?? {}).every(([key, allowed]) => {
		const values = allowed as unknown[];
		if (key === '@tool') return values.includes(false);
		if (key === '@version') {
			return values.some((value) => {
				const gte = (value as { _cnd?: { gte: number } })._cnd?.gte;
				return gte === undefined ? value === version : version >= gte;
			});
		}
		return values.includes(parameters[key]);
	});
}

/** Run a template's Code node with fake upstream data. */
function runCode(
	template: Template,
	name: string,
	input: Json[],
	upstream: Record<string, Json[]> = {},
): Json[] {
	const node = template.nodes.find((candidate) => candidate.name === name);
	const wrap = (rows: Json[]) => rows.map((json) => ({ json }));
	const context = createContext({
		$input: { all: () => wrap(input) },
		$now: { toFormat: (format: string) => (format.includes('HH') ? '2026-12-27 09:30' : '2026-12-27') },
		$: (source: string) => {
			if (!upstream[source]) throw new Error(`No data for node "${source}"`);
			return { all: () => wrap(upstream[source]), first: () => wrap(upstream[source])[0] };
		},
	});
	const code = String(node?.parameters.jsCode);
	const result = runInContext(`(() => {${code}\n})()`, context) as Array<{ json: Json }>;
	// Through JSON, because objects from another vm context fail toEqual.
	return (JSON.parse(JSON.stringify(result)) as Array<{ json: Json }>).map((item) => item.json);
}

describe.each(Object.keys(TEMPLATES))('template %s', (slug) => {
	const template = load(slug);
	const steps = template.nodes.filter((node) => node.type !== STICKY);

	it('only sets ChatAgent fields the node shows, and every required one', () => {
		const nodes = steps.filter((node) => node.type === CHATAGENT);
		expect(nodes.length === 0).toBe(WITHOUT_CHATAGENT.includes(slug));
		for (const { name, parameters, typeVersion } of nodes) {
			const shown = properties.filter((property) => isShown(property, parameters, typeVersion));
			for (const [key, value] of Object.entries(parameters)) {
				const property = shown.find((candidate) => candidate.name === key);
				expect(property, `${name}: ${key}`).toBeDefined();
				if (property?.type === 'collection') {
					const options = (property.options as INodeProperties[]).map((option) => option.name);
					expect(options, `${name}: ${key}`).toEqual(expect.arrayContaining(Object.keys(value as Json)));
				}
				if (key === 'operation') {
					const operations = (property?.options as Array<{ value: string }>).map((o) => o.value);
					expect(operations, name).toContain(value);
				}
			}
			for (const property of shown.filter((candidate) => candidate.required)) {
				expect(parameters[property.name], `${name}: ${property.name}`).toBeTruthy();
			}
		}
	});

	it('connects and references existing nodes only', () => {
		const names = template.nodes.map((node) => node.name);
		expect(new Set(names).size).toBe(names.length);
		const targets = Object.values(template.connections).flatMap((kinds) =>
			Object.values(kinds).flatMap((outputs) => outputs.flat().map((target) => target.node)),
		);
		const references = [...JSON.stringify(steps).matchAll(/\$\('([^']+)'\)/g)].map((m) => m[1]);
		for (const name of [...Object.keys(template.connections), ...targets, ...references]) {
			expect(names).toContain(name);
		}
	});

	it('avoids .item references, which break after a Code node merges items', () => {
		expect(JSON.stringify(steps)).not.toMatch(/\$\('[^']+'\)\.item\b/);
	});

	it('has the sticky notes the n8n creator guidelines require', () => {
		const notes = template.nodes.filter((node) => node.type === STICKY);
		const [overview, ...others] = notes.filter((note) => note.parameters.color === undefined);
		expect(others).toHaveLength(0);
		const text = String(overview.parameters.content);
		expect(text).toContain('### How it works');
		expect(text).toContain('### Setup');
		expect(text.includes('n8n-nodes-chatagent')).toBe(!WITHOUT_CHATAGENT.includes(slug));
		expect(words(text)).toBeGreaterThanOrEqual(100);
		expect(words(text)).toBeLessThanOrEqual(300);
		for (const node of template.nodes) {
			expect(node.position[0]).toBeGreaterThanOrEqual(overview.position[0]);
			expect(node.position[1]).toBeGreaterThanOrEqual(overview.position[1]);
		}
		const sections = notes.filter((note) => note !== overview);
		expect(sections.length).toBeGreaterThan(0);
		for (const section of sections) {
			expect(words(String(section.parameters.content))).toBeLessThan(50);
		}
	});

	it('carries no credentials, pinned data, keys or email addresses', () => {
		expect(template.pinData).toEqual({});
		expect(template.nodes.filter((node) => node.credentials)).toHaveLength(0);
		const json = JSON.stringify(template);
		expect(json).not.toMatch(/cak_|sk-|xox[bp]-/);
		expect(json.match(/[\w.+-]+@[\w-]+\.\w+/g) ?? []).toEqual(
			slug === 'lead-form-to-crm-deal' ? ['alex@example.com'] : [],
		);
	});
});

describe('lead-form-to-crm-deal logic', () => {
	const template = load('lead-form-to-crm-deal');
	const clean = (form: Json, defaultCountryCode = '62') =>
		runCode(template, 'Check and clean lead', [], {
			'Lead form': [{ Name: 'Alex', Message: 'Hi', ...form }],
			Configuration: [{ defaultCountryCode, dealTitlePrefix: 'Website enquiry' }],
		})[0];

	it.each([
		['0812-3456-7890', '+6281234567890'],
		['+44 (0)20 7946 0958', '+442079460958'],
		['0044 20 7946 0958', '+442079460958'],
		['81234567890', '+6281234567890'],
		['12', ''],
		['', ''],
	])('turns phone %s into %s', (typed, expected) => {
		expect(clean({ Phone: typed }).phone).toBe(expected);
	});

	it('accepts a lead with one valid detail and keeps the bad one in the note', () => {
		const lead = clean({ Email: ' Alex@Example.com ', Phone: '12' });
		expect(lead).toMatchObject({ hasContactDetail: true, email: 'alex@example.com', phone: '' });
		expect(lead.note).toContain('Phone as typed (not valid): 12');
	});

	it('rejects a lead with no usable detail', () => {
		expect(clean({ Email: 'nope', Phone: '' }).hasContactDetail).toBe(false);
	});

	it('finds an open deal and ignores won, lost and empty results', () => {
		const stages = {
			'List stages of each pipeline': [
				{ id: 'new' },
				{ id: 'won', isWon: true },
				{ id: 'lost', isLost: true },
			],
		};
		const find = (deals: Json[]) => runCode(template, 'Find open deal', deals, stages)[0];
		const closed = [
			{ id: 'd1', stageId: 'won', pipelineId: 'p' },
			{ id: 'd2', stageId: 'lost', pipelineId: 'p' },
		];
		expect(find(closed).hasOpenDeal).toBe(false);
		expect(find([{}]).hasOpenDeal).toBe(false);
		expect(find([...closed, { id: 'd3', stageId: 'new', pipelineId: 'p2' }])).toEqual({
			hasOpenDeal: true,
			id: 'd3',
			pipelineId: 'p2',
		});
	});
});

describe('whatsapp-reply-window-alerts logic', () => {
	const template = load('whatsapp-reply-window-alerts');
	const Configuration = [{ alertMinutesBeforeClose: 120, appUrl: 'https://app.chatagent.so' }];
	const inMinutes = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();

	it('keeps only windows that are open and close within the limit', () => {
		const kept = runCode(
			template,
			'Keep windows closing soon',
			[
				{ id: 'soon', sessionOpenUntil: inMinutes(60.5) },
				{ id: 'later', sessionOpenUntil: inMinutes(600) },
				{ id: 'expired', sessionOpenUntil: inMinutes(-5) },
				{ id: 'none', sessionOpenUntil: null },
			],
			{ Configuration },
		);
		expect(kept.map((conversation) => conversation.id)).toEqual(['soon']);
	});

	it('alerts only when the customer wrote last, whatever the message order', () => {
		const message = (conversationId: string, direction: string, minute: number, extra: Json = {}) => ({
			conversationId,
			direction,
			messageType: 'text',
			contentText: 'hello <!channel>',
			createdAt: `2026-12-27T08:${String(minute).padStart(2, '0')}:00.000Z`,
			...extra,
		});
		const alerts = runCode(
			template,
			'Keep unanswered conversations',
			[
				message('waiting', 'inbound', 20),
				message('waiting', 'outbound', 10),
				message('waiting', 'outbound', 30, { messageType: 'internal' }),
				message('answered', 'inbound', 10),
				message('answered', 'outbound', 20),
			],
			{
				Configuration,
				'Keep windows closing soon': ['waiting', 'answered', 'no-messages'].map((id) => ({
					id,
					sessionOpenUntil: 'T',
					minutesLeft: 30,
				})),
			},
		);
		expect(alerts.map((alert) => alert.windowKey)).toEqual(['waiting|T']);
		expect(alerts[0].text).toContain('&lt;!channel&gt;');
		expect(alerts[0].text).toContain('<https://app.chatagent.so/inbox?id=waiting|Open conversation>');
	});
});

describe('stalled-deal-next-step-tasks logic', () => {
	const template = load('stalled-deal-next-step-tasks');

	it('picks open, stalled deals, longest first', () => {
		const deal = (id: string, daysInStage: number, stageId = 'open') => ({ id, daysInStage, stageId });
		const picked = runCode(
			template,
			'Pick stalled deals',
			[deal('a', 8), deal('b', 30), deal('c', 12), deal('fresh', 2), deal('won', 40, 'won')],
			{
				Configuration: [{ stalledAfterDays: 7, maxDealsPerRun: 2 }],
				'Get pipeline stages': [{ id: 'open' }, { id: 'won', isWon: true }],
			},
		);
		expect(picked.map(({ id }) => id)).toEqual(['b', 'c', 'a']);
	});

	it('keeps deals without a next task, up to the cap, and skips deals it could not look up', () => {
		const kept = runCode(
			template,
			'Keep deals without a next task',
			[
				{ id: 'planned', nextTask: { id: 't' } },
				{ id: 'b', nextTask: null },
				{ id: 'c', nextTask: null },
				{ id: 'a', nextTask: null },
				{ id: 'other-deal-of-contact', nextTask: null },
				{},
			],
			{
				Configuration: [{ stalledAfterDays: 7, maxDealsPerRun: 2 }],
				'Pick stalled deals': [{ id: 'planned' }, { id: 'missing' }, { id: 'b' }, { id: 'c' }, { id: 'a' }],
			},
		);
		expect(kept.map(({ id }) => id)).toEqual(['b', 'c']);
	});

	it('uses the most recent conversation, or reports none', () => {
		const pick = (rows: Json[]) => runCode(template, 'Pick latest conversation', rows)[0];
		expect(pick([{}])).toEqual({ hasConversation: false, conversationId: '' });
		expect(
			pick([
				{ id: 'old', lastMessageAt: '2026-01-01T00:00:00Z' },
				{ id: 'new', lastMessageAt: '2026-02-01T00:00:00Z' },
			]).conversationId,
		).toBe('new');
	});

	it('builds the transcript oldest first without internal messages', () => {
		const [{ transcript }] = runCode(template, 'Build transcript', [
			{ createdAt: '2026-01-02T00:00:00Z', direction: 'outbound', contentText: 'Yes' },
			{ createdAt: '2026-01-03T00:00:00Z', messageType: 'internal', contentText: 'secret' },
			{ createdAt: '2026-01-01T00:00:00Z', direction: 'inbound', contentText: 'Available?' },
		]);
		expect(transcript).toBe('[2026-01-01] Customer: Available?\n[2026-01-02] Us: Yes');
	});
});

describe('telegram-sales-lead-logger logic', () => {
	const template = load('telegram-sales-lead-logger');
	const Configuration = [
		{
			allowedTelegramUserIds: '11, 22',
			defaultCountryCode: '62',
			statuses: 'New, Contacted, Quote sent, Won, Lost',
		},
	];
	const check = (message: Json) =>
		runCode(template, 'Check sender', [], {
			Configuration,
			'New Telegram message': [
				{
					update_id: 900,
					message: { chat: { id: 5, type: 'private' }, from: { id: 22, first_name: 'Rina' }, ...message },
				},
			],
		});

	const budi = {
		row_number: 2,
		'Lead ID': 'lead-1-1',
		Name: 'Budi Santoso',
		Company: 'Acme',
		Phone: 6281234567890,
		Email: 'budi@example.com',
		Status: 'New',
		'Next step': 'Call',
		'Follow-up date': '',
		Notes: '[2026-12-01 Rina] Met at expo',
	};
	const change = (fields: Json) => ({
		leadId: '',
		name: '',
		company: '',
		phone: '',
		email: '',
		status: '',
		nextStep: '',
		followUpDate: '',
		note: '',
		confirmed: false,
		...fields,
	});
	const merge = (changes: Json[], sheet: Json[] = [budi], reply = '') =>
		runCode(template, 'Merge changes', sheet, {
			Configuration,
			'Check sender': [{ sender: 'Rina', updateId: 900 }],
			'Lead assistant': [{ output: { reply, changes: changes.map(change) } }],
		})[0] as { hasRows: boolean; rows: Json[]; reply: string };

	it('lets listed users through and tells others their user ID', () => {
		expect(check({ text: 'hi' })[0]).toMatchObject({ allowed: true, chatId: 5, sender: 'Rina' });
		const [stranger] = check({ text: 'hi', from: { id: 2, first_name: 'X' } });
		expect(stranger).toMatchObject({ allowed: false });
		expect(stranger.refusal).toContain('Your Telegram user ID is 2.');
	});

	it('refuses messages without text and ignores group chats', () => {
		expect(check({ voice: {} })[0]).toMatchObject({ allowed: false });
		expect(check({ text: 'hi', chat: { id: 5, type: 'group' } })).toEqual([]);
	});

	it('adds a new lead with a default status, also to an empty sheet', () => {
		const { rows, reply } = merge([{ name: 'Sari', phone: '0813-1111-2222', note: 'Wants a demo' }], [{}]);
		expect(rows).toEqual([
			{
				'Lead ID': 'lead-900-1',
				Name: 'Sari',
				Phone: '+6281311112222',
				Status: 'New',
				Notes: '[2026-12-27 Rina] Wants a demo',
				'Updated by': 'Rina',
				'Updated at': '2026-12-27 09:30',
			},
		]);
		expect(reply).toContain('Added Sari');
	});

	it('sends only the changed cells of an existing lead and keeps its notes', () => {
		const { rows } = merge([{ leadId: 'lead-1-1', status: 'won', company: 'ACME', note: 'Signed' }]);
		expect(rows).toEqual([
			{
				'Lead ID': 'lead-1-1',
				Status: 'Won',
				Notes: '[2026-12-01 Rina] Met at expo\n[2026-12-27 Rina] Signed',
				'Updated by': 'Rina',
				'Updated at': '2026-12-27 09:30',
			},
		]);
	});

	it('matches by phone or email, so a known lead is not added twice', () => {
		expect(merge([{ phone: '0812 3456 7890', nextStep: 'Send quote' }]).rows[0]['Lead ID']).toBe('lead-1-1');
		expect(merge([{ email: 'BUDI@example.com', nextStep: 'Send quote' }]).rows[0]['Lead ID']).toBe('lead-1-1');
	});

	it('replaces contact details only after confirmation', () => {
		const update = { leadId: 'lead-1-1', phone: '+6281999999999' };
		const asked = merge([update]);
		expect(asked.hasRows).toBe(false);
		expect(asked.reply).toContain('Reply yes');
		expect(merge([{ ...update, confirmed: true }]).rows[0].Phone).toBe('+6281999999999');
	});

	it.each([
		['details of two leads', { phone: '081234567890', email: 'ani@example.com' }, 'more than one lead'],
		['an unknown Lead ID', { leadId: 'made-up', status: 'Won' }, 'could not find'],
		['a new lead without a name', { phone: '081311112222' }, 'needs a name'],
		['a repeated name without contact details', { name: 'budi santoso' }, 'already exists'],
	])('saves nothing for %s', (_case, fields, reason) => {
		const ani = { 'Lead ID': 'lead-1-2', Name: 'Ani', Email: 'ani@example.com' };
		const { hasRows, reply } = merge([fields], [budi, ani]);
		expect(hasRows).toBe(false);
		expect(reply).toContain(reason);
	});

	it('leaves out invalid values and says so', () => {
		const { rows, reply } = merge([
			{ leadId: 'lead-1-1', phone: '12', status: 'Maybe', followUpDate: 'Friday', nextStep: 'Email' },
		]);
		expect(rows[0]).toMatchObject({ 'Next step': 'Email' });
		expect(Object.keys(rows[0])).not.toEqual(expect.arrayContaining(['Phone']));
		expect(reply).toMatch(/phone "12".*\n.*status must be.*\n.*"Friday" is not valid/);
	});

	it('saves nothing when the sheet read failed', () => {
		// n8n then passes on the item of the previous node instead of rows.
		const { hasRows, reply } = merge([{ name: 'Sari' }], [{ output: {} }]);
		expect(hasRows).toBe(false);
		expect(reply).toContain('could not read');
	});

	it('merges two changes to one lead and handles several leads', () => {
		const { rows } = merge([
			{ leadId: 'lead-1-1', status: 'Contacted' },
			{ leadId: 'lead-1-1', nextStep: 'Send quote' },
			{ name: 'Sari' },
		]);
		expect(rows).toHaveLength(2);
		expect(rows[0]).toMatchObject({ Status: 'Contacted', 'Next step': 'Send quote' });
		expect(rows[1]['Lead ID']).toBe('lead-900-3');
	});

	it('passes answers through, escaped for Telegram', () => {
		expect(merge([], [budi], 'Budi <Acme> & Ani')).toEqual({
			hasRows: false,
			rows: [],
			reply: 'Budi &lt;Acme&gt; &amp; Ani',
		});
	});
});

describe('new-contact-company-enrichment logic', () => {
	const template = load('new-contact-company-enrichment');
	const Configuration = [{ ignoredEmailDomains: 'gmail.com, Yahoo.com', maxPageCharacters: 120 }];
	const at = (name: string, domain: string) => `${name}\u0040${domain}`;

	it('keeps new contacts with a work email and no company', () => {
		const contact = (id: string, email: unknown, extra: Json = {}) => ({ id, displayName: id, email, ...extra });
		const picked = runCode(template, 'Pick work email domains', [], {
			Configuration,
			'New contact': [
				contact('work', at(' Rina', 'Acme.CO.id ')),
				contact('free', at('rina', 'gmail.com')),
				contact('listed', at('rina', 'yahoo.com')),
				contact('linked', at('rina', 'acme.co.id'), { companyId: 'c1' }),
				contact('none', null),
				contact('ip', at('rina', '10.0.0.1')),
				contact('local', at('rina', 'intranet.local')),
				contact('bare', at('rina', 'localhost')),
			],
		});
		expect(picked).toEqual([{ contactId: 'work', displayName: 'work', domain: 'acme.co.id' }]);
	});

	it('matches a company on its exact domain only', () => {
		const match = (companies: Json[]) =>
			runCode(template, 'Match company', companies, { 'For each contact': [{ domain: 'acme.com' }] })[0];
		expect(match([{}])).toEqual({ hasCompany: false, id: '' });
		expect(match([{ id: 'a', domain: 'notacme.com' }, { id: 'b', name: 'acme.com' }]).hasCompany).toBe(false);
		expect(match([{ id: 'a', domain: 'shop.acme.com' }, { id: 'b', domain: 'ACME.com' }])).toEqual({
			hasCompany: true,
			id: 'b',
		});
	});

	it('reduces a page to its text and flags pages with too little', () => {
		const extract = (data?: string) =>
			runCode(template, 'Extract page text', [data === undefined ? { error: 'ENOTFOUND' } : { data }], {
				Configuration,
			})[0];
		const page =
			'<html><head><title>Acme &amp; Co</title><meta name="description" content="Solar for shops">' +
			'<style>p{color:red}</style><script>ignore("me")</script></head><body><!-- hidden -->' +
			`<p>${'We install solar panels. '.repeat(10)}</p></body></html>`;
		const { hasText, pageText } = extract(page) as { hasText: boolean; pageText: string };
		expect(hasText).toBe(true);
		expect(pageText).toContain('Title: Acme & Co\nDescription: Solar for shops\n');
		expect(pageText).not.toMatch(/ignore|color|hidden|</);
		expect(pageText).toHaveLength(120);
		expect(extract('<html><body>Moved</body></html>').hasText).toBe(false);
		expect(extract().hasText).toBe(false);
	});
});
