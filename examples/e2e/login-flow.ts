import { test, expect } from '@playwright/test';

/**
 * Example: Login Flow Test
 *
 * This example demonstrates:
 * - Navigation
 * - Form filling
 * - Button clicking
 * - URL verification
 * - Element visibility assertions
 */

test('User login flow', async ({ page }) => {
  // Navigate to login page
  await page.goto('https://demo.example.com/login');

  // Fill credentials using data-testid (preferred)
  await page.getByTestId('email-input').fill('demo@example.com');
  await page.getByTestId('password-input').fill('DemoPassword123');

  // Click submit button using role
  await page.getByRole('button', { name: 'Login' }).click();

  // Wait for navigation
  await page.waitForURL('**/dashboard');

  // Verify welcome message appears
  await expect(page.getByText('Welcome back')).toBeVisible();

  // Verify user menu contains email
  await expect(page.getByTestId('user-menu')).toContainText('demo@example.com');
});

test('Login with invalid credentials', async ({ page }) => {
  await page.goto('https://demo.example.com/login');

  await page.getByTestId('email-input').fill('wrong@example.com');
  await page.getByTestId('password-input').fill('WrongPassword');

  await page.getByRole('button', { name: 'Login' }).click();

  // Verify error message
  await expect(page.getByText('Invalid credentials')).toBeVisible();

  // Verify still on login page
  await expect(page).toHaveURL(/.*login/);
});

test('Login form validation', async ({ page }) => {
  await page.goto('https://demo.example.com/login');

  // Try to submit empty form
  await page.getByRole('button', { name: 'Login' }).click();

  // Verify validation errors
  await expect(page.getByText('Email is required')).toBeVisible();
  await expect(page.getByText('Password is required')).toBeVisible();

  // Fill invalid email
  await page.getByTestId('email-input').fill('notanemail');
  await page.getByRole('button', { name: 'Login' }).click();

  await expect(page.getByText('Invalid email format')).toBeVisible();
});
