import type { CollectionConfig } from 'payload'
import { Forbidden, APIError } from 'payload'

import { isOwnerUser, ownerOnly } from '@/access'
import { adminLabel, adminText, requestLanguage } from '@/i18n/admin'
import { SIMPLE_DOCUMENT_VIEW } from '@/lib/admin'
import { passwordResetEnabled, RESET_LINK_HOURS, RESET_SUBJECT, resetEmailHtml } from '@/lib/email'
import { siteUrl } from '@/lib/env'
import {
  blockedMessage,
  clearLoginAttempts,
  registerLoginAttempt,
  takeAllowance,
} from '@/lib/login-throttle'

/** Reset emails to one address (any network): at most this many per hour. */
export const RESET_EMAILS_PER_HOUR = 3

/**
 * Administrators. One owner role at launch (spec sections 6, 7 and 12).
 *
 * - No public registration: Payload's "create first user" flow is blocked unless the
 *   request carries the `allowFirstUser` context set by scripts/create-owner.ts.
 * - "Forgot password?" works only when email is set up (RESEND_API_KEY, src/lib/email.ts);
 *   otherwise it is hidden and refused, and recovery is the maintainer script
 *   (docs/operations.md). A reset request counts as a sign-in attempt for the network
 *   throttle below, so nobody can flood her inbox.
 * - Sign-in throttling is per network: 10 attempts per 15 minutes from one IP address
 *   (src/lib/login-throttle.ts), so a stranger who knows the owner's email can no longer
 *   lock her out. Payload's per-account lockout stays only as a high backstop against a
 *   guessing attack spread over many networks; it must stay enabled (> 0), because turning
 *   it off removes the login_attempts / lock_until columns the deployed code reads.
 */
export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: adminLabel('users.singular'), plural: adminLabel('users.plural') },
  auth: {
    maxLoginAttempts: 100,
    lockTime: 15 * 60 * 1000,
    // 7 days (security review 2026-12-09; was 30 days from 2026-11-19): a lost or shared
    // device stays signed in for a week at most, and she signs in about once a week.
    tokenExpiration: 7 * 24 * 60 * 60,
    forgotPassword: {
      expiration: RESET_LINK_HOURS * 60 * 60 * 1000,
      generateEmailSubject: () => RESET_SUBJECT,
      generateEmailHTML: (args) =>
        resetEmailHtml(`${siteUrl()}/admin/reset/${encodeURIComponent(args?.token ?? '')}`),
    },
    cookies: {
      sameSite: 'Lax',
      secure: process.env.NODE_ENV === 'production',
    },
  },
  admin: {
    ...SIMPLE_DOCUMENT_VIEW,
    useAsTitle: 'email',
    defaultColumns: ['email', 'role', 'updatedAt'],
    group: adminLabel('group.administration'),
    description: adminLabel('users.help'),
  },
  access: {
    read: ownerOnly,
    create: ownerOnly,
    update: ownerOnly,
    delete: ownerOnly,
    unlock: ownerOnly,
    admin: ({ req }) => isOwnerUser(req.user),
  },
  hooks: {
    beforeOperation: [
      async ({ args, operation, req }) => {
        if (operation === 'login' || (operation === 'forgotPassword' && passwordResetEnabled())) {
          const retryAfterMs = await registerLoginAttempt(req)
          if (retryAfterMs !== null) {
            throw new APIError(
              blockedMessage(retryAfterMs, requestLanguage(req)),
              429,
              undefined,
              true,
            )
          }
        }
        if (operation === 'forgotPassword' && passwordResetEnabled()) {
          // Per address too, so nobody can flood an admin's inbox from many networks. The
          // answer is the same for every address, so it reveals nothing about accounts.
          const email = String((args as { data?: { email?: unknown } }).data?.email ?? '')
            .trim()
            .toLowerCase()
          const allowed = await takeAllowance(req.payload, 'reset-email', email, {
            max: RESET_EMAILS_PER_HOUR,
            windowMs: 60 * 60 * 1000,
          })
          if (allowed === 0) {
            throw new APIError(
              blockedMessage(60 * 60 * 1000, requestLanguage(req)),
              429,
              undefined,
              true,
            )
          }
        }
        if (operation === 'create' && !req.user && !req.context?.allowFirstUser) {
          // Blocks POST /api/users/first-register and the /admin/create-first-user screen.
          throw new Forbidden(req.t)
        }
        if (
          (operation === 'forgotPassword' || operation === 'resetPassword') &&
          !passwordResetEnabled()
        ) {
          throw new APIError(
            adminText(requestLanguage(req), 'users.error.reset'),
            403,
            undefined,
            true,
          )
        }
      },
    ],
    afterLogin: [
      async ({ req, user }) => {
        await clearLoginAttempts(req)
        return user
      },
    ],
    beforeDelete: [
      async ({ id, req }) => {
        const owners = await req.payload.count({
          collection: 'users',
          where: { role: { equals: 'owner' } },
          overrideAccess: true,
          req,
        })
        const target = await req.payload.findByID({
          collection: 'users',
          id,
          overrideAccess: true,
          req,
        })
        if (target.role === 'owner' && owners.totalDocs <= 1) {
          throw new APIError(
            adminText(requestLanguage(req), 'users.error.lastOwner'),
            400,
            undefined,
            true,
          )
        }
      },
    ],
  },
  fields: [
    {
      name: 'role',
      type: 'select',
      label: adminLabel('users.role.label'),
      required: true,
      defaultValue: 'owner',
      saveToJWT: true,
      options: [{ label: adminLabel('users.role.owner'), value: 'owner' }],
      admin: { description: adminLabel('users.role.help') },
    },
  ],
}
