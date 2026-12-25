import { expect, type Page, test } from '@playwright/test';

async function signUp(page: Page, name: string) {
  await page.getByLabel('Name').fill(name);
  await page.getByLabel('Email').fill(`${name.toLowerCase()}-${crypto.randomUUID()}@test.invalid`);
  await page.getByLabel('Password').fill('a-long-test-password');
  await page.getByRole('button', { name: 'Create account' }).click();
}

test('the link stays when the first look for one answers late', async ({ page }) => {
  await page.goto('/signup');
  await signUp(page, 'Quick');
  await expect(page.getByRole('heading', { name: 'Bolo, kya khaoge?' })).toBeVisible();
  const added = await page.request.post('/api/twiggy/cart/items', {
    data: { dish_id: 'D0001' },
    headers: { origin: new URL(page.url()).origin },
  });
  expect(added.ok()).toBe(true);

  // Hold back the panel's "is there a link already?" until after the tap.
  await page.route('**/api/twiggy/cart/group', async (route) => {
    if (route.request().method() !== 'GET') return route.continue();
    const answer = await route.fetch();
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.fulfill({ response: answer });
  });
  await page.goto('/explore');
  const share = page.getByRole('button', { name: 'Order with friends' });
  if (!(await share.isVisible())) {
    await page
      .getByRole('button', { name: /bill|cart/i })
      .first()
      .click();
  }
  const lateAnswer = page.waitForResponse(
    (response) => response.url().endsWith('/cart/group') && response.request().method() === 'GET',
  );
  await share.click();
  await expect(page.getByLabel('Shared order link')).toBeVisible();
  await lateAnswer;
  await page.waitForTimeout(300);
  await expect(page.getByLabel('Shared order link')).toBeVisible();
});

test('the invitation is on the sign-up link before any script has run', async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    ...(baseURL ? { baseURL } : {}),
    javaScriptEnabled: false,
  });
  const page = await context.newPage();
  await page.goto('/login?next=/join/abc');
  await expect(page.getByRole('link', { name: 'Create an account' })).toHaveAttribute(
    'href',
    '/signup?next=/join/abc',
  );
  await context.close();
});

test('a friend adds to a shared order from the link and the host sees it', async ({
  page,
  browser,
  baseURL,
}) => {
  await page.goto('/signup');
  await signUp(page, 'Host');
  await expect(page.getByRole('heading', { name: 'Bolo, kya khaoge?' })).toBeVisible();
  const added = await page.request.post('/api/twiggy/cart/items', {
    data: { dish_id: 'D0001' },
    headers: { origin: new URL(page.url()).origin },
  });
  expect(added.ok()).toBe(true);

  await page.goto('/explore');
  const cart = page.getByRole('button', { name: /bill|cart/i }).first();
  if (!(await page.getByRole('button', { name: 'Order with friends' }).isVisible())) {
    await cart.click();
  }
  await page.getByRole('button', { name: 'Order with friends' }).click();
  const link = await page.getByLabel('Shared order link').inputValue();

  const friend = await (await browser.newContext(baseURL ? { baseURL } : {})).newPage();
  await friend.goto(link);
  // Signing up from an invitation leads back to it.
  await friend.getByRole('link', { name: 'Create an account' }).click();
  await signUp(friend, 'Friend');
  await expect(friend.getByText('Host invited you to order')).toBeVisible();
  await friend.getByRole('button', { name: /^Add / }).first().click();
  await expect(friend.getByRole('region', { name: 'Shared bill' })).toContainText('You');

  await expect(page.getByText(/Added by Friend/).first()).toBeVisible();
  await friend.context().close();
});
