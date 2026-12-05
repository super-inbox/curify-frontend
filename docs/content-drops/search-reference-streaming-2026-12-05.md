# Progressive reviewed references

The search page previously waited for all external candidates before displaying any. It now requests NDJSON events, and the server emits each eligible source candidate after both review stages and preview preparation. Same-domain fallback candidates may wait for final selection. Existing JSON callers retain the old final-list response.

The client appends references without final-result reshuffling, keeps them opt-in, preserves selected cards when templates arrive late, and caps the combined row at five. A truncated/error stream surfaces a failure while retaining already received cards. Query changes cancel the reader and ignore stale results. In-flight subscribers share work and replay prior accepted candidates; disconnecting one does not disrupt the others. Warm cache responses replay immediately.

[Evidence and screenshots](https://github.com/super-inbox/visual-search-adhoc/blob/509b88a/search-audits/daily_reports/2026-12-05/reference-streaming/README.md). 294 distinct focused tests, TypeScript and six real-provider browser flows passed, including actual Customize prefill and selection/credit totals. Within the same request, food packaging first reference appeared at 17.72 s versus completion at 21.14 s (3.42 s earlier); lifestyle gained 1.66 s. The other four queries had one reference available at completion and no material gain. Development cold compilation affects absolute times.

No quality gate, model or source deadline was relaxed. No deployment or paid generation. Deployment verification must check CDN/proxy streaming behavior; local streaming alone cannot establish production flushing.
