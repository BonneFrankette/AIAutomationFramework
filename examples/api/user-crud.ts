import axios from 'axios';

/**
 * Example: User CRUD API Tests
 *
 * This example demonstrates:
 * - GET, POST, PATCH, DELETE requests
 * - Status code validation
 * - Response body validation
 * - Error handling
 */

const API_BASE_URL = 'https://jsonplaceholder.typicode.com';
const client = axios.create({ baseURL: API_BASE_URL });

// Test: List all users
async function testListUsers() {
  const response = await client.get('/users');

  console.assert(response.status === 200, 'Expected status 200');
  console.assert(Array.isArray(response.data), 'Expected array response');
  console.assert(response.data.length > 0, 'Expected non-empty array');

  console.log('✓ List users test passed');
}

// Test: Get single user
async function testGetUser() {
  const response = await client.get('/users/1');

  console.assert(response.status === 200, 'Expected status 200');
  console.assert(response.data.id === 1, 'Expected user ID 1');
  console.assert(response.data.name, 'Expected name field');
  console.assert(response.data.email, 'Expected email field');

  console.log('✓ Get user test passed');
}

// Test: Create new user
async function testCreateUser() {
  const newUser = {
    name: 'John Doe',
    email: 'john.doe@example.com',
    username: 'johndoe'
  };

  const response = await client.post('/users', newUser);

  console.assert(response.status === 201, 'Expected status 201');
  console.assert(response.data.id, 'Expected ID in response');
  console.assert(response.data.name === newUser.name, 'Name should match');
  console.assert(response.data.email === newUser.email, 'Email should match');

  console.log('✓ Create user test passed');
  return response.data;
}

// Test: Update user
async function testUpdateUser(userId: number) {
  const updates = {
    name: 'Jane Doe Updated'
  };

  const response = await client.patch(`/users/${userId}`, updates);

  console.assert(response.status === 200, 'Expected status 200');
  console.assert(response.data.name === updates.name, 'Name should be updated');

  console.log('✓ Update user test passed');
}

// Test: Delete user
async function testDeleteUser(userId: number) {
  const response = await client.delete(`/users/${userId}`);

  console.assert(response.status === 200, 'Expected status 200');

  console.log('✓ Delete user test passed');
}

// Test: Get deleted user (should 404)
async function testGetDeletedUser(userId: number) {
  try {
    await client.get(`/users/${userId}`);
    throw new Error('Expected 404 error');
  } catch (error: any) {
    if (error.response?.status === 404) {
      console.log('✓ Get deleted user test passed (404 as expected)');
    } else {
      throw error;
    }
  }
}

// Run all tests
async function runAllTests() {
  console.log('Running User CRUD API Tests...\n');

  try {
    await testListUsers();
    await testGetUser();

    const createdUser = await testCreateUser();
    await testUpdateUser(createdUser.id);
    await testDeleteUser(createdUser.id);

    console.log('\n✅ All tests passed!');
  } catch (error) {
    console.error('\n❌ Test failed:', error);
    process.exit(1);
  }
}

runAllTests();
