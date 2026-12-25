/** Speech in and out. The browser's speech service is replaced: tests have no microphone. */
import { expect, test } from '@playwright/test';

test('a spoken yes places the previewed order and the answer is read aloud', async ({
  page,
  isMobile,
}) => {
  await page.addInitScript(`
    class FakeRecognition {
      start() {
        setTimeout(() => {
          this.onresult({ results: [[{ transcript: 'yes' }]] });
          this.onend();
        }, 100);
      }
      abort() {}
    }
    window.SpeechRecognition = FakeRecognition;
    window.webkitSpeechRecognition = FakeRecognition;
    window.said = [];
    window.speechSynthesis.speak = (utterance) => window.said.push(utterance.text);
  `);
  await page.goto('/signup');
  await page.getByLabel('Name').fill('Asha');
  await page.getByLabel('Email').fill(`voice-${Date.now()}-${Math.random()}@example.com`);
  await page.getByLabel('Password').fill('a-long-test-password');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('heading', { name: 'Bolo, kya khaoge?' })).toBeVisible();

  const added = await page.request.post('/api/twiggy/cart/items', {
    data: { dish_id: 'D0001' },
    headers: { origin: new URL(page.url()).origin },
  });
  expect(added.status()).toBe(200);
  await page.reload();
  if (isMobile) await page.getByRole('button', { name: /in cart/ }).click();
  await page.getByRole('button', { name: 'Check out with Genie' }).click();
  await expect(page.getByRole('button', { name: 'Yes, place it' })).toBeVisible();

  await page.getByRole('button', { name: 'Order by voice' }).click();
  await expect(page.getByText(/your order is placed/)).toBeVisible();
  await expect.poll(() => page.evaluate('window.said.join(" ")')).toContain('rupees');
  // The long order id is shown but not read out.
  expect(await page.evaluate('window.said.join(" ")')).not.toContain('Order id');
});
