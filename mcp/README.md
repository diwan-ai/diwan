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

[English](README.en.md)

خادم MCP صغير لدليل [ديوان](https://github.com/diwan-ai/diwan/blob/main/README.md). وبروتوكول MCP (Model Context Protocol) طريقة موحّدة تتيح لوكلاء الذكاء الاصطناعي استخدام الأدوات.
يتيح هذا الخادم للوكيل البحث في ديوان عن موارد الذكاء الاصطناعي بالعربية وفي منطقة الشرق الأوسط وشمال أفريقيا: النماذج، ومجموعات البيانات، ومعايير التقييم، والحزم، والمهارات، والإضافات، وخوادم MCP، وواجهات API، والقوائم.

الخادم للقراءة فقط، ولا يغيّر شيئًا في الدليل.

## الأدوات

### `search_resources`

تبحث في الدليل. جميع المدخلات اختيارية.

| المُدخل | النوع | الوظيفة |
|---|---|---|
| `query` | نص | الكلمات المطلوبة، بالعربية أو الإنجليزية. يبحث في الاسم، والوصف المختصر (بالعربية والإنجليزية)، والوسوم، والجهة الناشرة. لا فرق بين الحروف الكبيرة والصغيرة. |
| `type` | واحد من `model` و`dataset` و`benchmark` و`package` و`skill` و`plugin` و`mcp-server` و`api` و`list` | هذا النوع فقط. |
| `region` | نص | رمز منطقة واحدة فقط، مثل `SA` و`AE` و`EG` و`MENA` و`GLOBAL`. |
| `official` | true / false | `true`: الموارد التي نشرها أصحابها فقط. `false`: الموارد المجتمعية فقط. |
| `limit` | رقم | عدد النتائج. الافتراضي 10، والحد الأقصى 50. |

يجب أن تطابق كل كلمة في البحث. والمطابقة في الاسم أعلى وزنًا من المطابقة في الوصف.
ويُبسَّط النص العربي قبل البحث: صور الألف (أ إ آ) تُعامَل مثل ا، والتاء المربوطة ة مثل ه، والألف المقصورة ى مثل ي. ويُتجاهَل التشكيل.

تُرجع الأداة `total` وقائمة مختصرة باسم `results`. وفي كل نتيجة: `id` و`type` و`name` و`summary` (`en` و`ar`) و`url` و`publisher` و`official`.

### `get_resource`

تُرجع المُدخَل كاملًا لمعرّف `id` واحد (مثل `jais`). وإن لم يوجد مُدخَل بهذا المعرّف، تُرجع الأداة خطأً واضحًا: "Not found".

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

للحصول على المُدخَلات الجديدة في نسختك المحلية، شغّل `git pull` ثم `npm run build` في مجلد `diwan`، ثم أعد تشغيل الخادم.

## الاختبارات

```sh
npm test
```

تستخدم الاختبارات الملف الحقيقي `../index.json`.

## الترخيص

الشيفرة: MIT. البيانات: CC0. راجع [ملف README للمستودع](https://github.com/diwan-ai/diwan/blob/main/README.md).

</div>
