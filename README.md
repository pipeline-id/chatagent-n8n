# n8n-nodes-chatagent

This is an n8n community node. It lets you use [ChatAgent.so](https://www.chatagent.so) in your n8n workflows.

ChatAgent.so is a CRM + AI inbox platform (contacts, companies, deals/pipelines, conversations) with an AI agent stack that answers from a connected knowledge base. This node wraps chatagent-api's authenticated REST endpoints so workflows can sync ChatAgent data with tools like Notion, Xero, and Google Sheets via their existing n8n nodes — and, since the node is `usableAsTool`, so an n8n AI Agent can call ChatAgent operations directly as tools.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/reference/license/) workflow automation platform.

[Installation](#installation)
[Operations](#operations)
[Upgrading from 1.x](#upgrading-from-1x)
[Credentials](#credentials)
[Compatibility](#compatibility)
[Usage](#usage)
[Examples](#examples)
[Error Handling](#error-handling)
[Resources](#resources)

## Installation

ChatAgent is a verified community node, so it can be installed from the nodes panel on n8n Cloud and on self-hosted n8n. Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n community nodes documentation.

## Operations

Every operation follows n8n's declarative-routing pattern (resource → operation → routing), so no custom `execute()` method is involved.

- **Contact** — Create / Create or Update / Get / Get Deals / Get Many / Search / Update / Delete against `/contacts`. Create or Update matches on phone, then email. Search takes one query over name, email, or phone. Get Many uses page-based pagination and exposes filters (assignee, deal activity, pipeline/stage, tag, company, search, sort).
- **Company** — Create / Create or Update / Get / Get Many / Update / Delete against `/companies`, same shape as Contact. Create or Update matches on domain, then name. Requires the org's `company_management` plan feature. The address operations currently need a signed-in user and return 401 with an API key.
- **Pipeline** — read-only: Get Many (`/pipelines`) and Get Stages, for looking up `pipelineId`/`stageId` before working with deals.
- **Deal** — Add Note / Create / Create Task / Get / Get Activities / Get Many / Update / Move / Delete against `/pipelines/:pipelineId/deals`. Move is a separate operation from Update because it triggers pipeline automation. Get Many uses cursor-based pagination.
- **Conversation** — Add Note / Get / Get Many / Get Messages / Send Message / Update Status / Assign / Claim / Mark as Read / Retry Message / Search Messages / Get Unread Count against `/conversations`, for working with the inbox. Get Many and Get Messages use cursor-based pagination.

Pipeline, stage, tag, and assignee dropdowns fill dynamically from your organization's data — no ID copy-pasting.

Contact, Company, Address, Conversation, and Deal pickers (node version 2) are resource locators with three modes:

- **From List** — searchable list of records in the API key's organization (Deal lists follow the chosen Pipeline, Address lists follow the chosen Company).
- **By URL** — paste a ChatAgent app link, e.g. `https://app.chatagent.so/customers/<id>` (contact), `/customers/companies/<id>` (company), `/inbox?id=<id>` (conversation), or `/pipelines/<pipelineId>/deals?dealId=<id>` (deal — keep the Pipeline field on the same pipeline).
- **By ID** — a raw ChatAgent ID (UUID), validated before the request is sent. Use this mode with an expression to map IDs from earlier nodes.

Workflows saved before version 2 keep their plain text ID fields and run unchanged; add a fresh ChatAgent node to get the pickers.

**Simplify** (node version 3, on by default) returns at most 10 useful fields per record instead of the full API response. As an AI Agent tool the node shows **Output** instead: Simplified, Raw, or Selected Fields. Workflows saved with an earlier version keep getting the full response.

**ChatAgent Trigger** starts a workflow when a contact is **added**, **updated**, or **added or updated**. ChatAgent has no outbound webhooks yet, so the trigger polls `/contacts` on the node's Poll Times schedule (minimum 1 minute). The first poll after activation only records where to start, so existing contacts are not replayed. "Fetch Test Event" returns the most recent matching contact.

Not yet covered: knowledge base (documents/products), AI agent configuration, deal automation rules, and conversation media/delete. Template messages can't be sent from the node: ChatAgent only lets signed-in users send them — see [lat.md/nodes.md](lat.md/nodes.md) for the full breakdown of what's in and out of scope.

## Upgrading from 1.x

Version 2 removes the three single-purpose nodes, because a verified n8n community package may contain only one regular node. Workflows that use them need the ChatAgent node instead:

| Removed node | Use in the ChatAgent node |
|---|---|
| ChatAgent Search Customer | Contact / Search (same Query and Limit) |
| ChatAgent Conversation History | Conversation / Get Messages |
| ChatAgent Send Message | Conversation / Send Message (the old Message field is now Content) |

Send Message can also write an internal message. It sends to the customer unless Message Type is set to Internal.

## Credentials

Requires a **ChatAgent API** credential:

- **Base URL** — defaults to `https://api.chatagent.so`; override for self-hosted or staging deployments.
- **API Key** — a long-lived `cak_...` key for one ChatAgent organization (Settings → Organization → API keys), sent as an `x-api-key` header. Give the key the scopes your operations need, for example `customers: manage_profiles` to write contacts or `conversations: create` to send messages.

## Compatibility

Tested against n8n's `n8n-workflow` API version 1. Built with `@n8n/node-cli`.

## Usage

Every operation exposes an `action` and `description` used by n8n's AI Agent to pick the right tool — the whole node can be used as a tool without extra configuration.

## Examples

**Sync new contacts to a Google Sheet**
`ChatAgent Trigger` (Contact Added) → `Google Sheets: Append`

**Move a deal to the next pipeline stage from an external event**
`Webhook` → `ChatAgent: Pipeline / Get Stages` (look up the target `stageId`) → `ChatAgent: Deal / Move`

**Reply to a conversation from an AI Agent**
`Chat Trigger` → `AI Agent` (with the ChatAgent node added as a tool, `usableAsTool: true`) → the agent calls `Conversation / Send Message` directly to reply, no separate HTTP node needed.

### Workflow templates

Complete workflows to import with n8n's **Import from File**. Setup steps are in each workflow's yellow note.

- [Lead form to CRM deal](templates/lead-form-to-crm-deal.json) — cleans form leads, matches the contact, and keeps one open deal per person.
- [WhatsApp reply window alerts](templates/whatsapp-reply-window-alerts.json) — posts to Slack before the 24-hour reply window of an unanswered conversation closes.
- [Stalled deal next-step tasks](templates/stalled-deal-next-step-tasks.json) — Claude reads the latest conversation of each stalled deal and adds a suggested task.
- [New contact company enrichment](templates/new-contact-company-enrichment.json) — links each new contact with a work email to a company, profiled by Claude from its website.
- [Morning sales priorities and pipeline log](templates/daily-pipeline-snapshot-google-sheets.json) — emails today's priorities through Gmail and logs deals, value and stalled deals per stage, plus WhatsApp inbox counts, to Google Sheets.
- [Won deal handover pages in Notion](templates/won-deal-notion-handover.json) — creates a Notion page for each won deal with a handover OpenAI writes from the WhatsApp conversation.

## Error Handling

Errors surface as standard n8n HTTP errors (status code + response body); the most common ones:

| Status | Cause | Fix |
| --- | --- | --- |
| 401 | API Key missing or revoked | Issue a new key and update the credential. |
| 400 on Contact or Company writes | Phone not in E.164 format | Send phones as `+` and country code, e.g. `+6281234567890`. |
| 403 | The API key lacks the scope the operation needs, or the org's plan lacks the feature (Company operations need `company_management`) | Edit the key's scopes in ChatAgent, or upgrade the plan. |
| 409 on Contact Create | A contact with the same email or phone exists | Use Contact / Create or Update, or turn on Allow Duplicate. |
| 409 on Contact Delete | The contact still has conversations, deals or activities | Turn on Force to permanently delete them too. |
| 409 on Deal Create | The contact already has an open deal | Set Close Existing Deal to Won or Lost. |
| 404 on a record that exists | The API key belongs to a different organization than the record — chatagent-api only finds records in the key's own org, and reports others as "not found" | Create the API key inside the workspace that owns the data (or switch the node to that org's credential), then re-pick any Pipeline/Stage/Tag/User dropdown values, which are stored per workflow and still hold the old org's IDs. |
| 404 on every operation | Base URL points at the web app or has a path suffix (e.g. `/api`) | Set Base URL to the API root, e.g. `https://api.chatagent.so`. |
| 404 on one item | Wrong or stale ID (`contactId`, `pipelineId`, `dealId`, `conversationId`, …), or the record was deleted | Verify the ID. Surrounding whitespace in mapped IDs is trimmed automatically. |
| 429 | Rate limited | Under the node's **Options**, add **Batching** to space requests out, or turn on **Retry On Fail** in the node settings. |
| Timeout | Slow response from chatagent-api | n8n waits 5 minutes by default. Set **Options → Timeout** on the node to change it. |

Use each node's **Continue On Fail** setting to keep a workflow running past a single failed item instead of aborting the whole execution.

**Avoiding duplicates:** use **Create or Update** to sync contacts and companies from other tools. It matches on the current phone or email (contacts) or domain or name (companies), so repeating a call is safe only while one of them still matches: if both changed in between, it creates a new record. To update a record you already know, use **Update** with its ID. Contact Create refuses a second contact with the same email or phone (409); Company Create always inserts, so a retried AI Agent tool call can still create duplicate companies.

## Resources

* [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
* [ChatAgent.so](https://www.chatagent.so)
