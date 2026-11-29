'use client'

import type { DefaultCellComponentProps, NumberFieldClient } from 'payload'
import React from 'react'

import { formatIqd } from '@/lib/catalog/dinar'

import { useAdminText } from './useAdminText'

/** List-view cell for delivery fees: "Free delivery (IQD 0)" or IQD 5,000; "—" when missing. */
export const FeeIqdCell: React.FC<DefaultCellComponentProps<NumberFieldClient>> = ({
  cellData,
}) => {
  const { t } = useAdminText()
  if (typeof cellData !== 'number') {
    return <span>{t('cities.fee.missing')}</span>
  }
  if (cellData === 0) {
    return <span>{t('cities.fee.free')}</span>
  }
  return <span dir="ltr">{formatIqd(cellData)}</span>
}
