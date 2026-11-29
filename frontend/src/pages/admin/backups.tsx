import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, CheckCircle2, Download, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { ApiError } from '@/lib/api'
import { backupAdminApi, downloadExport, isAdmin, type BackupRun } from '@/lib/admin-api'
import { PageHeader } from './shared'

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { timeZone: 'Africa/Addis_Ababa', dateStyle: 'medium', timeStyle: 'short' })

const size = (bytes: number) =>
  bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : bytes > 0 ? `${Math.round(bytes / 1024)} KB` : '—'

function latest(runs: BackupRun[], kind: BackupRun['kind']) {
  return runs.find((r) => r.kind === kind) ?? null
}

function LastRun({ label, run }: { label: string; run: BackupRun | null }) {
  if (!run) {
    return (
      <div className="rounded-md border p-3 text-sm">
        <p className="font-medium">{label}</p>
        <p className="text-muted-foreground">No backup has run yet.</p>
      </div>
    )
  }
  const ok = run.status === 'OK'
  return (
    <div className="rounded-md border p-3 text-sm">
      <p className="flex items-center gap-1.5 font-medium">
        {ok ? <CheckCircle2 className="size-4 text-emerald-600" aria-hidden /> : <AlertTriangle className="size-4 text-red-600" aria-hidden />}
        {label}: {ok ? 'OK' : 'FAILED'}
      </p>
      <p className="text-muted-foreground">
        {when(run.finishedAt)} · {size(run.bytes)}
      </p>
      {!ok && run.message && <p className="mt-1 text-red-700">{run.message}</p>}
    </div>
  )
}

export function AdminBackupsPage() {
  const qc = useQueryClient()
  const admin = isAdmin()
  const q = useQuery({ queryKey: ['admin', 'backups'], queryFn: backupAdminApi.status, refetchInterval: 30_000 })
  const now = useMutation({
    mutationFn: backupAdminApi.backupNow,
    onSuccess: () => {
      toast.success('Backup queued. It usually takes a few minutes.')
      qc.invalidateQueries({ queryKey: ['admin', 'backups'] })
    },
    onError: (e) => {
      const msg = e instanceof ApiError ? (e.body as { message?: string })?.message : undefined
      toast.error(msg ?? 'Could not queue a backup.')
    },
  })

  const exportCsv = async (name: 'users' | 'shops' | 'products') => {
    try {
      await downloadExport(name)
    } catch {
      toast.error('The export could not be downloaded.')
    }
  }

  if (q.isError) {
    return (
      <div className="space-y-3">
        <PageHeader title="Backups" />
        <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900">
          Only admins can open the backups page. Ask an admin if you need a backup or a list.
        </p>
      </div>
    )
  }
  if (q.isLoading || !q.data) return <Skeleton className="h-64 w-full" />
  const runs = q.data.runs
  const db = latest(runs, 'DB')
  const media = latest(runs, 'MEDIA')
  const dbStale = !db || db.status !== 'OK' || Date.now() - new Date(db.finishedAt).getTime() > 26 * 3600_000

  return (
    <div className="space-y-6">
      <PageHeader
        title="Backups"
        description="Daily backups are encrypted and checked on the server. Copies are kept 7 days, 4 weeks and 3 months. Only admins see this page."
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Latest backups</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {dbStale && (
            <p className="rounded-md bg-red-50 p-3 text-sm text-red-800">
              No good database backup in the last 26 hours. Check the server, or press Backup now.
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <LastRun label="Database" run={db} />
            <LastRun label="Photos and files" run={media} />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={() => now.mutate()} disabled={!admin || now.isPending || q.data.requestPending}>
              {now.isPending || q.data.requestPending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              {q.data.requestPending ? 'Backup waiting or running…' : 'Backup now'}
            </Button>
            {!admin && <span className="text-sm text-muted-foreground">Only admins can start a backup.</span>}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent backups</CardTitle>
        </CardHeader>
        <CardContent>
          {runs.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-3 font-medium">When</th>
                    <th className="py-2 pr-3 font-medium">Kind</th>
                    <th className="py-2 pr-3 font-medium">Result</th>
                    <th className="py-2 pr-3 font-medium">Size</th>
                    <th className="py-2 font-medium">File</th>
                  </tr>
                </thead>
                <tbody>
                  {runs.map((r) => (
                    <tr key={r.id} className="border-t">
                      <td className="py-2 pr-3 whitespace-nowrap">{when(r.finishedAt)}</td>
                      <td className="py-2 pr-3">{r.kind === 'DB' ? 'Database' : 'Photos'}</td>
                      <td className={`py-2 pr-3 ${r.status === 'OK' ? 'text-emerald-700' : 'text-red-700'}`}>{r.status}</td>
                      <td className="py-2 pr-3 tabular-nums">{size(r.bytes)}</td>
                      <td className="py-2 break-all text-xs text-muted-foreground">{r.fileName ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Download a list (CSV)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            These files contain names, emails and phone numbers. Keep them private and delete them when you are done.
            Passwords are never included.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => exportCsv('users')} disabled={!admin}>
              <Download className="size-4" aria-hidden /> Users
            </Button>
            <Button variant="outline" onClick={() => exportCsv('shops')} disabled={!admin}>
              <Download className="size-4" aria-hidden /> Sellers and shops
            </Button>
            <Button variant="outline" onClick={() => exportCsv('products')} disabled={!admin}>
              <Download className="size-4" aria-hidden /> Listings
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
