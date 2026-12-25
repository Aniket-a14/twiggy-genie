import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { expect, test } from '@playwright/test';

test('an outside assistant’s order waits for a tap on the Orders page', async ({
  page,
  baseURL,
}) => {
  await page.goto('/signup');
  await page.getByLabel('Name').fill('Owner');
  await page.getByLabel('Email').fill(`owner-${crypto.randomUUID()}@test.invalid`);
  await page.getByLabel('Password').fill('a-long-test-password');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('heading', { name: 'Bolo, kya khaoge?' })).toBeVisible();

  await page.goto('/profile');
  await page.getByRole('button', { name: 'Create a connection token' }).click();
  const command = await page.getByLabel('Connection command').inputValue();
  const token = /Bearer (\S+?)"/.exec(command)?.[1] as string;

  const assistant = new Client({ name: 'outside-assistant', version: '1.0.0' });
  await assistant.connect(
    new StreamableHTTPClientTransport(new URL('/mcp', baseURL), {
      requestInit: { headers: { authorization: `Bearer ${token}` } },
    }),
  );
  const call = async (name: string, args: Record<string, unknown> = {}) => {
    const result = await assistant.callTool({ name, arguments: args });
    const [first] = result.content as { text: string }[];
    return JSON.parse(first?.text ?? '{}');
  };
  await call('add_to_cart', { dish_id: 'D0001' });
  const { confirmation_id: id } = await call('preview_order');
  expect((await call('place_order', { confirmation_id: id })).code).toBe('APPROVAL_REQUIRED');

  await page.goto('/orders');
  await expect(page.getByText('Your assistant wants to order')).toBeVisible();
  await page.getByRole('button', { name: 'Approve' }).click();
  await expect(page.getByRole('status')).toContainText('Approved');

  expect((await call('place_order', { confirmation_id: id })).status).toBe('PLACED');
  await assistant.close();
});
