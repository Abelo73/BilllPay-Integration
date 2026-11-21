import { useQuery } from '@tanstack/react-query'

import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { adminApi } from '@/lib/admin-api'
import { PageHeader } from './shared'

/** The top inviters with their contacts, so the team can thank or reward them. */
export function AdminInvitesPage() {
  const q = useQuery({ queryKey: ['admin-invites'], queryFn: adminApi.invites })
  const totals = q.data?.totals
  return (
    <>
      <PageHeader title="Top inviters" description="People who brought others to Sodo Gebeya with their invite link. Customers see only first names and an initial; here you see who they are, to thank or reward them." />
      {totals && (
        <div className="grid max-w-3xl grid-cols-3 gap-3">
          {[['Joined through invites', totals.joined], ['This month', totals.joinedThisMonth], ['People inviting', totals.inviters]].map(([label, value]) => (
            <Card key={label as string}><CardContent className="p-4"><p className="text-2xl font-extrabold tabular-nums">{value}</p><p className="text-xs text-muted-foreground">{label}</p></CardContent></Card>
          ))}
        </div>
      )}
      <Card className="max-w-4xl">
        <CardContent className="overflow-x-auto p-0">
          {q.isLoading ? <Skeleton className="m-4 h-40" /> : (
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground"><tr>
                <th className="p-3">#</th><th className="p-3">Name</th><th className="p-3">Contact</th><th className="p-3">Code</th>
                <th className="p-3 text-right">Joined</th><th className="p-3 text-right">This month</th><th className="p-3">Last</th></tr></thead>
              <tbody className="divide-y">
                {q.data?.inviters.map((r, i) => (
                  <tr key={r.userId}>
                    <td className="p-3 font-bold">{i + 1}</td>
                    <td className="p-3 font-semibold">{r.fullName}</td>
                    <td className="p-3 text-muted-foreground">{[r.phone, r.email].filter(Boolean).join(' · ')}</td>
                    <td className="p-3 font-mono text-xs">{r.code}</td>
                    <td className="p-3 text-right font-bold tabular-nums">{r.joined}</td>
                    <td className="p-3 text-right tabular-nums">{r.joinedThisMonth}</td>
                    <td className="p-3 text-muted-foreground">{new Date(r.lastJoinedAt).toLocaleDateString()}</td>
                  </tr>
                ))}
                {q.data?.inviters.length === 0 && <tr><td colSpan={7} className="p-6 text-center text-muted-foreground">No invites yet.</td></tr>}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </>
  )
}
