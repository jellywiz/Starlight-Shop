import type { AdminDictionary } from './en'

/** Arabic admin texts; keys and placeholders match ./en.ts. */
export const ar: AdminDictionary = {
  // ----- Navigation groups and shared words
  'group.catalog': 'الكتالوج',
  'group.administration': 'الإدارة',
  'common.title': 'العنوان',
  'common.name': 'الاسم',
  'common.sortOrder': 'ترتيب العرض',
  'common.active': 'مفعّل',
  'common.hidden': 'مخفي',
  'common.lowerFirst': 'الأرقام الأصغر تظهر أولًا.',
  'common.listSeparator': '، ',

  // ----- Language names: inputs of translated fields, and messages naming a language
  'input.ckb': 'الكردية (کوردی)',
  'input.ar': 'العربية',
  'input.en': 'الإنجليزية (English)',
  'language.ckb': 'الكردية السورانية',
  'language.ar': 'العربية',
  'language.en': 'الإنجليزية',
  'languageShort.ckb': 'الكردية',
  'languageShort.ar': 'العربية',
  'languageShort.en': 'الإنجليزية',

  // ----- Products
  'products.singular': 'منتج',
  'products.plural': 'المنتجات',
  'products.help':
    'زر حفظ المسودة يُبقي المنتج خاصًا. زر نشر يضعه على الموقع، ويتطلب ذلك الاسم والوصف باللغات الثلاث، وصورة واحدة على الأقل، وسعرًا.',
  'products.section.basic': 'المعلومات الأساسية',
  'products.section.photos': 'الصور',
  'products.section.price': 'السعر والتوفر',
  'products.name.help': 'اسم المنتج بكل لغة (من 1 إلى 160 حرفًا).',
  'products.category.label': 'الفئة',
  'products.category.help': 'فئة واحدة مفعّلة فقط.',
  'products.description.label': 'الوصف',
  'products.description.help': 'نص عادي يصف القطعة اليدوية الفعلية، بكل لغة (من 1 إلى 5000 حرف).',
  'products.section.details': 'تفاصيل إضافية (اختياري)',
  'products.details.help':
    'المادة واللون والطول أو المقاس والصنع حسب الطلب. تظهر كقائمة قصيرة في صفحة المنتج؛ اترك فارغًا ما لا ينطبق. لغة واحدة تكفي للبدء.',
  'products.material.label': 'المادة',
  'products.colour.label': 'اللون',
  'products.size.label': 'الطول أو المقاس',
  'products.size.help': 'مثال: سلسلة 45 سم، خاتم قابل للتعديل، قرط طوله 2 سم.',
  'products.madeToOrder.label': 'يُصنع حسب الطلب',
  'products.madeToOrder.help': 'ضع علامة إذا كنتِ تصنعين هذه القطعة بعد أن يطلبها أحد.',
  'translate.lang.ckb': 'الكردية',
  'translate.lang.ar': 'العربية',
  'translate.lang.en': 'الإنجليزية',
  'translate.from': 'ترجم من {language}',
  'translate.replaceFrom': 'أعد ترجمة البقية من {language}',
  'translate.fills': 'يملأ: {languages}',
  'translate.replaces': 'يستبدل: {languages}',
  'translate.working': 'جارٍ الترجمة…',
  'translate.done': 'تمت التعبئة بالترجمة الآلية: {languages}. يُرجى قراءتها قبل النشر.',
  'translate.undo': 'تراجع',
  'translate.error.notConfigured':
    'الترجمة غير مفعّلة بعد. تحتاج إلى مفتاح مجاني في استضافة الموقع (راجع «زر الترجمة» في ملاحظات التشغيل).',
  'translate.error.quota':
    'نفد رصيد الترجمة المجاني لهذا اليوم. يُرجى كتابة الترجمة يدويًا أو المحاولة غدًا.',
  'translate.error.failed': 'لم تنجح الترجمة هذه المرة. يُرجى المحاولة مرة أخرى.',
  'suggest.button': 'اقترح الاسم والوصف من الصور',
  'suggest.replace': 'اقترح صياغة جديدة من الصور',
  'suggest.fillsHelp': 'يملأ خانات الاسم والوصف الفارغة بكل اللغات.',
  'suggest.replaceHelp': 'يستبدل الاسم والوصف بكل اللغات (يمكنك التراجع).',
  'suggest.needPhoto': 'أضيفي صورة، ويمكن كتابة الاسم والوصف لكِ منها.',
  'suggest.working': 'جارٍ النظر في الصور…',
  'suggest.done': 'كُتب من الصور. يُرجى قراءته وتصحيحه قبل النشر.',
  'suggest.error.notConfigured':
    'الاقتراحات غير مفعّلة بعد. تحتاج إلى مفتاح مجاني في استضافة الموقع (راجع «زر الترجمة» في ملاحظات التشغيل).',
  'suggest.error.quota': 'نفد الرصيد المجاني لهذا اليوم. يُرجى الكتابة يدويًا أو المحاولة غدًا.',
  'suggest.error.noPhoto': 'تعذّر فتح الصور. انتظري حتى يكتمل رفعها ثم حاولي مرة أخرى.',
  'suggest.error.failed': 'لم ينجح ذلك هذه المرة. يُرجى المحاولة مرة أخرى.',
  'ai.by': 'كتبه {provider}.',
  'ai.fellBack': 'لم يستجب {tried}، لذلك استُخدم {used}.',
  'ai.error.noCredit':
    'نفد رصيد Claude (اشحنه من لوحة Anthropic)، ولم يستجب الآخر. يُرجى المحاولة لاحقًا أو الكتابة يدويًا.',
  'adjust.open': 'تعديل الصورة',
  'adjust.again': 'تعديل مرة أخرى',
  'adjust.edited': 'تم التعديل.',
  'adjust.loading': 'جارٍ فتح الصورة…',
  'adjust.failed': 'تعذّر فتح هذه الصورة للتعديل. سترفع كما هي.',
  'adjust.preview': 'الصورة مع تعديلاتك',
  'adjust.compare': 'اضغطي مطولًا للمقارنة',
  'adjust.showingOriginal': 'الأصلية',
  'adjust.quick': 'تعديلات سريعة',
  'adjust.auto': 'تحسين تلقائي',
  'adjust.brighter': 'أفتح',
  'adjust.darker': 'أغمق',
  'adjust.warmer': 'أدفأ (ذهبي)',
  'adjust.cooler': 'أبرد (فضي)',
  'adjust.moreColour': 'ألوان أكثر',
  'adjust.turn': 'تدوير',
  'adjust.shape': 'الشكل',
  'adjust.crop.original': 'الصورة كاملة',
  'adjust.crop.square': 'مربع',
  'adjust.crop.portrait': 'طولي 4:5',
  'adjust.brightness': 'السطوع',
  'adjust.contrast': 'التباين',
  'adjust.saturation': 'الألوان',
  'adjust.warmth': 'الدفء',
  'adjust.straighten': 'تقويم الميلان',
  'adjust.use': 'استخدمي هذه الصورة',
  'adjust.saving': 'جارٍ التحضير…',
  'adjust.reset': 'البدء من جديد',
  'adjust.cancel': 'إلغاء',
  'products.section.share': 'المشاركة والنسخ',
  'translateAll.lead': 'بعض اللغات فارغة في: {fields}. املئيها كلها مرة واحدة:',
  'translateAll.nothingLeft': 'كل اللغات مكتوبة.',
  'translateAll.button': 'ترجمة المنتج كله',
  'translateAll.working': 'جارٍ ترجمة {done} من {total}…',
  'translateAll.done': 'تمت التعبئة بالترجمة الآلية: {fields}. يُرجى قراءتها قبل النشر.',
  'translateAll.field.name': 'الاسم',
  'translateAll.field.description': 'الوصف',
  'translateAll.field.material': 'المادة',
  'translateAll.field.colour': 'اللون',
  'translateAll.field.size': 'المقاس',
  'caption.needsName': 'اكتبي الاسم أولًا: نص منشور إنستغرام يُكتب منه.',
  'caption.languages': 'لغات المنشور',
  'caption.textLabel': 'نص منشور إنستغرام',
  'caption.noLink': 'يُضاف رابط القطعة بعد نشرها.',
  'caption.copy': 'نسخ نص المنشور',
  'caption.copied': 'تم النسخ. الصقيه في إنستغرام.',
  'caption.copyFailed': 'تعذّر النسخ تلقائيًا. النص محدد: انسخيه من المربع.',
  'caption.write': 'اكتب نسخة أكثر حيوية',
  'caption.working': 'جارٍ الكتابة…',
  'caption.plain': 'العودة إلى النص البسيط',
  'caption.written': 'كُتبت صياغة أكثر حيوية، والسعر والرابط مضافان كما هما. اقرئيها قبل النشر.',
  'caption.error.notConfigured':
    'كتابة المنشورات غير مفعّلة بعد. تحتاج إلى مفتاح مجاني في استضافة الموقع (راجع «زر الترجمة» في ملاحظات التشغيل).',
  'caption.error.quota':
    'نفد الرصيد المجاني لهذا اليوم. النص البسيط أعلاه ما زال صالحًا، أو حاولي غدًا.',
  'caption.error.failed': 'لم ينجح ذلك هذه المرة. يُرجى المحاولة مرة أخرى.',
  'similar.help':
    'تضيفين قطعة مطابقة أو بلون آخر؟ ابدئي من هذه: الفئة والسعر والنص والتفاصيل نفسها. ثم غيّري الاسم وأضيفي صورها.',
  'similar.button': 'إنشاء قطعة مشابهة',
  'similar.working': 'جارٍ إنشاء نسخة…',
  'similar.saveFirst': 'احفظي تغييراتك أولًا: تُنشأ النسخة من القطعة المحفوظة.',
  'similar.failed': 'تعذّر إنشاء النسخة. يُرجى المحاولة مرة أخرى.',
  'featured.used': 'مستخدم {used} من {places} أماكن مميزة في الصفحة الرئيسية.',
  'featured.free': 'مستخدم {used} من {places} أماكن مميزة في الصفحة الرئيسية.',
  'featured.tooMany':
    '{used} قطع مميزة، لكن الصفحة الرئيسية تعرض أحدث {places} فقط. ألغي تمييز إحداها لتختاري ما يظهر.',
  'featured.full':
    'كل الأماكن المميزة ({places}) مستخدمة: تمييز هذه القطعة يخفي أقدم قطعة مميزة من الصفحة الرئيسية.',
  'featured.homeWarning': '{count} قطع مميزة، لكن الصفحة الرئيسية تعرض أحدث {places} فقط.',
  'featured.seeThem': 'عرض القطع المميزة',
  'mostAsked.title': 'الأكثر سؤالًا عنها',
  'mostAsked.help':
    'القطع التي ضُغط فيها زر «استفسر عبر إنستغرام» أكثر خلال آخر {days} يومًا. يُحسب كل زائر مرة واحدة يوميًا لكل قطعة.',
  'mostAsked.count_one': 'استفسار واحد',
  'mostAsked.count_other': '{count} استفسارات',
  'mostAsked.unavailable': 'معروضة كغير متوفرة',
  'products.photos.label': 'الصور',
  'products.photos.help':
    'الصورة الأولى هي صورة الغلاف. الصور مشتركة بين اللغات الثلاث، لذا تُرفع كل صورة مرة واحدة.',
  'products.price.label': 'السعر (IQD)',
  'products.price.help':
    'سعر واحد مشترك لكل اللغات بالدينار العراقي دون كسور، مثل 25000. يُحفظ كما أُدخل تمامًا.',
  'products.price.invalid':
    'أدخل مبلغًا موجبًا بالدينار العراقي دون كسور (الحد الأقصى 999,999,999).',
  'products.oldPrice.label': 'السعر قبل التخفيض (IQD)',
  'products.oldPrice.help':
    'اختياري. لعرض القطعة ضمن التخفيضات، أدخل هنا السعر قبل التخفيض، والسعر الجديد الأقل في خانة السعر. يظهر السعر القديم مشطوبًا.',
  'products.oldPrice.none': 'ليست ضمن التخفيضات',
  'products.oldPrice.onSale': 'ضمن التخفيضات: {old} مشطوب، ويدفع الزبون {price}',
  'products.oldPrice.needsPrice': 'أدخل السعر الجديد في خانة السعر أيضًا.',
  'products.oldPrice.end': 'إنهاء التخفيض (العودة إلى السعر القديم)',
  'products.available.label': 'متوفر',
  'products.available.help':
    'متوفر أو غير متوفر هي علامة تظهر للزوار. المنتجات غير المتوفرة تبقى ظاهرة؛ استخدم إلغاء النشر لإخفاء المنتج.',
  'products.featured.label': 'مميز',
  'products.featured.help':
    'يظهر في الصفحة الرئيسية: في العرض المتحرك أعلى الصفحة (يتطلب صورة) وفي صف القطع المميزة. حتى ثماني قطع، الأحدث أولًا.',
  'products.badge.available': 'متوفر',
  'products.badge.unavailable': 'غير متوفر',
  'products.badge.featured': 'مميز',
  'products.badge.notFeatured': '—',
  'products.untitled': 'منتج بلا اسم',
  // Server checks (src/hooks/products.ts)
  'products.error.name': 'الاسم مفقود أو طويل جدًا باللغة {language}.',
  'products.error.description': 'الوصف مفقود أو طويل جدًا باللغة {language}.',
  'products.error.slug': 'تعذّر إنشاء عنوان الصفحة. احفظ المنتج مرة أخرى.',
  'products.error.category': 'اختر فئة واحدة مفعّلة فقط.',
  'products.error.categoryGone': 'الفئة المختارة لم تعد موجودة.',
  'products.error.categoryInactive': 'الفئة المختارة غير مفعّلة. فعّلها أو اختر فئة أخرى.',
  'products.error.photos': 'أضف من {min} إلى {max} صور. الصورة الأولى هي صورة الغلاف.',
  'products.error.photoGone': 'الصورة رقم {number} لم تعد موجودة.',
  'products.error.price': 'أدخل سعرًا موجبًا بالدينار العراقي دون كسور (من 1 إلى 999,999,999).',
  'products.error.priceDraft':
    'أدخل مبلغًا موجبًا بالدينار العراقي دون كسور (من 1 إلى 999,999,999).',
  'products.error.oldPrice':
    'يجب أن يكون السعر القديم أعلى من السعر الحالي. لإنهاء التخفيض، امسحه.',
  'products.error.availability': 'اختر صراحةً متوفر أو غير متوفر.',

  // ----- Publishing checklist (src/components/admin/PublishChecklist.tsx)
  'checklist.aria': 'قائمة التحقق قبل النشر',
  'checklist.complete': 'مكتمل — النشر سيحدّث الموقع',
  'checklist.ready': 'جاهز للنشر',
  'checklist.todo_one': 'بقي {count} أمر يجب إكماله قبل النشر',
  'checklist.todo_other': 'بقيت {count} أمور يجب إكمالها قبل النشر',
  'checklist.hint': 'يمكنك استخدام حفظ المسودة في أي وقت؛ أما نشر فيتطلب كل البنود أعلاه.',
  'checklist.name': 'الاسم باللغات الثلاث',
  'checklist.description': 'الوصف باللغات الثلاث',
  'checklist.category': 'فئة',
  'checklist.photos': '{min}–{max} صور',
  'checklist.price': 'سعر بالدينار دون كسور',
  'checklist.availability': 'متوفر أو غير متوفر',
  'checklist.missingIn': 'مفقود في {languages}',
  'checklist.chooseOne': 'اختر واحدة',
  'checklist.addPhoto': 'أضف صورة واحدة على الأقل',
  'checklist.removePhotos': 'احذف {count}',
  'checklist.enterPrice': 'أدخل عددًا صحيحًا من 1 إلى 999,999,999',
  'checklist.tickAvailable': 'حدّد خيار متوفر أو ألغِ تحديده',

  // ----- Categories
  'categories.singular': 'فئة',
  'categories.plural': 'الفئات',
  'categories.help':
    'قائمة بسيطة من الفئات، مثل القلائد والأساور والخواتم. تحتاج الفئة إلى أسمائها الثلاثة قبل تفعيلها. ألغِ تفعيل الفئة بدل حذفها إذا كانت منتجات ما زالت تستخدمها.',
  'categories.name.help':
    'اسم الفئة بكل لغة (من 1 إلى 80 حرفًا). الأسماء الثلاثة مطلوبة قبل تفعيل الفئة.',
  'categories.active.help':
    'الفئات غير المفعّلة مخفية عن الموقع ولا يمكن اختيارها للمنتجات. التفعيل يتطلب الأسماء الثلاثة.',
  'categories.error.activate':
    'لا يمكن تفعيل هذه الفئة: الاسم مفقود في {languages}. أكمل الاسم الناقص أعلاه، أو ألغِ تحديد مفعّل لحفظها غير مفعّلة.',
  'categories.error.inUse_one':
    'هذه الفئة مستخدمة في {count} منتج بما في ذلك المسودات (مثل {examples}). انقل هذا المنتج إلى فئة أخرى أولًا، أو ألغِ تفعيل الفئة بدل حذفها.',
  'categories.error.inUse_other':
    'هذه الفئة مستخدمة في {count} منتجات بما في ذلك المسودات (مثل {examples}). انقل هذه المنتجات إلى فئة أخرى أولًا، أو ألغِ تفعيل الفئة بدل حذفها.',
  'categories.error.published_one':
    'لا يمكن إلغاء تفعيل هذه الفئة ما دام {count} منتج منشور يستخدمها (مثل {examples}). استخدم إلغاء النشر أو انقل المنتج إلى فئة أخرى أولًا.',
  'categories.error.published_other':
    'لا يمكن إلغاء تفعيل هذه الفئة ما دامت {count} منتجات منشورة تستخدمها (مثل {examples}). استخدم إلغاء النشر أو انقل هذه المنتجات إلى فئة أخرى أولًا.',

  // ----- Delivery cities
  'cities.singular': 'مدينة توصيل',
  'cities.plural': 'مدن التوصيل',
  'cities.help':
    'المدن وأجور التوصيل إليها بالدينار العراقي دون كسور. الأجور للعلم فقط ولا تُضاف أبدًا إلى أسعار المنتجات. تظهر المدن المفعّلة فقط على الموقع.',
  'cities.name.help':
    'اسم المدينة بكل لغة (من 1 إلى 100 حرف). الأسماء الثلاثة مطلوبة قبل تفعيل المدينة.',
  'cities.fee.label': 'أجرة التوصيل (IQD)',
  'cities.fee.help':
    'أجرة التوصيل الحالية لهذه المدينة بالدينار دون كسور، مثل 5000. أدخل 0 فقط إذا كان التوصيل مجانيًا عن قصد.',
  'cities.fee.invalid': 'أدخل مبلغًا بالدينار العراقي دون كسور (من 0 إلى 999,999,999).',
  'cities.fee.zeroHint': 'الأجرة 0: ستظهر على الموقع كـ "توصيل مجاني" بعد التأكيد أدناه.',
  'cities.fee.free': 'توصيل مجاني (IQD 0)',
  'cities.fee.missing': '— (الأجرة مفقودة)',
  'cities.free.label': 'التوصيل إلى هذه المدينة مجاني (الأجرة 0) — مؤكد',
  'cities.free.help':
    'مطلوب عندما تكون الأجرة 0، حتى لا يظهر التوصيل المجاني بالخطأ. سيعرض الموقع عندها "توصيل مجاني".',
  'cities.sort.help': 'الأرقام الأصغر تظهر أولًا في قائمة المدن.',
  'cities.active.help':
    'تظهر المدن المفعّلة فقط على الموقع. التفعيل يتطلب الأسماء الثلاثة وأجرة صحيحة.',
  'cities.error.duplicate':
    'توجد مدينة باسم "{name}" باللغة {language}. عدّل تلك المدينة بدلًا من ذلك.',
  'cities.error.activate': 'لا يمكن تفعيل هذه المدينة: {reasons}. يمكنك حفظها غير مفعّلة مؤقتًا.',
  'cities.error.reasonName': 'الاسم مفقود في {languages} (أكمله أعلاه)',
  'cities.error.reasonFee':
    'أجرة التوصيل مفقودة أو غير صحيحة (بالدينار العراقي دون كسور، من 0 إلى 999,999,999)؛ لا يمكن نشر مدينة بلا أجرة',
  'cities.error.reasonFree':
    'الأجرة 0، لذا حدّد خانة التأكيد بأن التوصيل إلى هذه المدينة مجاني عن قصد (أو أدخل الأجرة الحقيقية)',
  'cities.error.reasonSeparator': '؛ ',

  // ----- Dinar inputs (src/components/admin/DinarField.tsx)
  'dinar.negative': 'لا يمكن أن يكون المبلغ سالبًا.',
  'dinar.fraction': 'أدخل دنانير كاملة فقط، دون كسور.',
  'dinar.tooLarge': 'الحد الأقصى للمبلغ هو 999,999,999.',
  'dinar.zero': 'يجب أن يكون السعر أكبر من صفر.',
  'dinar.digits': 'أدخل أرقامًا فقط، مثل 25000.',
  'dinar.shownAs': 'يظهر على الموقع هكذا: {amount}',
  'dinar.none': 'لم يُحفظ أي مبلغ بعد',

  // ----- Sections (src/collections/Sections.ts, src/components/admin/SectionPieces.tsx)
  'sections.singular': 'قسم',
  'sections.plural': 'الأقسام',
  'sections.help':
    'مجموعاتك الخاصة من القطع، مثل "عيد الحب" أو "هدايا". سمِّ القسم وضع القطع فيه، ويمكنك الإضافة أو الإزالة أو تغيير الاسم في أي وقت. يظهر كل قسم في الصفحة الرئيسية وله رابط خاص لمشاركته.',
  'sections.untitled': 'قسم بلا اسم',
  'sections.name.help':
    'مثل "عيد الحب". يلزم الاسم باللغات الثلاث لإظهار القسم على الموقع: اكتبه بلغة واحدة واستخدم الترجمة للباقي.',
  'sections.active.label': 'إظهار على الموقع',
  'sections.active.help': 'أزل العلامة لإخفاء القسم دون فقدان قطعه، مثلًا حتى العام القادم.',
  'sections.error.activate':
    'اسم القسم ناقص في: {languages}. أكمله، أو أزل علامة "إظهار على الموقع" لحفظه مخفيًا.',
  'sections.pieces.label': 'القطع في هذا القسم',
  'sections.pieces.none': 'لا توجد قطع بعد. يظهر القسم على الموقع عندما تكون فيه قطعة منشورة.',
  'sections.pieces.hint':
    'تعرض الصفحة الرئيسية أول {count}، وتعرض صفحة القسم كل القطع. اضغط مطولًا على صف واسحبه، أو استخدم الأسهم. اضغط حفظ عند الانتهاء.',
  'sections.pieces.add': 'إضافة قطع أو إزالتها',
  'sections.pieces.done': 'انتهيت من الاختيار',
  'sections.pieces.search': 'ابحث في قطعك',
  'sections.pieces.tap': 'اضغط على قطعة لوضعها في القسم، واضغط عليها مرة أخرى لإخراجها.',
  'sections.pieces.noMatch': 'لا توجد قطعة مطابقة.',
  'sections.pieces.noProducts': 'لا توجد منتجات بعد. أضف منتجًا أولًا.',
  'sections.pieces.unpublished': 'غير منشور',
  'sections.pieces.remove': 'إخراج {name} من القسم',
  'sections.pieces.loading': 'جارٍ تحميل قطعك…',
  'sections.pieces.loadFailed': 'تعذّر تحميل قطعك. لم يتغير شيء في القسم.',
  'sections.pieces.retry': 'حاول مرة أخرى',

  // ----- Happy customers (src/collections/Customers.ts, src/components/admin/CustomersSection.tsx)
  'customers.singular': 'زبون سعيد',
  'customers.plural': 'زبائن سعداء',
  'customers.help':
    'صور وتعليقات قصيرة من الزبائن، للصفحة الرئيسية وصفحات المنتجات. أضف فقط ما وافق الزبون على نشره.',
  'customers.photo.label': 'الصورة (اختياري)',
  'customers.photo.help': 'أضف صورة أو تعليقًا أو كليهما.',
  'customers.comment.label': 'التعليق (اختياري)',
  'customers.comment.help': 'ما قاله الزبون. تكفي لغة واحدة: يراه زوار اللغات الأخرى كما كُتب.',
  'customers.name.label': 'الاسم (اختياري)',
  'customers.name.help':
    'يظهر تحت التعليق، مثل "شيلان، أربيل". اتركه فارغًا لإبقاء الزبون مجهول الاسم.',
  'customers.product.label': 'القطعة المشتراة (اختياري)',
  'customers.product.help': 'يظهر رابطها تحت التعليق، ويظهر التعليق أولًا في صفحة تلك القطعة.',
  'customers.active.label': 'إظهار على الموقع',
  'customers.active.help': 'أزل العلامة لإخفائه دون حذفه.',
  'customers.error.empty': 'أضف صورة أو تعليقًا أولًا.',
  'customers.section.title': 'قسم الزبائن السعداء',
  'customers.section.on': 'ظاهر على الموقع',
  'customers.section.off': 'مخفي عن الموقع',
  'customers.section.hintOn':
    'تعرض الصفحة الرئيسية أول {home} وتعرض كل صفحة منتج {product}. استخدم "تغيير الترتيب" لاختيارهم.',
  'customers.section.hintEmpty': 'لا يظهر شيء بعد. يظهر القسم عندما يكون هناك زبون لعرضه.',
  'customers.section.hintOff': 'لا يرى الزوار هذا القسم. الزبائن أدناه محفوظون.',

  // ----- Photos
  'media.singular': 'صورة',
  'media.plural': 'الصور',
  'media.help':
    'صور المنتجات وشعار المتجر. ارفع كل صورة مرة واحدة: الملف نفسه يُستخدم في اللغات الثلاث. JPEG, PNG or WebP بحجم أقصاه 3 MB و20 ميغابكسل.',
  'media.alt.label': 'وصف الصورة (اختياري)',
  'media.alt.help':
    'اختياري، نص واحد لكل اللغات: وصف قصير لقارئات الشاشة ومحركات البحث، مثل "قلادة نجمة فضية على خلفية بيضاء". إذا تُرك فارغًا يُستخدم اسم المنتج تلقائيًا.',
  'media.error.tooLarge':
    'هذه الصورة أكبر من {limit} ميغابايت{approx}، لذا لم تُحفظ. عادةً تُصغَّر الصور المختارة في لوحة الإدارة تلقائيًا قبل الرفع؛ إن لم يحدث ذلك لهذه الصورة، استخدم نسخة أصغر (صدّرها بصيغة JPEG أو غيّر حجمها) ثم ارفعها مجددًا.',
  'media.error.tooLargeApprox': ' (حوالي {size} ميغابايت)',
  'media.error.type': 'تُقبل صور JPEG وPNG وWebP فقط. محتوى الملف لا يطابق نوع صورة مسموحًا.',
  'media.error.decode': 'تعذّرت قراءة الصورة. يرجى رفع ملف صالح بصيغة JPEG, PNG or WebP.',
  'media.error.dimensions': 'تعذّرت قراءة أبعاد الصورة.',
  'media.error.pixels':
    'أبعاد هذه الصورة {width} × {height} بكسل، أي أكثر من {limit} ميغابكسل، لذا لم تُحفظ. صغّر حجمها (مثلًا إلى 3000 بكسل للضلع الأطول) ثم ارفعها مجددًا.',
  'media.error.process': 'تعذّرت معالجة الصورة. يرجى تجربة ملف آخر.',
  'media.error.inUse': 'هذه الصورة ما زالت مستخدمة في {list}. أزلها من هناك أولًا، ثم احذفها.',
  'media.ref.product': 'المنتج "{name}"',
  'media.ref.logo': 'شعار المتجر',
  'media.ref.customer': 'الزبون السعيد "{name}"',
  'media.card.noDescription': 'بلا وصف',
  'media.preview.label': 'الصورة',

  // ----- Change order of categories, cities and customers (src/components/admin/ReorderList.tsx)
  'reorder.open': 'تغيير الترتيب',
  'reorder.title': 'تغيير الترتيب',
  'reorder.hint':
    'يعرضها الموقع بهذا الترتيب. اضغط مطولًا على صف واسحبه، أو استخدم الأسهم، ثم احفظ.',
  'reorder.dragLabel': '{name}: اضغط مطولًا واسحب لنقله',
  'reorder.moveUp': 'انقل {name} إلى الأعلى',
  'reorder.moveDown': 'انقل {name} إلى الأسفل',
  'reorder.save': 'حفظ الترتيب',
  'reorder.cancel': 'إلغاء',
  'reorder.saved': 'حُفظ الترتيب. يعرض الموقع الترتيب الجديد.',
  'reorder.failed': 'لم يُحفظ. تحقق من الاتصال وحاول مرة أخرى.',
  'reorder.changed': 'تغيّرت القائمة في هذه الأثناء وأُعيد تحميلها. رتّبها من جديد ثم احفظ.',
  'reorder.loadFailed': 'تعذّر تحميل القائمة. تحقق من الاتصال وحاول مرة أخرى.',

  // ----- One-tap switches in the products list (src/components/admin/QuickSwitchCell.tsx)
  'quick.availableLabel': 'متوفر على الموقع: {name}',
  'quick.featuredLabel': 'مميز في الصفحة الرئيسية: {name}',
  'quick.notFeatured': 'غير مميز',
  'quick.savedDraft': 'حُفظ في المسودة. يظهر على الموقع بعد نشر المنتج.',
  'quick.failed': 'لم يُحفظ. تحقق من الاتصال وحاول مرة أخرى.',

  // ----- Needs attention on the admin home (src/components/admin/NeedsAttention.tsx)
  'attention.title': 'يحتاج إلى انتباه',
  'attention.allClear': 'لا شيء يحتاج إلى انتباه: كل المنتجات منشورة ومتوفرة.',
  'attention.drafts': 'غير منشور',
  'attention.draftsCount_one': 'منتج واحد',
  'attention.draftsCount_other': '{count} منتجات',
  'attention.unavailable': 'معروض كغير متوفر',
  'attention.unavailableCount_one': 'منتج واحد',
  'attention.unavailableCount_other': '{count} منتجات',
  'attention.recent': 'عُدّل مؤخرًا',
  'attention.notOnSite': 'ليس على الموقع بعد',
  'attention.liveWithChanges': 'على الموقع، مع تغييرات غير منشورة',
  'attention.needs': 'ينقصه: {items}',
  'attention.ready': 'جاهز للنشر',
  'attention.published': 'منشور',
  'attention.draft': 'مسودة',
  'attention.seeAll': 'عرض الكل',
  'attention.allProducts': 'كل المنتجات',

  // ----- How long ago (admin home)
  'time.justNow': 'الآن',
  'time.minutesAgo_one': 'قبل دقيقة',
  'time.minutesAgo_other': 'قبل {count} دقيقة',
  'time.hoursAgo_one': 'قبل ساعة',
  'time.hoursAgo_other': 'قبل {count} ساعة',
  'time.daysAgo_one': 'أمس',
  'time.daysAgo_other': 'قبل {count} أيام',

  // ----- Product photo grid (src/components/admin/PhotoGrid.tsx) and list thumbnails
  'photos.none': 'لا صورة',
  'photos.missing': 'الصورة غير موجودة',
  'photos.loading': 'جارٍ التحميل…',
  'photos.hint': 'استخدم الأزرار تحت كل صورة، أو اضغط على الصورة مطولًا واسحبها.',
  'photos.number': 'الصورة {number}',
  'photos.dragLabel': 'الصورة {number}: اضغط مطولًا واسحب لنقلها',
  'photos.cover': 'الغلاف',
  'photos.makeCover': 'اجعلها الغلاف',
  'photos.moveEarlier': 'انقل الصورة {number} إلى الأمام',
  'photos.moveLater': 'انقل الصورة {number} إلى الخلف',
  'photos.edit': 'تعديل وصف الصورة {number}',
  'photos.remove': 'إزالة الصورة {number} من هذا المنتج',

  // ----- Photo preparation (src/components/admin/PhotoPrep.tsx)
  'photo.uploading': 'جارٍ الرفع',
  'photo.uploadProgress': '{loaded} من {total}',
  'photo.sending': 'جارٍ إرسال الصورة…',
  'photo.preparing': 'جارٍ تجهيز الصورة…',
  'photo.reducing': 'جارٍ تصغير {size} لرفع أسرع.',
  'photo.ready': 'جاهزة للرفع — {size}',
  'photo.reduced':
    'صُغّرت من {fromWidth} × {fromHeight} ({fromSize}) إلى {width} × {height}. الموقع لا يعرض الصور بأكبر من هذا الحجم أبدًا.',
  'photo.goodSize': 'حجم هذه الصورة مناسب أصلًا.',
  'photo.failedTitle': 'تعذّر تصغير هذه الصورة هنا',
  'photo.failed': '{reason}. سترفع كما هي؛ وإذا كانت كبيرة جدًا فسيُبلغك الخادم بذلك.',
  'photo.failedReason': 'تعذّر تجهيز الصورة',

  // ----- Shop settings
  'settings.label': 'إعدادات المتجر',
  'settings.help':
    'اسم المتجر الظاهر، والشعار، وحساب Instagram، ونص التعريف. التغييرات تظهر مع أول تحميل للصفحة بعدها.',
  'settings.tab.identity': 'الهوية',
  'settings.tab.instagram': 'Instagram',
  'settings.tab.introduction': 'التعريف',
  'settings.publicName.label': 'الاسم الظاهر',
  'settings.logo.label': 'الشعار',
  'settings.logo.help': 'صورة شعار بديلة اختيارية. اتركها فارغة لاستخدام شعار Starlight المدمج.',
  'settings.defaultLocale.label': 'اللغة الافتراضية',
  'settings.defaultLocale.help': 'اللغة التي تظهر عندما يفتح الزائر الصفحة الرئيسية للموقع.',
  'settings.instagram.label': 'رابط حساب Instagram',
  'settings.instagram.invalid':
    'أدخل رابط الحساب الكامل بـ HTTPS على instagram.com، مثل https://www.instagram.com/sl_.jewellery/',
  'settings.instagram.help':
    'وجهة التواصل المؤكدة. كل زر "استفسر عبر Instagram" يفتح هذا الحساب، واسم الحساب الظاهر على الموقع مأخوذ منه. جرّب الرابط على الموقع بعد الحفظ.',
  'settings.about.label': 'التعريف',
  'settings.about.help':
    'تعريف قصير وواقعي بمتجر المجوهرات اليدوية، يظهر في صفحة "عن المتجر" وفي الصفحة الرئيسية. اللغة المتروكة فارغة تعرض النص المدمج.',

  // ----- Accounts
  'users.singular': 'مستخدم',
  'users.plural': 'المستخدمون',
  'users.help': 'حسابات المسؤولين. المالك وحده يستطيع إدارة الحسابات.',
  'users.role.label': 'الدور',
  'users.role.owner': 'المالك',
  'users.role.help': 'دور المالك هو الدور الوحيد في الإصدار الأول.',
  'users.error.reset':
    'إعادة تعيين كلمة المرور عبر البريد الإلكتروني غير مفعّلة. تواصل مع المسؤول عن الموقع.',
  'users.error.lastOwner': 'لا يمكن حذف آخر حساب مالك.',
  'users.error.throttled_one':
    'محاولات تسجيل دخول كثيرة من هذه الشبكة. يرجى الانتظار {count} دقيقة ثم المحاولة مجددًا.',
  'users.error.throttled_other':
    'محاولات تسجيل دخول كثيرة من هذه الشبكة. يرجى الانتظار {count} دقائق ثم المحاولة مجددًا.',

  // ----- Home (src/components/admin/Home.tsx)
  'home.hello': 'مرحبًا',
  'home.helloName': 'مرحبًا، {name}',
  'home.glance': 'نظرة سريعة على متجرك.',
  'home.onSite_one': '{count} منتج على الموقع',
  'home.onSite_other': '{count} منتجات على الموقع',
  'home.waiting_one': '، و{count} بانتظار النشر',
  'home.waiting_other': '، و{count} بانتظار النشر',
  'home.addProduct': 'إضافة منتج',
  'home.openList': 'فتح القائمة',
  'home.published': '{count} منشور',
  'home.drafts_one': '{count} بانتظار النشر',
  'home.drafts_other': '{count} بانتظار النشر',
  'home.unavailable': '{count} غير متوفر',
  'home.photosNote': 'تُرفع مرة واحدة وتُستخدم في كل اللغات',
  'home.categoriesNote': 'الفئات المفعّلة',
  'home.citiesNote': 'المدن التي تظهر أجرة توصيلها',
  'home.settingsNote': 'الاسم والشعار ورابط Instagram ونص التعريف',
  'home.sectionsNote': 'ظاهرة على الموقع',
  'home.customersNote': 'ظاهرون على الموقع',
  'home.customersHidden': 'القسم مخفي عن الموقع',
  'home.viewSite': 'عرض الموقع',
  'home.viewSiteNote': 'يفتح المتجر في علامة تبويب جديدة',
  'home.tipsAria': 'كيف يعمل النشر',
  'home.tipsTitle': 'معلومات مفيدة',
  'home.tip1':
    'زر <b>حفظ المسودة</b> يُبقي المنتج خاصًا؛ وزر <b>نشر</b> يضعه على الموقع. النشر يتطلب الاسم والوصف باللغات الثلاث، وصورة واحدة على الأقل، وسعرًا.',
  'home.tip2':
    'تُرفع كل صورة مرة واحدة وتُشارك بين كل اللغات. الصور بصيغة JPEG, PNG or WebP بحجم أقصاه 3 MB.',
  'home.tip3':
    'اجعل المنتج <b>غير متوفر</b> ليبقى ظاهرًا مع علامة؛ واستخدم <b>إلغاء النشر</b> لإزالته من الموقع.',

  // ----- Menu extras (src/components/admin/NavExtras.tsx)
  'nav.viewSite': 'عرض الموقع',
  'nav.appearance': 'المظهر',
  'nav.light': 'فاتح',
  'nav.dark': 'داكن',
  'nav.auto': 'تلقائي',
  'nav.language': 'لغة لوحة الإدارة',

  // ----- Customer link copy bar (src/components/admin/CopyCustomerLink.tsx)
  'links.title': 'نسخ رابط الزبون',
  'links.copied': 'تم نسخ رابط {language}.',
  'links.copyFailed': 'النسخ غير متاح هنا. حدّد الرابط أدناه وانسخه:',
  'links.quickCopy': 'نسخ رابط الزبون',
  'links.quickCopied': 'تم نسخ الرابط',

  // ----- One-tap product list filters (src/components/admin/ProductFilterTabs.tsx)
  'products.filters.label': 'تصفية سريعة',
  'products.filters.all': 'الكل',
  'products.filters.drafts': 'المسودات',
  'products.filters.unavailable': 'غير متوفر',
  'products.filters.sale': 'تخفيضات',
  'products.filters.featured': 'المميزة',
}
