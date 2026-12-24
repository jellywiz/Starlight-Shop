'use client'

import { useDocumentInfo, useFormFields } from '@payloadcms/ui'
import React from 'react'

import { CopyLinkButtons } from './CopyLinkButtons'

/**
 * One-tap "Copy customer link" bar inside the Share section of a published product:
 * copies the canonical Kurdish, Arabic, or English product URL straight to the clipboard
 * so the owner can paste it into Instagram DMs without leaving `/admin`.
 */
export function CopyCustomerLink() {
  const { hasPublishedDoc } = useDocumentInfo()
  const slug = useFormFields(([fields]) =>
    typeof fields.slug?.value === 'string' ? fields.slug.value : '',
  )
  return hasPublishedDoc && slug ? (
    <CopyLinkButtons path={`products/${encodeURIComponent(slug)}`} />
  ) : null
}
