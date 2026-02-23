import { test, expect } from '@playwright/test'

test.describe('Todo App', () => {
  test('renders todo items from the API', async ({ page }) => {
    await page.goto('/')

    await expect(page.getByTestId('todo-list')).toBeVisible()

    const items = page.getByTestId(/^todo-item-\d+$/)
    await expect(items.first()).toBeVisible()
    expect(await items.count()).toBeGreaterThan(0)
  })

  test('displays at least one visible checkbox', async ({ page }) => {
    await page.goto('/')

    await expect(page.getByTestId('todo-list')).toBeVisible()

    const checkbox = page.getByTestId(/^todo-checkbox-\d+$/).first()
    await expect(checkbox).toBeVisible()
    await expect(checkbox).toHaveAttribute('type', 'checkbox')
  })
})
