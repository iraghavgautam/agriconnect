import { test, expect } from '@playwright/test';

test.describe('AgriConnect End-to-End Flow & Security', () => {
  test('Full B2B lifecycle: Farmer lists -> Buyer browses & inquires -> Farmer Contacted -> Completed', async ({ page, request }) => {
    // 1. Farmer login
    await page.goto('/login');
    await page.fill('#phone', '9876543210');
    await page.click('button[type="submit"]');
    await page.fill('input[placeholder*="123456"]', '123456');
    await page.click('button[type="submit"]');
    await page.waitForURL('**/farmer/dashboard');

    // 2. Navigate to New Listing Wizard
    await page.click('a:has-text("List New Crop")');
    await page.waitForURL('**/farmer/listings/new');

    // Voice parse API check
    const voiceRes = await page.request.post('/api/voice-parse', {
      data: { text: 'I have 320 kg fresh tomatoes for 31 rupees' },
    });
    expect(voiceRes.ok()).toBeTruthy();
    const voiceJson = await voiceRes.json();
    expect(voiceJson.cropName).toBe('Tomatoes');

    // Step 1: Enter details
    await page.selectOption('select >> nth=0', 'Tomatoes');
    await page.fill('input[placeholder="e.g. 500"]', '320');
    await page.click('button:has-text("Continue to Step 2")');

    // Step 2: Upload photo & verify CropVision scan
    await page.setInputFiles('input[type="file"]', 'public/images/mock-tomatoes.jpg');
    await expect(page.locator('text=Assigned Quality: Grade')).toBeVisible({ timeout: 10000 });
    await page.click('button:has-text("Continue to Step 3")');

    // Step 3: Enter asking price & publish
    await expect(page.locator('text=Fair-Price Index')).toBeVisible({ timeout: 5000 });
    await page.fill('input[placeholder*="Enter rate"]', '31');
    await page.click('button:has-text("Publish Crop Listing")');
    await page.waitForURL('**/farmer/dashboard', { timeout: 10000 });

    // Verify new listing appears on farmer dashboard
    await expect(page.locator('text=320 kg').first()).toBeVisible({ timeout: 5000 });

    // 3. Sign out as Farmer
    await page.click('button:has-text("Sign Out")');
    await page.waitForURL('**/');

    // 4. Login as Buyer
    await page.goto('/login');
    await page.click('button:has-text("I\'m a Buyer")');
    await page.click('button[type="submit"]');
    await page.fill('input[placeholder*="123456"]', '123456');
    await page.click('button[type="submit"]');
    await page.waitForURL('**/buyer/dashboard');

    // 5. Browse marketplace & filter by Indore + Tomatoes
    await page.click('a:has-text("Browse Marketplace")');
    await page.waitForURL('**/buyer/browse');
    await expect(page.locator('select >> nth=1')).toContainText('Indore');
    await page.selectOption('select >> nth=0', 'Tomatoes');
    await page.locator('a:has-text("Inspect Produce")').first().click();
    await page.waitForURL('**/listings/*');

    // 6. Send Buyer Inquiry
    const uniqueMsg = `E2E Test Inquiry ${Date.now()}`;
    await page.fill('textarea', uniqueMsg);
    await page.click('button:has-text("Submit Sourcing Inquiry")');
    await expect(page.locator('text=Inquiry Sent Successfully')).toBeVisible({ timeout: 5000 });

    // 7. Sign out Buyer & Login Farmer to mark Contacted -> Completed
    await page.goto('/buyer/dashboard');
    await page.click('button:has-text("Sign Out")');
    await page.waitForURL('**/');

    await page.goto('/login');
    await page.fill('#phone', '9876543210');
    await page.click('button[type="submit"]');
    await page.fill('input[placeholder*="123456"]', '123456');
    await page.click('button[type="submit"]');
    await page.waitForURL('**/farmer/dashboard');

    const inqCard = page.locator('div.glass-card', { hasText: uniqueMsg }).first();
    await expect(inqCard).toBeVisible({ timeout: 5000 });
    await inqCard.locator('button:has-text("Mark Contacted")').click();
    await expect(inqCard.locator('text=CONTACTED')).toBeVisible({ timeout: 5000 });
    await inqCard.locator('button:has-text("Complete Deal")').click();
    await expect(inqCard.locator('text=COMPLETED')).toBeVisible({ timeout: 5000 });

    // Cleanup: delete the E2E test listing (320 kg) via UI
    const testListingCard = page.locator('div.glass-card', { hasText: '320 kg' }).first();
    page.once('dialog', (d) => d.accept());
    await testListingCard.locator('button[title="Delete listing"]').click();
    await page.waitForTimeout(800);

    // 8. API Security: unauthenticated mutations must return 401
    const unauthDel = await request.delete('/api/listings/some-id');
    expect(unauthDel.status()).toBe(401);
    const unauthInq = await request.get('/api/inquiries');
    expect(unauthInq.status()).toBe(401);
  });
});
