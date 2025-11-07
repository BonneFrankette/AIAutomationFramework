# API Testing Tutorial

Complete guide to testing REST and GraphQL APIs.

## Table of Contents

1. [Introduction](#introduction)
2. [Basic CRUD Operations](#basic-crud-operations)
3. [Authentication Testing](#authentication-testing)
4. [GraphQL Testing](#graphql-testing)
5. [Advanced Assertions](#advanced-assertions)
6. [Performance Testing](#performance-testing)

## Introduction

API tests validate your backend endpoints, ensuring correct responses, status codes, and data structures.

**When to use API tests:**
- Testing backend logic
- Validating data contracts
- Performance benchmarking
- Integration testing

## Basic CRUD Operations

### Test Description

```
Test the /users API with full CRUD:

1. GET /users - List all users
   - Should return 200
   - Response should be an array

2. POST /users - Create new user
   - Body: {" name": "John Doe", "email": "john@example.com" }
   - Should return 201
   - Response should contain the user ID
   - Email should match

3. GET /users/:id - Get specific user
   - Should return 200
   - Name should be "John Doe"

4. PATCH /users/:id - Update user
   - Body: { "name": "Jane Doe" }
   - Should return 200
   - Name should be updated

5. DELETE /users/:id - Delete user
   - Should return 204

6. GET /users/:id - Verify deletion
   - Should return 404
```

### Generate the Test

```bash
curl -X POST http://localhost:3000/api/tests/generate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d @- <<EOF
{
  "projectId": "proj-123",
  "testType": "api",
  "description": "Test the /users API with full CRUD:\n\n1. GET /users - List all users\n2. POST /users - Create user\n3. GET /users/:id - Get user\n4. PATCH /users/:id - Update user\n5. DELETE /users/:id - Delete user\n6. GET /users/:id - Verify 404",
  "config": {
    "baseUrl": "https://jsonplaceholder.typicode.com",
    "timeout": 10000,
    "headers": {
      "Content-Type": "application/json"
    }
  }
}
EOF
```

### Generated Test Cases

```json
{
  "testCases": [
    {
      "name": "List all users",
      "method": "GET",
      "endpoint": "/users",
      "expectedStatus": 200,
      "assertions": [
        {
          "type": "status",
          "operator": "equals",
          "value": 200
        },
        {
          "type": "body",
          "operator": "contains",
          "value": "["
        }
      ]
    },
    {
      "name": "Create new user",
      "method": "POST",
      "endpoint": "/users",
      "body": {
        "name": "John Doe",
        "email": "john@example.com"
      },
      "expectedStatus": 201,
      "assertions": [
        {
          "type": "status",
          "operator": "equals",
          "value": 201
        },
        {
          "type": "jsonPath",
          "path": "email",
          "operator": "equals",
          "value": "john@example.com"
        }
      ]
    }
  ]
}
```

## Authentication Testing

### JWT Authentication Flow

```
Test authentication flow:

1. POST /auth/register
   - Create account
   - Should return token

2. POST /auth/login
   - Login with credentials
   - Should return token

3. GET /protected-resource
   - Without token → 401
   - With token → 200

4. POST /auth/logout
   - Invalidate token
   - Should return 200

5. GET /protected-resource
   - With old token → 401
```

### Test with Dynamic Tokens

```json
{
  "testCases": [
    {
      "name": "Register user",
      "method": "POST",
      "endpoint": "/auth/register",
      "body": {
        "email": "test@example.com",
        "password": "SecurePass123"
      },
      "assertions": [
        {
          "type": "jsonPath",
          "path": "token",
          "operator": "matches",
          "value": "^[A-Za-z0-9-_=]+\\.[A-Za-z0-9-_=]+\\.[A-Za-z0-9-_.+/=]*$"
        }
      ]
    },
    {
      "name": "Access protected resource",
      "method": "GET",
      "endpoint": "/protected",
      "headers": {
        "Authorization": "Bearer {{token}}"
      },
      "expectedStatus": 200
    }
  ]
}
```

## GraphQL Testing

### Query Testing

```
Test GraphQL API:

Query:
{
  user(id: "1") {
    name
    email
    posts {
      title
      content
    }
  }
}

Expected:
- Status 200
- user.name exists
- user.posts is array
```

### Generate GraphQL Test

```bash
curl -X POST http://localhost:3000/api/tests/generate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "projectId": "proj-123",
    "testType": "api",
    "description": "Test GraphQL user query",
    "config": {
      "baseUrl": "https://graphql.example.com",
      "headers": {
        "Content-Type": "application/json"
      }
    }
  }'
```

### GraphQL Test Case

```json
{
  "name": "GraphQL user query",
  "method": "POST",
  "endpoint": "/graphql",
  "body": {
    "query": "{ user(id: \"1\") { name email posts { title } } }"
  },
  "assertions": [
    {
      "type": "status",
      "operator": "equals",
      "value": 200
    },
    {
      "type": "jsonPath",
      "path": "data.user.name",
      "operator": "matches",
      "value": ".*"
    },
    {
      "type": "jsonPath",
      "path": "data.user.posts",
      "operator": "contains",
      "value": "["
    }
  ]
}
```

## Advanced Assertions

### JSONPath Assertions

```json
{
  "assertions": [
    {
      "type": "jsonPath",
      "path": "data.users[0].email",
      "operator": "equals",
      "value": "john@example.com"
    },
    {
      "type": "jsonPath",
      "path": "data.users.length",
      "operator": "greaterThan",
      "value": 0
    },
    {
      "type": "jsonPath",
      "path": "data.metadata.total",
      "operator": "lessThan",
      "value": 1000
    }
  ]
}
```

### Response Time Assertions

```json
{
  "assertions": [
    {
      "type": "responseTime",
      "operator": "lessThan",
      "value": 500
    }
  ]
}
```

### Header Assertions

```json
{
  "assertions": [
    {
      "type": "header",
      "path": "content-type",
      "operator": "equals",
      "value": "application/json"
    },
    {
      "type": "header",
      "path": "x-rate-limit-remaining",
      "operator": "greaterThan",
      "value": 0
    }
  ]
}
```

## Performance Testing

### Test Response Times

```
Test API performance:

1. GET /users - Response time < 200ms
2. POST /users - Response time < 300ms
3. GET /search?q=test - Response time < 500ms
```

### Generated Performance Test

```json
{
  "testCases": [
    {
      "name": "List users performance",
      "method": "GET",
      "endpoint": "/users",
      "assertions": [
        {
          "type": "status",
          "operator": "equals",
          "value": 200
        },
        {
          "type": "responseTime",
          "operator": "lessThan",
          "value": 200
        }
      ]
    }
  ]
}
```

## Best Practices

1. **Test happy paths AND error cases**
2. **Validate response schemas**, not just status codes
3. **Use JSONPath** for nested data validation
4. **Test rate limiting** and throttling
5. **Clean up test data** after tests
6. **Use environment variables** for sensitive data
7. **Test pagination** and large datasets
8. **Verify error messages** are helpful

## Next Steps

- [E2E Testing Tutorial](./TUTORIAL_E2E.md)
- [Visual Testing Tutorial](./TUTORIAL_VISUAL.md)
- [Cookbook: API Recipes](./COOKBOOK.md#api-testing-recipes)
- [API Reference](./API_REFERENCE.md)
