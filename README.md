<p align="center"><img src="assets/banner.jpg" alt="Diwan: a majlis at dusk with an open book turning into a network of light (AI-generated image)" width="100%"></p>

<p align="center">

[![check](https://github.com/diwan-ai/diwan/actions/workflows/check.yml/badge.svg)](https://github.com/diwan-ai/diwan/actions/workflows/check.yml)
[![code: MIT](https://img.shields.io/badge/code-MIT-blue)](https://github.com/diwan-ai/diwan/blob/main/LICENSE)
[![data: CC0-1.0](https://img.shields.io/badge/data-CC0--1.0-1f6f4a)](https://github.com/diwan-ai/diwan/blob/main/LICENSE-DATA)
[![entries](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fdiwan-ai%2Fdiwan%2Fmain%2Findex.json&query=%24.count&label=entries&color=c9a227)](https://diwan-ai.github.io)
[![npm @diwan-ai/mcp](https://img.shields.io/npm/v/%40diwan-ai%2Fmcp?label=npm%20%40diwan-ai%2Fmcp)](https://www.npmjs.com/package/@diwan-ai/mcp)
[![MCP Registry](https://img.shields.io/badge/MCP%20Registry-io.github.diwan--ai%2Fdiwan-6f42c1)](https://registry.modelcontextprotocol.io/v0/servers?search=diwan)
[![Hugging Face dataset](https://img.shields.io/badge/Hugging%20Face-diwan--ai%2Fdiwan-ffcc4d)](https://huggingface.co/datasets/diwan-ai/diwan)
[![website](https://img.shields.io/website?url=https%3A%2F%2Fdiwan-ai.github.io&label=website)](https://diwan-ai.github.io)

</p>

<div dir="rtl">

# ديوان

[English](README.en.md)

السجلّ المفتوح للذكاء الاصطناعي بالعربية وفي منطقة الشرق الأوسط وشمال أفريقيا: نماذج، ومجموعات بيانات، ومعايير تقييم، وحزم، ومهارات وكلاء، وإضافات، وخوادم MCP.

## لماذا ديوان؟

تتوزّع موارد الذكاء الاصطناعي العربية على قوائم صغيرة كثيرة، ومعظمها لا يتجاوز نطاق البحث. ويحتاج المطوّرون الذين يبنون منتجات ووكلاء ذكاء اصطناعي للمنطقة إلى مكان واحد يجمع هذه الموارد، ويواكب جديدها، ويعرضها بالعربية والإنجليزية، ويوضّح الجهة التي تقف وراء كل مورد.

## ما الذي يميّز ديوان؟

- **سجلّ واحد لكل الموارد.** من النماذج إلى خوادم MCP، بالعربية والإنجليزية.
- **رسمي أو مجتمعي.** لا يُصنَّف أي مُدخَل بأنه رسمي إلا إذا نشره صاحبه، مع رابط يثبت ذلك.
- **يمكن للوكلاء قراءته.** كل مُدخَل عبارة عن ملف YAML. وتُنتج عملية البناء ملفَي `index.json` و`llms.txt` ليتمكّن وكلاء الذكاء الاصطناعي من قراءة السجلّ كاملًا.
- **فحوص آلية مستمرة.** يُفحص كل طلب دمج (Pull Request) للتأكّد من مطابقته لمخطط البيانات، وتُفحص جميع الروابط آليًا كل أسبوع.

## تصفّح

- [الدليل بالعربية](CATALOG.md)
- [الدليل بالإنجليزية](CATALOG.en.md)
- [index.json](index.json) للأدوات والوكلاء
- [llms.txt](llms.txt) لوكلاء الذكاء الاصطناعي

## أضف موردًا

1. انسخ أي ملف من `entries/<type>/` واملأ بياناته. يجب أن يطابق اسم الملف قيمة `id`.
2. اكتب الملخّص بالعربية والإنجليزية.
3. شغّل `npm install` ثم `npm run build`، ثم افتح طلب دمج (Pull Request).

اقرأ [إرشادات المساهمة](CONTRIBUTING.md) للاطّلاع على القواعد كاملة.

## الترخيص

البيانات في `entries/` متاحة بموجب CC0 (ضمن الملك العام). والشيفرة البرمجية مرخّصة بموجب MIT.

</div>
