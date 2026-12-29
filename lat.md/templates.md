# Templates

Importable n8n workflows in `templates/`, written for the n8n template library. Most show the [[nodes#ChatAgent node]] solving a whole problem. They are not part of the npm package.

n8n is a distribution channel for ChatAgent, so the templates are also source material for integration and use case pages on chatagent.so.

n8n's creator guidelines shape every file: one yellow overview note of 100 to 300 words, white section notes under 50 words, user settings in one Configuration node, and no credentials or pinned data. The package is approved but not yet live as a verified node (see [[releases#n8n verification]]), so the overview notes of templates that use it say a self-hosted n8n is required; update them once it is live.

References to a loop's current item use `.first(1)` rather than `.item`, because a Code node that merges items breaks n8n's item pairing.

## Lead form to CRM deal

`lead-form-to-crm-deal.json` turns form submissions into one open deal per contact, since chatagent-api refuses a second open deal with 409.

After the deal is saved, Claude rates the lead against the ideal customer in Configuration, and the suggested next step becomes a task and a Slack alert. Scoring, the task and Slack continue on error, so none of them can lose a lead or show the visitor an error. A rating outside hot, warm or cold counts as not scored. Form text is escaped before it reaches Slack.

It converts phones to E.164, upserts the contact, then compares the contact's deals with the won and lost stages of every pipeline. An open deal gets a note; otherwise a deal is created. It checks first instead of catching the 409, so other API errors still stop the run.

## WhatsApp reply window alerts

`whatsapp-reply-window-alerts.json` posts to Slack when a conversation's `sessionOpenUntil` is near and the customer wrote last.

n8n's Remove Duplicates node keys on conversation ID plus `sessionOpenUntil`, so each window alerts once and a new customer message can alert again. Customer text is escaped so it cannot ping a Slack channel.

## Stalled deal next-step tasks

`stalled-deal-next-step-tasks.json` has Claude suggest one task per stalled deal from the contact's latest conversation.

A deal qualifies when its stage is open, `daysInStage` reaches the limit and `nextTask` is empty, so a saved task keeps it out of later runs. The model only drafts a task for a person to review and never messages the customer, because the transcript is untrusted input.

## Telegram sales lead logger

`telegram-sales-lead-logger.json` lets a sales team add, update and query leads in Google Sheets by messaging a Telegram bot. It uses only n8n's own nodes, so it also runs on n8n Cloud.

The agent can read the sheet but not write to it. It returns changes in a fixed format, and the Merge changes Code node decides what is saved. Google Sheets' Append or Update writes a blank for every empty mapped column, so an agent writing directly could erase cells; auto-mapped items holding only the changed columns avoid that.

- Leads match on Lead ID, phone or email. Ambiguous matches save nothing.
- Existing names, companies, phones and emails are replaced only when the agent reports that the user agreed.
- A failed sheet read passes on the previous node's item, so rows without a Lead ID column count as unreadable, not as an empty sheet.
- Only listed Telegram user IDs in private chats are served; others are told their ID, which is also how setup finds it.

It is the base for a ChatAgent version, where contact search and Create or Update would replace the sheet.

## Template tests

[[test/templates.test.ts]] checks each template against the creator guidelines and, where used, the real ChatAgent node description, and runs the Code nodes on sample data.

It does not run n8n or call the API. Core n8n, Slack, Telegram, Google Sheets and Anthropic node settings, and API values such as `direction: 'inbound'`, still need a live run before submission.
