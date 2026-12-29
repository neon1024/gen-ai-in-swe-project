import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { createDraft, type Category } from '../api/authoring'
import { Button } from '../../../components/ui/button'
import { EventRow } from '../../../components/EventRow'
import { FormSection } from '../../../components/ui/form-section'
import { PageHeader } from '../../../components/ui/page-header'
import { useRun } from '../lib/helpers'
import { CategoryPicker } from '../components/CategoryPicker'
import { ErrorBox } from '../components/ErrorBox'
import { organizationMembershipApi, type OrganizationMembership } from '../../organization-membership/api/organizationMembershipService'

export function NewEventPage() {
  const navigate = useNavigate()
  const { error, busy, run } = useRun()
  const [preview, setPreview] = useState({ title: '', category: 'Workshop', organizationRef: '' })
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
        category: f.get('category') as Category, organizationRef: String(f.get('organizationRef')),
      })
      navigate(`/authoring/events/${created.id}`)
    })
  }

  function updatePreview(e: FormEvent<HTMLFormElement>) {
    const f = new FormData(e.currentTarget)
    setPreview({ title: String(f.get('title')), category: String(f.get('category')), organizationRef: String(f.get('organizationRef') ?? '') })
  }
  const previewOrganization = organizations?.find((o) => o.id === preview.organizationRef) ?? organizations?.[0]

  return (
    <main className="page">
      <PageHeader
        title="Create a draft event"
        lede="Start with the basics. After creating the draft you add activities and publish it."
      />
      <ErrorBox error={error} />
      <form onSubmit={submit} onChange={updatePreview}>
        <FormSection title="The event" hint="People see the title first. Say what it is, not only its name.">
          <label className="field-label">Title<input name="title" required placeholder="For example: Intro to machine learning" className="control control-headline" /></label>
          <label className="field-label">Description<textarea name="description" required rows={5} placeholder="What will participants do or learn?" className="control" /></label>
          <CategoryPicker defaultValue="Workshop" />
        </FormSection>
        <FormSection title="Who runs it" hint="Only organizations where you are an Organizer or Org Admin.">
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
        </FormSection>
        <FormSection title="Preview" hint="How it will look in Discover. The date comes from the first activity you add.">
          <div className="programme wide">
            <EventRow
              as="div"
              category={preview.category}
              categoryLabel={preview.category}
              date={null}
              title={preview.title.trim() || 'Your event title'}
              organization={previewOrganization?.name ?? 'Your organization'}
            />
          </div>
          <div><Button type="submit" disabled={busy || !organizations?.length}>{busy && organizations ? 'Creating…' : 'Create draft'}</Button></div>
        </FormSection>
      </form>
    </main>
  )
}
