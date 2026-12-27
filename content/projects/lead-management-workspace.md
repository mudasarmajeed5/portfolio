---
title: LeadPulse (Nescon)
liveUrl: https://nescon.vercel.app
category: AI sales & operations
description: A WhatsApp sales copilot that ranks leads, suggests the next step and drafts replies for staff to review.
technologies: Gemini · OpenRouter · WhatsApp
---
## Keeping track of sales conversations

I built LeadPulse for a mid-sized company handling a high volume of leads and WhatsApp messages. The platform connects the sales team's CRM, messaging, payments and scheduling in one place.

## How the copilot works

The copilot scores buying interest from 0 to 100 and groups leads as hot, warm or cold. Staff see a conversation summary, the signals behind the score and a suggested next step. They can choose from three draft replies before sending a response.

I used Gemini by default and made OpenRouter configurable. LeadPulse removes names, phone numbers, email addresses and links before sending messages to the model. It also validates responses, caches results and limits requests.

## Result

Each lead has an owner and an acknowledgment deadline. When a deadline passes or the owner is away, escalation, reassignment and recovery queues give the team a way to pick up the conversation.
