<p align="center">

[![npm @diwan-ai/mcp](https://img.shields.io/npm/v/%40diwan-ai%2Fmcp?label=npm%20%40diwan-ai%2Fmcp)](https://www.npmjs.com/package/@diwan-ai/mcp)
[![MCP Registry](https://img.shields.io/badge/MCP%20Registry-io.github.diwan--ai%2Fdiwan-6f42c1)](https://registry.modelcontextprotocol.io/v0/servers?search=diwan)
[![check](https://github.com/diwan-ai/diwan/actions/workflows/check.yml/badge.svg)](https://github.com/diwan-ai/diwan/actions/workflows/check.yml)
[![code: MIT](https://img.shields.io/badge/code-MIT-blue)](https://github.com/diwan-ai/diwan/blob/main/LICENSE)
[![entries](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fdiwan-ai%2Fdiwan%2Fmain%2Findex.json&query=%24.count&label=entries&color=c9a227)](https://diwan-ai.github.io)

</p>

> **English:** a read-only MCP server to search Diwan, the open record of Arabic and MENA AI. Install: `npx -y @diwan-ai/mcp`. Read the [English README](https://github.com/diwan-ai/diwan/blob/main/mcp/README.en.md).

<div dir="rtl">

# خادم MCP لديوان

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-diwan-ai-diwan-e4cd015f/badge.svg)](https://www.tensorblock.co/mcp/servers/github-diwan-ai-diwan-e4cd015f)

[English](README.en.md)

خادم MCP صغير لدليل [ديوان](https://github.com/diwan-ai/diwan/blob/main/README.md). وبروتوكول MCP (Model Context Protocol) طريقة موحّدة تتيح لوكلاء الذكاء الاصطناعي استخدام الأدوات.
يتيح هذا الخادم لوكيل الذكاء الاصطناعي البحث في ديوان عن موارد الذكاء الاصطناعي العربية وموارد منطقة الشرق الأوسط وشمال أفريقيا (نماذج، ومجموعات بيانات، ومعايير تقييم، وحزم، ومهارات وكلاء، وإضافات، وخوادم MCP، وواجهات برمجة التطبيقات (API)، وقوائم، وأدلة). ويمكنه أيضًا الاطّلاع على آخر المستجدات والفعاليات، وملفات الشركات والدول، ودرجات مؤشر الجاهزية للوكلاء.

الخادم للقراءة فقط، ولا يغيّر شيئًا في الدليل.

## الأدوات

### `search_resources`

تبحث في الدليل. جميع المعاملات اختيارية.

| المُعامِل | النوع | الوظيفة |
|---|---|---|
| `query` | نص | الكلمات المطلوبة، بالعربية أو الإنجليزية. يبحث في الاسم، والوصف المختصر (بالعربية والإنجليزية)، والوسوم، والجهة الناشرة. لا فرق بين الحروف الكبيرة والصغيرة. |
| `type` | واحد من `model` و`dataset` و`benchmark` و`package` و`skill` و`plugin` و`mcp-server` و`api` و`list` و`guide` | هذا النوع فقط. |
| `region` | نص | رمز منطقة واحدة فقط، مثل `SA` و`AE` و`EG` و`MENA` و`GLOBAL`. |
| `official` | true / false | `true`: الموارد التي نشرها أصحابها فقط. `false`: الموارد المجتمعية فقط. |
| `limit` | عدد | عدد النتائج. الافتراضي 10، والحد الأقصى 50. |

يجب أن تطابق كل كلمة في البحث. والمطابقة في الاسم أعلى وزنًا من المطابقة في الوصف.
ويُبسَّط النص العربي قبل البحث: صور الألف (أ إ آ) تُعامَل مثل ا، والتاء المربوطة ة مثل ه، والألف المقصورة ى مثل ي. ويُتجاهَل التشكيل.

تُرجع الأداة `total` وقائمة مختصرة باسم `results`. تتضمن كل نتيجة الحقول `id` و`type` و`name` و`summary` (باللغتين `en` و`ar`) و`url` و`publisher` و`official` و`page`.

مثال: `{ "query": "الفوترة الإلكترونية", "type": "mcp-server" }` يعثر على خوادم MCP للفوترة الإلكترونية لدى ZATCA.

### `get_resource`

تُرجع المُدخَل كاملًا لمعرّف `id` واحد (مثل `jais`). وإن لم يوجد مُدخَل بهذا المعرّف، تُرجع الأداة خطأً واضحًا: "Not found".

مثال: `{ "id": "jais" }`.

### `list_updates`

آخر المستجدات، من الأحدث إلى الأقدم: إصدارات الأدوات والنماذج، ومستجدات الشركات، والفعاليات، والمجتمعات.

| المُعامِل | النوع | الوظيفة |
|---|---|---|
| `kind` | `all` أو `event` أو `release` أو `company-update` أو `community` | هذا النوع فقط. القيمة الافتراضية `all`. |
| `since` | تاريخ بصيغة `YYYY-MM-DD` | العناصر المؤرخة بهذا التاريخ أو بعده فقط. |
| `company` | نص | مستجدات هذه الشركة فقط: معرّفها أو اسمها بالعربية أو الإنجليزية. |
| `limit` | عدد | عدد النتائج. الافتراضي 10، والحد الأقصى 50. |

لكل فعالية حقل `upcoming`، وتكون قيمته صحيحة إذا لم تنتهِ بعد.

مثال: `{ "kind": "release", "since": "2026-12-01" }`.

### `upcoming_events`

الفعاليات التي لم تنتهِ بعد، بدءًا بالأقرب موعدًا.

| المُعامِل | النوع | الوظيفة |
|---|---|---|
| `country` | نص | رمز ISO (`SA`) أو الاسم بالعربية أو الإنجليزية (`السعودية`، `Egypt`). |
| `kind` | نص | نوع الفعالية: `meetup` أو `hackathon` أو `workshop` أو `conference` أو `webinar`. |
| `limit` | عدد | عدد النتائج. الافتراضي 10، والحد الأقصى 50. |

مثال: `{ "country": "الإمارات" }`.

### `get_company`

بيانات شركة أو مؤسسة واحدة: سجلّها، ومُدخَلاتها في الدليل، وآخر 5 مستجدات عنها، ودرجتها في مؤشر الجاهزية للوكلاء.
يعرض تفصيل الدرجة كل بند مع رابط دليله، وقائمة `missing` للبنود التي لم تحصل على الدرجة الكاملة.
المُعامِل: `company`، وهو معرّف أو اسم بالعربية أو الإنجليزية.

مثال: `{ "company": "سلة" }`.

### `get_country`

ملف الذكاء الاصطناعي لإحدى الدول الـ22 الأعضاء في جامعة الدول العربية: الاستراتيجية الوطنية للذكاء الاصطناعي، والجهات المعنية به، والقوانين، والنماذج الوطنية، والبيانات المفتوحة، مع رابط المصدر لكل منها.
يسرد أيضًا الشركات والمُدخَلات والفعاليات والمجتمعات في تلك الدولة.
المُعامِل: `country`، وهو رمز ISO أو اسم بالعربية أو الإنجليزية. لا يمنح ديوان الدول درجات أو ترتيبًا.

مثال: `{ "country": "مصر" }`.

### `agent_ready_scores`

درجات أحدث فحص لـ[مؤشر الجاهزية للوكلاء](https://github.com/diwan-ai/agent-ready-index)، من الأعلى إلى الأدنى. لكل نقطة رابط إلى دليلها المتاح للجميع.

| المُعامِل | النوع | الوظيفة |
|---|---|---|
| `country` | نص | رمز ISO أو الاسم بالعربية أو الإنجليزية. |
| `sector` | نص | القطاع، مثل `payments` و`e-commerce` و`fintech`. |
| `min_score` | عدد | الدرجات المساوية لهذه القيمة أو الأعلى منها فقط (من 0 إلى 100). |
| `limit` | عدد | عدد النتائج. الافتراضي والحد الأقصى 50. |

مثال: `{ "country": "SA", "min_score": 50 }`.

### روابط الموقع

تتضمن كل نتيجة حقل `page` برابطين على [diwan-ai.github.io](https://diwan-ai.github.io): `ar` (الصفحة العربية) و`en` (الصفحة الإنجليزية).
يمكن استخدام الأسماء العربية في كل المواضع: تُوحَّد صيغ الألف والتاء المربوطة والألف المقصورة، وتُتجاهَل «ال» في بداية الاسم.

## التشغيل

### ابدأ سريعًا باستخدام npm (دون استنساخ المستودع)

تقرأ حزمة `@diwan-ai/mcp` على npm الفهرس العام من GitHub. كل ما تحتاج إليه هو Node.js بالإصدار 20 أو أحدث:

```sh
claude mcp add diwan -- npx -y @diwan-ai/mcp
```

```json
{
  "mcpServers": {
    "diwan": { "command": "npx", "args": ["-y", "@diwan-ai/mcp"] }
  }
}
```

### من نسخة محلية من المستودع

تحتاج إلى Node.js بالإصدار 20 أو أحدث. شغّل الخادم من نسخة محلية من المستودع:

```sh
git clone https://github.com/diwan-ai/diwan.git
cd diwan/mcp
npm install
```

### Claude Code

```sh
claude mcp add diwan -- node /path/to/diwan/mcp/src/index.js
```

### عملاء MCP الآخرون (JSON)

```json
{
  "mcpServers": {
    "diwan": {
      "command": "node",
      "args": ["/path/to/diwan/mcp/src/index.js"]
    }
  }
}
```

استبدل `/path/to/diwan` بمسار نسختك المحلية.

## مصدر البيانات

يقرأ الخادم فهرس ديوان (`index.json`) مرة واحدة عند بدء التشغيل، ويبحث عنه بهذا الترتيب:

1. متغيّر البيئة `DIWAN_INDEX_URL`: رابط يبدأ بـ `https://` أو مسار ملف.
2. الملف `../index.json` المجاور لهذا المجلد، عند التشغيل من نسخة محلية.
3. الملف العام: `https://raw.githubusercontent.com/diwan-ai/diwan/main/index.json`.

تأتي درجات مؤشر الجاهزية للوكلاء من مستودع [agent-ready-index](https://github.com/diwan-ai/agent-ready-index). لا يقرؤها الخادم إلا عندما تحتاج إليها أداة، ثم يحتفظ بها في الذاكرة:

1. متغير البيئة `ARI_SCAN_URL`: رابط يبدأ بـ`https://` أو مسار ملف فحص واحد.
2. أحدث ملف في `data/scans/`، ويُحدَّد باستخدام واجهة برمجة التطبيقات (API) لدى GitHub.
3. إذا تعذّر استخدام واجهة برمجة التطبيقات (API) لدى GitHub، يُستخدم الملف الخام لهذا الشهر (أو لأحد الأشهر الـ11 السابقة).

للحصول على المُدخَلات الجديدة في نسختك المحلية، شغّل `git pull` ثم `npm run build` في مجلد `diwan`، ثم أعد تشغيل الخادم.

## الاختبارات

```sh
npm test
```

تستخدم الاختبارات ملف `../index.json` الفعلي وملفات صغيرة في `test/fixtures/`. ولا تتصل بالشبكة.

## الترخيص

الشيفرة: MIT. البيانات: CC0. راجع [ملف README للمستودع](https://github.com/diwan-ai/diwan/blob/main/README.md).

</div>
