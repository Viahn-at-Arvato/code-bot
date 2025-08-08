"use client";

import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { tomorrow } from 'react-syntax-highlighter/dist/esm/styles/prism';

interface AnalysisMessage {
  id: string;
  type: 'user' | 'assistant' | 'system' | 'error';
  content: string;
  timestamp: Date;
  filesAnalyzed?: string[];
  relatedFiles?: string[];
}

export function AnalysisInterface() {
  const [messages, setMessages] = useState<AnalysisMessage[]>([
    {
      id: '1',
      type: 'system',
      content: '🚀 **LAZ Code Analysis Ready**\n\nI can help you understand the LAZ codebase. Ask me anything about:\n- Architecture and design patterns\n- Specific components or files\n- Data flow and API structure\n- Authentication and security\n- System components\n\nYou can ask in any language - I\'ll respond automatically in your language!',
      timestamp: new Date()
    }
  ]);

  const [inputValue, setInputValue] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [detectedLanguage, setDetectedLanguage] = useState('en');
  const [systemStatus, setSystemStatus] = useState<'unknown' | 'ok' | 'error'>('unknown');
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Check system status on load
  useEffect(() => {
    checkSystemHealth();
  }, []);

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Auto resize textarea
  const adjustTextareaHeight = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  };

  // Simple language detection based on common patterns
  const detectLanguage = (text: string): string => {
    const lowerText = text.toLowerCase();
    
    // Latvian patterns - check first (most specific)
    if (lowerText.match(/\b(kas|kā|kur|kad|kāpēc|vai|nav|šis|tas|viņš|viņa)\b/) ||
        text.match(/[āčēģīķļņšūž]/)) {
      return 'lv';
    }
    
    // Russian patterns - check second (Cyrillic is distinctive)
    if (lowerText.match(/\b(что|как|где|когда|почему|или|да|нет|тогда|это|мне|ты|он|она)\b/) ||
        text.match(/[а-я]/)) {
      return 'ru';
    }
    
    // Dutch/Afrikaans patterns - be more specific to avoid false positives
    if (lowerText.match(/\b(wat|hoe|waar|wanneer|waarom|welke|deze|doen|doet|applikasie|kodebasis|ontwikkelaars|verstaan|argitektuur|komponente|spanlede|hulpmiddel)\b/) ||
        lowerText.match(/\b(dit|dit is|wat doen|wat is dit|hoe werk|wat heet)\b/) ||
        (lowerText.includes('wat') && (lowerText.includes('doen') || lowerText.includes('naam') || lowerText.includes('heet')))) {
      return 'af'; // Afrikaans/Dutch
    }
    
    // Default to English for everything else
    return 'en';
  };

  const checkSystemHealth = async () => {
    try {
      const response = await fetch('/api/analyze');
      const data = await response.json();
      setSystemStatus(response.ok ? 'ok' : 'error');
      
      if (!response.ok) {
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          type: 'error',
          content: `⚠️ **System Check Failed**\n\n${data.message}\n\n${data.missing ? `Missing configuration: ${data.missing.join(', ')}` : ''}`,
          timestamp: new Date()
        }]);
      }
    } catch (error) {
      setSystemStatus('error');
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        type: 'error',
        content: '⚠️ **Connection Error**\n\nCould not connect to the analysis service. Please check your configuration.',
        timestamp: new Date()
      }]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isAnalyzing) return;

    // Detect language from input
    const language = detectLanguage(inputValue);
    setDetectedLanguage(language);

    const userMessage: AnalysisMessage = {
      id: Date.now().toString(),
      type: 'user',
      content: inputValue,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    const currentQuery = inputValue;
    setInputValue('');
    setIsAnalyzing(true);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: currentQuery,
          language: language,
          analysisType: 'general'
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Analysis failed');
      }

      const assistantMessage: AnalysisMessage = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: data.response,
        timestamp: new Date(),
        filesAnalyzed: data.filesAnalyzed,
        relatedFiles: data.relatedFiles
      };

      setMessages(prev => [...prev, assistantMessage]);

    } catch (error) {
      const errorMessage: AnalysisMessage = {
        id: (Date.now() + 1).toString(),
        type: 'error',
        content: `❌ **Analysis Error**\n\n${error instanceof Error ? error.message : 'Unknown error occurred'}\n\nPlease check your configuration and try again.`,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const clearMessages = () => {
    setMessages([messages[0]]); // Keep the welcome message
  };


  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-gray-900 dark:to-slate-800 p-2 sm:p-4">
      <div className="max-w-6xl mx-auto h-[calc(100vh-1rem)] sm:h-[calc(100vh-2rem)] flex flex-col">
        {/* Header */}
        <header className="backdrop-blur-xl bg-white/80 dark:bg-gray-800/80 border border-gray-200/50 dark:border-gray-700/50 rounded-t-2xl p-4 sm:p-6 flex-shrink-0 shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              LAZ Code Analysis
            </h1>
            <p className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-2 mt-1">
              AI-powered codebase understanding for developers
              <span className={`w-2 h-2 rounded-full ${
                systemStatus === 'ok' ? 'bg-green-500 shadow-green-500/50' : 
                systemStatus === 'error' ? 'bg-red-500 shadow-red-500/50' : 'bg-yellow-500 shadow-yellow-500/50'
              } shadow-lg`}></span>
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
              Auto-detects language
            </div>
            
            <button
              onClick={clearMessages}
              className="px-4 py-2 text-sm font-medium bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:from-gray-100 hover:to-gray-200 dark:hover:from-gray-600 dark:hover:to-gray-500 transition-all duration-200 shadow-sm"
            >
              Clear Chat
            </button>
          </div>
        </div>
      </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto backdrop-blur-xl bg-white/30 dark:bg-gray-800/30 border-x border-gray-200/50 dark:border-gray-700/50 p-4 sm:p-6 space-y-4 sm:space-y-6">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-3xl rounded-2xl p-5 shadow-lg backdrop-blur-sm ${
                message.type === 'user'
                  ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-blue-500/25'
                  : message.type === 'error'
                  ? 'bg-red-50/80 dark:bg-red-900/20 text-red-800 dark:text-red-200 border border-red-200/50 dark:border-red-800/50 shadow-red-500/10'
                  : message.type === 'system'
                  ? 'bg-gradient-to-r from-purple-50/80 to-pink-50/80 dark:from-purple-900/20 dark:to-pink-900/20 text-purple-800 dark:text-purple-200 border border-purple-200/50 dark:border-purple-800/50 shadow-purple-500/10'
                  : 'bg-white/80 dark:bg-gray-800/80 text-gray-900 dark:text-white border border-gray-200/50 dark:border-gray-700/50 shadow-gray-500/10'
              }`}
            >
              <div className="prose prose-sm max-w-none dark:prose-invert">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    code({node, inline, className, children, ...props}) {
                      const match = /language-(\w+)/.exec(className || '');
                      return !inline && match ? (
                        <SyntaxHighlighter
                          style={tomorrow}
                          language={match[1]}
                          PreTag="div"
                          {...props}
                        >
                          {String(children).replace(/\n$/, '')}
                        </SyntaxHighlighter>
                      ) : (
                        <code className={className} {...props}>
                          {children}
                        </code>
                      );
                    }
                  }}
                >
                  {message.content}
                </ReactMarkdown>
              </div>
              
              {/* File analysis info */}
              {message.filesAnalyzed && message.filesAnalyzed.length > 0 && (
                <div className="mt-4 pt-3 border-t border-gray-200 dark:border-gray-600">
                  <details className="text-sm">
                    <summary className="cursor-pointer text-gray-600 dark:text-gray-400 font-medium">
                      Files analyzed ({message.filesAnalyzed.length})
                    </summary>
                    <ul className="mt-2 space-y-1 text-xs text-gray-500 dark:text-gray-400">
                      {message.filesAnalyzed.map((file, index) => (
                        <li key={index} className="font-mono">{file}</li>
                      ))}
                    </ul>
                  </details>
                </div>
              )}

              <div className={`text-xs mt-3 opacity-70 ${
                message.type === 'user' ? 'text-blue-100' : 'text-gray-500 dark:text-gray-400'
              }`}>
                {message.timestamp.toLocaleTimeString('en-US', { hour12: false })}
              </div>
            </div>
          </div>
        ))}

        {isAnalyzing && (
          <div className="flex justify-start">
            <div className="bg-gradient-to-r from-blue-50/80 to-indigo-50/80 dark:from-blue-900/20 dark:to-indigo-900/20 text-blue-800 dark:text-blue-200 border border-blue-200/50 dark:border-blue-800/50 rounded-2xl p-5 max-w-3xl shadow-lg backdrop-blur-sm shadow-blue-500/10">
              <div className="flex items-center space-x-3">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                <div className="font-medium">Analyzing codebase...</div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

        {/* Input */}
        <form onSubmit={handleSubmit} className="border border-gray-200/50 dark:border-gray-700/50 rounded-b-2xl p-4 sm:p-6 backdrop-blur-xl bg-white/80 dark:bg-gray-800/80 flex-shrink-0 shadow-lg">
        <div className="flex space-x-4">
          <div className="flex-1">
            <textarea
              ref={textareaRef}
              value={inputValue}
              onChange={(e) => {
                setInputValue(e.target.value);
                adjustTextareaHeight();
              }}
              placeholder="Ask anything about the LAZ codebase... (e.g., 'Explain the authentication system' or 'How does the system architecture work?')"
              className="w-full px-6 py-4 border border-gray-300/50 dark:border-gray-600/50 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 dark:bg-gray-700/50 dark:text-white resize-none backdrop-blur-sm shadow-inner bg-gray-50/50 dark:bg-gray-800/50 transition-all duration-200"
              disabled={isAnalyzing}
              rows={1}
              style={{ minHeight: '60px', maxHeight: '120px' }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
            />
          </div>
          <button
            type="submit"
            disabled={!inputValue.trim() || isAnalyzing}
            className="px-8 py-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 font-medium shadow-lg shadow-blue-500/25 hover:shadow-xl hover:shadow-blue-500/40"
          >
            {isAnalyzing ? (
              <div className="flex items-center space-x-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                <span>Analyzing</span>
              </div>
            ) : (
              'Analyze'
            )}
          </button>
        </div>
        
        <div className="text-xs text-gray-500 dark:text-gray-400 mt-3 flex items-center justify-between">
          <span>Press Enter to send, Shift+Enter for new line</span>
          <span className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
            Ready for Riga developers
          </span>
        </div>
        </form>
      </div>
    </div>
  );
}