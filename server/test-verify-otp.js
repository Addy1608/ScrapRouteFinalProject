const axios = require('axios');

async function testOTPVerification() {
  console.log('Testing OTP verification...');
  
  const verificationData = {
    email: 'aditichauhan.work@gmail.com',
    otp: '979973' // Use the OTP from the previous test
  };

  try {
    console.log('Sending OTP verification request...');
    console.log('Email:', verificationData.email);
    console.log('OTP:', verificationData.otp);
    
    const response = await axios.post('http://localhost:5001/api/auth/verify-otp', verificationData);
    
    console.log('Verification response:', response.data);
    
    if (response.data.success) {
      console.log('Email verification successful! User can now login.');
    } else {
      console.log('Verification failed:', response.data.message);
    }
  } catch (error) {
    console.error('Verification error:', error.response?.data || error.message);
  }
}

testOTPVerification();
