import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { Badge } from '../../../../components/ui/badge'
import { Notice } from '../../../../components/ui/notice'
import { PageHeader } from '../../../../components/ui/page-header'
import { ApiError } from '../../../../lib/api/client'
import { getPersonalQr } from '../../api/participant'
import type { PersonalQrPass } from '../../api/types'

export function QrPassPage() {
  const { signupId = '' } = useParams()
  const [pass, setPass] = useState<PersonalQrPass | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => { getPersonalQr(signupId).then(setPass).catch((e: unknown) => setError(e instanceof ApiError ? e.message : 'Your pass could not be loaded.')) }, [signupId])
  return <main className="page page-narrow"><PageHeader title="Your entry pass" />{error && <Notice tone="error">{error}</Notice>}{!pass && !error && <p className="meta">Preparing your pass…</p>}{pass && <article className="panel text-center"><Badge variant="success">Confirmed</Badge><h2>{pass.activityTitle}</h2><p>{new Date(pass.startsAt).toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'short' })}</p>{pass.qrCodeType === 'image' ? <img className="qr-image" src={pass.qrCode} alt={`Personal QR code for ${pass.activityTitle}`} /> : <code className="qr-text">{pass.qrCode}</code>}<p className="meta">This pass belongs to you. Keep it private and show it at the door.</p></article>}</main>
}
