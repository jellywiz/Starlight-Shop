import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'

import { activeOrOwner, ownerOnly } from '@/access'
import { reorderEndpoint } from '@/endpoints/reorder'
import { translatedField } from '@/fields/translated'
import { mergeTranslations, translationValues, trimTranslations } from '@/hooks/localized'
import { revalidateAfterChange, revalidateAfterDelete } from '@/hooks/revalidate'
import { adminLabel, adminText, requestLanguage } from '@/i18n/admin'
import { SIMPLE_DOCUMENT_VIEW } from '@/lib/admin'
import { placeLastOnCreate } from '@/lib/reorder'

export const CUSTOMER_NAME_MAX = 60
export const CUSTOMER_COMMENT_MAX = 400
const TITLE_EXCERPT = 60

/** Title in admin lists: the name, else the start of the comment. */
function customerTitle(name: unknown, comments: readonly string[]): string {
  if (typeof name === 'string' && name.trim()) {
    return name.trim()
  }
  const words = comments[0]?.replace(/\s+/g, ' ').trim()
  if (!words) {
    return 'Customer photo'
  }
  const letters = [...words]
  return letters.length > TITLE_EXCERPT
    ? `${letters.slice(0, TITLE_EXCERPT).join('').trimEnd()}…`
    : words
}

/**
 * Happy customers (docs/decisions.md): a photo and/or a short comment the owner received
 * and may share, shown on the home page and the product pages. Written by the owner only;
 * visitors cannot submit anything. The whole section is switched on and off with
 * `showCustomers` in the shop settings (the switch above this list).
 */
export const Customers: CollectionConfig = {
  slug: 'customers',
  labels: { singular: adminLabel('customers.singular'), plural: adminLabel('customers.plural') },
  admin: {
    ...SIMPLE_DOCUMENT_VIEW,
    group: adminLabel('group.catalog'),
    useAsTitle: 'adminTitle',
    defaultColumns: ['adminTitle', 'isActive'],
    components: {
      beforeListTable: [
        '@/components/admin/CustomersSection#CustomersSection',
        {
          path: '@/components/admin/ReorderList#ReorderList',
          clientProps: { collection: 'customers' },
        },
      ],
    },
    listSearchableFields: ['adminTitle'],
    description: adminLabel('customers.help'),
  },
  access: {
    read: activeOrOwner,
    create: ownerOnly,
    update: ownerOnly,
    delete: ownerOnly,
  },
  defaultSort: 'sortOrder',
  endpoints: [reorderEndpoint('customers')],
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (!data) {
          return data
        }
        if (typeof data.name === 'string') {
          data.name = data.name.trim().replace(/\s+/g, ' ')
        }
        trimTranslations(data.comment, { multiline: true })
        return data
      },
    ],
    beforeChange: [
      placeLastOnCreate('customers'),
      ({ data, originalDoc, req }) => {
        const comments = translationValues(mergeTranslations(originalDoc?.comment, data.comment))
        const photo = data.photo !== undefined ? data.photo : originalDoc?.photo
        if (!photo && comments.length === 0) {
          // A plain message (not a field error) so the admin toast shows the reason.
          throw new APIError(
            adminText(requestLanguage(req), 'customers.error.empty'),
            400,
            undefined,
            true,
          )
        }
        data.adminTitle = customerTitle(
          data.name !== undefined ? data.name : originalDoc?.name,
          comments,
        )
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
    {
      name: 'photo',
      type: 'upload',
      relationTo: 'media',
      label: adminLabel('customers.photo.label'),
      admin: { description: adminLabel('customers.photo.help') },
    },
    translatedField({
      name: 'comment',
      label: adminLabel('customers.comment.label'),
      type: 'textarea',
      maxLength: CUSTOMER_COMMENT_MAX,
      rows: 3,
      description: adminLabel('customers.comment.help'),
    }),
    {
      name: 'name',
      type: 'text',
      label: adminLabel('customers.name.label'),
      maxLength: CUSTOMER_NAME_MAX,
      admin: { description: adminLabel('customers.name.help') },
    },
    {
      name: 'product',
      type: 'relationship',
      relationTo: 'products',
      label: adminLabel('customers.product.label'),
      admin: { allowCreate: false, description: adminLabel('customers.product.help') },
    },
    {
      name: 'isActive',
      type: 'checkbox',
      label: adminLabel('customers.active.label'),
      defaultValue: true,
      index: true,
      admin: {
        position: 'sidebar',
        description: adminLabel('customers.active.help'),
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
