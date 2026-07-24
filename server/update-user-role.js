const mongoose = require('mongoose');
const User = require('./models/User');

async function updateUserRole() {
  try {
    // Connect to database
    await mongoose.connect('mongodb://localhost:27017/scraproute');
    console.log('Connected to MongoDB');
    
    const targetEmail = 'btbts23068_adit@banasthal.in';
    
    // Step 1: Find the user
    console.log(`\nStep 1: Searching for user with email: ${targetEmail}`);
    const user = await User.findOne({ 
      email: { $regex: `^${targetEmail}$`, $options: 'i' }
    });
    
    if (!user) {
      console.log(`User with email ${targetEmail} not found in database!`);
      return;
    }
    
    console.log('User found:');
    console.log(`- Name: ${user.name}`);
    console.log(`- Email: ${user.email}`);
    console.log(`- Current Role: ${user.role}`);
    console.log(`- Email Verified: ${user.isEmailVerified}`);
    console.log(`- Created: ${user.createdAt}`);
    
    // Step 2: Update the role to field_agent
    if (user.role === 'field_agent') {
      console.log('\nUser is already a field agent. No update needed.');
    } else {
      console.log(`\nStep 2: Updating role from '${user.role}' to 'field_agent'...`);
      
      const oldRole = user.role;
      user.role = 'field_agent';
      user.isEmailVerified = true; // Ensure they can login
      await user.save();
      
      console.log(`Role updated successfully from '${oldRole}' to 'field_agent'`);
    }
    
    // Step 3: Verify the update
    console.log('\nStep 3: Verifying the update...');
    const updatedUser = await User.findById(user._id);
    
    console.log('Updated user details:');
    console.log(`- Name: ${updatedUser.name}`);
    console.log(`- Email: ${updatedUser.email}`);
    console.log(`- New Role: ${updatedUser.role}`);
    console.log(`- Email Verified: ${updatedUser.isEmailVerified}`);
    
    // Step 4: Test login with new role
    console.log('\nStep 4: Testing login with new role...');
    
    // Import axios for login test
    const axios = require('axios');
    
    try {
      const loginResponse = await axios.post('http://localhost:5001/api/auth/login', {
        email: targetEmail,
        password: 'test123456' // You may need to update this with the actual password
      });
      
      console.log('Login successful!');
      console.log(`Login response role: ${loginResponse.data.role}`);
      
      if (loginResponse.data.role === 'field_agent') {
        console.log('SUCCESS: User is now correctly logged in as field agent!');
      } else {
        console.log('ISSUE: Login role mismatch:', loginResponse.data.role);
      }
      
    } catch (loginError) {
      console.log('Login test failed - password might be different:', loginError.response?.data || loginError.message);
      console.log('Please test login manually with the correct password');
    }
    
  } catch (error) {
    console.error('Error updating user role:', error);
  } finally {
    await mongoose.disconnect();
  }
}

updateUserRole();
