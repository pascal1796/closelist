// @vitest-environment jsdom

import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import App from './App'

afterEach(cleanup)

it('renders the sample monthly close with three outstanding requests', () => {
  render(<App />)

  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Monthly close')
  expect(screen.getByText('Maple Finch Studio')).toBeTruthy()
  expect(screen.getByText('October 2026').getAttribute('datetime')).toBe('2026-10')

  const requests = screen.getByRole('region', { name: 'Requested items' })
  expect(within(requests).getByText('3 outstanding')).toBeTruthy()
  const rows = within(requests).getAllByRole('listitem')
  const labels = ['Bank statement', 'Credit card statement', 'Payroll summary']

  expect(rows).toHaveLength(labels.length)
  rows.forEach((row, index) => {
    expect(within(row).getByText(labels[index])).toBeTruthy()
    expect(within(row).getByText('Outstanding')).toBeTruthy()
  })
})
