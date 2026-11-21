import { useEffect } from 'react'
import { toast } from 'sonner'

import { useT } from '@/lib/i18n'
import { captureInvite, forgetInvite, inviteApi, pendingInvite } from '@/lib/invite-api'
import { useSession } from '@/store/session'

/**
 * Invite links: keeps ?invite=CODE when someone arrives, and once they are signed in to a customer account, asks the
 * server to credit the friend who invited them. The server decides (new accounts only, once, never yourself).
 */
export function InviteClaimer() {
  const t = useT()
  const session = useSession((s) => s.session)
  useEffect(() => {
    captureInvite()
  }, [])
  useEffect(() => {
    if (!session || session.user.role !== 'CUSTOMER') return
    const code = pendingInvite()
    if (!code) return
    inviteApi.claim(code)
      .then((r) => {
        forgetInvite()
        if (r.credited) toast.success(t('Welcome to Sodo Gebeya! Your friend’s invite counted.'))
      })
      .catch(() => {
        // the network failed: keep the invite and try again on the next visit
      })
  }, [session, t])
  return null
}
