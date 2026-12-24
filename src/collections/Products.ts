import type { CollectionConfig, FieldAccess, PayloadRequest } from 'payload'

import { isOwnerUser, ownerOnly, publishedOrOwner } from '@/access'
import { translatedField } from '@/fields/translated'
import { adminLabel, adminText, requestLanguage } from '@/i18n/admin'
import { DEFAULT_LOCALE } from '@/i18n/config'
import { LIMITS, productBeforeChange, productBeforeValidate } from '@/hooks/products'
import { revalidateProductAfterChange, revalidateProductAfterDelete } from '@/hooks/revalidate'
import { SIMPLE_DOCUMENT_VIEW } from '@/lib/admin'
import { MAX_IQD, isValidIqd } from '@/lib/catalog/dinar'
import { validateSlug } from '@/lib/slug'
import { productQuickSwitchEndpoint } from '@/endpoints/productQuickSwitch'
import { productSimilarEndpoint } from '@/endpoints/productSimilar'

/**
 * Internal (derived) fields are readable by the owner and by the server-side catalog
 * layer, which flags its Local API calls with `context.catalogRead`. They are never
 * serialized to anonymous REST clients.
 */
const internalRead: FieldAccess = ({ req }) =>
  isOwnerUser(req.user) || req.context?.catalogRead === true

const ownerOnlyField: FieldAccess = ({ req }) => isOwnerUser(req.user)

/**
 * Products (spec section 5): exactly six business fields — name, category, photos,
 * description, priceIqd and isAvailable — plus internal publication fields. Drafts are
 * private; only published records are public.
 */
export const Products: CollectionConfig = {
  slug: 'products',
  labels: { singular: adminLabel('products.singular'), plural: adminLabel('products.plural') },
  admin: {
    ...SIMPLE_DOCUMENT_VIEW,
    group: adminLabel('group.catalog'),
    useAsTitle: 'adminTitle',
    defaultColumns: ['adminTitle', 'priceIqd', '_status', 'isAvailable', 'featured', 'category'],
    listSearchableFields: ['adminTitle'],
    description: adminLabel('products.help'),
    components: {
      beforeListTable: ['@/components/admin/ProductFilterTabs#ProductFilterTabs'],
    },
    preview: (doc) => {
      const slug = typeof doc?.slug === 'string' ? doc.slug : ''
      // A separate, never-cached route (src/app/(site)/[locale]/products/[slug]/preview).
      return slug ? `/${DEFAULT_LOCALE}/products/${slug}/preview` : null
    },
  },
  access: {
    read: publishedOrOwner,
    readVersions: ownerOnly,
    create: ownerOnly,
    update: ownerOnly,
    delete: ownerOnly,
  },
  versions: {
    drafts: {
      autosave: false,
      validate: false,
    },
    maxPerDoc: 10,
  },
  defaultSort: '-updatedAt',
  // One-tap Available / Featured from the list (A9, src/endpoints/productQuickSwitch.ts),
  // and "Make a similar piece" (src/endpoints/productSimilar.ts).
  endpoints: [productQuickSwitchEndpoint, productSimilarEndpoint],
  hooks: {
    beforeValidate: [productBeforeValidate],
    beforeChange: [productBeforeChange],
    afterChange: [revalidateProductAfterChange],
    afterDelete: [revalidateProductAfterDelete],
  },
  fields: [
    {
      // Live checklist of what publishing still needs (src/lib/catalog/publication.ts).
      name: 'publishChecklist',
      type: 'ui',
      admin: {
        components: { Field: '@/components/admin/PublishChecklist#PublishChecklist' },
        disableListColumn: true,
      },
    },
    // Three sections on one page (no tabs), so nothing is hidden on a phone. When the form is
    // wide enough (iPad landscape, computers) the details sit on the left and price and
    // availability, then photos, on the right (A12, `.sl-form-*` in custom.scss).
    {
      type: 'collapsible',
      label: adminLabel('products.section.basic'),
      admin: { initCollapsed: false, className: 'sl-form-basic' },
      fields: [
        {
          // Fills every empty language of the whole product at once (no data).
          name: 'translateAll',
          type: 'ui',
          admin: {
            components: { Field: '@/components/admin/TranslateAll#TranslateAll' },
            disableListColumn: true,
          },
        },
        translatedField({
          name: 'name',
          label: adminLabel('common.name'),
          maxLength: LIMITS.name,
          layout: 'row',
          description: adminLabel('products.name.help'),
        }),
        {
          name: 'category',
          type: 'relationship',
          relationTo: 'categories',
          label: adminLabel('products.category.label'),
          required: true,
          filterOptions: () => ({ isActive: { equals: true } }),
          admin: { description: adminLabel('products.category.help') },
        },
        translatedField({
          name: 'description',
          label: adminLabel('products.description.label'),
          type: 'textarea',
          maxLength: LIMITS.description,
          rows: 5,
          description: adminLabel('products.description.help'),
        }),
        {
          // Optional details shown as a short list on the product page (U8). Closed by
          // default: most pieces are fully described by the name, photos and description.
          // Filling one language is enough; the site shows it in every language until the
          // others are filled.
          type: 'collapsible',
          label: adminLabel('products.section.details'),
          admin: {
            initCollapsed: true,
            description: adminLabel('products.details.help'),
          },
          fields: [
            translatedField({
              name: 'material',
              label: adminLabel('products.material.label'),
              maxLength: LIMITS.detail,
              layout: 'row',
            }),
            translatedField({
              name: 'colour',
              label: adminLabel('products.colour.label'),
              maxLength: LIMITS.detail,
              layout: 'row',
            }),
            translatedField({
              name: 'size',
              label: adminLabel('products.size.label'),
              maxLength: LIMITS.detail,
              layout: 'row',
              description: adminLabel('products.size.help'),
            }),
            {
              name: 'madeToOrder',
              type: 'checkbox',
              label: adminLabel('products.madeToOrder.label'),
              defaultValue: false,
              admin: { description: adminLabel('products.madeToOrder.help') },
            },
          ],
        },
      ],
    },
    {
      type: 'collapsible',
      label: adminLabel('products.section.photos'),
      admin: { initCollapsed: false, className: 'sl-form-photos' },
      fields: [
        {
          name: 'photos',
          type: 'upload',
          relationTo: 'media',
          label: adminLabel('products.photos.label'),
          hasMany: true,
          minRows: LIMITS.photosMin,
          maxRows: LIMITS.photosMax,
          admin: {
            description: adminLabel('products.photos.help'),
            // Large pictures with Cover / Make cover / move / remove (A6); Payload's own
            // small list is hidden in custom.scss, its add buttons stay.
            components: { beforeInput: ['@/components/admin/PhotoGrid#PhotoGrid'] },
          },
        },
        {
          // Gemini drafts the name and description from the photos (no data).
          name: 'suggestFromPhotos',
          type: 'ui',
          admin: {
            components: { Field: '@/components/admin/SuggestFromPhotos#SuggestFromPhotos' },
            disableListColumn: true,
          },
        },
      ],
    },
    {
      type: 'collapsible',
      label: adminLabel('products.section.price'),
      admin: { initCollapsed: false, className: 'sl-form-price' },
      fields: [
        {
          name: 'priceIqd',
          type: 'number',
          label: adminLabel('products.price.label'),
          required: true,
          min: 1,
          max: MAX_IQD,
          validate: (value: unknown, { req }: { req: PayloadRequest }) =>
            isValidIqd(value) ? true : adminText(requestLanguage(req), 'products.price.invalid'),
          admin: {
            description: adminLabel('products.price.help'),
            components: {
              Field: '@/components/admin/PriceIqdField#PriceIqdField',
              Cell: '@/components/admin/PriceIqdCell#PriceIqdCell',
            },
          },
        },
        {
          // The price before a sale: filled means "on sale". `priceIqd` stays what the
          // customer pays, so sorting, price filters and Google need no special case.
          name: 'oldPriceIqd',
          type: 'number',
          label: adminLabel('products.oldPrice.label'),
          min: 1,
          max: MAX_IQD,
          admin: {
            description: adminLabel('products.oldPrice.help'),
            components: {
              Field: '@/components/admin/OldPriceField#OldPriceField',
              Cell: '@/components/admin/PriceIqdCell#PriceIqdCell',
            },
          },
        },
        {
          name: 'isAvailable',
          type: 'checkbox',
          label: adminLabel('products.available.label'),
          required: true,
          defaultValue: false,
          admin: {
            description: adminLabel('products.available.help'),
            components: { Cell: '@/components/admin/QuickSwitchCell#AvailableSwitchCell' },
          },
        },
        {
          name: 'featured',
          type: 'checkbox',
          label: adminLabel('products.featured.label'),
          defaultValue: false,
          admin: {
            description: adminLabel('products.featured.help'),
            components: { Cell: '@/components/admin/QuickSwitchCell#FeaturedSwitchCell' },
          },
        },
        {
          // How many of the home page's featured places are used (P3-11; no data).
          name: 'featuredPlaces',
          type: 'ui',
          admin: {
            components: { Field: '@/components/admin/FeaturedPlaces#FeaturedPlaces' },
            disableListColumn: true,
          },
        },
      ],
    },
    {
      // Customer links, post text for Instagram and "Make a similar piece" (no data).
      type: 'collapsible',
      label: adminLabel('products.section.share'),
      admin: { initCollapsed: false, className: 'sl-form-share' },
      fields: [
        {
          name: 'customerLinks',
          type: 'ui',
          admin: {
            components: { Field: '@/components/admin/CopyCustomerLink#CopyCustomerLink' },
            disableListColumn: true,
          },
        },
        {
          name: 'instagramCaption',
          type: 'ui',
          admin: {
            components: { Field: '@/components/admin/InstagramCaption#InstagramCaption' },
            disableListColumn: true,
          },
        },
        {
          name: 'similarPiece',
          type: 'ui',
          admin: {
            components: { Field: '@/components/admin/SimilarPiece#SimilarPiece' },
            disableListColumn: true,
          },
        },
      ],
    },
    {
      // Web address, shared by all languages: generated from the English name while the
      // product is unpublished, frozen from the first publication (src/hooks/slugs.ts).
      // Client values are discarded by the beforeValidate hook.
      name: 'slug',
      type: 'text',
      unique: true,
      index: true,
      validate: validateSlug,
      admin: { hidden: true },
    },
    {
      // First publication date ("Newest" sorting); set by the hooks, not shown.
      name: 'publishedAt',
      type: 'date',
      index: true,
      admin: { hidden: true },
    },
    {
      name: 'updatedBy',
      type: 'relationship',
      relationTo: 'users',
      access: { read: ownerOnlyField, update: () => false },
      admin: { hidden: true },
    },
    // Derived fields: written by hooks, never by clients (spec section 5).
    {
      // List/picker title: "English name · Kurdish name" (see adminTitleFrom).
      name: 'adminTitle',
      type: 'text',
      label: adminLabel('common.title'),
      index: true,
      access: { create: () => false, update: () => false },
      admin: {
        hidden: true,
        // The list shows the cover photo before the title (A8).
        components: { Cell: '@/components/admin/ProductTitleCell#ProductTitleCell' },
      },
    },
    {
      name: 'searchText',
      type: 'text',
      index: true,
      access: { read: internalRead, create: () => false, update: () => false },
      admin: { hidden: true },
    },
    {
      name: 'normalizedName',
      type: 'text',
      index: true,
      access: { read: internalRead, create: () => false, update: () => false },
      admin: { hidden: true },
    },
  ],
}
