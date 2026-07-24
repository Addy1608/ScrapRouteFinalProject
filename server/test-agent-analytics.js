const axios = require('axios');

async function testAgentAnalytics() {
  console.log('Testing agent analytics with real data...');
  
  try {
    // First, get a list of field agents
    console.log('Getting field agents...');
    const agentsResponse = await axios.get('http://localhost:5001/api/auth/field-agents', {
      headers: {
        'Authorization': 'Bearer your-jwt-token-here' // You'll need to replace with actual token
      }
    });
    
    if (agentsResponse.data.length === 0) {
      console.log('No field agents found. Creating test data...');
      
      // Create a test field agent
      const agentData = {
        name: 'Test Field Agent',
        email: 'agent@test.com',
        password: 'test123456',
        phone: '1234567890',
        address: 'Test Address',
        parentVendorId: 'your-vendor-id-here' // Replace with actual vendor ID
      };
      
      const registerResponse = await axios.post('http://localhost:5001/api/auth/register-agent', agentData);
      console.log('Test agent created:', registerResponse.data);
      
      // Use the new agent ID for testing
      const agentId = registerResponse.data.data._id;
      await testAnalyticsForAgent(agentId);
    } else {
      // Test with first available agent
      const agentId = agentsResponse.data[0]._id;
      console.log(`Testing analytics for agent: ${agentsResponse.data[0].name}`);
      await testAnalyticsForAgent(agentId);
    }
    
  } catch (error) {
    console.error('Test failed:', error.response?.data || error.message);
  }
}

async function testAnalyticsForAgent(agentId) {
  try {
    console.log(`\nFetching analytics for agent ID: ${agentId}`);
    
    const analyticsResponse = await axios.get(`http://localhost:5001/api/auth/agent-analytics/${agentId}`, {
      headers: {
        'Authorization': 'Bearer your-jwt-token-here' // You'll need to replace with actual token
      }
    });
    
    console.log('Agent Analytics Results:');
    console.log('========================');
    console.log(`Total Pickups: ${analyticsResponse.data.totalPickups}`);
    console.log(`Completed Pickups: ${analyticsResponse.data.completedPickups}`);
    console.log(`Scheduled Pickups: ${analyticsResponse.data.scheduledPickups}`);
    console.log(`Pending Pickups: ${analyticsResponse.data.pendingPickups}`);
    console.log(`Rejected Pickups: ${analyticsResponse.data.rejectedPickups}`);
    console.log(`Verified Pickups: ${analyticsResponse.data.verifiedPickups}`);
    console.log(`Completion Rate: ${analyticsResponse.data.completionRate}%`);
    console.log(`Efficiency: ${analyticsResponse.data.efficiency}%`);
    console.log(`Average Turnaround: ${analyticsResponse.data.averageTurnaround} minutes`);
    console.log(`Average Response Time: ${analyticsResponse.data.averageResponseTime} minutes`);
    console.log(`Ratings: ${analyticsResponse.data.ratings.average}/5 (${analyticsResponse.data.ratings.total} ratings)`);
    console.log(`This Month - Total: ${analyticsResponse.data.thisMonthStats.total}, Completed: ${analyticsResponse.data.thisMonthStats.completed}, Rate: ${analyticsResponse.data.thisMonthStats.completionRate}%`);
    
  } catch (error) {
    console.error('Analytics test failed:', error.response?.data || error.message);
  }
}

testAgentAnalytics();
