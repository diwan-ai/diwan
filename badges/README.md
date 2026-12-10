<div dir="rtl">

# شارات ديوان

[English](README.en.md)

هل مشروعك مُدرج في [ديوان](https://diwan-ai.github.io)؟ أضف الشارة إلى ملف README لمشروعك. تربط الشارة بصفحة المُدخَل الخاص بمشروعك، ليسهل على القراء اكتشاف المزيد من أدوات الذكاء الاصطناعي العربية وأدوات منطقة الشرق الأوسط وشمال أفريقيا.

![مُدرج في ديوان](listed.svg)

## أضف الشارة

انسخ هذا السطر إلى ملف README لمشروعك. استبدل `<id>` بمعرّف المُدخَل الخاص بمشروعك (اسم ملفك في `entries/`، وهو أيضًا الجزء الأخير من رابط صفحة المُدخَل).

```markdown
[![Listed on Diwan](https://raw.githubusercontent.com/diwan-ai/diwan/main/badges/listed.svg)](https://diwan-ai.github.io/entry/<id>/)
```

بصيغة HTML:

```html
<a href="https://diwan-ai.github.io/entry/<id>/"><img src="https://raw.githubusercontent.com/diwan-ai/diwan/main/badges/listed.svg" alt="Listed on Diwan" height="20"></a>
```

الشارة متاحة للاستخدام مجانًا بموجب ترخيص CC0. لا تحتاج إلى إذن منا.

## فكرة لاحقة: شارة لدرجة الجاهزية للوكلاء

يمكن للشركات في [مؤشر الجاهزية للوكلاء](https://github.com/diwan-ai/agent-ready-index) عرض درجتها، مثل «جاهز للوكلاء: 75/100».

- ينشئ برنامج نصي ملف SVG صغيرًا لكل شركة بناءً على أحدث فحص (`data/scans/<month>.json`)، مثل `badges/<org-id>.svg`.
- تربط الشارة بصفحة أدلة الشركة، ليتمكن القراء من التحقق من كل نقطة.
- تتحدّث الشارة تلقائيًا بعد كل فحص شهري.

لم نطوّر هذه الميزة بعد. أخبرنا في [النقاشات](https://github.com/diwan-ai/diwan/discussions) إن كنت ترغب فيها.

</div>
