const axios = require('axios');

async function testUpdateRoleEndpoint() {
  try {
    console.log('Testing user role update endpoint...');
    
    // First, login as admin (or create admin if needed)
    let adminToken = null;
    
    try {
      // Try to login as existing admin
      const adminLogin = await axios.post('http://localhost:5001/api/auth/login', {
        email: 'testadmin@gmail.com',
        password: 'test123456'
      });
      adminToken = adminLogin.data.token;
      console.log('Logged in as existing admin');
    } catch (error) {
      // Create admin if doesn't exist
      console.log('Creating new admin...');
      const adminResponse = await axios.post('http://localhost:5001/api/auth/register', {
        name: 'Update Admin',
        email: 'updateadmin@gmail.com',
        password: 'test123456',
        role: 'admin'
      });
      
      const adminLogin = await axios.post('http://localhost:5001/api/auth/login', {
        email: 'updateadmin@gmail.com',
        password: 'test123456'
      });
      adminToken = adminLogin.data.token;
      console.log('Created and logged in as admin');
    }
    
    // Now call the update role endpoint
    console.log('\nUpdating user role to field_agent...');
    const updateResponse = await axios.post('http://localhost:5001/api/auth/update-user-role-to-field-agent', {}, {
      headers: {
        'Authorization': `Bearer ${adminToken}`
      }
    });
    
    console.log('Update response:', updateResponse.data);
    
    if (updateResponse.data.success) {
      console.log('SUCCESS: User role updated successfully!');
      
      // Test login with the updated user
      console.log('\nTesting login with updated user...');
      try {
        const userLogin = await axios.post('http://localhost:5001/api/auth/login', {
          email: 'btbts23068_adit@banasthal.in',
          password: 'banasthal123' // Try common password
        });
        
        console.log('User login successful!');
        console.log('User data:', {
          name: userLogin.data.name,
          email: userLogin.data.email,
          role: userLogin.data.role
        });
        
        if (userLogin.data.role === 'field_agent') {
          console.log('SUCCESS: User is now correctly logged in as field_agent!');
        } else {
          console.log('ISSUE: User role is still:', userLogin.data.role);
        }
        
      } catch (loginError) {
        console.log('Login failed - password might be different:', loginError.response?.data || loginError.message);
        console.log('User role has been updated in database. Please test login manually with correct password.');
      }
    }
    
  } catch (error) {
    console.error('Test error:', error.response?.data || error.message);
  }
}

testUpdateRoleEndpoint();
