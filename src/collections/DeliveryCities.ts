import type { CollectionConfig, PayloadRequest } from 'payload'
import { APIError, ValidationError } from 'payload'

import { activeOrOwner, ownerOnly } from '@/access'
import { translatedField } from '@/fields/translated'
import {
  type Translations,
  adminTitleFrom,
  mergeTranslations,
  missingLocales,
  trimTranslations,
} from '@/hooks/localized'
import { revalidateAfterChange, revalidateAfterDelete } from '@/hooks/revalidate'
import { adminLabel, adminText, requestLanguage } from '@/i18n/admin'
import { LOCALES } from '@/i18n/config'
import { SIMPLE_DOCUMENT_VIEW } from '@/lib/admin'
import { MAX_IQD, isValidIqd } from '@/lib/catalog/dinar'
import { normalizeForSearch } from '@/lib/catalog/normalize'
import { reorderEndpoint } from '@/endpoints/reorder'
import { placeLastOnCreate } from '@/lib/reorder'

export const CITY_NAME_MAX = 100

/**
 * Delivery cities (spec sections 6 and 8): one saved whole-dinar fee per city, shown on
 * the home page independently of products. Only active cities are public. A city can be
 * saved incomplete while inactive; activation requires all three names and a valid fee,
 * and a zero fee must be confirmed as intentional free delivery.
 */
export const DeliveryCities: CollectionConfig = {
  // REST slug "cities": the public fixed-projection endpoint is GET /api/delivery-cities.
  slug: 'cities',
  labels: { singular: adminLabel('cities.singular'), plural: adminLabel('cities.plural') },
  admin: {
    ...SIMPLE_DOCUMENT_VIEW,
    group: adminLabel('group.catalog'),
    useAsTitle: 'adminTitle',
    defaultColumns: ['adminTitle', 'feeIqd', 'isActive'],
    // Arranged with "Change order" above the list (A11) instead of typing numbers.
    components: {
      beforeListTable: [
        {
          path: '@/components/admin/ReorderList#ReorderList',
          clientProps: { collection: 'cities' },
        },
      ],
    },
    listSearchableFields: ['adminTitle'],
    description: adminLabel('cities.help'),
  },
  access: {
    read: activeOrOwner,
    create: ownerOnly,
    update: ownerOnly,
    delete: ownerOnly,
  },
  defaultSort: 'sortOrder',
  endpoints: [reorderEndpoint('cities')],
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (!data) {
          return data
        }
        trimTranslations(data.name)
        return data
      },
    ],
    beforeChange: [
      placeLastOnCreate('cities'),
      async ({ data, originalDoc, req }) => {
        const id = originalDoc?.id
        const lang = requestLanguage(req)
        const names = mergeTranslations(originalDoc?.name, data.name)
        data.adminTitle = adminTitleFrom(names, 'Untitled city')

        // Normalized names per language; duplicates are rejected per language here and
        // by a database unique index.
        const normalizedNames: Translations = {}
        for (const locale of LOCALES) {
          const value = names[locale]
          normalizedNames[locale] =
            typeof value === 'string' && value.length > 0 ? normalizeForSearch(value) : null
        }
        data.normalizedName = normalizedNames
        for (const locale of LOCALES) {
          const normalized = normalizedNames[locale]
          if (!normalized) {
            continue
          }
          const duplicate = await req.payload.find({
            collection: 'cities',
            where: {
              and: [
                { [`normalizedName.${locale}`]: { equals: normalized } },
                ...(id !== undefined ? [{ id: { not_equals: id } }] : []),
              ],
            },
            depth: 0,
            limit: 1,
            overrideAccess: true,
            req,
          })
          if (duplicate.totalDocs > 0) {
            const other = duplicate.docs[0].name?.[locale] ?? duplicate.docs[0].adminTitle
            throw new ValidationError({
              collection: 'cities',
              errors: [
                {
                  path: `name.${locale}`,
                  message: adminText(lang, 'cities.error.duplicate', {
                    name: String(other),
                    language: adminText(lang, `language.${locale}`),
                  }),
                },
              ],
              req,
            })
          }
        }

        const active = data.isActive === true
        if (active) {
          const reasons: string[] = []
          const missing = missingLocales(names, { maxLength: CITY_NAME_MAX })
          if (missing.length > 0) {
            reasons.push(
              adminText(lang, 'cities.error.reasonName', {
                languages: missing
                  .map((l) => adminText(lang, `language.${l}`))
                  .join(adminText(lang, 'common.listSeparator')),
              }),
            )
          }
          const fee = data.feeIqd !== undefined ? data.feeIqd : originalDoc?.feeIqd
          if (!isValidIqd(fee, { allowZero: true })) {
            reasons.push(adminText(lang, 'cities.error.reasonFee'))
          } else if (fee === 0) {
            const confirmed =
              data.freeDeliveryConfirmed !== undefined
                ? data.freeDeliveryConfirmed
                : originalDoc?.freeDeliveryConfirmed
            if (confirmed !== true) {
              reasons.push(adminText(lang, 'cities.error.reasonFree'))
            }
          }
          if (reasons.length > 0) {
            // A plain message (not a field error) so the admin toast shows the reasons.
            throw new APIError(
              adminText(lang, 'cities.error.activate', {
                reasons: reasons.join(adminText(lang, 'cities.error.reasonSeparator')),
              }),
              400,
              undefined,
              true,
            )
          }
        }

        if (req.user && req.user.collection === 'users') {
          data.updatedBy = req.user.id
        }
        return data
      },
    ],
    afterChange: [revalidateAfterChange],
    afterDelete: [revalidateAfterDelete],
  },
  fields: [
    translatedField({
      name: 'name',
      label: adminLabel('common.name'),
      maxLength: CITY_NAME_MAX,
      description: adminLabel('cities.name.help'),
    }),
    {
      name: 'feeIqd',
      type: 'number',
      label: adminLabel('cities.fee.label'),
      min: 0,
      max: MAX_IQD,
      validate: (value: unknown, { req }: { req: PayloadRequest }) =>
        value === undefined || value === null || isValidIqd(value, { allowZero: true })
          ? true
          : adminText(requestLanguage(req), 'cities.fee.invalid'),
      admin: {
        description: adminLabel('cities.fee.help'),
        components: {
          Field: '@/components/admin/FeeIqdField#FeeIqdField',
          Cell: '@/components/admin/FeeIqdCell#FeeIqdCell',
        },
      },
    },
    {
      name: 'freeDeliveryConfirmed',
      type: 'checkbox',
      label: adminLabel('cities.free.label'),
      defaultValue: false,
      admin: {
        condition: (data) => data?.feeIqd === 0,
        description: adminLabel('cities.free.help'),
      },
    },
    {
      name: 'sortOrder',
      type: 'number',
      label: adminLabel('common.sortOrder'),
      defaultValue: 0,
      // Set by "Change order" in the list (src/lib/reorder.ts); new entries go last.
      admin: { hidden: true },
    },
    {
      name: 'isActive',
      type: 'checkbox',
      label: adminLabel('common.active'),
      defaultValue: false,
      index: true,
      admin: {
        position: 'sidebar',
        description: adminLabel('cities.active.help'),
        components: { Cell: '@/components/admin/BadgeCells#ActiveCell' },
      },
    },
    {
      name: 'updatedBy',
      type: 'relationship',
      relationTo: 'users',
      access: { read: ({ req }) => Boolean(req.user), update: () => false },
      admin: { hidden: true },
    },
    {
      // List/picker title: "English name · Kurdish name" (see adminTitleFrom).
      name: 'adminTitle',
      type: 'text',
      label: adminLabel('common.title'),
      index: true,
      access: { create: () => false, update: () => false },
      admin: { hidden: true },
    },
    {
      // Search-normalized copy of each name, for the per-language duplicate check and
      // the unique indexes created in payload.config.ts.
      name: 'normalizedName',
      type: 'group',
      access: {
        read: ({ req }) => Boolean(req.user),
        create: () => false,
        update: () => false,
      },
      admin: { hidden: true },
      fields: LOCALES.map((locale) => ({ name: locale, type: 'text' as const, index: true })),
    },
  ],
}
