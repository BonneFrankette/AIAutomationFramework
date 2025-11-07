# Visual Testing Tutorial

Complete guide to visual regression testing with screenshot comparison.

## Table of Contents

1. [Introduction](#introduction)
2. [Basic Screenshot Comparison](#basic-screenshot-comparison)
3. [Responsive Testing](#responsive-testing)
4. [Hiding Dynamic Elements](#hiding-dynamic-elements)
5. [Managing Baselines](#managing-baselines)
6. [Threshold Configuration](#threshold-configuration)

## Introduction

Visual tests capture screenshots and compare them pixel-by-pixel against baseline images to detect visual regressions.

**When to use Visual tests:**
- Detecting UI regressions
- Cross-browser visual differences
- Responsive design validation
- Theme/styling changes
- Component library updates

## Basic Screenshot Comparison

### Test Description

```
Visual test for homepage:
- Capture screenshot at 1920x1080
- Compare against baseline
- Threshold: 1% difference acceptable
```

### Generate Visual Test

```bash
curl -X POST http://localhost:3000/api/tests/generate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "projectId": "proj-123",
    "testType": "visual",
    "description": "Test homepage visual appearance",
    "config": {
      "baselineDir": "./baselines",
      "outputDir": "./test-results",
      "threshold": 0.01,
      "viewports": [
        {"width": 1920, "height": 1080, "name": "desktop"}
      ]
    }
  }'
```

### Generated Test Case

```json
{
  "name": "Homepage visual test",
  "url": "https://example.com",
  "threshold": 0.01,
  "viewports": [
    {"width": 1920, "height": 1080, "name": "desktop"}
  ]
}
```

### Execution Results

```json
{
  "comparisons": [
    {
      "testName": "Homepage visual test",
      "viewport": "desktop",
      "passed": true,
      "diffPixels": 124,
      "diffPercentage": 0.006,
      "baselinePath": "./baselines/homepage-desktop.png",
      "actualPath": "./test-results/actual/homepage-desktop.png",
      "diffPath": "",
      "threshold": 0.01
    }
  ]
}
```

## Responsive Testing

### Multiple Viewports

```
Test homepage across devices:
- Desktop: 1920x1080
- Tablet: 768x1024
- Mobile: 375x667
- Mobile Landscape: 667x375
```

### Configuration

```bash
curl -X POST http://localhost:3000/api/tests/generate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "projectId": "proj-123",
    "testType": "visual",
    "description": "Test responsive design",
    "config": {
      "baselineDir": "./baselines",
      "outputDir": "./test-results",
      "threshold": 0.01,
      "viewports": [
        {"width": 1920, "height": 1080, "name": "desktop"},
        {"width": 768, "height": 1024, "name": "tablet"},
        {"width": 375, "height": 667, "name": "mobile"},
        {"width": 667, "height": 375, "name": "mobile-landscape"}
      ]
    }
  }'
```

### Results Per Viewport

```json
{
  "comparisons": [
    {
      "testName": "Homepage",
      "viewport": "desktop",
      "passed": true,
      "diffPercentage": 0.005
    },
    {
      "testName": "Homepage",
      "viewport": "tablet",
      "passed": true,
      "diffPercentage": 0.008
    },
    {
      "testName": "Homepage",
      "viewport": "mobile",
      "passed": false,
      "diffPercentage": 1.2,
      "diffPath": "./test-results/diff/homepage-mobile.png"
    }
  ]
}
```

## Hiding Dynamic Elements

### Elements to Hide

Common dynamic elements that cause false positives:
- Timestamps
- Advertisement banners
- Live chat widgets
- User avatars
- Random content
- Analytics scripts

### Test Description

```
Test homepage visual:
- Hide dynamic elements:
  - .advertisement
  - .timestamp
  - .live-chat-widget
  - .random-content-carousel
- Viewports: desktop, mobile
```

### Configuration

```json
{
  "testCases": [
    {
      "name": "Homepage without dynamic content",
      "url": "https://example.com",
      "hideSelectors": [
        ".advertisement",
        ".timestamp",
        ".live-chat-widget",
        ".random-content-carousel"
      ],
      "viewports": [
        {"width": 1920, "height": 1080, "name": "desktop"},
        {"width": 375, "height": 667, "name": "mobile"}
      ]
    }
  ]
}
```

### How It Works

Before capturing the screenshot, the test runner executes:

```javascript
for (const selector of hideSelectors) {
  await page.evaluate((sel) => {
    const elements = document.querySelectorAll(sel);
    elements.forEach((el) => {
      el.style.visibility = 'hidden';
    });
  }, selector);
}
```

## Managing Baselines

### First Run - Create Baseline

On the first run, no baseline exists:

```json
{
  "passed": true,
  "diffPixels": 0,
  "diffPercentage": 0,
  "message": "Baseline created from actual"
}
```

The actual screenshot becomes the baseline.

### Update Baseline

When intentional changes are made (e.g., design update):

```bash
# Option 1: Delete old baseline and run test again
rm baselines/homepage-desktop.png
curl -X POST http://localhost:3000/api/tests/$TEST_PLAN_ID/execute \
  -H "Authorization: Bearer $TOKEN"

# Option 2: Copy actual to baseline
cp test-results/actual/homepage-desktop.png baselines/homepage-desktop.png
```

### Baseline Organization

```
baselines/
├── homepage-desktop.png
├── homepage-tablet.png
├── homepage-mobile.png
├── about-desktop.png
├── contact-desktop.png
└── ...
```

## Threshold Configuration

### Understanding Thresholds

Threshold = maximum acceptable difference percentage.

- `0.00` = Pixel-perfect match required
- `0.01` = 1% difference allowed (recommended for most cases)
- `0.05` = 5% difference allowed (for dynamic content)
- `0.10` = 10% difference (very lenient)

### Per-Test Thresholds

```json
{
  "testCases": [
    {
      "name": "Static page",
      "url": "https://example.com/about",
      "threshold": 0.001
    },
    {
      "name": "Homepage with dynamic content",
      "url": "https://example.com",
      "threshold": 0.02
    },
    {
      "name": "Dashboard with charts",
      "url": "https://example.com/dashboard",
      "threshold": 0.05
    }
  ]
}
```

### Diff Image Configuration

```json
{
  "config": {
    "threshold": 0.01,
    "includeAA": false,
    "alpha": 0.1,
    "diffColor": [255, 0, 0]
  }
}
```

- `includeAA`: Include anti-aliasing differences
- `alpha`: Opacity threshold (0-1)
- `diffColor`: RGB color for diff pixels (red = [255, 0, 0])

## Advanced Use Cases

### Test Dark Mode vs Light Mode

```
Test theme switching:
1. Capture homepage in light mode
2. Capture homepage in dark mode
3. Compare light vs dark (should be different)
```

```json
{
  "testCases": [
    {
      "name": "Homepage light mode",
      "url": "https://example.com?theme=light"
    },
    {
      "name": "Homepage dark mode",
      "url": "https://example.com?theme=dark"
    }
  ]
}
```

### Test Specific Elements

```json
{
  "testCases": [
    {
      "name": "Header component",
      "url": "https://example.com",
      "selector": "header.main-header"
    },
    {
      "name": "Footer component",
      "url": "https://example.com",
      "selector": "footer.main-footer"
    }
  ]
}
```

### Cross-Browser Visual Testing

```json
{
  "config": {
    "browsers": ["chromium", "firefox", "webkit"],
    "viewports": [
      {"width": 1920, "height": 1080, "name": "desktop"}
    ]
  }
}
```

Results:
```
homepage-desktop-chromium.png
homepage-desktop-firefox.png
homepage-desktop-webkit.png
```

## Viewing Diff Images

### Access via API

```bash
# Get all artifacts
curl -X GET http://localhost:3000/api/artifacts/executions/$EXECUTION_ID \
  -H "Authorization: Bearer $TOKEN"

# Download diff image
curl -O http://localhost:3000/api/artifacts/$ARTIFACT_ID/download \
  -H "Authorization: Bearer $TOKEN"
```

### Diff Image Example

Red pixels indicate differences:

```
Baseline: homepage-desktop.png (baseline)
Actual:   homepage-desktop.png (latest)
Diff:     homepage-desktop-diff.png (red highlights)
```

## Best Practices

1. **Use stable test environments** - avoid testing production with changing content
2. **Hide dynamic elements** - timestamps, ads, random content
3. **Set appropriate thresholds** - stricter for static pages, lenient for dynamic
4. **Test across viewports** - mobile, tablet, desktop
5. **Update baselines intentionally** - not automatically
6. **Version control baselines** - commit to Git
7. **Test component isolation** - use `selector` for specific elements
8. **Test different states** - logged in/out, empty/full states

## Troubleshooting

### Issue: Too many false positives

**Solution:** Increase threshold or hide dynamic elements

```json
{
  "threshold": 0.02,
  "hideSelectors": [".timestamp", ".ad-banner"]
}
```

### Issue: Fonts render differently

**Solution:** Ensure consistent font loading

```json
{
  "waitForSelector": "body.fonts-loaded"
}
```

### Issue: Images still loading

**Solution:** Wait for network idle

```json
{
  "waitForTimeout": 5000
}
```

## Next Steps

- [E2E Testing Tutorial](./TUTORIAL_E2E.md)
- [API Testing Tutorial](./TUTORIAL_API.md)
- [Cookbook: Visual Testing Recipes](./COOKBOOK.md#visual-testing-recipes)
- [API Reference](./API_REFERENCE.md)
