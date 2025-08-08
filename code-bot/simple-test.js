// Simple test without Next.js dependencies
const https = require('https');
const fs = require('fs');

// Read environment variables
const envFile = fs.readFileSync('.env.local', 'utf8');
const env = {};
envFile.split('\n').forEach(line => {
  if (line.includes('=') && !line.startsWith('#')) {
    const [key, ...valueParts] = line.split('=');
    env[key.trim()] = valueParts.join('=').trim();
  }
});

console.log('🔍 Testing Azure DevOps Connection...\n');

const config = {
  organization: env.AZURE_DEVOPS_ORG,
  project: env.AZURE_DEVOPS_PROJECT,
  repository: env.AZURE_DEVOPS_REPO,
  personalAccessToken: env.AZURE_DEVOPS_PAT
};

console.log('Config:', {
  org: config.organization,
  project: config.project,
  repo: config.repository,
  pat: config.personalAccessToken ? `${config.personalAccessToken.substring(0, 10)}...` : 'MISSING ❌'
});

if (!config.personalAccessToken) {
  console.log('❌ Personal Access Token not found');
  process.exit(1);
}

// Test API call
const auth = Buffer.from(`:${config.personalAccessToken}`).toString('base64');
const url = `https://dev.azure.com/${config.organization}/${config.project}/_apis/git/repositories/${config.repository}?api-version=7.0`;

console.log(`\n📡 Testing: ${url}`);

const options = {
  method: 'GET',
  headers: {
    'Authorization': `Basic ${auth}`,
    'Content-Type': 'application/json',
    'User-Agent': 'Code-Bot-Test/1.0'
  }
};

const req = https.request(url, options, (res) => {
  let data = '';
  
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    console.log(`\n📊 Response Status: ${res.statusCode}`);
    
    if (res.statusCode === 200) {
      try {
        const repo = JSON.parse(data);
        console.log('✅ Success! Repository found:');
        console.log(`  📁 Name: ${repo.name}`);
        console.log(`  🌐 URL: ${repo.webUrl}`);
        console.log(`  📈 Size: ${repo.size || 'Unknown'} bytes`);
        console.log('\n🎉 Azure DevOps connection successful!');
        console.log('🚀 Ready to run the full application.');
      } catch (error) {
        console.log('❌ Error parsing response:', error.message);
      }
    } else {
      console.log('❌ Error:', res.statusCode, res.statusMessage);
      console.log('Response:', data);
      
      if (res.statusCode === 401) {
        console.log('\n🔧 Authentication failed. Check:');
        console.log('  1. Personal Access Token is correct');
        console.log('  2. Token has "Code (read)" permissions');
        console.log('  3. Token is not expired');
      } else if (res.statusCode === 404) {
        console.log('\n🔧 Not found. Check:');
        console.log('  1. Organization name is correct');
        console.log('  2. Project name is correct');
        console.log('  3. Repository name is correct');
      }
    }
  });
});

req.on('error', (error) => {
  console.log('❌ Network error:', error.message);
});

req.end();