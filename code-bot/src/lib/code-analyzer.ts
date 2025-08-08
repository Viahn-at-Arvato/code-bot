import { AzureDevOpsClient, FileContent, FileItem } from './azure-devops';

export interface AnalysisRequest {
  query: string;
  language?: string; // e.g., 'en', 'es', 'fr', 'de', etc.
  analysisType?: 'file' | 'architecture' | 'feature' | 'general';
  filePaths?: string[];
  context?: string;
}

export interface AnalysisResponse {
  response: string;
  filesAnalyzed: string[];
  suggestedNextSteps?: string[];
  relatedFiles?: string[];
}

export class CodeAnalyzer {
  private devopsClient: AzureDevOpsClient;
  private anthropicApiKey: string;

  constructor(devopsClient: AzureDevOpsClient, anthropicApiKey: string) {
    this.devopsClient = devopsClient;
    this.anthropicApiKey = anthropicApiKey;
  }

  /**
   * Main analysis method that processes developer queries
   */
  async analyzeCode(request: AnalysisRequest): Promise<AnalysisResponse> {
    try {
      console.log('Starting analysis for query:', request.query);
      
      // Step 1: Gather relevant files based on the query
      const relevantFiles = await this.findRelevantFiles(request);
      console.log('Found relevant files:', relevantFiles.length);
      
      if (relevantFiles.length === 0) {
        return {
          response: 'I could not find any relevant files for your query. This might be because the search keywords didn\'t match any files in the repository. Please try asking about specific components, features, or use more general terms.',
          filesAnalyzed: [],
          suggestedNextSteps: ['Try asking about specific files or components', 'Ask about the overall architecture', 'Use broader search terms'],
          relatedFiles: []
        };
      }
      
      // Step 2: Get file contents - batch for comprehensive analysis  
      console.log(`Attempting to load ${relevantFiles.length} files`);
      
      // Apply limits based on analysis type
      let filesToLoad = relevantFiles;
      
      if (request.analysisType === 'deep') {
        // Deep analysis - no file limits, but batch if too large for API
        console.log('Deep analysis mode - loading all relevant files');
        if (relevantFiles.length > 40) {
          console.log('Very large codebase detected, will process in optimal batches');
          filesToLoad = this.prioritizeFiles(relevantFiles, request).slice(0, 40);
        }
      } else {
        // Lightweight analysis - use conservative limits  
        if (relevantFiles.length > 25) {
          console.log('Feature analysis mode - prioritizing most important files');
          filesToLoad = this.prioritizeFiles(relevantFiles, request).slice(0, 25);
        }
      }
      
      const fileContents = await this.devopsClient.getMultipleFiles(filesToLoad);
      console.log('Retrieved file contents:', fileContents.length);

      if (fileContents.length === 0) {
        return {
          response: 'I found relevant files but could not retrieve their contents. This might be a permission or connection issue.',
          filesAnalyzed: relevantFiles,
          suggestedNextSteps: ['Check repository permissions', 'Try again in a moment'],
          relatedFiles: []
        };
      }

      // Step 3: Build context for Claude
      const context = this.buildAnalysisContext(fileContents, request);

      // Step 4: Send to Claude for analysis
      console.log('Sending to Claude for analysis...');
      console.log(`Context length: ${context.length} characters`);
      const analysis = await this.callClaude(context, request);

      return {
        response: analysis,
        filesAnalyzed: filesToLoad.slice(0, fileContents.length),
        suggestedNextSteps: this.generateNextSteps(request),
        relatedFiles: await this.findRelatedFiles(filesToLoad),
      };
    } catch (error) {
      console.error('Error in code analysis:', error);
      throw error;
    }
  }


  /**
   * Find files relevant to the user's query
   */
  private async findRelevantFiles(request: AnalysisRequest): Promise<string[]> {
    // If specific files are requested
    if (request.filePaths && request.filePaths.length > 0) {
      return request.filePaths;
    }

    const query = request.query.toLowerCase();
    
    // Determine analysis depth needed
    const isLightweightQuery = query.includes('feature') || query.includes('functionality') || 
                               query.includes('what') || query.includes('overview') || 
                               query.includes('capabilities') || query.includes('list');
    
    const isDeepQuery = query.includes('security') || query.includes('vulnerability') || 
                        query.includes('architecture') || query.includes('all') || 
                        query.includes('complete') || query.includes('comprehensive') ||
                        query.includes('audit') || query.includes('review') || 
                        query.includes('debug') || query.includes('analyze');
    
    if (isLightweightQuery && !isDeepQuery) {
      // For feature lists, use optimized approach
      return await this.getComprehensiveFiles();
    } else if (isDeepQuery) {
      // For security/architecture analysis, get everything with no limits
      request.analysisType = 'deep';
      return await this.getComprehensiveFiles();
    }

    // Extract keywords from query for file search
    const keywords = this.extractKeywords(request.query);
    const allFiles: string[] = [];

    for (const keyword of keywords) {
      try {
        const searchResults = await this.devopsClient.searchFiles(keyword);
        const filePaths = searchResults
          .filter(file => !file.isFolder)
          .map(file => file.path);
        allFiles.push(...filePaths);
      } catch (error) {
        console.warn(`Error searching for keyword "${keyword}":`, error);
      }
    }

    // Remove duplicates and prioritize certain file types
    const uniqueFiles = [...new Set(allFiles)];
    const prioritizedFiles = this.prioritizeFiles(uniqueFiles, request);

    // If no relevant files found, return default important files
    if (prioritizedFiles.length === 0) {
      return await this.getDefaultFiles();
    }

    return prioritizedFiles;
  }

  /**
   * Get comprehensive file list for feature analysis - includes all API routes and main components
   */
  private async getComprehensiveFiles(): Promise<string[]> {
    try {
      const allItems = await this.devopsClient.getRepositoryTree();
      const files = allItems.filter(item => !item.isFolder);

      // Get all API route files to understand features
      const apiRoutes = files.filter(file => 
        file.path.includes('/api/') && file.path.endsWith('/route.ts')
      );

      // Get main components
      const mainComponents = files.filter(file => 
        file.path.includes('/components/') && (file.path.endsWith('.tsx') || file.path.endsWith('.ts'))
      );

      // Get key configuration and entry files
      const keyFiles = files.filter(file => {
        const path = file.path.toLowerCase();
        return path.includes('package.json') ||
               path.includes('readme.md') ||
               path.includes('page.tsx') ||
               path.includes('layout.tsx') ||
               path.includes('app.tsx');
      });

      // Get comprehensive files - prioritize API routes and key files
      const comprehensiveFiles = [
        ...keyFiles.map(f => f.path), // Package.json, README, etc. - highest priority
        ...apiRoutes.map(f => f.path), // All API endpoints - these define features
        ...mainComponents.map(f => f.path) // UI components
      ];

      console.log(`Comprehensive analysis: ${apiRoutes.length} API routes, ${mainComponents.length} components, ${keyFiles.length} key files`);
      return [...new Set(comprehensiveFiles)];
    } catch (error) {
      console.warn('Error getting comprehensive files:', error);
      return await this.getDefaultFiles();
    }
  }

  /**
   * Get default files for general analysis when no specific matches found
   */
  private async getDefaultFiles(): Promise<string[]> {
    try {
      // Get repository structure to find important files
      const allItems = await this.devopsClient.getRepositoryTree();
      const files = allItems.filter(item => !item.isFolder);

      // Look for common important files
      const importantPatterns = [
        'package.json',
        'README.md',
        'tsconfig.json',
        'app.tsx',
        'page.tsx',
        'layout.tsx',
        'index.ts',
        'index.js',
        'main.ts',
        'main.js'
      ];

      const importantFiles = files.filter(file => 
        importantPatterns.some(pattern => 
          file.path.toLowerCase().includes(pattern.toLowerCase())
        )
      );

      // If we found some important files, return them
      if (importantFiles.length > 0) {
        return importantFiles.map(f => f.path); // Return ALL important files
      }

      // Otherwise, return first few TypeScript/JavaScript files
      const codeFiles = files.filter(file => 
        /\.(ts|tsx|js|jsx)$/i.test(file.path)
      ); // Return ALL code files

      return codeFiles.map(f => f.path);
    } catch (error) {
      console.warn('Error getting default files:', error);
      return [];
    }
  }

  /**
   * Extract relevant keywords from user query
   */
  private extractKeywords(query: string): string[] {
    // Simple keyword extraction - can be enhanced with NLP
    const commonWords = ['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'how', 'what', 'where', 'when', 'why', 'does', 'is', 'are', 'can', 'will', 'should'];
    
    const words = query.toLowerCase()
      .split(/\s+/)
      .filter(word => word.length > 2)
      .filter(word => !commonWords.includes(word))
      .filter(word => /^[a-zA-Z0-9-_]+$/.test(word));

    return words; // Return ALL relevant keywords
  }

  /**
   * Prioritize files based on relevance and file type
   */
  private prioritizeFiles(files: string[], request: AnalysisRequest): string[] {
    const priorities: { [key: string]: number } = {
      '.ts': 10,
      '.tsx': 10,
      '.js': 8,
      '.jsx': 8,
      '.md': 6,
      '.json': 4,
      '.yml': 3,
      '.yaml': 3,
    };

    return files
      .sort((a, b) => {
        const aExt = this.getFileExtension(a);
        const bExt = this.getFileExtension(b);
        const aPriority = priorities[aExt] || 1;
        const bPriority = priorities[bExt] || 1;
        return bPriority - aPriority;
      }); // NO LIMITS - return all files sorted by priority
  }

  /**
   * Get file extension
   */
  private getFileExtension(filePath: string): string {
    const parts = filePath.split('.');
    return parts.length > 1 ? '.' + parts[parts.length - 1] : '';
  }

  /**
   * Build context for Claude analysis
   */
  private buildAnalysisContext(files: FileContent[], request: AnalysisRequest): string {
    const fileContexts = files.map(file => {
      const extension = this.getFileExtension(file.path);
      const language = this.getLanguageFromExtension(extension);
      
      // Determine content strategy based on request type
      let content = file.content;
      let maxLength = 3000;
      
      if (request.analysisType === 'deep') {
        // Deep analysis - show more content, minimal truncation
        maxLength = 8000;
        content = file.content; // Full content
      } else {
        // Lightweight analysis - smart truncation for features
        if (file.path.includes('/api/') && file.path.endsWith('/route.ts')) {
          // For API routes, show key signatures only
          const lines = file.content.split('\n');
          const importantLines = lines.filter(line => 
            line.includes('export') || 
            line.includes('async') || 
            line.includes('POST') || 
            line.includes('GET') || 
            line.includes('PUT') || 
            line.includes('DELETE') ||
            line.trim().startsWith('//') ||
            line.includes('return')
          );
          content = importantLines.slice(0, 30).join('\n');
          maxLength = 1000;
        }
      }
      
      // Key files always get more space
      if (file.path.includes('package.json') || file.path.includes('README')) {
        maxLength = 5000;
      }
      
      const truncatedContent = content.slice(0, maxLength);
      
      return `
## File: ${file.path}

\`\`\`${language}
${truncatedContent}${content.length > maxLength ? '\n\n... [Truncated for brevity]' : ''}
\`\`\`
`;
    }).join('\n\n');

    return `
# LAZ Codebase Analysis

## User Query
${request.query}

## Analysis Type
${request.analysisType || 'general'}

## Codebase Context
The following files from the LAZ repository are relevant to this query:

${fileContexts}

## Analysis Instructions
You are a senior developer helping onboard new team members to the LAZ codebase. 

1. Provide clear, comprehensive explanations
2. Explain architecture patterns and design decisions
3. Show relationships between components
4. Include code examples where helpful
5. Suggest files to explore next
6. Use proper formatting with code blocks and headers
7. Be thorough but accessible to developers new to this codebase
8. Always respond in English unless the user explicitly asks in another language

Focus on practical understanding that helps developers contribute effectively.
`;
  }

  /**
   * Get programming language from file extension
   */
  private getLanguageFromExtension(extension: string): string {
    const languageMap: { [key: string]: string } = {
      '.ts': 'typescript',
      '.tsx': 'tsx',
      '.js': 'javascript',
      '.jsx': 'jsx',
      '.json': 'json',
      '.md': 'markdown',
      '.yml': 'yaml',
      '.yaml': 'yaml',
      '.css': 'css',
      '.scss': 'scss',
      '.html': 'html',
    };
    return languageMap[extension] || 'text';
  }

  /**
   * Get human-readable language name
   */
  private getLanguageName(code: string): string {
    const languages: { [key: string]: string } = {
      'en': 'English',
      'lv': 'Latvian',
      'ru': 'Russian',
      'af': 'Afrikaans',
      'nl': 'Dutch',
      'es': 'Spanish',
      'fr': 'French',
      'de': 'German',
      'it': 'Italian',
      'pt': 'Portuguese',
      'ja': 'Japanese',
      'ko': 'Korean',
      'zh': 'Chinese',
    };
    return languages[code] || 'English';
  }

  /**
   * Call Claude API for analysis
   */
  private async callClaude(context: string, request: AnalysisRequest): Promise<string> {
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.anthropicApiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: request.analysisType === 'deep' ? 8000 : 4000,
          system: 'You are an expert senior developer specializing in code analysis and developer onboarding. You help new team members understand complex codebases by providing clear, detailed explanations of architecture, patterns, and implementation details. IMPORTANT: Always respond in English unless the user explicitly asks in another language.',
          messages: [
            {
              role: 'user',
              content: context,
            },
          ],
        }),
      });

      if (!response.ok) {
        const errorData = await response.text();
        console.error('Claude API Error:', errorData);
        throw new Error(`Claude API error: ${response.status}`);
      }

      const data = await response.json();
      return data.content?.[0]?.text || 'Sorry, I could not analyze the code.';
    } catch (error) {
      console.error('Error calling Claude API:', error);
      throw error;
    }
  }

  /**
   * Generate suggested next steps
   */
  private generateNextSteps(request: AnalysisRequest): string[] {
    const suggestions = [
      'Explore the main entry points (page.tsx, layout.tsx)',
      'Check the API routes in the /api directory',
      'Review the component structure',
      'Look at the utility functions and helpers',
      'Examine the configuration files',
    ];

    // Customize based on analysis type
    if (request.analysisType === 'architecture') {
      return [
        'Review the overall project structure',
        'Examine the data flow patterns',
        'Look at the component hierarchy',
        'Check the API integration patterns',
      ];
    }

    return suggestions; // Return ALL suggestions
  }

  /**
   * Find files related to the analyzed ones
   */
  private async findRelatedFiles(analyzedFiles: string[]): Promise<string[]> {
    // Simple related file detection based on directory structure
    const related: string[] = [];
    
    for (const file of analyzedFiles) {
      const directory = file.substring(0, file.lastIndexOf('/'));
      if (directory && directory !== '/') {
        try {
          const dirContents = await this.devopsClient.getDirectoryContents(directory);
          const relatedInDir = dirContents
            .filter(item => !item.isFolder && item.path !== file)
            .map(item => item.path)
; // Get ALL related files in directory
          related.push(...relatedInDir);
        } catch (error) {
          // Ignore errors for individual directories - directory may not exist or access issues
          console.warn(`Could not get directory contents for ${directory}:`, error.message);
        }
      }
    }

    return [...new Set(related)]; // Return ALL related files
  }
}