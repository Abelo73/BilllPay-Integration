import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { inboxApi } from '@/lib/inbox-api'
import { useT } from '@/lib/i18n'
import { WelcomeLetter } from '@/pages/welcome'
import { useSession } from '@/store/session'

/**
 * Shows the welcome letter once, the first time a new member signs in: when their welcome note (linking to /welcome)
 * is still unread. Closing it marks the note read, so it never comes back.
 */
export function WelcomePopup() {
  const t = useT()
  const qc = useQueryClient()
  const session = useSession((s) => s.session)
  const customer = session?.user.role === 'CUSTOMER'
  const inbox = useQuery({ queryKey: ['welcome-check', session?.user.id], queryFn: () => inboxApi.list(0), enabled: customer, staleTime: Infinity, retry: false })
  const note = inbox.data?.items?.content?.find((i) => i.link === '/welcome' && !i.read)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (note && !window.location.pathname.startsWith('/welcome')) setOpen(true)
  }, [note])
  const close = () => {
    setOpen(false)
    if (note) void inboxApi.read(note.id).then(() => { void qc.invalidateQueries({ queryKey: ['inbox'] }); void qc.invalidateQueries({ queryKey: ['inbox-unread'] }) }).catch(() => undefined)
  }
  if (!note) return null
  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-h-[92vh] gap-0 overflow-y-auto p-0 sm:max-w-xl">
        <DialogTitle className="sr-only">{t('Welcome to Sodo Gebeya! 🎉')}</DialogTitle>
        <WelcomeLetter first={session?.user.fullName?.trim().split(/\s+/)[0]} compact onNavigate={close} />
      </DialogContent>
    </Dialog>
  )
}
