---
title: Construction AI
liveUrl: https://app.fulltakeoff.com
category: Construction automation
period: Aug 2026 – Oct 2026
description: A construction platform that turns measurements from building plans into priced quantities and progress-based billing.
technologies: TypeScript · Gemini · PostgreSQL · Express · Drizzle ORM · Next.js
---
## From plan sheets to estimates

Construction agencies use the same quantities when preparing a bid, ordering materials and billing for completed work. I built the links between those stages in a platform that also handles bid intake, compliance and claims.

## Measuring and pricing the work

I combined Gemini's visual detections with geometry-based wall measurements. The pipeline checks the cost code assigned to each measured item so the estimate can pair a quantity with the right price.

## Result

I linked each measurement and cost code to the quantity of work completed. The platform uses weighted milestones to calculate progress and variance, then carries those figures into the schedule of values and the contractor's payment application.
