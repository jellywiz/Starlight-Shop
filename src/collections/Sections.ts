import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'

import { activeOrOwner, ownerOnly } from '@/access'
import { reorderEndpoint } from '@/endpoints/reorder'
import { translatedField } from '@/fields/translated'
import {
  adminTitleFrom,
  mergeTranslations,
  missingLocales,
  trimTranslations,
} from '@/hooks/localized'
import { revalidateAfterChange, revalidateAfterDelete } from '@/hooks/revalidate'
import { adminLabel, adminText, requestLanguage } from '@/i18n/admin'
import { SIMPLE_DOCUMENT_VIEW } from '@/lib/admin'
import { placeLastOnCreate } from '@/lib/reorder'

export const SECTION_NAME_MAX = 80

/**
 * Sections (docs/decisions.md): a name the owner chooses ("Valentine") and the pieces put
 * in it by hand, in the owner's order. A piece keeps its category and may be in several
 * sections. Each one is a row on the home page and has its own page to share.
 */
export const Sections: CollectionConfig = {
  slug: 'sections',
  labels: { singular: adminLabel('sections.singular'), plural: adminLabel('sections.plural') },
  admin: {
    ...SIMPLE_DOCUMENT_VIEW,
    group: adminLabel('group.catalog'),
    useAsTitle: 'adminTitle',
    defaultColumns: ['adminTitle', 'isActive'],
    components: {
      beforeListTable: [
        {
          path: '@/components/admin/ReorderList#ReorderList',
          clientProps: { collection: 'sections' },
        },
      ],
    },
    listSearchableFields: ['adminTitle'],
    description: adminLabel('sections.help'),
  },
  access: {
    read: activeOrOwner,
    create: ownerOnly,
    update: ownerOnly,
    delete: ownerOnly,
  },
  defaultSort: 'sortOrder',
  endpoints: [reorderEndpoint('sections')],
  hooks: {
    beforeValidate: [
      ({ data }) => {
        trimTranslations(data?.name)
        return data
      },
    ],
    beforeChange: [
      placeLastOnCreate('sections'),
      ({ data, originalDoc, req }) => {
        const names = mergeTranslations(originalDoc?.name, data.name)
        const lang = requestLanguage(req)
        data.adminTitle = adminTitleFrom(names, adminText(lang, 'sections.untitled'))
        const active = data.isActive !== undefined ? data.isActive : originalDoc?.isActive
        if (active === true) {
          const missing = missingLocales(names, { maxLength: SECTION_NAME_MAX })
          if (missing.length > 0) {
            // A plain message (not a field error) so the admin toast shows the reason.
            throw new APIError(
              adminText(lang, 'sections.error.activate', {
                languages: missing
                  .map((l) => adminText(lang, `language.${l}`))
                  .join(adminText(lang, 'common.listSeparator')),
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
      maxLength: SECTION_NAME_MAX,
      layout: 'row',
      description: adminLabel('sections.name.help'),
    }),
    {
      // Large pictures to tap instead of Payload's drop-down list.
      name: 'pieces',
      type: 'relationship',
      relationTo: 'products',
      hasMany: true,
      label: adminLabel('sections.pieces.label'),
      admin: {
        disableListColumn: true,
        components: { Field: '@/components/admin/SectionPieces#SectionPieces' },
      },
    },
    {
      // The section's own address in each language, once it is on the website (no data).
      name: 'customerLinks',
      type: 'ui',
      admin: {
        components: { Field: '@/components/admin/CopySectionLink#CopySectionLink' },
        disableListColumn: true,
      },
    },
    {
      name: 'isActive',
      type: 'checkbox',
      label: adminLabel('sections.active.label'),
      defaultValue: true,
      index: true,
      admin: {
        position: 'sidebar',
        description: adminLabel('sections.active.help'),
        components: { Cell: '@/components/admin/BadgeCells#ActiveCell' },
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
      name: 'updatedBy',
      type: 'relationship',
      relationTo: 'users',
      access: { read: ({ req }) => Boolean(req.user), update: () => false },
      admin: { hidden: true },
    },
    {
      name: 'adminTitle',
      type: 'text',
      label: adminLabel('common.title'),
      index: true,
      access: { create: () => false, update: () => false },
      admin: { hidden: true },
    },
  ],
}
