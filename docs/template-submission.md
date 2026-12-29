# Submitting ChatAgent templates to n8n

How to get a workflow that uses `n8n-nodes-chatagent` accepted into the [n8n template library](https://n8n.io/workflows/). It summarizes n8n's rules and adds what is specific to this package.

n8n's pages are the authority and can change. This summary was written on 2026-12-27 from:

- [Template submission guidelines](https://n8n.notion.site/Template-submission-guidelines-9959894476734da3b402c90b124b1f77)
- [Add sticky notes to templates](https://n8n.notion.site/Add-sticky-notes-to-templates-2aa5b6e0c94f8058b0aefddd02655887)
- [n8n Creator hub](https://n8n.notion.site/n8n-Creator-hub-7bd2cbe0fce0449198ecb23ff4a2f76f)
- [Workflow template ideas](https://n8n.notion.site/Workflow-template-ideas-8275afb06eb84019856e429f89d6ca04)

## Submission process

1. Search the template library for existing workflows that solve the same problem.
2. Build the workflow, name the nodes, and add sticky notes.
3. Test it end to end, then export it as JSON and clean the file.
4. Import that exact file into a fresh workflow, follow your own setup steps, and check the results.
5. Take an image of the workflow (required because it uses a community node).
6. Submit the JSON from the [Creator Dashboard](https://creators.n8n.io/login). You need a [creator account](https://creators.n8n.io/register). The portal writes the title and description for you.

n8n replies by email, either with a publication notice or with changes to make.

| Creator status | Submission limit | Paid templates |
| --- | --- | --- |
| New | One at a time; wait for approval before the next | No |
| Verified (after three approved templates) | Batches of up to four | Yes, but you handle payment and delivery |

## What n8n accepts

| Area | Requirement |
| --- | --- |
| Usefulness | Solves a specific problem for a specific audience, and fills a gap or clearly improves on an existing template. |
| Substance | Includes the validation, matching, routing, or error handling the use case needs. A trigger plus one action, a default chatbot, or a lone API call is not enough. |
| Simplicity | No extra nodes for show. A small workflow can qualify if it handles its problem well. |
| Originality | Your own work. Plagiarism gets the account banned. If you build on someone's approach, say what you added and respect their license. |
| AI assistance | Allowed, provided you have reviewed, tested, and understood every part. Batches of near-identical workflows are rejected as low effort. |
| Readability | Nodes are named for their purpose, the path is easy to follow, and values to change sit in one Edit Fields (Set) node where practical. |
| Documentation | Credentials, permissions, dependencies, and limitations are all listed in the template itself. Links and videos are extras. |
| Privacy | No secrets, personal data, private IDs, or pinned execution data. Example input must be synthetic. |

### This rules out two of our README examples as they stand

- **Sync new contacts to a Google Sheet** is one trigger and one action.
- **Reply to a conversation from an AI Agent** is close to a default chatbot.

Both need more logic before they can be submitted.

## Sticky notes

| Note | When | Rules |
| --- | --- | --- |
| Overview (yellow) | Always, exactly one | Top-left of the canvas, 100 to 300 words, with `### How it works`, `### Setup`, and optionally `### Customization`. |
| Section (white) | Four or more nodes | Covers a group of nodes. Short `##` heading plus up to two short lines, under 50 words. Explains why, not just the node names. |
| Warning (red) | Optional, rarely | Placed over the one node it concerns, for a critical step or risk. |

### Starter overview note

Replace every `<...>` and delete anything that doesn't apply. The result must be 100 to 300 words.

```markdown
### How it works
This workflow helps <audience> <outcome>. It starts when <trigger>, then
<main stages>. The result is <final output and where to find it>.
<How duplicates are handled, or when they can occur.>
<What happens to incomplete or failed records.>

### Setup
1. Install the verified community node package `n8n-nodes-chatagent` from the
   nodes panel, on n8n Cloud or self-hosted n8n (tested with version <x.y.z> on
   n8n <version>):
   https://docs.n8n.io/integrations/community-nodes/installation/
2. In ChatAgent, open Settings → Organization → API keys and create a key with
   these scopes: <scopes>. Add it to n8n as a ChatAgent API credential.
3. Connect your <other service> credential.
4. In the <configuration node> node, set <values>.
5. In <node names>, choose your own pipeline, stage, tag, or user.
6. Run a test with <sample input>, then check <destination>.

### Customization
<One or two useful changes someone could make.>
```

## Rules specific to this package

### Community node requirements

- Name the package, state the version you tested, and link the installation guide. The latest npm release is 2.0.0 as of 2026-12-29.
- Say that the package is a **verified community node**, so the template runs on n8n Cloud as well as self-hosted n8n. Version 2.0.0 went live in the verified registry on 2026-12-29. n8n rolls out later npm releases about every two weeks, so don't require a version newer than the one that is live.
- Include the workflow image, and keep the setup steps in text as well.

### Data that leaks into the exported JSON

- **Dropdowns:** Pipeline, Stage, Tag, and User fields save IDs from your organization. Clear them and list them in Setup.
- **Record pickers:** Contact, Company, Conversation, and Deal pickers can save the record's ID and its display name, which may be a real customer. Clear them or map them from an earlier node.
- **Pinned data:** pinned ChatAgent output contains real names, emails, phone numbers, or messages. Unpin it.
- **Credentials:** the API key isn't exported, but the credential's name and ID are. Remove both.

### Behavior to document or handle

| If the template uses | Tell the user, or handle in the workflow |
| --- | --- |
| ChatAgent Trigger | It polls on a schedule and only covers contacts. The first poll after activation returns nothing. Use Fetch Test Event to test. |
| Contact writes | Phones must be in E.164 format, such as `+6281234567890`. Otherwise the API returns 400. |
| Contact syncing | Use Create or Update, which matches on phone, then email. If both have changed, it creates a new contact. Plain Create returns 409 for an existing email or phone. |
| Deal / Create | It returns 409 if the contact already has an open deal, unless Close Existing Deal is set. |
| Deal / Get Many | It returns `daysInStage` but never `nextTask`. Only Contact / Get Deals returns a deal's next task. |
| Deal / Move | It triggers pipeline automation. Deal / Update doesn't. |
| Custom fields | The API saves only keys the organization has defined for that record type and drops the rest without an error. List the fields to create in Setup. |
| Company operations | They need a ChatAgent plan with company management, or the API returns 403. |
| Company / Create or Update | It matches on domain, then name, and a name match overwrites that company's domain. Use Create after checking the domain when names may repeat. |
| Company address operations | Avoid them. They return 401 with an API key. |
| Conversation / Send Message | It reaches a real customer. Put a red warning note on it. |
| WhatsApp template messages | They can't be sent from the node. |
| Large batches | Set Batching under the node's Options to avoid 429 errors. |

## Template candidates

These are untested ideas. Check the library and build each one before relying on it.

| Idea | Outline | Why it could qualify |
| --- | --- | --- |
| Lead intake to deal | Form or webhook → check fields and phone format → Contact / Create or Update → Contact / Get Deals → Deal / Create if none is open → alert sales. Incomplete leads go to a review sheet. | Validation, matching, routing, and duplicate handling |
| Stale deal follow-up | Schedule → Contact / Get Many with the 30-day stale deal filter → Contact / Get Deals → Deal / Create Task → one Slack summary. Skip deals that already have an open task. | Close to n8n's own "Review inactive CRM deals" idea |
| Inbox triage with AI | Schedule → Conversation / Get Many → Get Messages → AI classification with a fixed output format → Assign and Add Note. Unclear results go to a person. | Checks AI output and never messages customers |

Start with **lead intake to deal**. It is closest to the example n8n uses in its own guidelines, and it can be tested without messaging a customer.

## Check the exported file

This prints lines that look like API keys, emails, phone numbers, or IDs, along with any saved credentials and pinned data:

```bash
jq '.meta, .pinData, (.nodes[] | {name, webhookId, credentials, parameters})' template.json \
  | grep -nEi 'cak_|bearer |[a-z0-9._%+-]+@[a-z0-9-]+\.[a-z]|\+[0-9]{8,}|[0-9a-f]{8}-[0-9a-f]{4}-|instanceId|cachedResult|"credentials": \{|"pinData"'
jq '.pinData // {} | keys' template.json   # should print []
```

Some matches are harmless, such as the IDs n8n gives to Edit Fields rows. The search can miss things, so read the file as well.

## Final checklist

**Value**

- [ ] It solves a specific problem, and the library has no equivalent.
- [ ] It is original, and every AI-generated part has been reviewed.

**Workflow**

- [ ] Nodes have descriptive names and are laid out in reading order.
- [ ] Values to change are grouped, explained, and use clear placeholders.
- [ ] There is one yellow overview note of 100 to 300 words, plus white section notes if there are four or more nodes.
- [ ] The notes state requirements, setup, behavior, and limitations.

**Community node**

- [ ] The package name, tested version, and installation link are included.
- [ ] The setup says the node is verified, and the required version is no newer than the live one.
- [ ] Required API key scopes and plan features are listed.
- [ ] A workflow image is ready.

**Privacy**

- [ ] The export has no secrets, credential names or IDs, organization IDs, customer data, or pinned data.

**Testing, using the exact file you will submit**

- [ ] It was imported into a fresh workflow and set up using only its own instructions.
- [ ] Results were checked in ChatAgent and the other services, not just in n8n's execution status.
- [ ] Every branch was run, including empty input, multiple records, and a failed API call.
- [ ] It was run twice to check for duplicates.
- [ ] For AI steps, varied inputs were tried and bad output is handled.
- [ ] Notes, image, and links match the tested version.
