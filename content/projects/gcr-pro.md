---
title: GCR Pro
repository: https://github.com/mudasarmajeed5/gcr-pro
liveUrl: https://gcr-pro.vercel.app
category: Education
description: A Next.js application that connects Google Classroom with 20 other Google APIs through a modular backend.
technologies: Next.js · TypeScript · Google APIs
---
## Connecting 21 Google APIs

I integrated Google Classroom and 20 other Google APIs in a Next.js and TypeScript application. The challenge was keeping the application responsive when a view needed data from several services.

## My contribution

I organized the integrations into backend modules. When requests were independent, I ran them in parallel so one service could start responding while another was still working. I also cached results so repeated requests could reuse data.

## Result

Parallel requests reduced the time spent waiting for multiple services in sequence. Caching avoided repeat calls when the backend already had the data it needed.
