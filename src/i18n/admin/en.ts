/**
 * The admin's own words (labels, help texts, messages and the custom screens), in
 * English. Arabic and Kurdish live next to this file with exactly the same keys; Payload's
 * built-in words (Save, Publish, Filters…) come from @payloadcms/translations and
 * ./payload-ckb.ts. Placeholders are written {name}. Keys ending in _one / _other are the
 * singular and plural of the same sentence (see `adminCount` in ./index.ts).
 */
export const en = {
  // ----- Navigation groups and shared words
  'group.catalog': 'Catalog',
  'group.administration': 'Administration',
  'common.title': 'Title',
  'common.name': 'Name',
  'common.sortOrder': 'Sort order',
  'common.active': 'Active',
  'common.hidden': 'Hidden',
  'common.lowerFirst': 'Lower numbers appear first.',
  'common.listSeparator': ', ',

  // ----- Language names: inputs of translated fields, and messages naming a language
  'input.ckb': 'Kurdish (کوردی)',
  'input.ar': 'Arabic (العربية)',
  'input.en': 'English',
  'language.ckb': 'Sorani Kurdish (ckb)',
  'language.ar': 'Arabic (ar)',
  'language.en': 'English (en)',
  'languageShort.ckb': 'Kurdish',
  'languageShort.ar': 'Arabic',
  'languageShort.en': 'English',

  // ----- Products
  'products.singular': 'Product',
  'products.plural': 'Products',
  'products.help':
    'Save Draft keeps a product private. Publish puts it on the website; that needs the name and description in all three languages, at least one photo and a price.',
  'products.section.basic': 'Basic details',
  'products.section.photos': 'Photos',
  'products.section.price': 'Price and availability',
  'products.name.help': 'Product name in each language (1 to 160 characters).',
  'products.category.label': 'Category',
  'products.category.help': 'Exactly one active category.',
  'products.description.label': 'Description',
  'products.description.help':
    'Plain text describing the actual handmade item, in each language (1 to 5000 characters).',
  'products.section.details': 'More details (optional)',
  'products.details.help':
    'Material, colour, length or size, made to order. Shown as a short list on the product page; leave empty what does not apply. One language is enough to start.',
  'products.material.label': 'Material',
  'products.colour.label': 'Colour',
  'products.size.label': 'Length or size',
  'products.size.help': 'For example: 45 cm chain, adjustable ring, 2 cm drop.',
  'products.madeToOrder.label': 'Made to order',
  'products.madeToOrder.help': 'Tick when you make this piece after someone orders it.',
  'translate.lang.ckb': 'Kurdish',
  'translate.lang.ar': 'Arabic',
  'translate.lang.en': 'English',
  'translate.from': 'Translate from {language}',
  'translate.replaceFrom': 'Redo the others from {language}',
  'translate.fills': 'Fills: {languages}',
  'translate.replaces': 'Replaces: {languages}',
  'translate.working': 'Translating…',
  'translate.done': 'Filled by machine translation: {languages}. Please read it before publishing.',
  'translate.undo': 'Undo',
  'translate.error.notConfigured':
    "Translation is not switched on yet. It needs a free key on the website's hosting (see “Translate button” in the operations notes).",
  'translate.error.quota':
    'The free translation allowance for today is used up. Please type the translation, or try again tomorrow.',
  'translate.error.failed': 'The translation did not work this time. Please try again.',
  'suggest.button': 'Suggest name and description from the photos',
  'suggest.replace': 'Suggest new wording from the photos',
  'suggest.fillsHelp': 'Fills the empty name and description boxes in every language.',
  'suggest.replaceHelp': 'Replaces the name and description in every language (you can undo).',
  'suggest.needPhoto': 'Add a photo, and a name and description can be written for you from it.',
  'suggest.working': 'Looking at the photos…',
  'suggest.done': 'Written from the photos. Please read and correct it before publishing.',
  'suggest.error.notConfigured':
    "Suggestions are not switched on yet. They need a free key on the website's hosting (see “Translate button” in the operations notes).",
  'suggest.error.quota':
    'The free allowance for today is used up. Please write it yourself, or try again tomorrow.',
  'suggest.error.noPhoto':
    'The photos could not be opened. Wait until they finish uploading, then try again.',
  'suggest.error.failed': 'That did not work this time. Please try again.',
  'ai.by': 'Written by {provider}.',
  'ai.fellBack': '{tried} did not answer, so {used} was used.',
  'ai.error.noCredit':
    'Claude has no credit left (top it up in the Anthropic console), and the other did not answer. Please try again later, or write it yourself.',
  'adjust.open': 'Adjust photo',
  'adjust.again': 'Adjust again',
  'adjust.edited': 'Adjusted.',
  'adjust.loading': 'Opening the photo…',
  'adjust.failed': 'This photo could not be opened for adjusting. It will be uploaded as it is.',
  'adjust.preview': 'The photo with your adjustments',
  'adjust.compare': 'Hold to compare',
  'adjust.showingOriginal': 'Original',
  'adjust.quick': 'Quick fixes',
  'adjust.auto': 'Auto-improve',
  'adjust.brighter': 'Brighter',
  'adjust.darker': 'Darker',
  'adjust.warmer': 'Warmer (gold)',
  'adjust.cooler': 'Cooler (silver)',
  'adjust.moreColour': 'More colour',
  'adjust.turn': 'Turn',
  'adjust.shape': 'Shape',
  'adjust.crop.original': 'Whole photo',
  'adjust.crop.square': 'Square',
  'adjust.crop.portrait': 'Portrait 4:5',
  'adjust.brightness': 'Brightness',
  'adjust.contrast': 'Contrast',
  'adjust.saturation': 'Colour',
  'adjust.warmth': 'Warmth',
  'adjust.straighten': 'Straighten',
  'adjust.use': 'Use this photo',
  'adjust.saving': 'Preparing…',
  'adjust.reset': 'Start over',
  'adjust.cancel': 'Cancel',
  'products.section.share': 'Share and copy',
  'translateAll.lead': 'Some languages are empty in: {fields}. Fill them all at once:',
  'translateAll.nothingLeft': 'Every language is filled.',
  'translateAll.button': 'Translate the whole product',
  'translateAll.working': 'Translating {done} of {total}…',
  'translateAll.done': 'Filled by machine translation: {fields}. Please read it before publishing.',
  'translateAll.field.name': 'name',
  'translateAll.field.description': 'description',
  'translateAll.field.material': 'material',
  'translateAll.field.colour': 'colour',
  'translateAll.field.size': 'size',
  'caption.needsName': 'Write the name first: the Instagram post text is made from it.',
  'caption.languages': 'Languages in the post',
  'caption.textLabel': 'Post text for Instagram',
  'caption.noLink': 'The link to the piece is added once it is published.',
  'caption.copy': 'Copy the post text',
  'caption.copied': 'Copied. Paste it into Instagram.',
  'caption.copyFailed':
    'It could not be copied automatically. The text is selected: copy it from the box.',
  'caption.write': 'Write a livelier version',
  'caption.working': 'Writing…',
  'caption.plain': 'Back to the plain text',
  'caption.written':
    'Livelier wording written; the price and link are added exactly. Read it before posting.',
  'caption.error.notConfigured':
    "Post writing is not switched on yet. It needs a free key on the website's hosting (see “Translate button” in the operations notes).",
  'caption.error.quota':
    'The free allowance for today is used up. The plain text above still works, or try again tomorrow.',
  'caption.error.failed': 'That did not work this time. Please try again.',
  'similar.help':
    'Adding a matching piece or another colour? Start from this one: same category, price, wording and details. Then change the name and add its photos.',
  'similar.button': 'Make a similar piece',
  'similar.working': 'Making a copy…',
  'similar.saveFirst': 'Save your changes first: the copy is made from the saved piece.',
  'similar.failed': 'The copy could not be made. Please try again.',
  'featured.used': '{used} of the {places} featured places on the home page are used.',
  'featured.free': '{used} of the {places} featured places on the home page are used.',
  'featured.tooMany':
    '{used} pieces are featured, but the home page shows only the {places} newest. Turn one off to choose which ones show.',
  'featured.full':
    'All {places} featured places are used: featuring this piece hides the oldest featured one from the home page.',
  'featured.homeWarning':
    '{count} pieces are featured, but the home page shows only the {places} newest.',
  'featured.seeThem': 'See the featured pieces',
  'mostAsked.title': 'Most asked about',
  'mostAsked.help':
    'Pieces whose “Enquire on Instagram” was tapped most in the last {days} days. Each visitor counts once a day per piece.',
  'mostAsked.count_one': '{count} enquiry',
  'mostAsked.count_other': '{count} enquiries',
  'mostAsked.unavailable': 'Shown as Unavailable',
  'products.photos.label': 'Photos',
  'products.photos.help':
    'The first photo is the cover. Photos are shared by all three languages, so each image is uploaded once.',
  'products.price.label': 'Price (IQD)',
  'products.price.help':
    'One shared price in whole Iraqi dinars for all languages, e.g. 25000. Stored exactly as entered.',
  'products.price.invalid':
    'Enter a positive whole Iraqi dinar amount without decimals (maximum 999,999,999).',
  'products.oldPrice.label': 'Price before the sale (IQD)',
  'products.oldPrice.help':
    'Optional. To put this piece on sale, enter the price before the sale here and the new, lower price in the Price box. The old price is shown crossed out.',
  'products.oldPrice.none': 'Not on sale',
  'products.oldPrice.onSale': 'On sale: {old} crossed out, customers pay {price}',
  'products.oldPrice.needsPrice': 'Enter the new price in the Price box too.',
  'products.oldPrice.end': 'End the sale (back to the old price)',
  'products.available.label': 'Available',
  'products.available.help':
    'Available or Unavailable is a public label. Unavailable products stay visible; use Unpublish to hide a product.',
  'products.featured.label': 'Featured',
  'products.featured.help':
    'Show on the home page: in the slideshow at the top (needs a photo) and in the Featured pieces row. Up to eight, newest first.',
  'products.badge.available': 'Available',
  'products.badge.unavailable': 'Unavailable',
  'products.badge.featured': 'Featured',
  'products.badge.notFeatured': '—',
  'products.untitled': 'Untitled product',
  // Server checks (src/hooks/products.ts)
  'products.error.name': 'Name is missing or too long in {language}.',
  'products.error.description': 'Description is missing or too long in {language}.',
  'products.error.slug': 'The web address could not be generated. Save the product again.',
  'products.error.category': 'Choose exactly one active category.',
  'products.error.categoryGone': 'The selected category no longer exists.',
  'products.error.categoryInactive':
    'The selected category is inactive. Activate it or choose another category.',
  'products.error.photos': 'Add between {min} and {max} photos. The first photo is the cover.',
  'products.error.photoGone': 'Photo {number} no longer exists.',
  'products.error.price': 'Enter a positive whole Iraqi dinar price (1 to 999,999,999).',
  'products.error.priceDraft':
    'Enter a positive whole Iraqi dinar amount without decimals (1 to 999,999,999).',
  'products.error.oldPrice':
    'The old price must be higher than the current price. To end the sale, clear it.',
  'products.error.availability': 'Choose Available or Unavailable explicitly.',

  // ----- Publishing checklist (src/components/admin/PublishChecklist.tsx)
  'checklist.aria': 'Publishing checklist',
  'checklist.complete': 'Complete — publishing will update the website',
  'checklist.ready': 'Ready to publish',
  'checklist.todo_one': '{count} thing to fill in before publishing',
  'checklist.todo_other': '{count} things to fill in before publishing',
  'checklist.hint': 'You can Save Draft at any time; Publish needs every item above.',
  'checklist.name': 'Name in all three languages',
  'checklist.description': 'Description in all three languages',
  'checklist.category': 'A category',
  'checklist.photos': '{min}–{max} photos',
  'checklist.price': 'A price in whole dinars',
  'checklist.availability': 'Available or unavailable',
  'checklist.missingIn': 'missing in {languages}',
  'checklist.chooseOne': 'choose one',
  'checklist.addPhoto': 'add at least one photo',
  'checklist.removePhotos': 'remove {count}',
  'checklist.enterPrice': 'enter a whole number from 1 to 999,999,999',
  'checklist.tickAvailable': 'tick or untick Available',

  // ----- Categories
  'categories.singular': 'Category',
  'categories.plural': 'Categories',
  'categories.help':
    'Flat list of categories, e.g. Necklaces, Bracelets, Rings. A category needs all three names before it can be activated. Deactivate instead of deleting when products still use it.',
  'categories.name.help':
    'The category name in each language (1 to 80 characters). All three are needed before the category can be activated.',
  'categories.active.help':
    'Inactive categories are hidden from the public site and cannot be chosen for products. Activation requires all three names.',
  'categories.error.activate':
    'Cannot activate this category: the name is missing in {languages}. Fill in the missing name(s) above, or untick Active to save it inactive.',
  'categories.error.inUse_one':
    'This category is used by {count} product including drafts (e.g. {examples}). Reassign those products to another category first, or deactivate the category instead of deleting it.',
  'categories.error.inUse_other':
    'This category is used by {count} products including drafts (e.g. {examples}). Reassign those products to another category first, or deactivate the category instead of deleting it.',
  'categories.error.published_one':
    'This category cannot be deactivated while {count} published product uses it (e.g. {examples}). Unpublish or reassign those products first.',
  'categories.error.published_other':
    'This category cannot be deactivated while {count} published products use it (e.g. {examples}). Unpublish or reassign those products first.',

  // ----- Delivery cities
  'cities.singular': 'Delivery city',
  'cities.plural': 'Delivery cities',
  'cities.help':
    'Cities and their delivery fees in whole Iraqi dinars. Fees are information only; they are never added to product prices. Only active cities appear on the website.',
  'cities.name.help':
    'The city name in each language (1 to 100 characters). All three are needed before the city can be activated.',
  'cities.fee.label': 'Delivery fee (IQD)',
  'cities.fee.help':
    'Current delivery charge for this city in whole dinars, e.g. 5000. Enter 0 only for intentional free delivery.',
  'cities.fee.invalid': 'Enter a whole Iraqi dinar amount without decimals (0 to 999,999,999).',
  'cities.fee.zeroHint': 'Fee 0: shown on the website as Free delivery once confirmed below.',
  'cities.fee.free': 'Free delivery (IQD 0)',
  'cities.fee.missing': '— (missing fee)',
  'cities.free.label': 'Delivery to this city is free (fee 0) — confirmed',
  'cities.free.help':
    'Required when the fee is 0, so free delivery is never shown by accident. The website then displays "Free delivery".',
  'cities.sort.help': 'Lower numbers appear first in the city list.',
  'cities.active.help':
    'Only active cities are shown on the website. Activation requires all three names and a valid fee.',
  'cities.error.duplicate':
    'A city named "{name}" already exists in {language}. Edit that city instead.',
  'cities.error.activate':
    'Cannot activate this city: {reasons}. You can save it inactive in the meantime.',
  'cities.error.reasonName': 'the name is missing in {languages} (fill it in above)',
  'cities.error.reasonFee':
    'the delivery fee is missing or invalid (whole Iraqi dinars, 0 to 999,999,999); a missing fee cannot be published',
  'cities.error.reasonFree':
    'the fee is 0, so tick the checkbox confirming that delivery to this city is intentionally free (or enter the real fee)',
  'cities.error.reasonSeparator': '; ',

  // ----- Dinar inputs (src/components/admin/DinarField.tsx)
  'dinar.negative': 'The amount cannot be negative.',
  'dinar.fraction': 'Enter whole dinars only, without decimals.',
  'dinar.tooLarge': 'The maximum amount is 999,999,999.',
  'dinar.zero': 'The price must be greater than zero.',
  'dinar.digits': 'Enter digits only, e.g. 25000.',
  'dinar.shownAs': 'Shown on the website as {amount}',
  'dinar.none': 'No amount stored yet',

  // ----- Sections (src/collections/Sections.ts, src/components/admin/SectionPieces.tsx)
  'sections.singular': 'Section',
  'sections.plural': 'Sections',
  'sections.help':
    'Your own groups of pieces, such as “Valentine” or “Gifts”. Name a section and put pieces in it; you can add, remove or rename at any time. Each one shows on the home page and has its own link to share.',
  'sections.untitled': 'Untitled section',
  'sections.name.help':
    'For example “Valentine”. All three languages are needed to show it on the website: write one and use Translate for the others.',
  'sections.active.label': 'Show on the website',
  'sections.active.help':
    'Untick to hide the section without losing its pieces, for example until next year.',
  'sections.error.activate':
    'The section name is missing in {languages}. Fill it in, or untick “Show on the website” to save it hidden.',
  'sections.pieces.label': 'Pieces in this section',
  'sections.pieces.none':
    'No pieces yet. The section appears on the website once it has a published piece.',
  'sections.pieces.hint':
    'The home page shows the first {count}; the section’s own page shows them all. Hold a row and drag it, or use the arrows. Press Save when you are done.',
  'sections.pieces.add': 'Add or remove pieces',
  'sections.pieces.done': 'Done choosing',
  'sections.pieces.search': 'Search your pieces',
  'sections.pieces.tap': 'Tap a piece to put it in the section; tap it again to take it out.',
  'sections.pieces.noMatch': 'No piece matches.',
  'sections.pieces.noProducts': 'There are no products yet. Add a product first.',
  'sections.pieces.unpublished': 'Not published',
  'sections.pieces.remove': 'Take {name} out of the section',
  'sections.pieces.loading': 'Loading your pieces…',
  'sections.pieces.loadFailed':
    'Your pieces could not be loaded. Nothing in the section was changed.',
  'sections.pieces.retry': 'Try again',

  // ----- Happy customers (src/collections/Customers.ts, src/components/admin/CustomersSection.tsx)
  'customers.singular': 'Happy customer',
  'customers.plural': 'Happy customers',
  'customers.help':
    'Photos and short comments from customers, for the home page and the product pages. Only add what the customer agreed to share.',
  'customers.photo.label': 'Photo (optional)',
  'customers.photo.help': 'Add a photo, a comment or both.',
  'customers.comment.label': 'Comment (optional)',
  'customers.comment.help':
    'What the customer said. One language is enough: visitors in the other languages see it as it was written.',
  'customers.name.label': 'Name (optional)',
  'customers.name.help':
    'Shown under the comment, for example “Shilan, Erbil”. Leave it empty to keep the customer anonymous.',
  'customers.product.label': 'Piece they bought (optional)',
  'customers.product.help': 'Linked under the comment, and shown first on that piece’s page.',
  'customers.active.label': 'Show on the website',
  'customers.active.help': 'Untick to hide this one without deleting it.',
  'customers.error.empty': 'Add a photo or a comment first.',
  'customers.section.title': 'Happy customers section',
  'customers.section.on': 'Shown on the website',
  'customers.section.off': 'Hidden from the website',
  'customers.section.hintOn':
    'The home page shows the first {home} and each product page {product}. Use Change order to choose which.',
  'customers.section.hintEmpty':
    'Nothing shows yet. The section appears once there is a customer to show.',
  'customers.section.hintOff': 'Visitors do not see this section. The customers below are kept.',

  // ----- Photos
  'media.singular': 'Photo',
  'media.plural': 'Photos',
  'media.help':
    'Product photos and the shop logo. Upload each image once: the same file is used in all three languages. JPEG, PNG or WebP up to 3 MB and 20 megapixels.',
  'media.alt.label': 'Image description (optional)',
  'media.alt.help':
    'Optional, one text for all languages: a short description for screen readers and search engines, e.g. "Silver star necklace on a white background". Leave it empty and the product name is used automatically.',
  'media.error.tooLarge':
    'This image is larger than {limit} MB{approx}, so it was not saved. Photos chosen in the admin are normally reduced automatically before upload; if this one was not, use a smaller copy (export it as a JPEG or resize it) and upload again.',
  'media.error.tooLargeApprox': ' (about {size} MB)',
  'media.error.type':
    'Only JPEG, PNG and WebP images are accepted. The file content did not match an allowed image type.',
  'media.error.decode':
    'The image could not be decoded. Please upload a valid JPEG, PNG or WebP file.',
  'media.error.dimensions': 'The image dimensions could not be read.',
  'media.error.pixels':
    'This image is {width} × {height} pixels, more than {limit} megapixels, so it was not saved. Resize it (for example to 3000 pixels on the longer side) and upload again.',
  'media.error.process': 'The image could not be processed. Please try a different file.',
  'media.error.inUse':
    'This image is still used by {list}. Remove it from those records first, then delete it.',
  'media.ref.product': 'product "{name}"',
  'media.ref.logo': 'the shop logo',
  'media.ref.customer': 'happy customer "{name}"',
  'media.card.noDescription': 'No description',
  'media.preview.label': 'Photo',

  // ----- Change order of categories, cities and customers (src/components/admin/ReorderList.tsx)
  'reorder.open': 'Change order',
  'reorder.title': 'Change the order',
  'reorder.hint':
    'The site shows them in this order. Hold a row and drag it, or use the arrows, then save.',
  'reorder.dragLabel': '{name}: hold and drag to move it',
  'reorder.moveUp': 'Move {name} up',
  'reorder.moveDown': 'Move {name} down',
  'reorder.save': 'Save order',
  'reorder.cancel': 'Cancel',
  'reorder.saved': 'Order saved. The site shows the new order.',
  'reorder.failed': 'Not saved. Check the connection and try again.',
  'reorder.changed':
    'The list changed meanwhile and has been reloaded. Arrange it again, then save.',
  'reorder.loadFailed': 'The list could not be loaded. Check the connection and try again.',

  // ----- One-tap switches in the products list (src/components/admin/QuickSwitchCell.tsx)
  'quick.availableLabel': 'Available on the site: {name}',
  'quick.featuredLabel': 'Featured on the home page: {name}',
  'quick.notFeatured': 'Not featured',
  'quick.savedDraft': 'Saved in the draft. It shows on the site once the product is published.',
  'quick.failed': 'Not saved. Check the connection and try again.',

  // ----- Needs attention on the admin home (src/components/admin/NeedsAttention.tsx)
  'attention.title': 'Needs attention',
  'attention.allClear': 'Nothing needs attention: every product is published and available.',
  'attention.drafts': 'Not published',
  'attention.draftsCount_one': '{count} product',
  'attention.draftsCount_other': '{count} products',
  'attention.unavailable': 'Shown as Unavailable',
  'attention.unavailableCount_one': '{count} product',
  'attention.unavailableCount_other': '{count} products',
  'attention.recent': 'Recently edited',
  'attention.notOnSite': 'Not on the site yet',
  'attention.liveWithChanges': 'On the site, with unpublished changes',
  'attention.needs': 'needs: {items}',
  'attention.ready': 'ready to publish',
  'attention.published': 'Published',
  'attention.draft': 'Draft',
  'attention.seeAll': 'See all',
  'attention.allProducts': 'All products',

  // ----- How long ago (admin home)
  'time.justNow': 'just now',
  'time.minutesAgo_one': '{count} minute ago',
  'time.minutesAgo_other': '{count} minutes ago',
  'time.hoursAgo_one': '{count} hour ago',
  'time.hoursAgo_other': '{count} hours ago',
  'time.daysAgo_one': 'yesterday',
  'time.daysAgo_other': '{count} days ago',

  // ----- Product photo grid (src/components/admin/PhotoGrid.tsx) and list thumbnails
  'photos.none': 'No photo',
  'photos.missing': 'Photo not found',
  'photos.loading': 'Loading…',
  'photos.hint': 'Use the buttons under each photo, or hold a photo and drag it.',
  'photos.number': 'Photo {number}',
  'photos.dragLabel': 'Photo {number}: hold and drag to move it',
  'photos.cover': 'Cover',
  'photos.makeCover': 'Make cover',
  'photos.moveEarlier': 'Move photo {number} earlier',
  'photos.moveLater': 'Move photo {number} later',
  'photos.edit': 'Edit the description of photo {number}',
  'photos.remove': 'Remove photo {number} from this product',

  // ----- Photo preparation (src/components/admin/PhotoPrep.tsx)
  'photo.uploading': 'Uploading',
  'photo.uploadProgress': '{loaded} of {total}',
  'photo.sending': 'Sending the photo…',
  'photo.preparing': 'Preparing the photo…',
  'photo.reducing': 'Reducing {size} for a quick upload.',
  'photo.ready': 'Ready to upload — {size}',
  'photo.reduced':
    'Reduced from {fromWidth} × {fromHeight} ({fromSize}) to {width} × {height}. The website never shows photos larger than this.',
  'photo.goodSize': 'This photo is already a good size.',
  'photo.failedTitle': 'Could not reduce this photo here',
  'photo.failed':
    '{reason}. It will be uploaded as it is; if it is too large the server will say so.',
  'photo.failedReason': 'The photo could not be prepared',

  // ----- Shop settings
  'settings.label': 'Shop settings',
  'settings.help':
    'Public shop name, logo, Instagram destination and the introduction text. Changes are live on the next page request.',
  'settings.tab.identity': 'Identity',
  'settings.tab.instagram': 'Instagram',
  'settings.tab.introduction': 'Introduction',
  'settings.publicName.label': 'Public name',
  'settings.logo.label': 'Logo',
  'settings.logo.help':
    'Optional replacement logo image. Leave empty to use the built-in Starlight logo files.',
  'settings.defaultLocale.label': 'Default language',
  'settings.defaultLocale.help': 'Language shown when a visitor opens the site root.',
  'settings.instagram.label': 'Instagram profile URL',
  'settings.instagram.invalid':
    'Enter the full HTTPS profile address on instagram.com, e.g. https://www.instagram.com/sl_.jewellery/',
  'settings.instagram.help':
    'The confirmed contact destination. Every "Enquire on Instagram" action opens this profile; the handle shown on the site is taken from it. Test the public link after saving.',
  'settings.about.label': 'Introduction',
  'settings.about.help':
    'Short factual introduction to the handmade jewellery shop, shown on the About page and the home page. A language left empty shows the built-in text.',

  // ----- Accounts
  'users.singular': 'User',
  'users.plural': 'Users',
  'users.help': 'Administrator accounts. Only the owner can manage accounts.',
  'users.role.label': 'Role',
  'users.role.owner': 'Owner',
  'users.role.help': 'Only the owner role exists in the first release.',
  'users.error.reset': 'Password reset by email is not enabled. Contact the site maintainer.',
  'users.error.lastOwner': 'The last owner account cannot be deleted.',
  'users.error.throttled_one':
    'Too many sign-in attempts from this network. Please wait {count} minute and try again.',
  'users.error.throttled_other':
    'Too many sign-in attempts from this network. Please wait {count} minutes and try again.',

  // ----- Home (src/components/admin/Home.tsx)
  'home.hello': 'Hello',
  'home.helloName': 'Hello, {name}',
  'home.glance': 'Your shop at a glance.',
  'home.onSite_one': '{count} product is on the website',
  'home.onSite_other': '{count} products are on the website',
  'home.waiting_one': ', {count} waiting to be published',
  'home.waiting_other': ', {count} waiting to be published',
  'home.addProduct': 'Add a product',
  'home.openList': 'Open the list',
  'home.published': '{count} published',
  'home.drafts_one': '{count} waiting to publish',
  'home.drafts_other': '{count} waiting to publish',
  'home.unavailable': '{count} unavailable',
  'home.photosNote': 'Upload once, used in every language',
  'home.categoriesNote': 'Active categories',
  'home.citiesNote': 'Cities with a delivery fee shown',
  'home.settingsNote': 'Name, logo, Instagram link and the introduction text',
  'home.sectionsNote': 'Shown on the website',
  'home.customersNote': 'Shown on the website',
  'home.customersHidden': 'The section is hidden from the website',
  'home.viewSite': 'View the website',
  'home.viewSiteNote': 'Opens the public shop in a new tab',
  'home.tipsAria': 'How publishing works',
  'home.tipsTitle': 'Good to know',
  'home.tip1':
    '<b>Save Draft</b> keeps a product private; <b>Publish</b> puts it on the website. Publishing needs the name and description in all three languages, at least one photo and a price.',
  'home.tip2':
    'Each photo is uploaded once and shared by all languages. Photos are JPEG, PNG or WebP up to 3 MB.',
  'home.tip3':
    'Mark a product <b>Unavailable</b> to keep it visible with a label; use <b>Unpublish</b> to remove it from the website.',

  // ----- Menu extras (src/components/admin/NavExtras.tsx)
  'nav.viewSite': 'View the website',
  'nav.appearance': 'Appearance',
  'nav.light': 'Light',
  'nav.dark': 'Dark',
  'nav.auto': 'Auto',
  'nav.language': 'Admin language',

  // ----- Customer link copy bar (src/components/admin/CopyCustomerLink.tsx)
  'links.title': 'Copy customer link',
  'links.copied': '{language} link copied.',
  'links.copyFailed': 'Copy is not available here. Select the link below:',
  'links.quickCopy': 'Copy customer link',
  'links.quickCopied': 'Link copied',

  // ----- One-tap product list filters (src/components/admin/ProductFilterTabs.tsx)
  'products.filters.label': 'Quick filters',
  'products.filters.all': 'All',
  'products.filters.drafts': 'Drafts',
  'products.filters.unavailable': 'Unavailable',
  'products.filters.sale': 'On sale',
  'products.filters.featured': 'Featured',
} as const

export type AdminKey = keyof typeof en
export type AdminDictionary = Record<AdminKey, string>
