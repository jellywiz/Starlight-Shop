'use client'

import { useDocumentInfo } from '@payloadcms/ui'
import React from 'react'

import { sectionAddress } from '@/lib/site/sections'

import { CopyLinkButtons } from './CopyLinkButtons'

/** The link to a section's own page, as last saved, while it is shown on the website. */
export function CopySectionLink() {
  const { id, savedDocumentData } = useDocumentInfo()
  if (typeof id !== 'number' || savedDocumentData?.isActive !== true) {
    return null
  }
  const name = (savedDocumentData.name as { en?: string | null } | undefined)?.en
  return <CopyLinkButtons path={`collections/${sectionAddress(id, name)}`} />
}
