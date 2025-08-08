// Test script for Azure DevOps connection
const axios = require('axios');

async function testConnection() {
  try {
    console.log('🔍 Testing Azure DevOps Connection...\n');
    
    const config = {
      organization: process.env.AZURE_DEVOPS_ORG || 'admcomb023',
      project: process.env.AZURE_DEVOPS_PROJECT || 'LAZ01', 
      repository: process.env.AZURE_DEVOPS_REPO || 'LAZ01',
      personalAccessToken: process.env.AZURE_DEVOPS_PAT
    };
    
    console.log('Config:', {
      org: config.organization,
      project: config.project, 
      repo: config.repository,
      pat: config.personalAccessToken ? 'SET ✅' : 'MISSING ❌'
    });

    if (!config.personalAccessToken) {
      console.log('❌ Personal Access Token not found in environment variables');
      return;
    }

    const baseUrl = `https://dev.azure.com/${config.organization}/${config.project}/_apis`;
    const auth = Buffer.from(`:${config.personalAccessToken}`).toString('base64');
    
    const headers = {
      'Authorization': `Basic ${auth}`,
      'Content-Type': 'application/json',
    };

    console.log('\n📂 Testing repository access...');
    const repoResponse = await axios.get(
      `${baseUrl}/git/repositories/${config.repository}?api-version=7.0`,
      { headers }
    );
    
    console.log('✅ Repository found:', repoResponse.data.name);
    console.log('📍 URL:', repoResponse.data.webUrl);
    
    console.log('\n📄 Testing file listing...');
    const filesResponse = await axios.get(
      `${baseUrl}/git/repositories/${config.repository}/items?path=/&recursionLevel=OneLevel&api-version=7.0`,
      { headers }
    );
    
    const files = filesResponse.data.value.slice(0, 5);
    console.log('✅ Found files:');
    files.forEach(file => {
      console.log(`  ${file.isFolder ? '📁' : '📄'} ${file.path}`);
    });
    
    console.log('\n🎉 Connection test successful! Ready for code analysis.');
    
  } catch (error) {
    console.error('❌ Connection test failed:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Message:', error.response.data?.message || error.response.statusText);
    } else {
      console.error('Error:', error.message);
    }
    
    console.log('\n🔧 Troubleshooting:');
    console.log('1. Check your Personal Access Token has "Code (read)" permissions');
    console.log('2. Verify the organization, project, and repository names are correct');
    console.log('3. Make sure the token is not expired');
  }
}

// Load environment variables if running directly
if (require.main === module) {
  require('dotenv').config({ path: '.env.local' });
  testConnection();
}

module.exports = { testConnection };