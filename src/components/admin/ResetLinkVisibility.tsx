import React from 'react'

import { passwordResetEnabled } from '@/lib/email'

/**
 * Above the sign-in form: hides "Forgot password?" while no email is set up, so the
 * owner is never offered a link that cannot send anything (src/lib/email.ts). Server
 * component: decided on each visit from the host's settings.
 */
export function ResetLinkVisibility() {
  if (passwordResetEnabled()) {
    return null
  }
  return (
    <style>{`.login__form > a[href$='/forgot'], .login__form > a[href*='/forgot?'] { display: none; }`}</style>
  )
}
