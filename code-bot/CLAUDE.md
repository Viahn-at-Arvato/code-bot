# Claude Instructions - Code-Bot Analysis Tool

## Project Overview
- **Project Name**: code-bot
- **Purpose**: AI-powered codebase analysis tool for understanding any codebase
- **Technology Stack**: Next.js 15.4.6, React 19.1.0, TypeScript 5
- **Location**: C:\Projects\Code-Bot\code-bot (accessed via /mnt/c/Projects/Code-Bot/code-bot in WSL)

## Project Architecture

### Core Components
1. **Analysis Interface** (`/src/components/AnalysisInterface.tsx`)
   - Main chat-like interface for code analysis
   - Real-time analysis with loading states
   - Message history with markdown rendering and syntax highlighting

2. **Azure DevOps Client** (`/src/lib/azure-devops.ts`)
   - Handles all Azure DevOps REST API interactions
   - File content retrieval with `includeContent=true`
   - Repository structure browsing
   - File search and filtering

3. **Code Analyzer** (`/src/lib/code-analyzer.ts`)
   - **Two-Tier Analysis System**:
     - **Lightweight Mode**: For feature lists, overviews (max 25 files, smart truncation)
     - **Deep Analysis Mode**: For security, architecture, debugging (max 40 files, full content)
   - Integrates with Claude API (claude-3-5-sonnet-20241022)
   - Intelligent file relevance detection based on query type
   - No artificial pattern detection - Claude handles all questions naturally
   - Automatic language detection through Claude

4. **API Route** (`/src/app/api/analyze/route.ts`)
   - Health check endpoint (GET)
   - Analysis processing endpoint (POST)
   - Environment variable validation

## Analysis Modes

### Lightweight Analysis Mode
**Triggers**: "feature", "functionality", "what", "overview", "capabilities", "list"
- **Files**: Max 25 most relevant files
- **Content**: API routes show signatures only, smart truncation (1000-3000 chars)
- **Tokens**: 4000 max
- **Use Case**: Feature lists, general overviews, quick questions

### Deep Analysis Mode  
**Triggers**: "security", "vulnerability", "architecture", "all", "complete", "comprehensive", "audit", "review", "debug", "analyze"
- **Files**: Max 40 files (or all if under 40)
- **Content**: Full content with minimal truncation (8000 chars per file)
- **Tokens**: 8000 max
- **Use Case**: Security audits, architecture reviews, debugging, comprehensive analysis

## Comprehensive File Discovery

### For Feature/Overview Queries:
- **ALL API Routes**: Every `/api/*/route.ts` file discovered
- **Key Files**: package.json, README.md, page.tsx, layout.tsx
- **Main Components**: UI components from `/components/`
- **Priority Order**: Key files → API routes → Components

### Smart Content Processing:
- **API Routes**: Function signatures, HTTP methods, exports, comments
- **Key Files**: Full content (package.json, README get 5000 chars)
- **Components**: Moderate truncation based on analysis depth

## Language Support
- **Automatic Detection**: Claude naturally responds in user's language
- **No Pattern Matching**: Removed artificial regex patterns
- **Natural Language Processing**: Claude determines appropriate response language
- **Supported**: English, German, Dutch, Latvian, Russian, and more

## Environment Configuration

### Required Variables (.env.local)
```
# Azure DevOps Configuration
AZURE_DEVOPS_ORG=your-organization
AZURE_DEVOPS_PROJECT=your-project
AZURE_DEVOPS_REPO=your-repository
AZURE_DEVOPS_PAT=your-personal-access-token

# AI API Configuration
ANTHROPIC_API_KEY=your-claude-api-key
```

### Azure DevOps Setup Requirements
- Personal Access Token with "Code (read)" permissions
- Valid organization, project, and repository names

## Development Commands
- **Development**: `npm run dev` (uses --turbopack for faster builds)
- **Production Build**: `npm run build`
- **Start Production**: `npm start` 
- **Linting**: `npm run lint`

## Project Structure
```
code-bot/
├── package.json                 # Dependencies and scripts
├── next.config.ts              # Next.js configuration
├── tsconfig.json               # TypeScript configuration
├── .env.local                  # Environment variables (not in git)
├── CLAUDE.md                   # This documentation file
└── src/
    ├── app/
    │   ├── layout.tsx          # Root layout
    │   ├── page.tsx            # Landing page
    │   ├── globals.css         # Global styles
    │   └── api/
    │       └── analyze/
    │           └── route.ts    # Analysis API endpoint
    ├── components/
    │   └── AnalysisInterface.tsx # Main analysis interface
    └── lib/
        ├── azure-devops.ts     # Azure DevOps API client
        └── code-analyzer.ts    # Claude-powered analysis engine
```

## Key Dependencies
```json
{
  "dependencies": {
    "axios": "^1.11.0",                    # HTTP client for Azure DevOps API
    "next": "15.4.6",                      # React framework
    "react": "19.1.0",                     # React library
    "react-dom": "19.1.0",                 # React DOM
    "react-markdown": "^9.1.0",            # Markdown rendering
    "react-syntax-highlighter": "^15.6.1", # Code syntax highlighting
    "remark-gfm": "^4.0.1"                # GitHub Flavored Markdown
  }
}
```

## Critical Implementation Details

### File Content Retrieval
- **Critical**: Must use `includeContent=true` parameter in Azure DevOps API calls
- Handles both text and binary file responses
- Graceful error handling for individual file failures

### Claude API Configuration
- Model: `claude-3-5-sonnet-20241022`
- Max tokens: 4000 (lightweight) / 8000 (deep analysis)
- System prompt: Senior developer specializing in code analysis
- Always responds in English unless user explicitly asks in another language
- No artificial language detection - Claude handles it naturally

### Analysis Flow
1. **Query Analysis**: Determines if lightweight or deep analysis needed
2. **File Discovery**: Gets comprehensive list of relevant files
3. **Smart Batching**: Prioritizes and limits files to avoid rate limits
4. **Content Processing**: Truncates based on analysis type and file importance
5. **Claude Analysis**: Sends optimized content for analysis

## Rate Limit Management
- **Conservative Batching**: Max 25 files (lightweight) / 40 files (deep)
- **Smart Truncation**: Different limits per file type and analysis mode
- **Token Management**: 4000/8000 token limits based on analysis depth
- **Error Handling**: Graceful fallback with informative error messages

## Troubleshooting Guide

### Common Issues
1. **"AI API key not configured"**: Check ANTHROPIC_API_KEY in .env.local
2. **"Could not connect to Azure DevOps"**: Verify PAT permissions and organization details
3. **Rate limit errors**: System automatically batches to avoid this
4. **Empty analysis**: Check if repository has files and PAT has read access
5. **WSL path issues**: Use `/mnt/c/Projects/Code-Bot/code-bot` for file operations

### Performance Considerations
- Intelligent file prioritization (.ts, .tsx files ranked higher)
- Smart content truncation based on file type and query intent
- Comprehensive file discovery without arbitrary limits
- Fallback to default important files when search returns no results

## Deployment Requirements

### Web Application Deployment
1. **Build Process**: `npm run build` creates production build
2. **Environment Variables**: All required env vars must be set
3. **Dependencies**: Node.js 18+ required
4. **Static Files**: Automatically handled by Next.js

### Azure Web App Deployment
- **Runtime**: Node.js 18 or 20
- **Build Command**: `npm run build`
- **Start Command**: `npm start`
- **Environment Variables**: Set in Azure portal app settings

### Vercel Deployment  
- **Framework Preset**: Next.js
- **Build Command**: `npm run build`
- **Environment Variables**: Set in Vercel dashboard
- **Domain**: Custom domain can be configured

### Docker Deployment
- **Base Image**: node:18-alpine
- **Port**: 3000
- **Health Check**: GET /api/analyze
- **Environment**: All env vars via Docker secrets or config

## Current Status: ✅ PRODUCTION READY

### Recent Improvements
- ✅ Removed artificial pattern detection - Claude handles all questions naturally
- ✅ Two-tier analysis system (lightweight vs deep analysis)
- ✅ Comprehensive file discovery (finds ALL API routes and components)
- ✅ Smart rate limit management
- ✅ Automatic language detection through Claude
- ✅ Optimized content truncation based on query type
- ✅ Robust error handling and fallbacks

### Key Features
- **Universal Question Handling**: No limitations on what users can ask
- **Complete Codebase Analysis**: Finds all relevant files for comprehensive analysis  
- **Intelligent Analysis Depth**: Automatically determines lightweight vs deep analysis needed
- **Professional UI**: Clean, modern interface for developer interaction
- **Multi-language Support**: Natural language detection and response
- **Production Ready**: Full error handling, logging, and deployment preparation

The application can analyze any codebase connected via Azure DevOps and answer any question about the code, architecture, security, features, or implementation details.