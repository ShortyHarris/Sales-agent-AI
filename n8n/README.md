# n8n workflows

- **KB Ingest** (`POST /webhook/kb-ingest`): called by the `kb_enqueue_document` database trigger with `{document_id}` and header `x-kb-secret`. Replies 202, runs the worker, and marks the item failed with a plain-language reason on error.
- **KB Ingest Worker**: sub-workflow that reads a file, page, website, text or Q&A item, cleans and splits it, saves what the agent learned, labels topics and logs spend.

Setup needed once: create the Vault secret `kb_ingest_secret`, create an n8n Header Auth credential (`x-kb-secret`) with the same value, and set it on the KB Ingest webhook. `n8n/sdk/` holds the source definitions used to generate the worker nodes (not importable as-is).
