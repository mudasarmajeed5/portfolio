---
title: GCR Pro
repository: https://github.com/mudasarmajeed5/gcr-pro
liveUrl: https://gcr-pro.vercel.app
category: Education
description: A Google Classroom platform used by universities and students, load-tested with 10,000 concurrent users.
technologies: Google APIs · Redis · Gemini · Groq · Autocannon
---
## Connecting university coursework

I integrated Google Classroom, Drive, Gmail and other Google APIs in a modular backend that serves multiple institutions.

## Handling assignment work

The platform uses Redis, queues and background jobs to process assignments with Gemini, Groq and other models. Independent requests run in parallel, and cached results reduce repeated calls.

## Result

Universities and students use GCR Pro today. I tested the platform under a simulated load of 10,000 concurrent users with Autocannon.
