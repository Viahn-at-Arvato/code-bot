"use client";

import { useState } from 'react';
import { AnalysisInterface } from '@/components/AnalysisInterface';

export default function CodeBot() {
  const [showInterface, setShowInterface] = useState(false);

  if (showInterface) {
    return <AnalysisInterface />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-gray-900 dark:to-slate-800">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center">
          <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-6">
            LAZ Code Analysis Tool
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-12 max-w-2xl mx-auto">
            AI-powered codebase analysis for developer onboarding in Riga
          </p>
          
          <div className="backdrop-blur-xl bg-white/80 dark:bg-gray-800/80 rounded-2xl shadow-2xl p-10 max-w-4xl mx-auto border border-white/50 dark:border-gray-700/50">
            <div className="text-left space-y-6">
              <div className="text-center mb-8">
                <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
                  Welcome to LAZ Code Analysis
                </h2>
                <p className="text-gray-600 dark:text-gray-300">
                  I am here to assist Viahn in onboarding our colleagues from Riga understand the code for LAZ.
                </p>
              </div>
              
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    What you can ask:
                  </h3>
                  <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-300">
                    <li>• "Explain the overall architecture"</li>
                    <li>• "How does user authentication work?"</li>
                    <li>• "Show me the API structure"</li>
                    <li>• "What does the main interface component do?"</li>
                    <li>• "How is data stored and retrieved?"</li>
                    <li>• "Explain the system architecture"</li>
                  </ul>
                </div>
                
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Features:
                  </h3>
                  <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-300">
                    <li>• Live codebase analysis from Azure DevOps</li>
                    <li>• Automatic language detection (English, Latvian, Russian)</li>
                    <li>• Large context window for deep analysis</li>
                    <li>• Architecture and pattern explanations</li>
                    <li>• Code examples and relationships</li>
                    <li>• File and component navigation</li>
                  </ul>
                </div>
              </div>

              <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 my-6">
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0">
                    <span className="text-yellow-600 dark:text-yellow-400">⚠️</span>
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-yellow-800 dark:text-yellow-200">
                      Environment Setup Required
                    </h4>
                    <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
                      Make sure you have configured the Azure DevOps and AI API keys in your environment variables.
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="text-center pt-6">
                <button
                  onClick={() => setShowInterface(true)}
                  className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold py-4 px-10 rounded-xl transition-all duration-200 shadow-2xl shadow-blue-500/25 hover:shadow-3xl hover:shadow-blue-500/40 transform hover:scale-105"
                >
                  Start Code Analysis
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
