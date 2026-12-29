import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { ConfirmDialog } from './confirm-dialog'

it('keeps the Tab key inside the dialog', async () => {
  const user = userEvent.setup()
  render(
    <>
      <button>Outside</button>
      <ConfirmDialog title="Publish?" confirmLabel="Publish" onConfirm={vi.fn()} onCancel={vi.fn()}>Sure?</ConfirmDialog>
    </>,
  )
  const cancel = screen.getByRole('button', { name: 'Cancel' })
  const confirm = screen.getByRole('button', { name: 'Publish' })
  expect(confirm).toHaveFocus()
  await user.tab()
  expect(cancel).toHaveFocus()
  await user.tab({ shift: true })
  expect(confirm).toHaveFocus()
})
