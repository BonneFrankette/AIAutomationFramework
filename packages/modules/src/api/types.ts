export interface APITestConfig {
  baseUrl: string;
  headers?: Record<string, string>;
  timeout?: number;
  retries?: number;
  validateStatus?: boolean;
}

export interface APITestCase {
  name: string;
  description?: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  endpoint: string;
  headers?: Record<string, string>;
  body?: any;
  queryParams?: Record<string, string>;
  expectedStatus?: number;
  expectedBody?: any;
  expectedHeaders?: Record<string, string>;
  assertions?: APIAssertion[];
}

export interface APIAssertion {
  type: 'status' | 'body' | 'header' | 'jsonPath' | 'responseTime';
  path?: string;
  operator: 'equals' | 'contains' | 'matches' | 'lessThan' | 'greaterThan';
  value: any;
}

export interface GeneratedAPITest {
  code: string;
  testCases: APITestCase[];
  dependencies: string[];
}
