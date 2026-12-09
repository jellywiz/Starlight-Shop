import type { CollectionConfig } from 'payload'

import { ENQUIRY_TAPS_SLUG } from '@/lib/enquiries'

/**
 * "Enquire on Instagram" taps per piece per day (src/lib/enquiries.ts), written only by
 * POST /api/enquiry and read only by the admin home. Hidden from the admin and closed to
 * every API caller. Nothing about the visitor is stored.
 */
export const EnquiryTaps: CollectionConfig = {
  slug: ENQUIRY_TAPS_SLUG,
  admin: {
    hidden: true,
  },
  lockDocuments: false,
  access: {
    read: () => false,
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    { name: 'key', type: 'text', required: true, unique: true, index: true },
    // Optional: deleting a piece clears the link (ON DELETE SET NULL) instead of failing.
    { name: 'product', type: 'relationship', relationTo: 'products', index: true },
    { name: 'day', type: 'text', required: true, index: true },
    { name: 'count', type: 'number', required: true, min: 0 },
  ],
}
