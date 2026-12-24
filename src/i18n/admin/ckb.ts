import type { AdminDictionary } from './en'

/** Sorani Kurdish admin texts; keys and placeholders match ./en.ts. */
export const ckb: AdminDictionary = {
  // ----- Navigation groups and shared words
  'group.catalog': 'کاتالۆگ',
  'group.administration': 'بەڕێوەبردن',
  'common.title': 'سەردێڕ',
  'common.name': 'ناو',
  'common.sortOrder': 'ڕیزبەندی',
  'common.active': 'چالاک',
  'common.hidden': 'شاراوە',
  'common.lowerFirst': 'ژمارەی بچووکتر یەکەم دێت.',
  'common.listSeparator': '، ',

  // ----- Language names: inputs of translated fields, and messages naming a language
  'input.ckb': 'کوردی',
  'input.ar': 'عەرەبی (العربية)',
  'input.en': 'ئینگلیزی (English)',
  'language.ckb': 'کوردیی سۆرانی',
  'language.ar': 'عەرەبی',
  'language.en': 'ئینگلیزی',
  'languageShort.ckb': 'کوردی',
  'languageShort.ar': 'عەرەبی',
  'languageShort.en': 'ئینگلیزی',

  // ----- Products
  'products.singular': 'بەرهەم',
  'products.plural': 'بەرهەمەکان',
  'products.help':
    'پاشەکەوتکردنی ڕەشنووس بەرهەمەکە تایبەت دەهێڵێتەوە. بڵاوکردنەوە دەیخاتە سەر ماڵپەڕ؛ بۆ ئەمە ناو و وەسف بە هەر سێ زمانەکە، لانیکەم یەک وێنە و نرخ پێویستە.',
  'products.section.basic': 'زانیارییە سەرەکییەکان',
  'products.section.photos': 'وێنەکان',
  'products.section.price': 'نرخ و بەردەستبوون',
  'products.name.help': 'ناوی بەرهەم بە هەر زمانێک (1 تا 160 پیت).',
  'products.category.label': 'پۆل',
  'products.category.help': 'تەنها یەک پۆلی چالاک.',
  'products.description.label': 'وەسف',
  'products.description.help':
    'دەقێکی سادە کە پارچە دەستکردەکە وەسف دەکات، بە هەر زمانێک (1 تا 5000 پیت).',
  'products.section.details': 'وردەکاری زیاتر (ئارەزوومەندانە)',
  'products.details.help':
    'کەرەستە، ڕەنگ، درێژی یان قەبارە، دروستکردن بە داواکاری. وەک لیستێکی کورت لە پەڕەی بەرهەمدا دەردەکەوێت؛ ئەوەی پەیوەندی نییە بەتاڵی بهێڵەوە. یەک زمان بەسە بۆ دەستپێکردن.',
  'products.material.label': 'کەرەستە',
  'products.colour.label': 'ڕەنگ',
  'products.size.label': 'درێژی یان قەبارە',
  'products.size.help': 'بۆ نموونە: زنجیری 45 سم، ئەنگوستیلەی گۆڕاو، گوارەی 2 سم.',
  'products.madeToOrder.label': 'بە داواکاری دروست دەکرێت',
  'products.madeToOrder.help': 'نیشانەی لێ بدە ئەگەر ئەم پارچەیە دوای داواکردن دروست دەکەیت.',
  'translate.lang.ckb': 'کوردی',
  'translate.lang.ar': 'عەرەبی',
  'translate.lang.en': 'ئینگلیزی',
  'translate.from': 'وەرگێڕان لە {language}ەوە',
  'translate.replaceFrom': 'ئەوانی تر لە {language}ەوە دووبارە وەربگێڕە',
  'translate.fills': 'پڕ دەکاتەوە: {languages}',
  'translate.replaces': 'دەیگۆڕێت: {languages}',
  'translate.working': 'وەردەگێڕدرێت…',
  'translate.done': 'بە وەرگێڕانی ئامێر پڕکرایەوە: {languages}. تکایە پێش بڵاوکردنەوە بیخوێنەرەوە.',
  'translate.undo': 'گەڕاندنەوە',
  'translate.error.notConfigured':
    'وەرگێڕان هێشتا چالاک نەکراوە. پێویستی بە کلیلێکی بێبەرامبەر هەیە لە هۆستی ماڵپەڕەکە (سەیری «دوگمەی وەرگێڕان» بکە لە تێبینییەکانی بەڕێوەبردن).',
  'translate.error.quota':
    'بڕی بێبەرامبەری وەرگێڕانی ئەمڕۆ تەواو بووە. تکایە وەرگێڕانەکە بنووسە، یان سبەینێ هەوڵ بدەرەوە.',
  'translate.error.failed': 'ئەم جارە وەرگێڕانەکە سەرکەوتوو نەبوو. تکایە دووبارە هەوڵ بدەرەوە.',
  'suggest.button': 'ناو و وەسف لە وێنەکانەوە پێشنیار بکە',
  'suggest.replace': 'دەربڕینی نوێ لە وێنەکانەوە پێشنیار بکە',
  'suggest.fillsHelp': 'خانە بەتاڵەکانی ناو و وەسف بە هەموو زمانەکان پڕ دەکاتەوە.',
  'suggest.replaceHelp': 'ناو و وەسف بە هەموو زمانەکان دەگۆڕێت (دەتوانیت بیگەڕێنیتەوە).',
  'suggest.needPhoto': 'وێنەیەک زیاد بکە، ئینجا ناو و وەسفت بۆ دەنووسرێت لە وێنەکەوە.',
  'suggest.working': 'سەیری وێنەکان دەکرێت…',
  'suggest.done': 'لە وێنەکانەوە نووسرا. تکایە پێش بڵاوکردنەوە بیخوێنەرەوە و ڕاستی بکەرەوە.',
  'suggest.error.notConfigured':
    'پێشنیارەکان هێشتا چالاک نەکراون. پێویستیان بە کلیلێکی بێبەرامبەر هەیە لە هۆستی ماڵپەڕەکە (سەیری «دوگمەی وەرگێڕان» بکە لە تێبینییەکانی بەڕێوەبردن).',
  'suggest.error.quota':
    'بڕی بێبەرامبەری ئەمڕۆ تەواو بووە. تکایە خۆت بینووسە، یان سبەینێ هەوڵ بدەرەوە.',
  'suggest.error.noPhoto':
    'وێنەکان نەکرانەوە. چاوەڕێ بکە تا بارکردنیان تەواو دەبێت، ئینجا دووبارە هەوڵ بدەرەوە.',
  'suggest.error.failed': 'ئەم جارە سەرکەوتوو نەبوو. تکایە دووبارە هەوڵ بدەرەوە.',
  'ai.by': '{provider} نووسیویەتی.',
  'ai.fellBack': '{tried} وەڵامی نەدایەوە، بۆیە {used} بەکارهات.',
  'ai.error.noCredit':
    'باڵانسی Claude تەواو بووە (لە کۆنسۆڵی Anthropic پڕی بکەرەوە)، ئەوی تریش وەڵامی نەدایەوە. تکایە دواتر هەوڵ بدەرەوە، یان خۆت بینووسە.',
  'adjust.open': 'ڕێکخستنی وێنە',
  'adjust.again': 'دووبارە ڕێکی بخەرەوە',
  'adjust.edited': 'ڕێکخرا.',
  'adjust.loading': 'وێنەکە دەکرێتەوە…',
  'adjust.failed': 'ئەم وێنەیە نەکرایەوە بۆ ڕێکخستن. وەک خۆی باردەکرێت.',
  'adjust.preview': 'وێنەکە لەگەڵ ڕێکخستنەکانت',
  'adjust.compare': 'دەستی پێوە بگرە بۆ بەراورد',
  'adjust.showingOriginal': 'ڕەسەن',
  'adjust.quick': 'چاککردنی خێرا',
  'adjust.auto': 'باشترکردنی خۆکار',
  'adjust.brighter': 'ڕووناکتر',
  'adjust.darker': 'تاریکتر',
  'adjust.warmer': 'گەرمتر (زێڕ)',
  'adjust.cooler': 'فێنکتر (زیو)',
  'adjust.moreColour': 'ڕەنگی زیاتر',
  'adjust.turn': 'سوڕاندن',
  'adjust.shape': 'شێوە',
  'adjust.crop.original': 'هەموو وێنەکە',
  'adjust.crop.square': 'چوارگۆشە',
  'adjust.crop.portrait': 'درێژ 4:5',
  'adjust.brightness': 'ڕووناکی',
  'adjust.contrast': 'جیاوازی',
  'adjust.saturation': 'ڕەنگ',
  'adjust.warmth': 'گەرمی',
  'adjust.straighten': 'ڕاستکردنەوە',
  'adjust.use': 'ئەم وێنەیە بەکاربهێنە',
  'adjust.saving': 'ئامادە دەکرێت…',
  'adjust.reset': 'لە سەرەتاوە',
  'adjust.cancel': 'هەڵوەشاندنەوە',
  'products.section.share': 'هاوبەشکردن و کۆپی',
  'translateAll.lead': 'هەندێک زمان بەتاڵن لە: {fields}. هەمووی بە یەکجار پڕ بکەرەوە:',
  'translateAll.nothingLeft': 'هەموو زمانەکان نووسراون.',
  'translateAll.button': 'وەرگێڕانی هەموو بەرهەمەکە',
  'translateAll.working': 'وەرگێڕانی {done} لە {total}…',
  'translateAll.done': 'بە وەرگێڕانی ئامێر پڕکرایەوە: {fields}. تکایە پێش بڵاوکردنەوە بیخوێنەرەوە.',
  'translateAll.field.name': 'ناو',
  'translateAll.field.description': 'وەسف',
  'translateAll.field.material': 'کەرەستە',
  'translateAll.field.colour': 'ڕەنگ',
  'translateAll.field.size': 'قەبارە',
  'caption.needsName': 'سەرەتا ناوەکە بنووسە: دەقی پۆستی ئینستاگرام لەوەوە دروست دەکرێت.',
  'caption.languages': 'زمانەکانی پۆستەکە',
  'caption.textLabel': 'دەقی پۆستی ئینستاگرام',
  'caption.noLink': 'بەستەری پارچەکە دوای بڵاوکردنەوە زیاد دەکرێت.',
  'caption.copy': 'کۆپیکردنی دەقی پۆست',
  'caption.copied': 'کۆپی کرا. لە ئینستاگرام دایبنێ.',
  'caption.copyFailed': 'بە خۆکاری کۆپی نەکرا. دەقەکە دیاریکراوە: لە سندوقەکەوە کۆپی بکە.',
  'caption.write': 'وەشانێکی زیندووتر بنووسە',
  'caption.working': 'دەنووسرێت…',
  'caption.plain': 'گەڕانەوە بۆ دەقی سادە',
  'caption.written':
    'دەقێکی زیندووتر نووسرا؛ نرخ و بەستەر وەک خۆیان زیاد کران. پێش پۆستکردن بیخوێنەرەوە.',
  'caption.error.notConfigured':
    'نووسینی پۆست هێشتا چالاک نەکراوە. پێویستی بە کلیلێکی بێبەرامبەر هەیە لە هۆستی ماڵپەڕەکە (سەیری «دوگمەی وەرگێڕان» بکە لە تێبینییەکانی بەڕێوەبردن).',
  'caption.error.quota':
    'بڕی بێبەرامبەری ئەمڕۆ تەواو بووە. دەقە سادەکەی سەرەوە هێشتا کار دەکات، یان سبەینێ هەوڵ بدەرەوە.',
  'caption.error.failed': 'ئەم جارە سەرکەوتوو نەبوو. تکایە دووبارە هەوڵ بدەرەوە.',
  'similar.help':
    'پارچەیەکی هاوشێوە یان ڕەنگێکی تر زیاد دەکەیت؟ لەم پارچەیەوە دەست پێبکە: هەمان پۆل، نرخ، دەق و وردەکاری. پاشان ناوەکە بگۆڕە و وێنەکانی زیاد بکە.',
  'similar.button': 'پارچەیەکی هاوشێوە دروست بکە',
  'similar.working': 'کۆپییەک دروست دەکرێت…',
  'similar.saveFirst':
    'سەرەتا گۆڕانکارییەکانت پاشەکەوت بکە: کۆپییەکە لە پارچە پاشەکەوتکراوەکە دروست دەکرێت.',
  'similar.failed': 'کۆپییەکە دروست نەکرا. تکایە دووبارە هەوڵ بدەرەوە.',
  'featured.used': '{used} لە {places} شوێنی دیاری پەڕەی سەرەکی بەکارهاتوون.',
  'featured.free': '{used} لە {places} شوێنی دیاری پەڕەی سەرەکی بەکارهاتوون.',
  'featured.tooMany':
    '{used} پارچە دیاری کراون، بەڵام پەڕەی سەرەکی تەنها نوێترین {places} پیشان دەدات. یەکێکیان لابە بۆ ئەوەی خۆت هەڵبژێریت کامیان دەردەکەون.',
  'featured.full':
    'هەموو {places} شوێنی دیاری بەکارهاتوون: دیاریکردنی ئەم پارچەیە کۆنترین پارچەی دیاری لە پەڕەی سەرەکی دەشارێتەوە.',
  'featured.homeWarning':
    '{count} پارچە دیاری کراون، بەڵام پەڕەی سەرەکی تەنها نوێترین {places} پیشان دەدات.',
  'featured.seeThem': 'پارچە دیارەکان ببینە',
  'mostAsked.title': 'زۆرترین پرسیار لەسەرکراو',
  'mostAsked.help':
    'ئەو پارچانەی لە {days} ڕۆژی ڕابردوودا زۆرترین جار دوگمەی «لە ئینستاگرام پرسیار بکە» یان لێ دراوە. هەر سەردانکەرێک ڕۆژی یەک جار بۆ هەر پارچەیەک دەژمێردرێت.',
  'mostAsked.count_one': '{count} پرسیار',
  'mostAsked.count_other': '{count} پرسیار',
  'mostAsked.unavailable': 'وەک بەردەست نییە پیشان دەدرێت',
  'products.photos.label': 'وێنەکان',
  'products.photos.help':
    'وێنەی یەکەم وێنەی بەرگە. وێنەکان بۆ هەر سێ زمانەکە هاوبەشن، بۆیە هەر وێنەیەک تەنها یەک جار بار دەکرێت.',
  'products.price.label': 'نرخ (IQD)',
  'products.price.help':
    'یەک نرخی هاوبەش بە دیناری عێراقیی تەواو بۆ هەموو زمانەکان، بۆ نموونە 25000. وەک خۆی هەڵدەگیرێت.',
  'products.price.invalid':
    'بڕێکی پۆزەتیڤ بە دیناری عێراقیی تەواو بنووسە، بێ پاشفاریزە (زۆرترین 999,999,999).',
  'products.oldPrice.label': 'نرخی پێش داشکاندن (IQD)',
  'products.oldPrice.help':
    'ئارەزوومەندانەیە. بۆ داشکاندنی ئەم پارچەیە، نرخی پێش داشکاندن لێرە بنووسە و نرخە نوێیە کەمترەکە لە خانەی نرخ. نرخە کۆنەکە بە هێڵ بەسەرداهاتوویی پیشان دەدرێت.',
  'products.oldPrice.none': 'داشکاندنی نییە',
  'products.oldPrice.onSale': 'داشکاندنی هەیە: {old} هێڵی بەسەردا هاتووە و کڕیار {price} دەدات',
  'products.oldPrice.needsPrice': 'نرخە نوێیەکەش لە خانەی نرخ بنووسە.',
  'products.oldPrice.end': 'کۆتاییهێنان بە داشکاندن (گەڕانەوە بۆ نرخی کۆن)',
  'products.available.label': 'بەردەستە',
  'products.available.help':
    '«بەردەستە» یان «بەردەست نییە» نیشانەیەکی گشتییە. بەرهەمی بەردەست نییە هەر دیار دەبێت؛ بۆ شاردنەوەی بەرهەم «لابردن لە بڵاوکردنەوە» بەکاربهێنە.',
  'products.featured.label': 'دیار',
  'products.featured.help':
    'لە لاپەڕەی سەرەکی پیشان دەدرێت: لە پیشاندانی وێنەکانی سەرەوە (وێنەی پێویستە) و لە ڕیزی پارچە دیارەکان. تا هەشت دانە، نوێترین یەکەم.',
  'products.badge.available': 'بەردەستە',
  'products.badge.unavailable': 'بەردەست نییە',
  'products.badge.featured': 'دیار',
  'products.badge.notFeatured': '—',
  'products.untitled': 'بەرهەمی بێ ناو',
  // Server checks (src/hooks/products.ts)
  'products.error.name': 'ناو بە {language} نییە یان زۆر درێژە.',
  'products.error.description': 'وەسف بە {language} نییە یان زۆر درێژە.',
  'products.error.slug': 'ناونیشانی وێب دروست نەکرا. بەرهەمەکە دووبارە پاشەکەوت بکەرەوە.',
  'products.error.category': 'تەنها یەک پۆلی چالاک هەڵبژێرە.',
  'products.error.categoryGone': 'پۆلە هەڵبژێردراوەکە چیتر بوونی نییە.',
  'products.error.categoryInactive':
    'پۆلە هەڵبژێردراوەکە ناچالاکە. چالاکی بکە یان پۆلێکی تر هەڵبژێرە.',
  'products.error.photos': 'لە نێوان {min} و {max} وێنە زیاد بکە. وێنەی یەکەم وێنەی بەرگە.',
  'products.error.photoGone': 'وێنەی {number} چیتر بوونی نییە.',
  'products.error.price': 'نرخێکی پۆزەتیڤ بە دیناری عێراقیی تەواو بنووسە (1 تا 999,999,999).',
  'products.error.priceDraft':
    'بڕێکی پۆزەتیڤ بە دیناری عێراقیی تەواو بنووسە، بێ پاشفاریزە (1 تا 999,999,999).',
  'products.error.oldPrice':
    'نرخی کۆن دەبێت لە نرخی ئێستا زیاتر بێت. بۆ کۆتاییهێنان بە داشکاندن، بیسڕەوە.',
  'products.error.availability': 'بە ڕوونی «بەردەستە» یان «بەردەست نییە» هەڵبژێرە.',

  // ----- Publishing checklist (src/components/admin/PublishChecklist.tsx)
  'checklist.aria': 'لیستی پشکنینی بڵاوکردنەوە',
  'checklist.complete': 'تەواوە — بڵاوکردنەوە ماڵپەڕەکە نوێ دەکاتەوە',
  'checklist.ready': 'ئامادەیە بۆ بڵاوکردنەوە',
  'checklist.todo_one': '{count} شت ماوە پێش بڵاوکردنەوە پڕ بکرێتەوە',
  'checklist.todo_other': '{count} شت ماون پێش بڵاوکردنەوە پڕ بکرێنەوە',
  'checklist.hint':
    'هەر کاتێک دەتوانیت ڕەشنووس پاشەکەوت بکەیت؛ بڵاوکردنەوە هەموو خاڵەکانی سەرەوەی پێویستە.',
  'checklist.name': 'ناو بە هەر سێ زمانەکە',
  'checklist.description': 'وەسف بە هەر سێ زمانەکە',
  'checklist.category': 'پۆلێک',
  'checklist.photos': '{min}–{max} وێنە',
  'checklist.price': 'نرخێک بە دیناری تەواو',
  'checklist.availability': 'بەردەستە یان بەردەست نییە',
  'checklist.missingIn': 'بە {languages} نییە',
  'checklist.chooseOne': 'یەکێک هەڵبژێرە',
  'checklist.addPhoto': 'لانیکەم یەک وێنە زیاد بکە',
  'checklist.removePhotos': '{count} لاببە',
  'checklist.enterPrice': 'ژمارەیەکی تەواو لە 1 تا 999,999,999 بنووسە',
  'checklist.tickAvailable': 'نیشانەی «بەردەستە» دابنێ یان لایببە',

  // ----- Categories
  'categories.singular': 'پۆل',
  'categories.plural': 'پۆلەکان',
  'categories.help':
    'لیستێکی سادەی پۆلەکان، بۆ نموونە ملوانکە، بازن، ئەڵقە. پۆل پێش چالاککردن هەر سێ ناوەکەی پێویستە. ئەگەر هێشتا بەرهەم بەکاری دەهێنن، لەجیاتی سڕینەوە ناچالاکی بکە.',
  'categories.name.help':
    'ناوی پۆل بە هەر زمانێک (1 تا 80 پیت). پێش چالاککردنی پۆلەکە هەر سێ ناوەکە پێویستن.',
  'categories.active.help':
    'پۆلە ناچالاکەکان لە ماڵپەڕی گشتی شاراوەن و بۆ بەرهەم هەڵنابژێردرێن. چالاککردن هەر سێ ناوەکەی پێویستە.',
  'categories.error.activate':
    'ناتوانرێت ئەم پۆلە چالاک بکرێت: ناوەکە بە {languages} نییە. ناوە نەنووسراوەکان لە سەرەوە پڕ بکەرەوە، یان نیشانەی «چالاک» لاببە بۆ ئەوەی بە ناچالاکی پاشەکەوت بکرێت.',
  'categories.error.inUse_one':
    'ئەم پۆلە {count} بەرهەم بەکاری دەهێنێت، ڕەشنووسیش لەگەڵیدا (بۆ نموونە {examples}). سەرەتا ئەو بەرهەمانە بگوازەرەوە بۆ پۆلێکی تر، یان لەجیاتی سڕینەوە پۆلەکە ناچالاک بکە.',
  'categories.error.inUse_other':
    'ئەم پۆلە {count} بەرهەم بەکاری دەهێنن، ڕەشنووسەکانیش لەگەڵیاندا (بۆ نموونە {examples}). سەرەتا ئەو بەرهەمانە بگوازەرەوە بۆ پۆلێکی تر، یان لەجیاتی سڕینەوە پۆلەکە ناچالاک بکە.',
  'categories.error.published_one':
    'ئەم پۆلە ناچالاک ناکرێت تا {count} بەرهەمی بڵاوکراوە بەکاری بهێنێت (بۆ نموونە {examples}). سەرەتا ئەو بەرهەمانە لە بڵاوکردنەوە لاببە یان بیانگوازەرەوە بۆ پۆلێکی تر.',
  'categories.error.published_other':
    'ئەم پۆلە ناچالاک ناکرێت تا {count} بەرهەمی بڵاوکراوە بەکاری بهێنن (بۆ نموونە {examples}). سەرەتا ئەو بەرهەمانە لە بڵاوکردنەوە لاببە یان بیانگوازەرەوە بۆ پۆلێکی تر.',

  // ----- Delivery cities
  'cities.singular': 'شاری گەیاندن',
  'cities.plural': 'شارەکانی گەیاندن',
  'cities.help':
    'شارەکان و کرێی گەیاندنیان بە دیناری عێراقیی تەواو. کرێیەکان تەنها بۆ زانیارین و هەرگیز لەسەر نرخی بەرهەمەکان زیاد ناکرێن. تەنها شارە چالاکەکان لە ماڵپەڕ دەردەکەون.',
  'cities.name.help':
    'ناوی شار بە هەر زمانێک (1 تا 100 پیت). پێش چالاککردنی شارەکە هەر سێ ناوەکە پێویستن.',
  'cities.fee.label': 'کرێی گەیاندن (IQD)',
  'cities.fee.help':
    'کرێی گەیاندنی ئێستای ئەم شارە بە دیناری تەواو، بۆ نموونە 5000. تەنها کاتێک 0 بنووسە کە بە مەبەست گەیاندن بەخۆڕاییە.',
  'cities.fee.invalid': 'بڕێک بە دیناری عێراقیی تەواو بنووسە، بێ پاشفاریزە (0 تا 999,999,999).',
  'cities.fee.zeroHint':
    'کرێی 0: دوای دڵنیاکردنەوە لە خوارەوە، لە ماڵپەڕ وەک «گەیاندنی بەخۆڕایی» پیشان دەدرێت.',
  'cities.fee.free': 'گەیاندنی بەخۆڕایی (IQD 0)',
  'cities.fee.missing': '— (کرێ نەنووسراوە)',
  'cities.free.label': 'گەیاندن بۆ ئەم شارە بەخۆڕاییە (کرێی 0) — دڵنیاکراوەتەوە',
  'cities.free.help':
    'کاتێک کرێ 0 بێت پێویستە، تا گەیاندنی بەخۆڕایی بە هەڵە پیشان نەدرێت. ئینجا ماڵپەڕەکە «گەیاندنی بەخۆڕایی» پیشان دەدات.',
  'cities.sort.help': 'ژمارەی بچووکتر لە لیستی شارەکاندا یەکەم دێت.',
  'cities.active.help':
    'تەنها شارە چالاکەکان لە ماڵپەڕ پیشان دەدرێن. چالاککردن هەر سێ ناوەکە و کرێیەکی دروستی پێویستە.',
  'cities.error.duplicate':
    'شارێک بە ناوی «{name}» بە {language} پێشتر هەیە. لەجیاتی ئەوە هەمان شار دەستکاری بکە.',
  'cities.error.activate':
    'ناتوانرێت ئەم شارە چالاک بکرێت: {reasons}. لەم نێوەندەدا دەتوانیت بە ناچالاکی پاشەکەوتی بکەیت.',
  'cities.error.reasonName': 'ناوەکە بە {languages} نییە (لە سەرەوە پڕی بکەرەوە)',
  'cities.error.reasonFee':
    'کرێی گەیاندن نەنووسراوە یان هەڵەیە (دیناری عێراقیی تەواو، 0 تا 999,999,999)؛ بێ کرێ بڵاو ناکرێتەوە',
  'cities.error.reasonFree':
    'کرێکە 0 ـە، بۆیە نیشانەی ئەو خانەیە دابنێ کە دڵنیای دەکاتەوە گەیاندن بۆ ئەم شارە بە مەبەست بەخۆڕاییە (یان کرێی ڕاستەقینە بنووسە)',
  'cities.error.reasonSeparator': '؛ ',

  // ----- Dinar inputs (src/components/admin/DinarField.tsx)
  'dinar.negative': 'بڕەکە نابێت سالب بێت.',
  'dinar.fraction': 'تەنها دیناری تەواو بنووسە، بێ پاشفاریزە.',
  'dinar.tooLarge': 'زۆرترین بڕ 999,999,999 ـە.',
  'dinar.zero': 'نرخ دەبێت لە سفر زیاتر بێت.',
  'dinar.digits': 'تەنها ژمارە بنووسە، بۆ نموونە 25000.',
  'dinar.shownAs': 'لە ماڵپەڕ وا پیشان دەدرێت: {amount}',
  'dinar.none': 'هێشتا هیچ بڕێک هەڵنەگیراوە',

  // ----- Sections (src/collections/Sections.ts, src/components/admin/SectionPieces.tsx)
  'sections.singular': 'بەش',
  'sections.plural': 'بەشەکان',
  'sections.help':
    'کۆمەڵە پارچەی تایبەت بە خۆت، وەک «ڤالەنتاین» یان «دیاری». ناوێک بۆ بەشەکە دابنێ و پارچەی تێدا دابنێ؛ هەر کاتێک بتەوێت دەتوانیت زیاد بکەیت، لایببەیت یان ناوەکەی بگۆڕیت. هەر بەشێک لە پەڕەی سەرەکی دەردەکەوێت و لینکی تایبەتی خۆی هەیە بۆ ناردن.',
  'sections.untitled': 'بەشی بێ ناو',
  'sections.name.help':
    'بۆ نموونە «ڤالەنتاین». بۆ پیشاندانی لە ماڵپەڕ ناوەکە بە هەر سێ زمانەکە پێویستە: بە یەکێکیان بینووسە و بۆ ئەوانی تر وەرگێڕان بەکاربهێنە.',
  'sections.active.label': 'پیشاندان لە ماڵپەڕ',
  'sections.active.help':
    'نیشانەکە لابە بۆ شاردنەوەی بەشەکە بەبێ لەدەستدانی پارچەکانی، بۆ نموونە تا ساڵی داهاتوو.',
  'sections.error.activate':
    'ناوی بەشەکە بەم زمانانە نییە: {languages}. پڕی بکەرەوە، یان نیشانەی «پیشاندان لە ماڵپەڕ» لابە بۆ پاشەکەوتکردنی بە شاراوەیی.',
  'sections.pieces.label': 'پارچەکانی ئەم بەشە',
  'sections.pieces.none':
    'هێشتا هیچ پارچەیەک نییە. بەشەکە لە ماڵپەڕ دەردەکەوێت کاتێک پارچەیەکی بڵاوکراوەی تێدا بێت.',
  'sections.pieces.hint':
    'پەڕەی سەرەکی {count}ی یەکەم پیشان دەدات؛ پەڕەی بەشەکە هەموویان پیشان دەدات. ڕیزێک بگرە و ڕایبکێشە، یان تیرەکان بەکاربهێنە. کە تەواو بوویت پاشەکەوتی بکە.',
  'sections.pieces.add': 'زیادکردن یان لابردنی پارچە',
  'sections.pieces.done': 'هەڵبژاردن تەواو بوو',
  'sections.pieces.search': 'لە پارچەکانت بگەڕێ',
  'sections.pieces.tap':
    'پەنجە لە پارچەیەک بدە بۆ دانانی لە بەشەکە؛ دووبارە پەنجەی لێ بدە بۆ دەرهێنانی.',
  'sections.pieces.noMatch': 'هیچ پارچەیەک ناگونجێت.',
  'sections.pieces.noProducts': 'هێشتا هیچ بەرهەمێک نییە. سەرەتا بەرهەمێک زیاد بکە.',
  'sections.pieces.unpublished': 'بڵاونەکراوەتەوە',
  'sections.pieces.remove': 'دەرهێنانی {name} لە بەشەکە',
  'sections.pieces.loading': 'پارچەکانت بار دەکرێن…',
  'sections.pieces.loadFailed': 'نەتوانرا پارچەکانت بار بکرێن. هیچ شتێک لە بەشەکە نەگۆڕاوە.',
  'sections.pieces.retry': 'دووبارە هەوڵ بدەرەوە',

  // ----- Happy customers (src/collections/Customers.ts, src/components/admin/CustomersSection.tsx)
  'customers.singular': 'کڕیاری دڵخۆش',
  'customers.plural': 'کڕیارە دڵخۆشەکان',
  'customers.help':
    'وێنە و لێدوانی کورتی کڕیاران، بۆ پەڕەی سەرەکی و پەڕەکانی بەرهەم. تەنها ئەوە زیاد بکە کە کڕیارەکە ڕازی بووە بڵاو بکرێتەوە.',
  'customers.photo.label': 'وێنە (ئارەزوومەندانە)',
  'customers.photo.help': 'وێنەیەک، لێدوانێک یان هەردووکیان زیاد بکە.',
  'customers.comment.label': 'لێدوان (ئارەزوومەندانە)',
  'customers.comment.help':
    'ئەوەی کڕیارەکە وتوویەتی. یەک زمان بەسە: سەردانکەرانی زمانەکانی تر وەک خۆی دەیبینن.',
  'customers.name.label': 'ناو (ئارەزوومەندانە)',
  'customers.name.help':
    'لە ژێر لێدوانەکە پیشان دەدرێت، بۆ نموونە «شیلان، هەولێر». بە بەتاڵی جێی بهێڵە ئەگەر نابێت ناوی کڕیارەکە دەربکەوێت.',
  'customers.product.label': 'ئەو پارچەیەی کڕیویەتی (ئارەزوومەندانە)',
  'customers.product.help':
    'لینکەکەی لە ژێر لێدوانەکە دەردەکەوێت، و لە پەڕەی ئەو پارچەیەدا یەکەم پیشان دەدرێت.',
  'customers.active.label': 'پیشاندان لە ماڵپەڕ',
  'customers.active.help': 'نیشانەکە لابە بۆ شاردنەوەی بەبێ سڕینەوە.',
  'customers.error.empty': 'سەرەتا وێنەیەک یان لێدوانێک زیاد بکە.',
  'customers.section.title': 'بەشی کڕیارە دڵخۆشەکان',
  'customers.section.on': 'لە ماڵپەڕ پیشان دەدرێت',
  'customers.section.off': 'لە ماڵپەڕ شاراوەیە',
  'customers.section.hintOn':
    'پەڕەی سەرەکی {home}ی یەکەم پیشان دەدات و هەر پەڕەیەکی بەرهەم {product}. بۆ هەڵبژاردنیان «گۆڕینی ڕیزبەندی» بەکاربهێنە.',
  'customers.section.hintEmpty':
    'هێشتا هیچ پیشان نادرێت. بەشەکە دەردەکەوێت کاتێک کڕیارێک هەبێت بۆ پیشاندان.',
  'customers.section.hintOff': 'سەردانکەران ئەم بەشە نابینن. کڕیارەکانی خوارەوە پارێزراون.',

  // ----- Photos
  'media.singular': 'وێنە',
  'media.plural': 'وێنەکان',
  'media.help':
    'وێنەی بەرهەمەکان و لۆگۆی فرۆشگا. هەر وێنەیەک یەک جار بار بکە: هەمان فایل بۆ هەر سێ زمانەکە بەکاردێت. JPEG، PNG یان WebP تا 3 MB و 20 مێگاپیکسڵ.',
  'media.alt.label': 'وەسفی وێنە (ئارەزوومەندانە)',
  'media.alt.help':
    'ئارەزوومەندانە، یەک دەق بۆ هەموو زمانەکان: وەسفێکی کورت بۆ خوێنەرەوەی شاشە و بزوێنەرەکانی گەڕان، بۆ نموونە «ملوانکەی ئەستێرەی زیو لەسەر باکگراوندی سپی». ئەگەر بە بەتاڵی بیهێڵیتەوە، ناوی بەرهەمەکە خۆکارانە بەکاردێت.',
  'media.error.tooLarge':
    'ئەم وێنەیە لە {limit} MB{approx} گەورەترە، بۆیە پاشەکەوت نەکرا. وێنەکانی ناو بەشی بەڕێوەبردن بە ئاسایی پێش بارکردن خۆکارانە بچووک دەکرێنەوە؛ ئەگەر ئەمەیان نەکرا، کۆپییەکی بچووکتر بەکاربهێنە (وەک JPEG هەناردەی بکە یان قەبارەکەی بچووک بکەرەوە) و دووبارە باری بکە.',
  'media.error.tooLargeApprox': ' (نزیکەی {size} MB)',
  'media.error.type':
    'تەنها وێنەی JPEG، PNG و WebP وەردەگیرێن. ناوەڕۆکی فایلەکە لەگەڵ هیچ جۆرێکی ڕێگەپێدراوی وێنە ناگونجێت.',
  'media.error.decode': 'وێنەکە نەخوێندرایەوە. تکایە فایلێکی دروستی JPEG، PNG یان WebP بار بکە.',
  'media.error.dimensions': 'ئەندازەی وێنەکە نەخوێندرایەوە.',
  'media.error.pixels':
    'ئەم وێنەیە {width} × {height} پیکسڵە، لە {limit} مێگاپیکسڵ زیاترە، بۆیە پاشەکەوت نەکرا. قەبارەکەی بچووک بکەرەوە (بۆ نموونە بۆ 3000 پیکسڵ لە لا درێژەکەیەوە) و دووبارە باری بکە.',
  'media.error.process': 'وێنەکە ئامادە نەکرا. تکایە فایلێکی تر تاقی بکەرەوە.',
  'media.error.inUse': 'ئەم وێنەیە هێشتا لە {list} بەکاردێت. سەرەتا لەوێ لایببە، ئینجا بیسڕەوە.',
  'media.ref.product': 'بەرهەمی «{name}»',
  'media.ref.logo': 'لۆگۆی فرۆشگا',
  'media.ref.customer': 'کڕیاری دڵخۆش «{name}»',
  'media.card.noDescription': 'بێ وەسف',
  'media.preview.label': 'وێنە',

  // ----- Change order of categories, cities and customers (src/components/admin/ReorderList.tsx)
  'reorder.open': 'گۆڕینی ڕیزبەندی',
  'reorder.title': 'گۆڕینی ڕیزبەندی',
  'reorder.hint':
    'ماڵپەڕەکە بەم ڕیزبەندییە پیشانیان دەدات. پەنجە لەسەر ڕیزێک ڕابگرە و ڕایبکێشە، یان تیرەکان بەکاربهێنە، پاشان پاشەکەوتی بکە.',
  'reorder.dragLabel': '{name}: ڕایبگرە و ڕایبکێشە بۆ گواستنەوەی',
  'reorder.moveUp': '{name} بەرەو سەرەوە ببە',
  'reorder.moveDown': '{name} بەرەو خوارەوە ببە',
  'reorder.save': 'پاشەکەوتکردنی ڕیزبەندی',
  'reorder.cancel': 'هەڵوەشاندنەوە',
  'reorder.saved': 'ڕیزبەندییەکە پاشەکەوت کرا. ماڵپەڕەکە ڕیزبەندییە نوێیەکە پیشان دەدات.',
  'reorder.failed': 'پاشەکەوت نەکرا. پەیوەندییەکە بپشکنە و دووبارە هەوڵ بدەرەوە.',
  'reorder.changed':
    'لیستەکە لەم ماوەیەدا گۆڕا و دووبارە بار کرایەوە. دووبارە ڕیزی بکە، پاشان پاشەکەوتی بکە.',
  'reorder.loadFailed': 'لیستەکە بار نەکرا. پەیوەندییەکە بپشکنە و دووبارە هەوڵ بدەرەوە.',

  // ----- One-tap switches in the products list (src/components/admin/QuickSwitchCell.tsx)
  'quick.availableLabel': 'بەردەستە لە ماڵپەڕەکە: {name}',
  'quick.featuredLabel': 'دیارکراوە لە پەڕەی سەرەکی: {name}',
  'quick.notFeatured': 'دیارنەکراو',
  'quick.savedDraft':
    'لە ڕەشنووسەکەدا پاشەکەوت کرا. دوای بڵاوکردنەوەی بەرهەمەکە لە ماڵپەڕەکە دەردەکەوێت.',
  'quick.failed': 'پاشەکەوت نەکرا. پەیوەندییەکە بپشکنە و دووبارە هەوڵ بدەرەوە.',

  // ----- Needs attention on the admin home (src/components/admin/NeedsAttention.tsx)
  'attention.title': 'پێویستی بە سەرنجە',
  'attention.allClear':
    'هیچ شتێک پێویستی بە سەرنج نییە: هەموو بەرهەمەکان بڵاوکراونەتەوە و بەردەستن.',
  'attention.drafts': 'بڵاونەکراوە',
  'attention.draftsCount_one': '{count} بەرهەم',
  'attention.draftsCount_other': '{count} بەرهەم',
  'attention.unavailable': 'وەک بەردەست نییە پیشان دراوە',
  'attention.unavailableCount_one': '{count} بەرهەم',
  'attention.unavailableCount_other': '{count} بەرهەم',
  'attention.recent': 'دوایین دەستکارییەکان',
  'attention.notOnSite': 'هێشتا لە ماڵپەڕەکەدا نییە',
  'attention.liveWithChanges': 'لە ماڵپەڕەکەدایە، لەگەڵ گۆڕانکاریی بڵاونەکراوە',
  'attention.needs': 'پێویستی بە: {items}',
  'attention.ready': 'ئامادەیە بۆ بڵاوکردنەوە',
  'attention.published': 'بڵاوکراوە',
  'attention.draft': 'ڕەشنووس',
  'attention.seeAll': 'بینینی هەموو',
  'attention.allProducts': 'هەموو بەرهەمەکان',

  // ----- How long ago (admin home)
  'time.justNow': 'ئێستا',
  'time.minutesAgo_one': '{count} خولەک لەمەوبەر',
  'time.minutesAgo_other': '{count} خولەک لەمەوبەر',
  'time.hoursAgo_one': '{count} کاتژمێر لەمەوبەر',
  'time.hoursAgo_other': '{count} کاتژمێر لەمەوبەر',
  'time.daysAgo_one': 'دوێنێ',
  'time.daysAgo_other': '{count} ڕۆژ لەمەوبەر',

  // ----- Product photo grid (src/components/admin/PhotoGrid.tsx) and list thumbnails
  'photos.none': 'وێنە نییە',
  'photos.missing': 'وێنەکە نەدۆزرایەوە',
  'photos.loading': 'بار دەکرێت…',
  'photos.hint': 'دوگمەکانی ژێر هەر وێنەیەک بەکاربهێنە، یان پەنجە لەسەر وێنەیەک ڕابگرە و ڕایبکێشە.',
  'photos.number': 'وێنەی {number}',
  'photos.dragLabel': 'وێنەی {number}: ڕایبگرە و ڕایبکێشە بۆ گواستنەوەی',
  'photos.cover': 'بەرگ',
  'photos.makeCover': 'بیکە بە بەرگ',
  'photos.moveEarlier': 'وێنەی {number} بەرەو پێشەوە ببە',
  'photos.moveLater': 'وێنەی {number} بەرەو دواوە ببە',
  'photos.edit': 'دەستکاریکردنی وەسفی وێنەی {number}',
  'photos.remove': 'لابردنی وێنەی {number} لەم بەرهەمە',

  // ----- Photo preparation (src/components/admin/PhotoPrep.tsx)
  'photo.uploading': 'بارکردن',
  'photo.uploadProgress': '{loaded} لە {total}',
  'photo.sending': 'ناردنی وێنەکە…',
  'photo.preparing': 'ئامادەکردنی وێنەکە…',
  'photo.reducing': 'بچووککردنەوەی {size} بۆ بارکردنی خێرا.',
  'photo.ready': 'ئامادەیە بۆ بارکردن — {size}',
  'photo.reduced':
    'لە {fromWidth} × {fromHeight} ({fromSize}) بچووک کرایەوە بۆ {width} × {height}. ماڵپەڕەکە هەرگیز وێنەی لەمە گەورەتر پیشان نادات.',
  'photo.goodSize': 'قەبارەی ئەم وێنەیە پێشتر گونجاوە.',
  'photo.failedTitle': 'ئەم وێنەیە لێرە بچووک نەکرایەوە',
  'photo.failed': '{reason}. وەک خۆی بار دەکرێت؛ ئەگەر زۆر گەورە بێت، سێرڤەرەکە ئاگادارت دەکاتەوە.',
  'photo.failedReason': 'وێنەکە ئامادە نەکرا',

  // ----- Shop settings
  'settings.label': 'ڕێکخستنەکانی فرۆشگا',
  'settings.help':
    'ناوی گشتیی فرۆشگا، لۆگۆ، پەڕەی Instagram و دەقی ناساندن. گۆڕانکارییەکان لە کردنەوەی داهاتووی لاپەڕەدا دەردەکەون.',
  'settings.tab.identity': 'ناسنامە',
  'settings.tab.instagram': 'Instagram',
  'settings.tab.introduction': 'ناساندن',
  'settings.publicName.label': 'ناوی گشتی',
  'settings.logo.label': 'لۆگۆ',
  'settings.logo.help':
    'وێنەیەکی ئارەزوومەندانە بۆ گۆڕینی لۆگۆ. بە بەتاڵی بیهێڵەوە بۆ بەکارهێنانی لۆگۆی بنەڕەتیی Starlight.',
  'settings.defaultLocale.label': 'زمانی بنەڕەتی',
  'settings.defaultLocale.help':
    'ئەو زمانەی کاتێک سەردانکەر ناونیشانی سەرەکیی ماڵپەڕ دەکاتەوە پیشان دەدرێت.',
  'settings.instagram.label': 'لینکی پرۆفایلی Instagram',
  'settings.instagram.invalid':
    'ناونیشانی تەواوی HTTPS ی پرۆفایل لەسەر instagram.com بنووسە، بۆ نموونە https://www.instagram.com/sl_.jewellery/',
  'settings.instagram.help':
    'شوێنی پەیوەندیی دڵنیاکراوە. هەموو دوگمەکانی «لە ئینستاگرام پرسیار بکە» ئەم پرۆفایلە دەکەنەوە؛ ناوی هەژمارەکەی سەر ماڵپەڕ لێرەوە وەردەگیرێت. دوای پاشەکەوتکردن لینکە گشتییەکە تاقی بکەرەوە.',
  'settings.about.label': 'ناساندن',
  'settings.about.help':
    'ناساندنێکی کورت و ڕاستەقینە بۆ فرۆشگای خشڵی دەستکرد، لە لاپەڕەی دەربارە و لاپەڕەی سەرەکی پیشان دەدرێت. ئەو زمانەی بە بەتاڵی بمێنێتەوە دەقی بنەڕەتی پیشان دەدات.',

  // ----- Accounts
  'users.singular': 'بەکارهێنەر',
  'users.plural': 'بەکارهێنەران',
  'users.help': 'هەژمارەکانی بەڕێوەبەر. تەنها خاوەن دەتوانێت هەژمارەکان بەڕێوە ببات.',
  'users.role.label': 'ڕۆڵ',
  'users.role.owner': 'خاوەن',
  'users.role.help': 'لە وەشانی یەکەمدا تەنها ڕۆڵی خاوەن هەیە.',
  'users.error.reset':
    'گۆڕینی وشەی نهێنی لە ڕێگەی ئیمەیڵەوە چالاک نییە. پەیوەندی بە چاودێری ماڵپەڕەکەوە بکە.',
  'users.error.lastOwner': 'دوایین هەژماری خاوەن ناسڕدرێتەوە.',
  'users.error.throttled_one':
    'هەوڵی چوونەژوورەوەی زۆر لەم تۆڕەوە کراوە. تکایە {count} خولەک چاوەڕێ بکە و دووبارە هەوڵ بدەرەوە.',
  'users.error.throttled_other':
    'هەوڵی چوونەژوورەوەی زۆر لەم تۆڕەوە کراوە. تکایە {count} خولەک چاوەڕێ بکە و دووبارە هەوڵ بدەرەوە.',

  // ----- Home (src/components/admin/Home.tsx)
  'home.hello': 'سڵاو',
  'home.helloName': 'سڵاو، {name}',
  'home.glance': 'فرۆشگاکەت بە کورتی.',
  'home.onSite_one': '{count} بەرهەم لەسەر ماڵپەڕە',
  'home.onSite_other': '{count} بەرهەم لەسەر ماڵپەڕن',
  'home.waiting_one': '، {count} چاوەڕێی بڵاوکردنەوەیە',
  'home.waiting_other': '، {count} چاوەڕێی بڵاوکردنەوەن',
  'home.addProduct': 'زیادکردنی بەرهەم',
  'home.openList': 'کردنەوەی لیست',
  'home.published': '{count} بڵاوکراوە',
  'home.drafts_one': '{count} چاوەڕێی بڵاوکردنەوە',
  'home.drafts_other': '{count} چاوەڕێی بڵاوکردنەوە',
  'home.unavailable': '{count} بەردەست نییە',
  'home.photosNote': 'یەک جار بار بکە، بۆ هەموو زمانەکان بەکاردێت',
  'home.categoriesNote': 'پۆلە چالاکەکان',
  'home.citiesNote': 'ئەو شارانەی کرێی گەیاندنیان پیشان دەدرێت',
  'home.settingsNote': 'ناو، لۆگۆ، لینکی Instagram و دەقی ناساندن',
  'home.sectionsNote': 'لە ماڵپەڕ پیشان دەدرێن',
  'home.customersNote': 'لە ماڵپەڕ پیشان دەدرێن',
  'home.customersHidden': 'بەشەکە لە ماڵپەڕ شاراوەیە',
  'home.viewSite': 'بینینی ماڵپەڕ',
  'home.viewSiteNote': 'فرۆشگا گشتییەکە لە تابێکی نوێ دەکاتەوە',
  'home.tipsAria': 'بڵاوکردنەوە چۆن کار دەکات',
  'home.tipsTitle': 'باشە بزانیت',
  'home.tip1':
    '<b>پاشەکەوتکردنی ڕەشنووس</b> بەرهەمەکە تایبەت دەهێڵێتەوە؛ <b>بڵاوکردنەوە</b> دەیخاتە سەر ماڵپەڕ. بڵاوکردنەوە ناو و وەسف بە هەر سێ زمانەکە، لانیکەم یەک وێنە و نرخی پێویستە.',
  'home.tip2':
    'هەر وێنەیەک یەک جار بار دەکرێت و بۆ هەموو زمانەکان هاوبەشە. وێنەکان JPEG، PNG یان WebP ن تا 3 MB.',
  'home.tip3':
    'بەرهەمێک بکە بە <b>بەردەست نییە</b> بۆ ئەوەی بە نیشانەیەکەوە دیار بمێنێت؛ بۆ لابردنی لە ماڵپەڕ <b>لابردن لە بڵاوکردنەوە</b> بەکاربهێنە.',

  // ----- Menu extras (src/components/admin/NavExtras.tsx)
  'nav.viewSite': 'بینینی ماڵپەڕ',
  'nav.appearance': 'ڕووکار',
  'nav.light': 'ڕووناک',
  'nav.dark': 'تاریک',
  'nav.auto': 'خۆکار',
  'nav.language': 'زمانی بەڕێوەبردن',

  // ----- Customer link copy bar (src/components/admin/CopyCustomerLink.tsx)
  'links.title': 'کۆپیکردنی لینکی کڕیار',
  'links.copied': 'لینکی {language} کۆپی کرا.',
  'links.copyFailed': 'کۆپیکردن لێرە بەردەست نییە. لینکی خوارەوە دیاری بکە:',
  'links.quickCopy': 'کۆپیکردنی لینکی کڕیار',
  'links.quickCopied': 'لینک کۆپی کرا',

  // ----- One-tap product list filters (src/components/admin/ProductFilterTabs.tsx)
  'products.filters.label': 'فلتەرە خێراکان',
  'products.filters.all': 'هەموو',
  'products.filters.drafts': 'ڕەشنووسەکان',
  'products.filters.unavailable': 'بەردەست نییە',
  'products.filters.sale': 'داشکاندن',
  'products.filters.featured': 'دیارکراوەکان',
}
