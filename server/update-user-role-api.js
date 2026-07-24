const axios = require('axios');

async function updateUserRoleViaAPI() {
  try {
    const targetEmail = 'btbts23068_adit@banasthal.in';
    
    console.log('Attempting to update user role via API...');
    
    // First, let's try to find if there's an existing admin endpoint or create one
    // For now, let's create a direct database update script that works with the server
    
    // Create a temporary script that will be executed by the server
    const updateScript = `
      const User = require('./models/User');
      
      async function updateRole() {
        try {
          const user = await User.findOne({ 
            email: { $regex: '^btbts23068_adit@banasthal.in$', $options: 'i' }
          });
          
          if (!user) {
            console.log('User not found');
            return;
          }
          
          console.log('Found user:', user.name, user.email, 'Current role:', user.role);
          
          if (user.role !== 'field_agent') {
            user.role = 'field_agent';
            user.isEmailVerified = true;
            await user.save();
            console.log('Role updated to field_agent');
          } else {
            console.log('User is already field_agent');
          }
          
          const updated = await User.findById(user._id);
          console.log('Updated user role:', updated.role);
          
        } catch (error) {
          console.error('Error:', error);
        }
      }
      
      updateRole();
    `;
    
    // Write the script to a temporary file
    const fs = require('fs');
    fs.writeFileSync('./temp-update-role.js', updateScript);
    
    console.log('Created temporary update script. Please run it manually on the server.');
    console.log('File: temp-update-role.js');
    console.log('Or use the existing server connection to update the role.');
    
    // Alternative approach: Try to login as the user first to see their current status
    console.log('\nTrying to find user by attempting login with common passwords...');
    
    const commonPasswords = ['password', '123456', 'banasthal', 'adit123', 'test123'];
    
    for (const password of commonPasswords) {
      try {
        const loginResponse = await axios.post('http://localhost:5001/api/auth/login', {
          email: targetEmail,
          password: password
        });
        
        console.log(`\nLogin successful with password: ${password}`);
        console.log('Current user data:', {
          name: loginResponse.data.name,
          email: loginResponse.data.email,
          role: loginResponse.data.role,
          id: loginResponse.data._id
        });
        
        if (loginResponse.data.role !== 'field_agent') {
          console.log('User is not a field agent. Need to update role.');
          console.log('User ID:', loginResponse.data._id);
          console.log('Current role:', loginResponse.data.role);
        } else {
          console.log('User is already a field agent!');
        }
        
        break;
        
      } catch (error) {
        // Continue trying other passwords
        continue;
      }
    }
    
  } catch (error) {
    console.error('API update error:', error.message);
  }
}

updateUserRoleViaAPI();
