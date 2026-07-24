const axios = require('axios');

async function testFreshRegistrationAndVerification() {
  console.log('Testing fresh registration and verification...');
  
  // Use a different email to avoid conflicts
  const registrationData = {
    name: 'Fresh Test User',
    email: 'testfresh123@gmail.com', // Different email
    password: 'test123456',
    role: 'seller'
  };

  try {
    console.log('Step 1: Registering new user...');
    const regResponse = await axios.post('http://localhost:5001/api/auth/register', registrationData);
    
    console.log('Registration response:', regResponse.data);
    
    if (regResponse.data.success) {
      console.log('Registration successful! Check email for OTP.');
      
      // Wait a moment for the email to be processed
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Try to verify with a test OTP (we'll need the actual OTP from email)
      console.log('\nStep 2: To verify OTP, check the email and use the received OTP.');
      console.log('Then run: node test-verify-otp-fresh.js');
      
    } else {
      console.log('Registration failed:', regResponse.data.message);
    }
  } catch (error) {
    console.error('Registration error:', error.response?.data || error.message);
  }
}

testFreshRegistrationAndVerification();
