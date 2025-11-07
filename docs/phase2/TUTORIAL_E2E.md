# E2E Testing Tutorial

Complete guide to creating and running End-to-End web tests with Playwright.

## Table of Contents

1. [Introduction](#introduction)
2. [Basic Login Test](#basic-login-test)
3. [Complex Form Test](#complex-form-test)
4. [Multi-Page Navigation](#multi-page-navigation)
5. [Robust Selectors](#robust-selectors)
6. [Screenshots & Videos](#screenshots--videos)
7. [Debugging](#debugging)

## Introduction

E2E tests simulate real user interactions with your web application using Playwright, which supports Chromium, Firefox, and WebKit browsers.

**When to use E2E tests:**
- Testing complete user workflows
- Validating UI interactions
- Cross-browser compatibility
- Critical user journeys (login, checkout, etc.)

## Basic Login Test

### Step 1: Generate the Test

```bash
curl -X POST http://localhost:3000/api/tests/generate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "projectId": "proj-123",
    "testType": "e2e_web",
    "description": "Test user login:\n1. Navigate to /login\n2. Fill email: demo@example.com\n3. Fill password: Password123\n4. Click Submit button\n5. Verify redirect to /dashboard\n6. Verify welcome message appears",
    "config": {
      "baseUrl": "https://demo.example.com",
      "browsers": ["chromium"],
      "headless": true,
      "screenshots": "on-failure",
      "video": "retain-on-failure"
    }
  }'
```

### Step 2: Review Generated Code

The AI will generate Playwright code like this:

```typescript
import { test, expect } from '@playwright/test';

test('User login flow', async ({ page }) => {
  // Navigate to login page
  await page.goto('/login');

  // Fill credentials
  await page.getByTestId('email-input').fill('demo@example.com');
  await page.getByTestId('password-input').fill('Password123');

  // Submit form
  await page.getByRole('button', { name: 'Submit' }).click();

  // Wait for navigation
  await page.waitForURL('/dashboard');

  // Verify welcome message
  await expect(page.getByText('Welcome')).toBeVisible();
});
```

### Step 3: Execute the Test

```bash
curl -X POST http://localhost:3000/api/tests/$TEST_PLAN_ID/execute \
  -H "Authorization: Bearer $TOKEN"
```

### Step 4: View Results

```bash
curl -X GET http://localhost:3000/api/tests/executions/$EXECUTION_ID \
  -H "Authorization: Bearer $TOKEN"
```

## Complex Form Test

Testing a multi-field registration form with validation.

### Natural Language Description

```
Test the registration form at /register:

1. Fill out the form:
   - First Name: John
   - Last Name: Doe
   - Email: john.doe@example.com
   - Password: SecureP@ss123
   - Confirm Password: SecureP@ss123
   - Country: United States (select dropdown)
   - Accept Terms: check checkbox

2. Test validation:
   - Leave email empty and submit
   - Verify error message "Email is required"
   - Fill invalid email "notanemail"
   - Verify error "Invalid email format"
   - Enter mismatched passwords
   - Verify "Passwords must match"

3. Submit valid form:
   - Fill all fields correctly
   - Click Register button
   - Verify success message
   - Verify redirect to /verify-email
```

### Generated Code Example

```typescript
test('Registration form with validation', async ({ page }) => {
  await page.goto('/register');

  // Test required field validation
  await page.getByRole('button', { name: 'Register' }).click();
  await expect(page.getByText('Email is required')).toBeVisible();

  // Test invalid email format
  await page.getByLabel('Email').fill('notanemail');
  await page.getByRole('button', { name: 'Register' }).click();
  await expect(page.getByText('Invalid email format')).toBeVisible();

  // Test password mismatch
  await page.getByLabel('Password').fill('SecureP@ss123');
  await page.getByLabel('Confirm Password').fill('DifferentPass123');
  await page.getByRole('button', { name: 'Register' }).click();
  await expect(page.getByText('Passwords must match')).toBeVisible();

  // Fill valid form
  await page.getByLabel('First Name').fill('John');
  await page.getByLabel('Last Name').fill('Doe');
  await page.getByLabel('Email').fill('john.doe@example.com');
  await page.getByLabel('Password').fill('SecureP@ss123');
  await page.getByLabel('Confirm Password').fill('SecureP@ss123');
  await page.getByLabel('Country').selectOption('United States');
  await page.getByLabel('Accept Terms').check();

  // Submit
  await page.getByRole('button', { name: 'Register' }).click();

  // Verify success
  await expect(page.getByText('Registration successful')).toBeVisible();
  await page.waitForURL('/verify-email');
});
```

## Multi-Page Navigation

Testing a complete e-commerce checkout flow.

### Test Description

```
Test complete checkout flow:

1. Homepage (/):
   - Click "Shop Now" button

2. Product Listing (/products):
   - Search for "laptop"
   - Click first product

3. Product Details (/products/123):
   - Select quantity: 2
   - Click "Add to Cart"
   - Verify cart badge shows 2

4. Cart (/cart):
   - Verify product is listed
   - Click "Proceed to Checkout"

5. Checkout (/checkout):
   - Fill shipping info
   - Fill payment info
   - Click "Place Order"

6. Confirmation (/orders/456):
   - Verify order number appears
   - Verify "Order confirmed" message
```

### Generated Code with Page Objects

```typescript
import { test, expect, Page } from '@playwright/test';

// Page Object: Homepage
class Homepage {
  constructor(private page: Page) {}

  async clickShopNow() {
    await this.page.getByRole('button', { name: 'Shop Now' }).click();
  }
}

// Page Object: Product Listing
class ProductListing {
  constructor(private page: Page) {}

  async searchProduct(query: string) {
    await this.page.getByPlaceholder('Search products').fill(query);
    await this.page.keyboard.press('Enter');
  }

  async selectFirstProduct() {
    await this.page.locator('.product-card').first().click();
  }
}

// Page Object: Product Details
class ProductDetails {
  constructor(private page: Page) {}

  async selectQuantity(qty: number) {
    await this.page.getByLabel('Quantity').fill(qty.toString());
  }

  async addToCart() {
    await this.page.getByRole('button', { name: 'Add to Cart' }).click();
  }

  async getCartBadgeCount(): Promise<number> {
    const text = await this.page.getByTestId('cart-badge').textContent();
    return parseInt(text || '0');
  }
}

// Test
test('Complete checkout flow', async ({ page }) => {
  const homepage = new Homepage(page);
  const productListing = new ProductListing(page);
  const productDetails = new ProductDetails(page);

  // Navigate and search
  await page.goto('/');
  await homepage.clickShopNow();

  await productListing.searchProduct('laptop');
  await productListing.selectFirstProduct();

  // Add to cart
  await productDetails.selectQuantity(2);
  await productDetails.addToCart();

  const cartCount = await productDetails.getCartBadgeCount();
  expect(cartCount).toBe(2);

  // Continue to cart and checkout...
});
```

## Robust Selectors

The framework generates selectors with multiple fallback strategies:

### Selector Hierarchy

1. **data-testid** (preferred):
   ```typescript
   await page.getByTestId('submit-button');
   ```

2. **ARIA role + name**:
   ```typescript
   await page.getByRole('button', { name: 'Submit' });
   ```

3. **ARIA label**:
   ```typescript
   await page.getByLabel('Email Address');
   ```

4. **Text content**:
   ```typescript
   await page.getByText('Click here to continue');
   ```

5. **Placeholder**:
   ```typescript
   await page.getByPlaceholder('Enter your email');
   ```

### Example: Smart Selector Generation

Input:
```
Click the "Submit" button
```

Generated selectors (in order of preference):
```typescript
// Try data-testid first
await page.getByTestId('submit-button').click();

// Fallback to role
await page.getByRole('button', { name: 'Submit' }).click();

// Fallback to text
await page.getByText('Submit').click();
```

## Screenshots & Videos

### Configuration

```json
{
  "screenshots": "on-failure",  // "off" | "on" | "on-failure"
  "video": "retain-on-failure", // "off" | "on" | "retain-on-failure"
  "viewport": {
    "width": 1280,
    "height": 720
  }
}
```

### Taking Screenshots Manually

```typescript
// In your test description
await page.screenshot({ path: 'homepage.png' });

// Full page screenshot
await page.screenshot({ path: 'full-page.png', fullPage: true });

// Element screenshot
const element = await page.locator('.header');
await element.screenshot({ path: 'header.png' });
```

### Viewing Artifacts

```bash
# Get all screenshots for an execution
curl -X GET http://localhost:3000/api/artifacts/executions/$EXECUTION_ID \
  -H "Authorization: Bearer $TOKEN"

# Download screenshot
curl -O http://localhost:3000/api/artifacts/$ARTIFACT_ID/download \
  -H "Authorization: Bearer $TOKEN"
```

## Debugging

### Enable Debug Mode

```json
{
  "headless": false,  // See the browser
  "slowMo": 1000,     // Slow down by 1 second
  "screenshots": "on" // Take screenshots at each step
}
```

### Debug Test Generation

If the generated test doesn't work:

```bash
# Regenerate with feedback
curl -X POST http://localhost:3000/api/tests/$TEST_PLAN_ID/regenerate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "feedback": "The login button selector is wrong. It should use data-testid=\"login-btn\" instead of role=button"
  }'
```

### Common Issues

**Issue: Element not found**
```
Solution: Add explicit wait
await page.waitForSelector('[data-testid="submit-button"]');
```

**Issue: Element not clickable**
```
Solution: Wait for element to be visible and enabled
await page.getByTestId('submit-button').waitFor({ state: 'visible' });
await page.getByTestId('submit-button').click();
```

**Issue: Flaky test (timing)**
```
Solution: Use waitForLoadState
await page.goto('/page');
await page.waitForLoadState('networkidle');
```

## Best Practices

1. **Use data-testid attributes** in your application
2. **Wait for navigation** after form submissions
3. **Use explicit waits** for dynamic content
4. **Test across browsers** (Chromium, Firefox, WebKit)
5. **Keep tests independent** - each test should clean up after itself
6. **Use Page Objects** for complex tests
7. **Add descriptive names** to your tests

## Next Steps

- [API Testing Tutorial](./TUTORIAL_API.md)
- [Visual Testing Tutorial](./TUTORIAL_VISUAL.md)
- [Cookbook: 20+ Recipes](./COOKBOOK.md)
- [API Reference](./API_REFERENCE.md)
