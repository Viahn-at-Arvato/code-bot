import axios from 'axios';

export interface DevOpsConfig {
  organization: string;
  project: string;
  repository: string;
  personalAccessToken: string;
}

export interface FileItem {
  path: string;
  url: string;
  isFolder: boolean;
  size?: number;
}

export interface FileContent {
  path: string;
  content: string;
  encoding: string;
}

export class AzureDevOpsClient {
  private config: DevOpsConfig;
  private baseUrl: string;

  constructor(config: DevOpsConfig) {
    this.config = config;
    this.baseUrl = `https://dev.azure.com/${config.organization}/${config.project}/_apis`;
  }

  private getHeaders() {
    const auth = Buffer.from(`:${this.config.personalAccessToken}`).toString('base64');
    return {
      'Authorization': `Basic ${auth}`,
      'Content-Type': 'application/json',
    };
  }

  /**
   * Get repository information
   */
  async getRepository() {
    try {
      const response = await axios.get(
        `${this.baseUrl}/git/repositories/${this.config.repository}?api-version=7.0`,
        { headers: this.getHeaders() }
      );
      return response.data;
    } catch (error) {
      console.error('Error getting repository:', error);
      throw error;
    }
  }

  /**
   * Get files and folders in a directory
   */
  async getDirectoryContents(path: string = '/'): Promise<FileItem[]> {
    try {
      const response = await axios.get(
        `${this.baseUrl}/git/repositories/${this.config.repository}/items?path=${encodeURIComponent(path)}&recursionLevel=OneLevel&api-version=7.0`,
        { headers: this.getHeaders() }
      );

      return response.data.value.map((item: any) => ({
        path: item.path,
        url: item.url,
        isFolder: item.isFolder,
        size: item.size,
      }));
    } catch (error) {
      console.error('Error getting directory contents:', error);
      throw error;
    }
  }

  /**
   * Get the content of a specific file
   */
  async getFileContent(filePath: string): Promise<FileContent> {
    try {
      // Use includeContent=true to get actual file contents
      const response = await axios.get(
        `${this.baseUrl}/git/repositories/${this.config.repository}/items?path=${encodeURIComponent(filePath)}&includeContent=true&api-version=7.0`,
        { headers: this.getHeaders() }
      );

      let content = '';
      
      // The response should contain the file content in the 'content' field
      if (response.data && response.data.content) {
        content = response.data.content;
      } else if (typeof response.data === 'string') {
        content = response.data;
      } else {
        console.warn(`No content found for file: ${filePath}`);
        content = `// File content not available: ${filePath}`;
      }

      return {
        path: filePath,
        content,
        encoding: response.data.encoding || 'utf-8'
      };
    } catch (error) {
      console.error('Error getting file content for', filePath, ':', error);
      // Return empty content rather than throwing to allow other files to be processed
      return {
        path: filePath,
        content: `// Error loading file: ${filePath}`,
        encoding: 'utf-8'
      };
    }
  }

  /**
   * Search for files by pattern
   */
  async searchFiles(pattern: string): Promise<FileItem[]> {
    try {
      // Get all files recursively
      const response = await axios.get(
        `${this.baseUrl}/git/repositories/${this.config.repository}/items?recursionLevel=Full&api-version=7.0`,
        { headers: this.getHeaders() }
      );

      const allFiles = response.data.value.filter((item: any) => !item.isFolder);
      
      // Filter by pattern (simple contains search)
      const matchedFiles = allFiles.filter((item: any) => 
        item.path.toLowerCase().includes(pattern.toLowerCase())
      );

      return matchedFiles.map((item: any) => ({
        path: item.path,
        url: item.url,
        isFolder: false,
        size: item.size,
      }));
    } catch (error) {
      console.error('Error searching files:', error);
      throw error;
    }
  }

  /**
   * Get repository structure as a tree
   */
  async getRepositoryTree(): Promise<FileItem[]> {
    try {
      const response = await axios.get(
        `${this.baseUrl}/git/repositories/${this.config.repository}/items?recursionLevel=Full&api-version=7.0`,
        { headers: this.getHeaders() }
      );

      return response.data.value.map((item: any) => ({
        path: item.path,
        url: item.url,
        isFolder: item.isFolder,
        size: item.size,
      }));
    } catch (error) {
      console.error('Error getting repository tree:', error);
      throw error;
    }
  }

  /**
   * Get multiple files at once for analysis
   */
  async getMultipleFiles(filePaths: string[]): Promise<FileContent[]> {
    try {
      const promises = filePaths.map(path => this.getFileContent(path));
      const results = await Promise.allSettled(promises);
      
      return results
        .filter((result): result is PromiseFulfilledResult<FileContent> => 
          result.status === 'fulfilled'
        )
        .map(result => result.value);
    } catch (error) {
      console.error('Error getting multiple files:', error);
      throw error;
    }
  }
}

/**
 * Create DevOps client from environment variables
 */
export function createDevOpsClient(): AzureDevOpsClient | null {
  const organization = process.env.AZURE_DEVOPS_ORG;
  const project = process.env.AZURE_DEVOPS_PROJECT;
  const repository = process.env.AZURE_DEVOPS_REPO;
  const pat = process.env.AZURE_DEVOPS_PAT;

  if (!organization || !project || !repository || !pat) {
    console.error('Missing Azure DevOps configuration in environment variables');
    return null;
  }

  return new AzureDevOpsClient({
    organization,
    project,
    repository,
    personalAccessToken: pat,
  });
}