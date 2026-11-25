import { useQuery } from '@tanstack/react-query'

import { request } from '@/lib/api'
import { useFeatures } from '@/lib/features'
import { REMOTE_SITES, type RemoteSite } from '@/lib/remote-sites'

/**
 * Which Work from home guides visitors see. Admin -> Work from home shows or hides each one (new guides start
 * hidden); the whole section follows the "Work from home guides" switch in Admin -> Features. Staff signed in to the
 * admin still open hidden guides, as a preview.
 */
export type RemoteVisibility = { overrides: Record<string, boolean>; hiddenByDefault: string[] }

export const remoteVisibilityApi = {
  get: () => request<RemoteVisibility>('/remote-sites/visibility'),
}

/** True when this browser is signed in to the admin (staff can preview hidden guides). */
export function isStaff() {
  try {
    return !!localStorage.getItem('tenashop-staff-session')
  } catch {
    return false
  }
}

export function siteVisible(site: RemoteSite, v: RemoteVisibility | undefined) {
  const chosen = v?.overrides[site.slug]
  if (chosen !== undefined) return chosen
  return !(v?.hiddenByDefault.includes(site.slug) ?? site.hiddenByDefault ?? false)
}

export function useRemoteSites() {
  const f = useFeatures()
  const q = useQuery({ queryKey: ['remote-visibility'], queryFn: remoteVisibilityApi.get, staleTime: 5 * 60_000 })
  const visible = REMOTE_SITES.filter((s) => siteVisible(s, q.data))
  return {
    /** the section is on (Admin -> Features) */
    on: f.on('work_from_home'),
    loaded: f.loaded && !q.isLoading,
    /** guides visitors see */
    sites: visible,
    isVisible: (s: RemoteSite) => siteVisible(s, q.data),
    data: q.data,
  }
}
