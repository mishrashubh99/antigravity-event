# Google Cloud BigQuery Release Notes Dataset

## Context
This dataset contains structured historical release notes for **Google Cloud BigQuery** (extracted directly from the official Google Cloud RSS feed). It categorizes and processes the entries to split compound daily releases into discrete update events.

This is the official dataset for the **BigQuery Release Hub Application** (a Flask-based visualization and sharing dashboard).

## Content
The dataset is provided in both **CSV** and **JSON** formats. It contains the following columns:

- `id`: A unique MD5 hash generated for each specific release event.
- `date`: The publication date of the release (e.g. `June 15, 2026`).
- `type`: The category of the update. Standardized into:
  - `Feature`: New features, tools, or preview/GA capabilities.
  - `Issue`: Bug fixes, temporary issues, or limits resolved.
  - `Deprecated`: Functions, versions, or legacy features slated for deprecation.
  - `Changed`: Modifications to existing functionality or configuration adjustments.
  - `General`: Other general product announcements.
- `description`: Clean, plain-text description of the update (ideal for NLP tasks).
- `html_content`: The raw, styled HTML block as published in the official feed (includes code snippets and inline links).
- `documentation_link`: The exact URL pointing to the release section on the official Google Cloud documentation website.

---

## Inspiration & Potential Use Cases

1. **Natural Language Processing (NLP)**:
   - **Topic Modeling**: Group updates into sub-components of BigQuery (e.g., query optimization, pricing, security, ML, SQL syntax).
   - **Classification**: Train classifiers to automatically categorize update text into *Feature*, *Issue*, or *Deprecation*.
   - **NER (Named Entity Recognition)**: Extract key technical terms, function names (e.g., `OBJ.GET_ACCESS_URL`), and integrated technologies (e.g., *Gemini*, *Apache Iceberg*, *Looker*).

2. **Product Development Analytics**:
   - Trace the velocity of new features over time.
   - Analyze how frequently issues are resolved relative to new feature introductions.
   - Measure the timeline between feature previews and general availability.
