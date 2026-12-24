'use client'

import type { NumberFieldClientProps } from 'payload'
import { getTranslation } from '@payloadcms/translations'
import { FieldDescription, FieldError, FieldLabel, useField, useTranslation } from '@payloadcms/ui'
import React, { useCallback, useState } from 'react'

import type { AdminKey } from '@/i18n/admin'
import { formatIqd, parseIqd } from '@/lib/catalog/dinar'

import { useAdminText } from './useAdminText'

/**
 * Admin input for whole Iraqi dinar amounts. The owner types digits such as 25000 (or
 * 25,000, or Arabic/Kurdish keyboard digits); the form stores the integer exactly.
 * Fractions, negatives and overflow are rejected here and again on the server.
 */
export function DinarField(
  props: NumberFieldClientProps & {
    allowZero: boolean
    defaultLabel: AdminKey
    zeroHint?: AdminKey
    /** Replaces the line under the box that says how the amount is shown. */
    hint?: string
    placeholder?: string
  },
) {
  const { field, path: pathFromProps, readOnly, allowZero, defaultLabel, zeroHint, hint } = props
  const { t } = useAdminText()
  const { i18n } = useTranslation()
  const { value, setValue, showError, errorMessage, path } = useField<number | null>({
    path: pathFromProps,
  })
  const [text, setText] = useState<string>(() => (typeof value === 'number' ? String(value) : ''))
  // A key rather than a sentence, so the message follows a language switch.
  const [localError, setLocalError] = useState<AdminKey | null>(null)
  const [syncedValue, setSyncedValue] = useState<number | null | undefined>(value)

  // Keep the text in sync when the form value changes from outside (e.g. version restore).
  // Derived-state adjustment during render, as recommended by React instead of an effect.
  if (value !== syncedValue) {
    setSyncedValue(value)
    const parsed = parseIqd(text, { allowZero })
    if (typeof value === 'number') {
      if (!parsed.ok || parsed.amount !== value) {
        setText(String(value))
      }
    } else if (text !== '' && parsed.ok) {
      setText('')
    }
  }

  const onChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const next = event.target.value
      setText(next)
      if (next.trim() === '') {
        setLocalError(null)
        setValue(null)
        return
      }
      const parsed = parseIqd(next, { allowZero })
      if (parsed.ok) {
        setLocalError(null)
        setValue(parsed.amount)
      } else {
        setLocalError(
          parsed.reason === 'negative'
            ? 'dinar.negative'
            : parsed.reason === 'fraction'
              ? 'dinar.fraction'
              : parsed.reason === 'too_large'
                ? 'dinar.tooLarge'
                : parsed.reason === 'zero'
                  ? 'dinar.zero'
                  : 'dinar.digits',
        )
        setValue(null)
      }
    },
    [allowZero, setValue],
  )

  const inputId = `field-${path.replace(/\./g, '__')}`

  return (
    <div className="field-type number dinar-field">
      <FieldLabel
        htmlFor={inputId}
        label={field.label ?? t(defaultLabel)}
        required={field.required}
        path={path}
      />
      <div className="dinar-field__input">
        <span aria-hidden="true" className="dinar-field__currency">
          IQD
        </span>
        <input
          id={inputId}
          name={path}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          dir="ltr"
          placeholder={props.placeholder ?? '25000'}
          value={text}
          onChange={onChange}
          disabled={readOnly}
          aria-invalid={showError || Boolean(localError)}
          aria-describedby={`${inputId}-description`}
        />
      </div>
      {localError ? (
        <div className="field-error dinar-field__error" role="alert">
          {t(localError)}
        </div>
      ) : (
        <FieldError path={path} showError={showError} message={errorMessage} />
      )}
      <FieldDescription
        path={path}
        description={
          typeof field.admin?.description === 'string' ||
          (typeof field.admin?.description === 'object' && field.admin.description !== null)
            ? getTranslation(field.admin.description, i18n)
            : undefined
        }
      />
      <div id={`${inputId}-description`} className="dinar-field__stored">
        {hint ??
          (typeof value === 'number'
            ? value === 0 && zeroHint
              ? t(zeroHint)
              : t('dinar.shownAs', { amount: formatIqd(value) })
            : t('dinar.none'))}
      </div>
    </div>
  )
}
