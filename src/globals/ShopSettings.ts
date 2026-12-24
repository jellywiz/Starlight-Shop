import type { GlobalConfig, PayloadRequest } from 'payload'

import { anyone, ownerOnly } from '@/access'
import { translatedField } from '@/fields/translated'
import { trimTranslations } from '@/hooks/localized'
import { revalidateGlobalAfterChange } from '@/hooks/revalidate'
import { adminLabel, adminText, requestLanguage } from '@/i18n/admin'
import { LOCALES, LOCALE_META } from '@/i18n/config'
import { SIMPLE_DOCUMENT_VIEW } from '@/lib/admin'
import { SHOP_DEFAULTS, isInstagramProfileUrl } from '@/lib/shop'

/**
 * Shop-wide public content (spec section 6 "Shop settings global"): public name, logo,
 * the confirmed Instagram profile, the translated introduction and the default language.
 * No phone, WhatsApp, address, map or external-shop fields exist in this release.
 */
export const ShopSettings: GlobalConfig = {
  slug: 'shop-settings',
  label: adminLabel('settings.label'),
  admin: {
    ...SIMPLE_DOCUMENT_VIEW,
    group: adminLabel('group.administration'),
    description: adminLabel('settings.help'),
  },
  access: {
    read: anyone,
    update: ownerOnly,
  },
  hooks: {
    afterChange: [revalidateGlobalAfterChange],
    beforeChange: [
      ({ data, req }) => {
        if (typeof data.instagramUrl === 'string') {
          data.instagramUrl = data.instagramUrl.trim()
        }
        trimTranslations(data.aboutText, { multiline: true })
        if (req.user && req.user.collection === 'users') {
          data.updatedBy = req.user.id
        }
        return data
      },
    ],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: adminLabel('settings.tab.identity'),
          fields: [
            {
              name: 'publicName',
              type: 'text',
              label: adminLabel('settings.publicName.label'),
              required: true,
              defaultValue: SHOP_DEFAULTS.publicName,
              maxLength: 80,
            },
            {
              name: 'logo',
              type: 'upload',
              relationTo: 'media',
              label: adminLabel('settings.logo.label'),
              admin: { description: adminLabel('settings.logo.help') },
            },
            {
              name: 'defaultLocale',
              type: 'select',
              label: adminLabel('settings.defaultLocale.label'),
              required: true,
              defaultValue: 'ckb',
              options: LOCALES.map((code) => ({
                label: `${LOCALE_META[code].label} (${code})`,
                value: code,
              })),
              admin: { description: adminLabel('settings.defaultLocale.help') },
            },
          ],
        },
        {
          label: adminLabel('settings.tab.instagram'),
          fields: [
            {
              name: 'instagramUrl',
              type: 'text',
              label: adminLabel('settings.instagram.label'),
              required: true,
              defaultValue: SHOP_DEFAULTS.instagramUrl,
              validate: (value: unknown, { req }: { req: PayloadRequest }) =>
                isInstagramProfileUrl(value)
                  ? true
                  : adminText(requestLanguage(req), 'settings.instagram.invalid'),
              admin: {
                rtl: false,
                description: adminLabel('settings.instagram.help'),
              },
            },
          ],
        },
        {
          label: adminLabel('settings.tab.introduction'),
          fields: [
            translatedField({
              name: 'aboutText',
              label: adminLabel('settings.about.label'),
              type: 'textarea',
              maxLength: 3000,
              rows: 6,
              description: adminLabel('settings.about.help'),
            }),
          ],
        },
      ],
    },
    {
      // Shows or hides the whole "Happy customers" section. Hidden here: its switch is above
      // the Happy customers list (src/components/admin/CustomersSection.tsx).
      name: 'showCustomers',
      type: 'checkbox',
      defaultValue: true,
      admin: { hidden: true },
    },
    {
      name: 'updatedBy',
      type: 'relationship',
      relationTo: 'users',
      access: { read: ({ req }) => Boolean(req.user), update: () => false },
      admin: { hidden: true },
    },
  ],
}
