import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Eye, EyeOff, ExternalLink, Laptop } from 'lucide-react'
import { toast } from 'sonner'

import { Card, CardContent } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { ApiError } from '@/lib/api'
import { featureAdminApi } from '@/lib/admin-api'
import { chapters, GROUPS, REMOTE_SITES } from '@/lib/remote-sites'
import { remoteVisibilityApi, siteVisible, type RemoteVisibility } from '@/lib/remote-visibility'
import { cn } from '@/lib/utils'
import { PageHeader } from './shared'

async function setVisible(slug: string, visible: boolean): Promise<RemoteVisibility> {
  const raw = localStorage.getItem('tenashop-staff-session')
  const token = raw ? (JSON.parse(raw) as { token?: string }).token : null
  const res = await fetch('/api/admin/remote-sites/visibility', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ slug, visible }),
  })
  if (!res.ok) throw new ApiError(res.status, await res.json().catch(() => ({})))
  return res.json()
}

/** Admin -> Work from home: the section's main switch, and show or hide each guide. New guides start hidden. */
export function AdminWorkFromHomePage() {
  const qc = useQueryClient()
  const vis = useQuery({ queryKey: ['remote-visibility'], queryFn: remoteVisibilityApi.get })
  const features = useQuery({ queryKey: ['admin-features'], queryFn: featureAdminApi.list })
  const sectionOn = features.data?.find((f) => f.key === 'work_from_home')?.value === 'true'

  const toggleSection = useMutation({
    mutationFn: (on: boolean) => featureAdminApi.set('work_from_home', String(on)),
    onSuccess: (list) => {
      qc.setQueryData(['admin-features'], list)
      void qc.invalidateQueries({ queryKey: ['features'] })
      toast.success(list.find((f) => f.key === 'work_from_home')?.value === 'true' ? 'Work from home is on for everyone' : 'Work from home is hidden from visitors')
    },
    onError: () => toast.error('Could not change it. Are you signed in as an admin?'),
  })
  const toggle = useMutation({
    mutationFn: ({ slug, visible }: { slug: string; visible: boolean }) => setVisible(slug, visible),
    onSuccess: (v, { slug, visible }) => {
      qc.setQueryData(['remote-visibility'], v)
      const name = REMOTE_SITES.find((s) => s.slug === slug)?.name
      toast.success(visible ? `${name} is now shown to visitors` : `${name} is hidden`)
    },
    onError: () => toast.error('Could not change it. Are you signed in as an admin?'),
  })

  const shown = REMOTE_SITES.filter((s) => siteVisible(s, vis.data))
  const waiting = REMOTE_SITES.filter((s) => !siteVisible(s, vis.data))

  return (
    <>
      <PageHeader
        title="Work from home"
        description="Guides to websites where people in Sodo can earn online. Turn the whole section on or off, and show or hide each guide. Hidden guides stay ready: you can still open them to check, visitors cannot."
      />

      <Card className={cn('overflow-hidden', sectionOn ? 'border-emerald-500/40' : 'border-amber-500/50')}>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-6">
          <div className="flex items-start gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Laptop className="size-5" /></span>
            <div>
              <p className="font-extrabold">The Work from home section</p>
              <p className="text-sm text-muted-foreground">
                {sectionOn
                  ? 'On: visitors see the tab in Jobs, the NEW bar, the home slide and the shown guides.'
                  : 'Off: no tab, no NEW bar, no home slide; the pages show "not found" to visitors.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className={cn('text-sm font-bold', sectionOn ? 'text-emerald-600' : 'text-amber-600')}>{sectionOn ? 'On' : 'Off'}</span>
            <Switch checked={sectionOn} disabled={!features.data || toggleSection.isPending} onCheckedChange={(on) => toggleSection.mutate(on)} aria-label="Work from home section" />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: 'Guides shown to visitors', value: shown.length, icon: Eye },
          { label: 'Hidden (ready, waiting for you)', value: waiting.length, icon: EyeOff },
          { label: 'Pages in all guides', value: REMOTE_SITES.reduce((n, s) => n + chapters(s).length, 0), icon: Laptop },
        ].map((x) => (
          <Card key={x.label}>
            <CardContent className="flex items-center gap-3 pt-6">
              <x.icon className="size-5 text-primary" />
              <div>
                <p className="text-2xl font-extrabold tabular-nums">{x.value}</p>
                <p className="text-xs text-muted-foreground">{x.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {GROUPS.map((g) => {
        const sites = REMOTE_SITES.filter((s) => s.group === g.key)
        if (sites.length === 0) return null
        return (
          <Card key={g.key}>
            <CardContent className="pt-5">
              <p className="mb-3 font-extrabold">{g.label.en} <span className="text-sm font-semibold text-muted-foreground">{sites.length}</span></p>
              <div className="divide-y">
                {sites.map((s) => {
                  const on = siteVisible(s, vis.data)
                  return (
                    <div key={s.slug} className="flex flex-wrap items-center gap-3 py-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg text-sm font-extrabold text-white" style={{ background: s.color }}>{s.name.charAt(0)}</span>
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-2 font-semibold">
                          {s.name}
                          {s.hiddenByDefault && <span className="rounded-full bg-[#F2B300] px-2 py-0.5 text-[10px] font-extrabold text-[#161616]">NEW</span>}
                          {s.check?.length ? <span className="rounded-full bg-amber-soft px-2 py-0.5 text-[10px] font-bold text-amber-ink">{s.check.length} to check</span> : null}
                        </p>
                        <p className="text-xs text-muted-foreground">{s.kind.en} · {chapters(s).length} pages · checked {s.checked}</p>
                      </div>
                      <a href={`/work/remote/${s.slug}`} target="_blank" rel="noopener" className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold hover:border-primary/40">
                        Preview <ExternalLink className="size-3" />
                      </a>
                      <span className={cn('w-14 text-right text-xs font-bold', on ? 'text-emerald-600' : 'text-muted-foreground')}>{on ? 'Shown' : 'Hidden'}</span>
                      <Switch checked={on} disabled={!vis.data || toggle.isPending} onCheckedChange={(v) => toggle.mutate({ slug: s.slug, visible: v })} aria-label={`Show ${s.name}`} />
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        )
      })}
      <p className="text-xs text-muted-foreground">
        Guides are written and checked by Abel (facts change: re-check before showing an old one). Each guide's "to check" notes tell readers what we could not confirm.
      </p>
    </>
  )
}
