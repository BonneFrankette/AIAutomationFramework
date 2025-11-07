export class SelectorStrategy {
  /**
   * Generate robust selectors with fallback strategies
   */
  static generateRobustSelector(element: string, context?: string): string[] {
    const selectors: string[] = [];

    // Strategy 1: data-testid (most stable)
    selectors.push(`[data-testid="${this.toKebabCase(element)}"]`);

    // Strategy 2: aria-label (semantic and accessible)
    selectors.push(`[aria-label="${element}"]`);

    // Strategy 3: role-based (semantic)
    const role = this.inferRole(element);
    if (role) {
      selectors.push(`role=${role}[name="${element}"]`);
    }

    // Strategy 4: text content
    selectors.push(`text=${element}`);

    // Strategy 5: placeholder
    selectors.push(`[placeholder="${element}"]`);

    return selectors;
  }

  /**
   * Convert text to kebab-case for data-testid
   */
  static toKebabCase(text: string): string {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  /**
   * Infer ARIA role from element description
   */
  static inferRole(description: string): string | null {
    const lowerDesc = description.toLowerCase();

    if (lowerDesc.includes('button') || lowerDesc.includes('submit')) {
      return 'button';
    }
    if (lowerDesc.includes('link')) {
      return 'link';
    }
    if (lowerDesc.includes('input') || lowerDesc.includes('field')) {
      return 'textbox';
    }
    if (lowerDesc.includes('checkbox')) {
      return 'checkbox';
    }
    if (lowerDesc.includes('radio')) {
      return 'radio';
    }
    if (lowerDesc.includes('heading') || lowerDesc.includes('title')) {
      return 'heading';
    }
    if (lowerDesc.includes('image') || lowerDesc.includes('img')) {
      return 'img';
    }

    return null;
  }

  /**
   * Generate Playwright locator code
   */
  static generatePlaywrightLocator(selector: string): string {
    if (selector.startsWith('role=')) {
      const match = selector.match(/role=(\w+)\[name="([^"]+)"\]/);
      if (match) {
        return `page.getByRole('${match[1]}', { name: '${match[2]}' })`;
      }
    }

    if (selector.startsWith('text=')) {
      const text = selector.substring(5);
      return `page.getByText('${text}')`;
    }

    if (selector.startsWith('[data-testid=')) {
      const match = selector.match(/\[data-testid="([^"]+)"\]/);
      if (match) {
        return `page.getByTestId('${match[1]}')`;
      }
    }

    if (selector.startsWith('[aria-label=')) {
      const match = selector.match(/\[aria-label="([^"]+)"\]/);
      if (match) {
        return `page.getByLabel('${match[1]}')`;
      }
    }

    if (selector.startsWith('[placeholder=')) {
      const match = selector.match(/\[placeholder="([^"]+)"\]/);
      if (match) {
        return `page.getByPlaceholder('${match[1]}')`;
      }
    }

    // Fallback to CSS selector
    return `page.locator('${selector}')`;
  }
}
