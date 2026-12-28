import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { Button } from '../../../../components/ui/button'
import { Input } from '../../../../components/ui/input'
import { Notice } from '../../../../components/ui/notice'
import { EmptyState } from '../../../../components/ui/empty-state'
import { PageHeader } from '../../../../components/ui/page-header'
import { ApiError } from '../../../../lib/api/client'
import { checkInQr, getAttendance, markAttendance } from '../../api/participant'
import type { AttendanceParticipant } from '../../api/types'

export function AttendancePage() {
  const { activityId = '' } = useParams()
  const [people, setPeople] = useState<AttendanceParticipant[] | null>(null)
  const [query, setQuery] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  useEffect(() => { getAttendance(activityId).then(setPeople).catch((e: unknown) => setError(e instanceof ApiError ? e.message : 'Attendance could not be loaded.')) }, [activityId])
  async function search() { try { setPeople(await getAttendance(activityId, query)); setError(null) } catch (e) { setError(e instanceof ApiError ? e.message : 'Search failed.') } }
  async function scan() { if (!code.trim()) return; try { const result = await checkInQr(activityId, code.trim()); setPeople((current) => current?.map((person) => person.signupId === result.signupId ? result : person) ?? [result]); setMessage(`${result.displayName} is marked present.`); setCode(''); setError(null) } catch (e) { setError(e instanceof ApiError ? e.message : 'This code could not be checked in.') } }
  async function toggle(person: AttendanceParticipant) { try { const result = await markAttendance(person.signupId, person.status !== 'ATTENDED'); setPeople((current) => current?.map((item) => item.signupId === result.signupId ? result : item) ?? null); setError(null) } catch (e) { setError(e instanceof ApiError ? e.message : 'Attendance could not be updated.') } }
  return <main className="page page-narrow"><PageHeader title="Check in participants" lede="Search a name or scan a personal pass. Corrections stay open for seven days after the activity." />{error && <Notice tone="error">{error}</Notice>}{message && <Notice tone="success">{message}</Notice>}<section className="panel mb-6"><label className="mb-1.5 block text-sm font-semibold" htmlFor="qr-code">QR code value</label><div className="inline-form"><Input id="qr-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Paste or scan code" /><Button onClick={scan}>Check in</Button></div></section><section><div className="inline-form"><label className="sr-only" htmlFor="participant-search">Search participants</label><Input id="participant-search" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && search()} placeholder="Search by name or username" /><Button variant="outline" onClick={search}>Search</Button></div>{people === null && !error && <p className="meta mt-4">Loading participants…</p>}{people?.length === 0 && <div className="mt-4"><EmptyState title="No confirmed participants match that search." /></div>}<div className="mt-4">{people?.map((person) => <div className="participant" key={person.signupId}><div><strong>{person.displayName}</strong><span className="meta block">@{person.username}</span></div><Button variant={person.status === 'ATTENDED' ? 'outline' : 'default'} onClick={() => toggle(person)}>{person.status === 'ATTENDED' ? 'Undo present' : 'Mark present'}</Button></div>)}</div></section></main>
}
