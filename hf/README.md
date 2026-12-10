---
license: cc0-1.0
language:
- ar
- en
pretty_name: Diwan — the open record of Arabic and MENA AI
tags:
- arabic
- arabic-nlp
- mena
- llm
- mcp
- ai-agents
- directory
size_categories:
- n<1K
configs:
- config_name: default
  data_files: entries.jsonl
---

<div dir="rtl">

# ديوان: السجلّ المفتوح للذكاء الاصطناعي العربي

ديوان مشروع مجتمعي مفتوح المصدر: السجلّ المفتوح للذكاء الاصطناعي بالعربية وفي منطقة الشرق الأوسط وشمال أفريقيا (نماذج، ومجموعات بيانات، ومعايير تقييم، وحزم، ومهارات وكلاء، وإضافات، وخوادم MCP)، إلى جانب مؤشر الجاهزية للوكلاء. البيانات متاحة بترخيص CC0.

- المصدر: [github.com/diwan-ai/diwan](https://github.com/diwan-ai/diwan)
- الموقع: [diwan-ai.github.io](https://diwan-ai.github.io)

</div>

# Diwan: the open record of Arabic and MENA AI

Diwan (ديوان) is an open-source community project: the open record of Arabic and MENA AI (models, datasets, benchmarks, packages, agent skills, plugins and MCP servers), plus the Agent-Ready Index, a monthly public score of how ready MENA companies and governments are for AI agents. Data is CC0, code is MIT.

This dataset is a copy of the directory. One row = one resource. Each row has `id`, `type`, `name`, `summary` (`ar` and `en`), `url`, `publisher`, `official` (true only with proof from the owner's own domain or org, in `official_evidence`), `regions`, `tags`, `audience`, `industries`, `tasks`, `works_with`, `company`, `summary_plain` (`ar` and `en`, a plain sentence for non-developers), `license`, `added`, `last_checked`. The ids in `audience`, `industries`, `tasks` and `works_with` come from [taxonomy.json](https://github.com/diwan-ai/diwan/blob/main/taxonomy.json). `company` is the id of a company record in the [companies folder](https://github.com/diwan-ai/diwan/tree/main/companies).

- Source of truth and how to add a resource: [github.com/diwan-ai/diwan](https://github.com/diwan-ai/diwan)
- Website: [diwan-ai.github.io](https://diwan-ai.github.io)
- MCP server for agents: `npx -y @diwan-ai/mcp` (read-only: `search_resources`, `get_resource`)

```python
from datasets import load_dataset
ds = load_dataset("diwan-ai/diwan", split="train")
```
