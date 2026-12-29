import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthoringEvent } from '../api/authoring'
import { eventAuthoringRoutes } from '../routes'
import { toLocalInput } from '../lib/helpers'

const ID = '0d5c4a52-6a0e-4a38-9f3e-2f0f1c8a7b11'
const ACT = '2a6e1d33-8c2f-4b71-9d10-4e5f7a8b9c01'

function ev(o: Partial<AuthoringEvent> = {}): AuthoringEvent {
  return {
    id: ID, organizationRef: 'org', title: 'Chess night', description: 'Fun', category: 'Social',
    state: 'Draft', version: 3, activities: [], capabilities: { canEdit: true, canPublish: true }, ...o,
  }
}
const activity = {
  id: ACT, title: 'Opening', description: 'd', start: '2027-02-01T18:00:00Z', end: '2027-02-01T20:00:00Z',
  location: 'Room A', onlineLink: null, capacity: 10, registrationOpen: null, registrationClose: null,
  visibility: 'Public', cancelled: false, agenda: [],
}
const json = (b: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json' } }))

const fetchMock = vi.fn()
beforeEach(() => vi.stubGlobal('fetch', fetchMock))
afterEach(() => { fetchMock.mockReset(); vi.unstubAllGlobals() })

function renderAt(path: string) {
  const router = createMemoryRouter(eventAuthoringRoutes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}
async function pick(user: ReturnType<typeof userEvent.setup>, scope: HTMLElement, label: string, date: string, time: string) {
  fireEvent.change(within(scope).getByLabelText(`${label} date`), { target: { value: date } })
  await user.selectOptions(within(scope).getByLabelText(`${label} time`), time)
}
const lastBody = () => JSON.parse(fetchMock.mock.calls.at(-1)![1].body)

const orgs = [
  { id: 'org', name: 'AI Society', description: '', member: true, role: 'ORGANIZER', requestStatus: 'APPROVED' },
  { id: 'other', name: 'Chess Club', description: '', member: true, role: 'MEMBER', requestStatus: 'APPROVED' },
]

describe('US-14 create a draft event', () => {
  it('offers only organizations where the user may organize', async () => {
    fetchMock.mockReturnValueOnce(json(orgs))
    renderAt('/authoring/events/new')
    const select = screen.getByLabelText('Organization')
    await waitFor(() => expect(within(select).getAllByRole('option').map((o) => o.textContent)).toEqual(['AI Society']))
  })

  it('explains why a plain member cannot create a draft', async () => {
    fetchMock.mockReturnValueOnce(json([orgs[1]]))
    renderAt('/authoring/events/new')
    expect(await screen.findByText(/need the Organizer or Org Admin role/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Create draft' })).toBeDisabled()
  })

  it('posts the draft and opens its authoring page', async () => {
    fetchMock.mockReturnValueOnce(json(orgs)).mockReturnValueOnce(json(ev(), 201)).mockReturnValueOnce(json(ev()))
    const router = renderAt('/authoring/events/new')
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Title'), 'Chess night')
    await user.type(screen.getByLabelText('Description'), 'Fun')
    await screen.findByRole('option', { name: 'AI Society' })
    await user.click(screen.getByRole('button', { name: 'Create draft' }))
    await waitFor(() => expect(router.state.location.pathname).toBe(`/authoring/events/${ID}`))
    expect(fetchMock.mock.calls[1][1].method).toBe('POST')
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toMatchObject({ title: 'Chess night', category: 'Workshop', organizationRef: 'org' })
  })

  it('shows the server refusal', async () => {
    fetchMock.mockReturnValueOnce(json(orgs)).mockReturnValueOnce(json({ code: 'FORBIDDEN', message: 'Not allowed', violations: [] }, 403))
    renderAt('/authoring/events/new')
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Title'), 'x')
    await user.type(screen.getByLabelText('Description'), 'x')
    await screen.findByRole('option', { name: 'AI Society' })
    await user.click(screen.getByRole('button', { name: 'Create draft' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Not allowed')
  })
})

describe('US-15 and US-16 activities and agenda', () => {
  it('adds an activity with the current version and shows the refreshed list', async () => {
    fetchMock.mockReturnValueOnce(json(ev()))
      .mockReturnValueOnce(json(ev({ version: 4, activities: [activity] }, ), 201))
    renderAt(`/authoring/events/${ID}`)
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Add activity' }))
    const form = screen.getByRole('form', { name: 'Activity form' })
    await user.type(within(form).getByLabelText('Activity title'), 'Opening')
    await user.type(within(form).getByLabelText('Activity description'), 'd')
    await pick(user, form, 'Start', '2027-02-01', '18:00')
    await pick(user, form, 'End', '2027-02-01', '20:00')
    await user.type(within(form).getByLabelText('Location'), 'Room A')
    await user.type(within(form).getByLabelText('Capacity'), '10')
    await user.click(within(form).getByRole('button', { name: 'Save activity' }))
    expect(await screen.findByText(/capacity 10/)).toBeInTheDocument()
    expect(lastBody()).toMatchObject({ title: 'Opening', capacity: 10, expectedVersion: 3, visibility: 'Public' })
    expect(lastBody().start).toBe(new Date('2027-02-01T18:00').toISOString())
    expect(lastBody().end).toBe(new Date('2027-02-01T20:00').toISOString())
  })

  it('adds an agenda item and removes an activity', async () => {
    fetchMock.mockReturnValueOnce(json(ev({ activities: [activity] })))
      .mockReturnValueOnce(json(ev({ version: 4, activities: [{ ...activity, agenda: [{ id: 'i1', time: '2027-02-01T18:30:00Z', title: 'Talk', speaker: 'Ana' }] }] }), 201))
      .mockReturnValueOnce(json(ev({ version: 5 })))
    renderAt(`/authoring/events/${ID}`)
    const user = userEvent.setup()
    await screen.findByText('Opening')
    const agenda = screen.getByRole('form', { name: 'Agenda form' })
    expect(within(agenda).getByLabelText('Agenda time date')).toHaveValue(toLocalInput(activity.start).slice(0, 10))
    await user.selectOptions(within(agenda).getByLabelText('Agenda time time'), '18:30')
    await user.type(within(agenda).getByLabelText('Agenda title'), 'Talk')
    expect(within(agenda).queryByLabelText(/Speaker/)).not.toBeInTheDocument()
    await user.click(within(agenda).getByRole('button', { name: '+ Add speaker (optional)' }))
    await user.type(within(agenda).getByLabelText(/Speaker/), 'Ana')
    await user.click(within(agenda).getByRole('button', { name: 'Add agenda item' }))
    expect(await screen.findByText(/Talk \(Ana\)/)).toBeInTheDocument()
    expect(lastBody()).toMatchObject({ title: 'Talk', speaker: 'Ana' })
    await user.click(screen.getByRole('button', { name: 'Remove Opening' }))
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Remove activity' }))
    await waitFor(() => expect(screen.queryByText('Opening')).not.toBeInTheDocument())
    expect(fetchMock.mock.calls.at(-1)![0]).toContain('expectedVersion=4')
    expect(fetchMock.mock.calls.at(-1)![1].method).toBe('DELETE')
  })
})

describe('US-15 schedule entry', () => {
  it('suggests an end one hour after the start and a registration window closing at the start', async () => {
    fetchMock.mockReturnValueOnce(json(ev()))
    renderAt(`/authoring/events/${ID}`)
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Add activity' }))
    const form = screen.getByRole('form', { name: 'Activity form' })
    await pick(user, form, 'Start', '2030-03-10', '17:45')
    expect(within(form).getByLabelText('End date')).toHaveValue('2030-03-10')
    expect(within(form).getByLabelText('End time')).toHaveValue('18:45')
    expect(within(form).getByLabelText('Registration closes date')).toHaveValue('2030-03-10')
    expect(within(form).getByLabelText('Registration closes time')).toHaveValue('17:45')
    expect(within(form).getByLabelText('Registration opens time')).not.toHaveValue('')
  })
})

describe('US-17 publish', () => {
  it('lists every readiness problem when publishing is refused', async () => {
    fetchMock.mockReturnValueOnce(json(ev()))
      .mockReturnValueOnce(json({ code: 'NOT_READY', message: 'Event is not ready', violations: [
        { path: 'activities', code: 'REQUIRED', message: 'At least one activity is required' },
        { path: 'title', code: 'X', message: 'Second problem' }] }, 422))
    renderAt(`/authoring/events/${ID}`)
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Publish event' }))
    await userEvent.setup().click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Publish' }))
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('At least one activity is required')
    expect(alert).toHaveTextContent('Second problem')
    expect(alert).toHaveFocus()
    expect(lastBody()).toEqual({ expectedVersion: 3 })
  })

  it('shows Published after success and hides the publish button', async () => {
    fetchMock.mockReturnValueOnce(json(ev())).mockReturnValueOnce(json(ev({ state: 'Published', version: 4 })))
    renderAt(`/authoring/events/${ID}`)
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Publish event' }))
    await userEvent.setup().click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Publish' }))
    expect(await screen.findByText('State: Published')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Publish event' })).not.toBeInTheDocument()
  })

  it('hides editing and publishing without the capability (Staff)', async () => {
    fetchMock.mockReturnValueOnce(json(ev({ capabilities: { canEdit: false, canPublish: false } })))
    renderAt(`/authoring/events/${ID}`)
    await screen.findByText('Chess night')
    expect(screen.queryByRole('button', { name: 'Publish event' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add activity' })).not.toBeInTheDocument()
  })
})

describe('US-18 edit a published event', () => {
  it('saves details with the expected version and surfaces a version conflict', async () => {
    fetchMock.mockReturnValueOnce(json(ev({ state: 'Published' })))
      .mockReturnValueOnce(json({ code: 'VERSION_CONFLICT', message: 'Changed by someone else', violations: [] }, 409))
    renderAt(`/authoring/events/${ID}`)
    const user = userEvent.setup()
    const title = await screen.findByLabelText('Title')
    await user.clear(title)
    await user.type(title, 'Chess gala')
    await user.click(screen.getByRole('button', { name: 'Save details' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Changed by someone else')
    expect(lastBody()).toMatchObject({ expectedVersion: 3, title: 'Chess gala' })
  })

  it('refuses capacity below confirmed signups by showing the server message', async () => {
    fetchMock.mockReturnValueOnce(json(ev({ state: 'Published', activities: [activity] })))
      .mockReturnValueOnce(json({ code: 'CAPACITY_BELOW_CONFIRMED', message: 'Capacity is below confirmed signups', violations: [] }, 409))
    renderAt(`/authoring/events/${ID}`)
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Edit Opening' }))
    const form = screen.getByRole('form', { name: 'Activity form' })
    const cap = within(form).getByLabelText('Capacity')
    await user.clear(cap)
    await user.type(cap, '1')
    await user.click(within(form).getByRole('button', { name: 'Save activity' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Capacity is below confirmed signups')
  })
})
