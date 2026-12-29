import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { AuthProvider } from '../context/AuthContext'
import AuthPage from './AuthPage'

beforeEach(() => localStorage.clear())
afterEach(() => vi.unstubAllGlobals())

async function signInWith(problem: object) {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(
    JSON.stringify(problem), { status: 400, headers: { 'Content-Type': 'application/json' } },
  ))))
  const user = userEvent.setup()
  render(<MemoryRouter initialEntries={['/login']}><AuthProvider><AuthPage /></AuthProvider></MemoryRouter>)
  await user.type(screen.getByLabelText('Email'), 'ana@example.com')
  await user.type(screen.getByLabelText('Password'), 'wrong-password')
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
}

it('keeps a failed sign-in message and the typed email on the page', async () => {
  await signInWith({ code: 'INVALID_CREDENTIALS', detail: 'Invalid email or password.' })
  expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.')
  expect(screen.getByLabelText('Email')).toHaveValue('ana@example.com')
})

it('still says that sign-in failed when the server gives no reason', async () => {
  await signInWith({})
  expect(await screen.findByRole('alert')).toHaveTextContent('Unable to complete the request')
})
