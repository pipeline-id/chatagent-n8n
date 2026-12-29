# Templates

Importable n8n workflows in `templates/`, written for the n8n template library. Most show the [[nodes#ChatAgent node]] solving a whole problem. They are not part of the npm package.

n8n is a distribution channel for ChatAgent, so the templates are also source material for integration and use case pages on chatagent.so. `docs/template-use-cases.md` collects that material: audience, problem, steps, nodes and test status of every template.

n8n's creator guidelines shape every file: one yellow overview note of 100 to 300 words, white section notes under 50 words, user settings in one Configuration node, and no credentials or pinned data. The package is a verified node (see [[releases#n8n verification]]), so the overview notes of templates that use it say it installs on n8n Cloud as well as self-hosted n8n.

References to a loop's current item use `.first(1)` rather than `.item`, because a Code node that merges items breaks n8n's item pairing.

## Lead form to CRM deal

`lead-form-to-crm-deal.json` turns form submissions into one open deal per contact, since chatagent-api refuses a second open deal with 409.

It converts phones to E.164, upserts the contact, then compares the contact's deals with the won and lost stages of every pipeline. An open deal gets a note; otherwise a deal is created. It checks first instead of catching the 409, so other API errors still stop the run.

## WhatsApp reply window alerts

`whatsapp-reply-window-alerts.json` posts to Slack when a conversation's `sessionOpenUntil` is near and the customer wrote last.

n8n's Remove Duplicates node keys on conversation ID plus `sessionOpenUntil`, so each window alerts once and a new customer message can alert again. Customer text is escaped so it cannot ping a Slack channel.

## Stalled deal next-step tasks

`stalled-deal-next-step-tasks.json` has Claude suggest one task per stalled deal from the contact's latest conversation.

A deal qualifies when its stage is open, `daysInStage` reaches the limit and it has no next task, so a saved task keeps it out of later runs. Deal Get Many never returns `nextTask`, so Contact Get Deals is called for each stalled deal before the per-run cap is applied; a deal missing from that lookup is skipped. The model only drafts a task for a person to review and never messages the customer, because the transcript is untrusted input.

## Daily pipeline snapshot to Google Sheets

`daily-pipeline-snapshot-google-sheets.json` reads one pipeline and the open WhatsApp conversations each morning, then sends that data two ways: rows in a Google Sheet for trends and a Gmail priority email for today.

It only reads from ChatAgent, and uses built-in nodes (Edit Fields, Filter, Summarize, Merge, Sort, Limit) instead of Code nodes.

- Stage totals are merged onto the stage list, so a stage with no deals still gets a row of zeros and charts have no gaps.
- Rows are written with Append or Update. The pipeline tab matches on a `Key` column of date and stage, the inbox tab on `Date`, so a second run on one day overwrites.
- A deal counts as stalled when `daysInStage` reaches the configured limit; won and lost stages always report zero.
- There is no next-step column: Deal Get Many does not return `nextTask`.
- The inbox row counts open WhatsApp conversations and how many are unread, unassigned or have `sessionOpenUntil` in the future.
- The email lists unread conversations with an open reply window, soonest to close first, then stalled open deals by value, each capped by `maxListItems`, then the stage table.
- A Merge node waits for both lists and the saved inbox row, so the email is sent last and only after the sheet was written. Contact names and deal titles are HTML-escaped.

## Won deal handover pages in Notion

`won-deal-notion-handover.json` creates a Notion database page for each recently won deal, with a handover OpenAI writes from the contact's latest WhatsApp conversation.

It runs hourly and handles deals whose `enteredStageAt` in a won stage falls inside the configured lookback, one at a time.

- A `Deal ID` text property in the Notion database is looked up first, so a deal never gets a second page.
- The transcript is built with Filter, Sort, Edit Fields and Summarize: internal notes and messages without text are dropped, and each message is cut to 1,000 characters.
- A contact without a WhatsApp conversation still gets a page, with placeholder text and no model call.
- The model must return `summary`, `agreed`, `openQuestions` and `nextSteps`. A reply in another shape stops the run before a page is created.
- After the page exists, its link is added to the deal as a note. Nothing is sent to the customer.

## New contact company enrichment

`new-contact-company-enrichment.json` links each new contact with a work email to a company, creating the company with a profile Claude writes from its home page.

The ChatAgent Trigger starts it. Contacts that already have a company, and email domains on the Configuration node's list of free mail providers, are skipped.

- The domain becomes a URL the workflow requests, so only public host names pass: no IP addresses, single-label names or reserved endings such as `.local`.
- Company Get Many's search matches names and partial domains, so a Code node compares the domain exactly. Contacts are handled one at a time, so two new colleagues share one company.
- New companies use Create, not Create or Update, whose name fallback could attach the domain to an unrelated company with the same name.
- The profile goes into the company custom fields `industry` and `summary`. chatagent-api drops custom field keys the organization has not defined, without an error, so Setup tells the user to add both fields first.
- A failed or near-empty page still gets a company, named after the domain.

## Telegram sales lead logger

`telegram-sales-lead-logger.json` lets a sales team add, update and query leads in Google Sheets by messaging a Telegram bot. It uses only n8n's own nodes, so it also runs on n8n Cloud.

The agent can read the sheet but not write to it. It returns changes in a fixed format, and the Merge changes Code node decides what is saved. Google Sheets' Append or Update writes a blank for every empty mapped column, so an agent writing directly could erase cells; auto-mapped items holding only the changed columns avoid that.

- Leads match on Lead ID, phone or email. Ambiguous matches save nothing.
- Existing names, companies, phones and emails are replaced only when the agent reports that the user agreed.
- A failed sheet read passes on the previous node's item, so rows without a Lead ID column count as unreadable, not as an empty sheet.
- Only listed Telegram user IDs in private chats are served; others are told their ID, which is also how setup finds it.

It is the base for a ChatAgent version, where contact search and Create or Update would replace the sheet.

## Live test and submission status

State on 2026-12-29 of each template: whether it has run on n8n Cloud against a real ChatAgent workspace, and where it stands in the n8n template library.

Live runs used the verified node 2.0.0, with nodes that write or call AI pinned where noted.

| Template | Live run | Library status |
| --- | --- | --- |
| Daily pipeline snapshot to Google Sheets | End to end: both sheet tabs written, a rerun updated rows in place, the priority email sent through Gmail | Submitted, under human review (creator portal template 26888) |
| Stalled deal next-step tasks | ChatAgent reads and the next-task lookup ran; the AI step and task saves were pinned | Not submitted |
| Won deal handover pages in Notion | ChatAgent chain from won stages to transcript ran on one won deal; Notion, OpenAI and the deal note were pinned | Not submitted |
| New contact company enrichment | Main path ran, including company custom fields | Not submitted |
| Lead form to CRM deal | Not run | Not submitted |
| WhatsApp reply window alerts | Not run | Not submitted |
| Telegram sales lead logger | No record of a run | Not submitted |

### Submission flow

A template goes through an AI check, then a description form, then human review, and a new creator can have only one template pending at a time.

On the [creator dashboard](https://creators.n8n.io/dashboard), "Share new template" takes the JSON and runs the AI check. The "Finalize your submission" page then asks for a quick overview of 10 to 50 words, how-it-works and setup steps of 50 or more words each, and optional requirements and customization notes. The JSON can be replaced on that page; the title cannot be edited there, so the name in the first upload is the name reviewers see.

Human review takes three to five business days. Three approved templates make the account a verified creator.

### What the live runs taught

Live runs found behavior that the offline tests in [[templates#Template tests]] cannot see, and each finding changed a template.

- Deal Get Many returns `daysInStage` but never `nextTask`; only Contact Get Deals does. The stalled deal template therefore looks up each contact's deals, and the snapshot has no "without next step" column.
- A Merge that enriches stages with totals puts unmatched stages last, so the snapshot sorts by `sortOrder` afterwards.
- An imported workflow gets its ChatAgent credential assigned automatically, but Google Sheets and Gmail credentials must be chosen by hand.
- The Notion nodes refuse to start without a selected data source, so that template needs a database with the handover properties before any run.
- Custom field keys that are not defined in ChatAgent are dropped without an error, so the enrichment template needs its fields created first.

## Template tests

[[test/templates.test.ts]] checks each template against the creator guidelines and, where used, the real ChatAgent node description, and runs the Code nodes on sample data.

It does not run n8n or call the API. Core n8n, Slack, Telegram, Google Sheets and Anthropic node settings, and API values such as `direction: 'inbound'`, still need a live run before submission.
