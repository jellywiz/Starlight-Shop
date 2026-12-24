'use client'

import { useField } from '@payloadcms/ui'
import type { NumberFieldClientComponent } from 'payload'
import React from 'react'

import { formatIqd, isSalePrice, isValidIqd } from '@/lib/catalog/dinar'

import { DinarField } from './DinarField'
import { useAdminText } from './useAdminText'

/**
 * The price before a sale (optional). Says in words what customers will see, and ends the
 * sale in one tap: the old price goes back into the price box and this one is emptied.
 * Nothing changes on the site until the owner saves.
 */
export const OldPriceField: NumberFieldClientComponent = (props) => {
  const { t } = useAdminText()
  const oldPrice = useField<number | null>({ path: props.path })
  const price = useField<number | null>({ path: 'priceIqd' })
  const onSale = isSalePrice(oldPrice.value, price.value)

  const hint = onSale
    ? t('products.oldPrice.onSale', {
        old: formatIqd(oldPrice.value as number),
        price: formatIqd(price.value as number),
      })
    : isValidIqd(oldPrice.value)
      ? t(isValidIqd(price.value) ? 'products.error.oldPrice' : 'products.oldPrice.needsPrice')
      : t('products.oldPrice.none')

  return (
    <div className="old-price-field">
      <DinarField
        {...props}
        allowZero={false}
        defaultLabel="products.oldPrice.label"
        hint={hint}
        placeholder=""
      />
      {onSale && !props.readOnly ? (
        <button
          type="button"
          className="old-price-field__end"
          onClick={() => {
            price.setValue(oldPrice.value)
            oldPrice.setValue(null)
          }}
        >
          {t('products.oldPrice.end')}
        </button>
      ) : null}
    </div>
  )
}
