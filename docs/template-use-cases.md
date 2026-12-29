# Template use cases

Source material for articles and use case pages about the workflow templates in [`templates/`](../templates). For each template: who it is for, the problem, what the workflow does, the nodes it uses, and how far it has been tested.

All ChatAgent steps use the verified community node `n8n-nodes-chatagent` (2.0.0), which installs from the nodes panel on n8n Cloud and self-hosted n8n.

## At a glance

| Template | Problem it solves | Works with | Tested live |
| --- | --- | --- | --- |
| [Morning priorities and pipeline log](#1-morning-sales-priorities-and-pipeline-log) | Nobody knows what to do first, and the CRM board keeps no history | Gmail, Google Sheets | Yes, end to end |
| [Won deal handover](#2-won-deal-handover-pages-in-notion) | Delivery teams start without the sales context | Notion, OpenAI | Partly |
| [New contact company enrichment](#3-new-contact-company-enrichment) | New leads arrive with no company context | Claude, any website | Yes, main path |
| [Lead form to CRM deal](#4-lead-form-to-crm-deal) | Form leads create duplicate contacts and deals | n8n Form | Not yet |
| [WhatsApp reply window alerts](#5-whatsapp-reply-window-alerts) | The 24-hour WhatsApp reply window closes unnoticed | Slack | Not yet |
| [Stalled deal next-step tasks](#6-stalled-deal-next-step-tasks) | Quiet deals have no next step | Claude | Partly |
| [Telegram sales lead logger](#7-telegram-sales-lead-logger) | Field sales don't update the lead sheet | Telegram, Google Sheets, Claude | No record of a live run |

"Tested live" means run on n8n Cloud against a real ChatAgent workspace. Every template also passes the structural and logic tests in `test/templates.test.ts`.

## 1. Morning sales priorities and pipeline log

File: [`daily-pipeline-snapshot-google-sheets.json`](../templates/daily-pipeline-snapshot-google-sheets.json)

**For:** sales managers and reps whose team sells over WhatsApp.

**Problem:** two gaps with one cause. In the morning nobody knows which chats and deals to handle first. And a pipeline board only shows the current state, so nobody can answer "did the Proposal stage grow this month?" without exporting data by hand.

**Objective:** read the CRM once each morning and use that one set of data twice: an email that says what to do today, and a sheet that keeps the history.

**What it does:**

- Every morning it reads one pipeline and the open WhatsApp conversations.
- **Email (Gmail):** unread conversations whose 24-hour reply window is still open, soonest to close first; the stalled deals worth the most; and a table of deals, value and stalled deals per stage. Every line links to the conversation or deal.
- **Log (Google Sheets):** one row per stage and one row for the inbox (open, unread, unassigned, reply window open).
- A stage with no deals still gets a row of zeros, so charts have no gaps.
- A second run on the same day overwrites that day's rows instead of adding more.
- The email is sent last, after the sheet is written, so both always show the same run.
- It only reads from ChatAgent.

**Nodes:**

| Node | Used for |
| --- | --- |
| Schedule Trigger | Runs daily at 08:00 |
| Edit Fields (Set) | Configuration, flags per deal and conversation, row layout, email lines and body |
| ChatAgent: Pipeline / Get Stages | Stage names, order, won and lost flags |
| ChatAgent: Deal / Get Many | All deals of the pipeline |
| ChatAgent: Conversation / Get Many | Open WhatsApp conversations |
| Summarize | Totals per stage and for the inbox, joins the email lists |
| Merge | Adds totals to the full stage list; waits for both lists and the saved rows |
| Filter, Sort, Limit | Picks the conversations and deals for the email |
| Google Sheets: Append or Update Row | Saves rows, matched on a key column |
| Gmail: Send a Message | Sends the priority email |

**Test result:** run end to end on n8n Cloud against a real workspace: sheet rows written, rerun updated in place, email sent through Gmail. Details under Proof below.

**Status:** submitted to the n8n template library on 2026-12-29 (creator portal template 26888), under human review. It is the first template of the set that has been proven end to end.

### The story, for an article

A sales team that sells over WhatsApp starts every day with the same two questions. "Who do I answer first?" and "Are we doing better than last month?" The CRM holds the answer to both, but nobody has time to dig for it at 8 in the morning, and the board forgets yesterday as soon as a deal moves.

The first question has a deadline built in. WhatsApp lets a business reply freely for only 24 hours after the customer's last message. After that, the team needs a paid, pre-approved template message. An unread chat with six hours left is worth more attention than one with twenty-three.

The second question needs history that a board does not keep. A sheet with one row per stage per day is enough to chart it.

Both answers come from the same two API reads, so the workflow reads once and writes twice.

### How the data flows

```text
Schedule (08:00)
  -> ChatAgent: stages + deals of one pipeline
  -> ChatAgent: open WhatsApp conversations
       |
       |-- Log:   totals per stage  -> Google Sheets "Pipeline" tab
       |          inbox counts      -> Google Sheets "WhatsApp inbox" tab
       |
       '-- Email: unread chats with an open reply window, soonest to close first
                  stalled open deals, highest value first
                  -> wait for the sheet to be saved -> Gmail
```

### What the email looks like

Example with made-up data:

```text
Subject: Sales priorities for Tuesday, 29 December

1. Reply first
   Unread WhatsApp conversations that can still get a free reply.
   - Budi Santoso: 6 unread, reply window closes Wed 05:45
   - Acme Logistics: 3 unread, reply window closes Wed 14:27

2. Move these stalled deals
   - Acme annual plan: Proposal, 86 days in stage, 30,000,000 IDR
   - Website redesign: Qualified, 50 days in stage, 20,000,000 IDR

Pipeline today
   Stage       Deals   Value        Stalled
   New         45      25,000,000   45
   Proposal    5       51,000,000   5
   Won         5       219,700,000  0

WhatsApp inbox: 505 open, 283 unread, 425 unassigned.
```

Each name and deal title links to the conversation or deal in ChatAgent.

### Design decisions worth explaining

- **Read once, write twice.** The email and the sheet are built from the same items of the same run, so their numbers can never disagree.
- **Email last.** A Merge node waits for both lists and for the saved inbox row. If the sheet write fails, no email goes out claiming a log that does not exist.
- **Sorted by deadline, not by age.** Conversations are ordered by when the reply window closes, because that is when replying starts to cost money.
- **Sorted by value for deals.** A list capped at ten has to choose, and the largest stalled deals are the costliest to lose.
- **Safe to rerun.** Append or Update on a date key means a manual rerun fixes today's rows instead of doubling them.
- **Read-only on the CRM.** The workflow cannot change a deal or message a customer, so it is safe to try on a live workspace.
- **No Code nodes and no AI.** Only Edit Fields, Filter, Sort, Limit, Summarize and Merge, so a non-developer can follow and change it, and a run costs nothing beyond the API calls.
- **Escaped output.** Contact names and deal titles are HTML-escaped before they go into the email.

### Proof

Run on n8n Cloud on 2026-12-29 against a real ChatAgent workspace with one pipeline of nine stages:

- nine stage rows and one inbox row written to the sheet; a second run on the same day updated them in place;
- one email delivered through Gmail with five conversations to reply to, ten stalled deals and the stage table;
- the whole run took about seven seconds.

**Article angles:** one CRM read, two outputs (act today, learn over time); a morning priority list built from the WhatsApp 24-hour window; a no-code pipeline trend report; idempotent daily logging with Append or Update.

## 2. Won deal handover pages in Notion

File: [`won-deal-notion-handover.json`](../templates/won-deal-notion-handover.json)

**For:** teams where one person closes the deal over WhatsApp and someone else delivers it.

**Problem:** what the customer was promised lives in a chat thread. The delivery team either rereads weeks of messages or asks the customer the same questions again.

**Objective:** give every won deal a handover page in Notion without anyone writing it.

**What it does:**

- Every hour it finds deals that recently moved to a won stage.
- It skips deals that already have a page, by looking up the deal ID in the Notion database.
- It reads the contact's latest WhatsApp conversation and builds a transcript, leaving out internal notes.
- OpenAI writes four parts: summary, what was agreed, open questions, next steps.
- It creates the Notion page with contact, phone, value, won date and a link to the deal, then adds the page link to the deal as a note.
- A deal without a WhatsApp conversation still gets a page, with placeholder text and no AI call.
- Nothing is sent to the customer.

**Nodes:**

| Node | Used for |
| --- | --- |
| Schedule Trigger | Runs hourly |
| Edit Fields (Set) | Configuration, transcript lines, placeholder handover |
| ChatAgent: Pipeline / Get Stages | Finds the won stages |
| ChatAgent: Deal / Get Many | Deals in each won stage |
| Filter | Won stages, recently won deals, customer-visible text |
| Loop Over Items | One deal at a time |
| Notion: Database Page / Get Many | Checks for an existing page |
| If | Page exists, conversation exists |
| ChatAgent: Contact / Get | Contact name and phone |
| ChatAgent: Conversation / Get Many | The contact's WhatsApp conversations |
| Sort, Limit | Picks the latest conversation, orders messages |
| ChatAgent: Conversation / Get Messages | Recent messages |
| Summarize | Joins the transcript |
| Basic LLM Chain, OpenAI Chat Model, Structured Output Parser | Writes the handover in a fixed format |
| Notion: Database Page / Create | Creates the handover page |
| ChatAgent: Deal / Add Note | Links the page on the deal |

**Test result:** the ChatAgent part, from won stages to the finished transcript, ran live on one real won deal. The Notion steps, the OpenAI call and the deal note have not run yet; they wait for a Notion database with the required properties.

**Article angles:** sales-to-delivery handover as an automation; using a CRM as the source of truth and Notion as the workspace; keeping AI output in a fixed format and never letting it message a customer.

## 3. New contact company enrichment

File: [`new-contact-company-enrichment.json`](../templates/new-contact-company-enrichment.json)

**For:** B2B sales teams.

**Problem:** a new lead is a name and an email address. The salesperson has to look up the company before the first reply, and colleagues from the same company end up as unrelated contacts.

**Objective:** link every new contact with a work email to a company record that already says what the company does.

**What it does:**

- Starts when a contact is added in ChatAgent.
- Skips contacts that already have a company and free mail domains such as Gmail.
- If a company with that email domain exists, it links the contact to it.
- Otherwise it reads the company's home page, Claude writes a short profile (name, industry, summary), and a new company is saved with the profile in its custom fields.
- A website that cannot be read still gets a company, named after the domain.

**Nodes:**

| Node | Used for |
| --- | --- |
| ChatAgent Trigger: Contact Added | Starts the workflow |
| Edit Fields (Set) | Configuration |
| Code | Picks work email domains, exact domain match, page text extraction |
| Loop Over Items | One contact at a time |
| ChatAgent: Company / Get Many | Looks for the company |
| If | Company exists, website readable |
| HTTP Request | Fetches the home page |
| Basic LLM Chain, Anthropic Chat Model, Structured Output Parser | Writes the profile |
| ChatAgent: Company / Create | Creates the company |
| ChatAgent: Contact / Update | Links the contact |

**Test result:** run live. A test contact with a work email was linked to a new company with industry and summary filled in. The "company already exists" and "website unreadable" paths have not been run live.

**Lessons worth an article:** the API silently drops custom field keys that the workspace has not defined, so Setup tells the user to create Industry and Summary first; Create or Update matches on company name and could attach a domain to the wrong company, so the workflow checks the domain and uses Create.

## 4. Lead form to CRM deal

File: [`lead-form-to-crm-deal.json`](../templates/lead-form-to-crm-deal.json)

**For:** sales teams that take enquiries from a website form and sell over chat.

**Problem:** every form submission creates a new contact and a new deal, so one person who asks twice shows up as two leads, and phone numbers arrive in formats WhatsApp cannot use.

**Objective:** one clean contact and one open deal per person.

**What it does:**

- An n8n form collects the lead.
- It checks the email and converts the phone to international format.
- It creates or updates the contact.
- If the contact already has an open deal in any pipeline, the enquiry is saved as a note on that deal. Otherwise a new deal is created.
- A lead with no usable email or phone is asked to submit again and nothing is saved.

**Nodes:**

| Node | Used for |
| --- | --- |
| n8n Form Trigger, Form (completion pages) | Collects the lead, shows the result |
| Edit Fields (Set) | Configuration |
| Code | Cleans the lead, finds an open deal |
| If | Lead usable, open deal exists |
| ChatAgent: Contact / Create or Update | Matches or creates the contact |
| ChatAgent: Pipeline / Get Many, Get Stages | Finds won and lost stages |
| ChatAgent: Contact / Get Deals | The contact's deals |
| ChatAgent: Deal / Create, Deal / Add Note | New deal, or a note on the open one |

**Test result:** not run live yet.

## 5. WhatsApp reply window alerts

File: [`whatsapp-reply-window-alerts.json`](../templates/whatsapp-reply-window-alerts.json)

**For:** support and sales teams on the WhatsApp Business API.

**Problem:** WhatsApp only allows free-form replies for 24 hours after the customer's last message. After that the team needs a paid, pre-approved template message, and unanswered customers go cold.

**Objective:** tell the team in Slack while there is still time to reply.

**What it does:**

- Every 15 minutes it lists open WhatsApp conversations and keeps those whose window closes soon.
- It reads the latest messages and alerts only if the customer wrote last.
- The Slack message shows the time left, a preview and a link to the conversation.
- Each window alerts once; a new customer message opens a new window.

**Nodes:**

| Node | Used for |
| --- | --- |
| Schedule Trigger | Runs every 15 minutes |
| Edit Fields (Set) | Configuration |
| ChatAgent: Conversation / Get Many | Open WhatsApp conversations |
| ChatAgent: Conversation / Get Messages | Latest messages |
| Code | Picks closing windows, builds the alert |
| Remove Duplicates | One alert per window across runs |
| Slack: Send Message | Posts the alert |

**Test result:** not run live yet.

## 6. Stalled deal next-step tasks

File: [`stalled-deal-next-step-tasks.json`](../templates/stalled-deal-next-step-tasks.json)

**For:** sales managers.

**Problem:** deals sit in a stage for weeks with no planned action, and nobody remembers where the conversation stopped.

**Objective:** give every stalled deal one concrete next step, based on what was actually said.

**What it does:**

- Each weekday morning it finds open deals that have stayed in one stage too long and have no next task.
- It reads the contact's latest conversation, and Claude suggests one next step.
- The suggestion is saved as a task on the deal, due the next day. A deal without a conversation gets a plain check-in task.
- Nothing is sent to the customer.

**Nodes:**

| Node | Used for |
| --- | --- |
| Schedule Trigger | Weekdays at 08:00 |
| Edit Fields (Set) | Configuration |
| ChatAgent: Pipeline / Get Stages, Deal / Get Many | Finds stalled deals |
| ChatAgent: Contact / Get Deals | Finds which of them already have a next task |
| Code | Picks stalled deals, drops those with a task, latest conversation, transcript |
| Loop Over Items, If | One deal at a time, conversation exists |
| ChatAgent: Conversation / Get Many, Get Messages | Chat history |
| Basic LLM Chain, Anthropic Chat Model, Structured Output Parser | Suggests the task |
| ChatAgent: Deal / Create Task | Saves the task |

**Test result:** not run live yet.

**Lesson worth an article:** Deal / Get Many does not return a deal's next task, so the first version would have added a new task to every stalled deal on every run. The workflow now reads each contact's deals with Contact / Get Deals, which does return it, and skips deals that already have a task.

## 7. Telegram sales lead logger

File: [`telegram-sales-lead-logger.json`](../templates/telegram-sales-lead-logger.json)

**For:** field sales teams that keep leads in a spreadsheet.

**Problem:** nobody opens the sheet on a phone after a meeting, so it is always out of date.

**Objective:** update and query the lead sheet by sending a chat message.

**What it does:**

- A salesperson messages a Telegram bot in plain language.
- An AI agent looks the lead up in Google Sheets and proposes what to add or change.
- The workflow, not the agent, checks phones, emails, statuses and duplicates, saves only the changed cells, and replies with what it saved.
- It also answers questions such as who needs a follow-up this week.

**Nodes:**

| Node | Used for |
| --- | --- |
| Telegram Trigger, Telegram: Send Message | Chat in and out |
| Edit Fields (Set) | Configuration |
| AI Agent, Anthropic Chat Model, Simple Memory, Structured Output Parser | Understands the message |
| Google Sheets Tool | Read-only lookup for the agent |
| Google Sheets: Get Rows, Append or Update Row | Reads and saves leads |
| Code, If, Split Out | Access check, validation, merging changes |

**Test result:** no live run on record. It does not use the ChatAgent node; it is the base for a ChatAgent version where contacts replace the sheet.

## Themes that run through the set

- **WhatsApp is where the selling happens.** Five of the seven templates read WhatsApp conversations or their reply window from ChatAgent and turn them into something a team can act on.
- **The CRM stays the source of truth.** Sheets, Notion and Slack receive copies or alerts; contacts, companies and deals are written only in ChatAgent.
- **AI drafts, people decide.** Models write a profile, a handover or a task. None of the workflows sends a message to a customer.
- **Safe to run twice.** Each workflow checks before it writes: a key column in Sheets, a Deal ID in Notion, an exact domain match, an open-deal check.
- **Limits of the API key shape the designs.** The node cannot send WhatsApp template messages, so no workflow messages a customer outside the 24-hour window. The trigger only covers contacts, so deal and conversation workflows run on a schedule.
