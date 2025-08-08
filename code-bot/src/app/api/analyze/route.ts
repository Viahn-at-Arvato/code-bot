import { NextRequest, NextResponse } from 'next/server';
import { createDevOpsClient } from '@/lib/azure-devops';
import { CodeAnalyzer, AnalysisRequest } from '@/lib/code-analyzer';

export async function POST(request: NextRequest) {
  try {
    const body: AnalysisRequest = await request.json();

    if (!body.query) {
      return NextResponse.json(
        { error: 'Query is required' }, 
        { status: 400 }
      );
    }

    // Check required environment variables
    const anthropicApiKey = process.env.ANTHROPIC_API_KEY;
    if (!anthropicApiKey) {
      return NextResponse.json(
        { error: 'AI API key not configured' }, 
        { status: 500 }
      );
    }

    // Create Azure DevOps client
    const devopsClient = createDevOpsClient();
    if (!devopsClient) {
      return NextResponse.json(
        { 
          error: 'Azure DevOps configuration missing. Please check environment variables.',
          requiredVars: ['AZURE_DEVOPS_ORG', 'AZURE_DEVOPS_PROJECT', 'AZURE_DEVOPS_REPO', 'AZURE_DEVOPS_PAT']
        }, 
        { status: 500 }
      );
    }

    // Test DevOps connection
    try {
      await devopsClient.getRepository();
    } catch (error) {
      console.error('DevOps connection error:', error);
      return NextResponse.json(
        { error: 'Failed to connect to Azure DevOps. Please check your configuration and permissions.' }, 
        { status: 500 }
      );
    }

    // Create analyzer and perform analysis
    const analyzer = new CodeAnalyzer(devopsClient, anthropicApiKey);
    const result = await analyzer.analyzeCode(body);

    return NextResponse.json(result);

  } catch (error) {
    console.error('Analysis error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error during analysis',
        details: error instanceof Error ? error.message : 'Unknown error'
      }, 
      { status: 500 }
    );
  }
}

// Health check endpoint
export async function GET() {
  try {
    // Check if environment variables are set
    const requiredVars = [
      'AZURE_DEVOPS_ORG',
      'AZURE_DEVOPS_PROJECT', 
      'AZURE_DEVOPS_REPO',
      'AZURE_DEVOPS_PAT',
      'ANTHROPIC_API_KEY'
    ];

    const missing = requiredVars.filter(varName => !process.env[varName]);
    
    if (missing.length > 0) {
      return NextResponse.json({
        status: 'error',
        message: 'Missing required environment variables',
        missing: missing
      }, { status: 500 });
    }

    // Test DevOps connection
    const devopsClient = createDevOpsClient();
    if (!devopsClient) {
      return NextResponse.json({
        status: 'error',
        message: 'Could not create DevOps client'
      }, { status: 500 });
    }

    try {
      const repo = await devopsClient.getRepository();
      return NextResponse.json({
        status: 'ok',
        message: 'All systems operational',
        repository: {
          name: repo.name,
          id: repo.id,
          url: repo.webUrl
        }
      });
    } catch (error) {
      return NextResponse.json({
        status: 'error',
        message: 'Could not connect to Azure DevOps',
        error: error instanceof Error ? error.message : 'Unknown error'
      }, { status: 500 });
    }

  } catch (error) {
    return NextResponse.json({
      status: 'error',
      message: 'Health check failed',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}