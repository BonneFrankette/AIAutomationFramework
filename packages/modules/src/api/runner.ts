import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { TestStatus } from '@ai-automation/shared';
import { APITestConfig, APITestCase, APIAssertion } from './types';

export interface APIExecutionResult {
  status: TestStatus;
  duration: number;
  error?: string;
  stackTrace?: string;
  requests: RequestLog[];
}

export interface RequestLog {
  method: string;
  url: string;
  requestHeaders: Record<string, string>;
  requestBody?: any;
  responseStatus: number;
  responseHeaders: Record<string, string>;
  responseBody: any;
  duration: number;
}

export class APITestRunner {
  private client: AxiosInstance;
  private logs: RequestLog[] = [];

  constructor(private config: APITestConfig) {
    this.client = axios.create({
      baseURL: config.baseUrl,
      timeout: config.timeout || 30000,
      headers: config.headers || {},
      validateStatus: () => true, // Don't throw on any status
    });

    // Add request/response interceptors for logging
    this.client.interceptors.request.use((config) => {
      config.metadata = { startTime: Date.now() };
      return config;
    });

    this.client.interceptors.response.use((response) => {
      const duration = Date.now() - (response.config.metadata?.startTime || 0);

      this.logs.push({
        method: response.config.method?.toUpperCase() || 'GET',
        url: response.config.url || '',
        requestHeaders: response.config.headers as Record<string, string>,
        requestBody: response.config.data,
        responseStatus: response.status,
        responseHeaders: response.headers as Record<string, string>,
        responseBody: response.data,
        duration,
      });

      return response;
    });
  }

  async executeTestCase(testCase: APITestCase): Promise<APIExecutionResult> {
    const startTime = Date.now();
    this.logs = [];

    try {
      const response = await this.client.request({
        method: testCase.method,
        url: testCase.endpoint,
        headers: testCase.headers,
        data: testCase.body,
        params: testCase.queryParams,
      });

      // Run assertions
      if (testCase.assertions) {
        for (const assertion of testCase.assertions) {
          this.runAssertion(assertion, response);
        }
      }

      // Check expected status
      if (testCase.expectedStatus && response.status !== testCase.expectedStatus) {
        throw new Error(
          `Expected status ${testCase.expectedStatus}, got ${response.status}`
        );
      }

      const duration = Date.now() - startTime;

      return {
        status: TestStatus.PASSED,
        duration,
        requests: this.logs,
      };
    } catch (error) {
      const duration = Date.now() - startTime;

      return {
        status: TestStatus.FAILED,
        duration,
        error: error instanceof Error ? error.message : String(error),
        stackTrace: error instanceof Error ? error.stack : undefined,
        requests: this.logs,
      };
    }
  }

  private runAssertion(assertion: APIAssertion, response: AxiosResponse) {
    switch (assertion.type) {
      case 'status':
        if (response.status !== assertion.value) {
          throw new Error(`Status assertion failed: expected ${assertion.value}, got ${response.status}`);
        }
        break;

      case 'body':
        this.assertValue(response.data, assertion.operator, assertion.value);
        break;

      case 'header':
        const headerValue = response.headers[assertion.path || ''];
        this.assertValue(headerValue, assertion.operator, assertion.value);
        break;

      case 'jsonPath':
        const value = this.getValueByPath(response.data, assertion.path || '');
        this.assertValue(value, assertion.operator, assertion.value);
        break;

      case 'responseTime':
        const duration = this.logs[this.logs.length - 1]?.duration || 0;
        this.assertValue(duration, assertion.operator, assertion.value);
        break;
    }
  }

  private assertValue(actual: any, operator: string, expected: any) {
    switch (operator) {
      case 'equals':
        if (JSON.stringify(actual) !== JSON.stringify(expected)) {
          throw new Error(`Assertion failed: ${actual} !== ${expected}`);
        }
        break;

      case 'contains':
        if (!String(actual).includes(String(expected))) {
          throw new Error(`Assertion failed: ${actual} does not contain ${expected}`);
        }
        break;

      case 'matches':
        if (!new RegExp(expected).test(String(actual))) {
          throw new Error(`Assertion failed: ${actual} does not match ${expected}`);
        }
        break;

      case 'lessThan':
        if (Number(actual) >= Number(expected)) {
          throw new Error(`Assertion failed: ${actual} >= ${expected}`);
        }
        break;

      case 'greaterThan':
        if (Number(actual) <= Number(expected)) {
          throw new Error(`Assertion failed: ${actual} <= ${expected}`);
        }
        break;
    }
  }

  private getValueByPath(obj: any, path: string): any {
    const parts = path.split('.');
    let current = obj;

    for (const part of parts) {
      const arrayMatch = part.match(/(\w+)\[(\d+)\]/);
      if (arrayMatch) {
        current = current[arrayMatch[1]][parseInt(arrayMatch[2])];
      } else {
        current = current[part];
      }

      if (current === undefined) {
        return undefined;
      }
    }

    return current;
  }
}
