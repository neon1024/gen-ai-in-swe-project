import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { CATEGORIES, createDraft, type Category } from '../api/authoring'
import { Button } from '../../../components/ui/button'
import { PageHeader } from '../../../components/ui/page-header'
import { useRun } from '../lib/helpers'
import { ErrorBox } from '../components/ErrorBox'
import { organizationMembershipApi, type OrganizationMembership } from '../../organization-membership/api/organizationMembershipService'

export function NewEventPage() {
  const navigate = useNavigate()
  const { error, run } = useRun()
  const [category, setCategory] = useState<Category>('Workshop')
  const [organizations, setOrganizations] = useState<OrganizationMembership[] | null>(null)

  // Only organizers and admins may create drafts (BR-04), so offer just those organizations.
  useEffect(() => {
    void run(async () => {
      const all = await organizationMembershipApi.listOrganizations()
      setOrganizations(all.filter((o) => o.role === 'ORGANIZER' || o.role === 'ORG_ADMIN'))
    })
    // run is recreated each render; load once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    void run(async () => {
      const created = await createDraft({
        title: String(f.get('title')), description: String(f.get('description')),
        category, organizationRef: String(f.get('organizationRef')),
      })
      navigate(`/authoring/events/${created.id}`)
    })
  }

  return (
    <main className="page page-narrow">
      <PageHeader
        title="Create a draft event"
        lede="Start with the basics. After creating the draft you add activities and publish it."
      />
      <ErrorBox error={error} />
      <form onSubmit={submit} className="panel form-stack">
        <label className="field-label">Organization
          <select name="organizationRef" required className="control">
            {organizations?.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </label>
        {organizations?.length === 0 && (
          <p role="status" className="meta">
            You need the Organizer or Org Admin role in an organization to create events.
          </p>
        )}
        <label className="field-label">Title<input name="title" required placeholder="For example: Intro to machine learning" className="control" /></label>
        <label className="field-label sm:w-64">Category
          <select value={category} onChange={(e) => setCategory(e.target.value as Category)} className="control">
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label className="field-label">Description<textarea name="description" required rows={4} placeholder="What will participants do or learn?" className="control" /></label>
        <div className="flex justify-end">
          <Button type="submit" disabled={!organizations?.length}>Create draft</Button>
        </div>
      </form>
    </main>
  )
}
