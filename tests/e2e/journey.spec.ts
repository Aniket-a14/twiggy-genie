/** From signing up to a placed order, as a person would do it. */
import { expect, test } from '@playwright/test';

test('sign up, fill the cart, confirm with Genie and see the order', async ({ page, isMobile }) => {
  // Protected routes redirect signed-out visitors to login.
  await page.goto('/orders');
  await expect(page).toHaveURL(/\/login/);

  // Signed-out visitors see the order-ticket landing page at / with a path to sign up.
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Bolo, kya khaoge\?/i })).toBeVisible();
  await page.getByRole('link', { name: 'Create an account' }).first().click();
  await expect(page).toHaveURL(/\/signup/);
  await page.getByLabel('Name').fill('Asha');
  await page.getByLabel('Email').fill(`asha-${Date.now()}-${Math.random()}@example.com`);
  await page.getByLabel('Password').fill('a-long-test-password');
  await page.getByLabel('peanut').check();
  await page.getByLabel('Budget per order').fill('500');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('heading', { name: 'Bolo, kya khaoge?' })).toBeVisible();

  // The session cookie must be out of reach of page scripts.
  expect(await page.evaluate('document.cookie')).not.toContain('twiggy_session');

  const added = await page.request.post('/api/twiggy/cart/items', {
    data: { dish_id: 'D0001' },
    headers: { origin: new URL(page.url()).origin },
  });
  expect(added.status()).toBe(200);
  await page.reload();
  if (isMobile) await page.getByRole('button', { name: /in cart/ }).click();
  const cart = page.getByRole('button', { name: 'Check out with Genie' });
  await expect(cart).toBeVisible();
  await expect(page.getByText('₹390.15').filter({ visible: true }).first()).toBeVisible();

  // A second portion would pass ₹500, and the server says no.
  await page
    .getByRole('button', { name: /^One more/ })
    .filter({ visible: true })
    .click();
  await expect(page.getByRole('alert').filter({ visible: true }).first()).toContainText('500');

  await cart.click();
  await page.getByRole('button', { name: 'Yes, place it' }).click();
  await expect(page.getByText(/your order is placed/)).toBeVisible();
  await expect(page.getByText('place_order', { exact: true })).toBeVisible();
  // The order's progress reaches the chat without a reload.
  await expect(page.getByText('Order update').first()).toBeVisible();

  // "New" must leave a chat that was started on this page, not only one opened from history.
  await expect(page).toHaveURL(/\?c=/);
  await page.getByRole('link', { name: 'New chat' }).click();
  await expect(page.getByRole('heading', { name: 'Bolo, kya khaoge?' })).toBeVisible();
  await expect(page.getByText(/your order is placed/)).toHaveCount(0);
  // The order just placed is remembered and offered again.
  await expect(page.getByRole('button', { name: /Get me my usual from/ })).toBeVisible();

  await page.getByRole('link', { name: 'Orders', exact: true }).click();
  // Wait for the page itself: the same amount is shown several times in the chat.
  await expect(page.getByRole('heading', { name: 'Your orders' })).toBeVisible();
  await expect(page.getByText('₹390.15').first()).toBeVisible();
});

test('refuses a write that comes from another site', async ({ request }) => {
  const response = await request.post('/api/twiggy/cart/items', {
    data: { dish_id: 'D0001' },
    headers: { origin: 'https://attacker.example' },
  });
  expect(response.status()).toBe(403);
});
