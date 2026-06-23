'use client';

import React, { useState, useEffect } from 'react';
import { AppProvider, useApp } from '@/context/AppContext';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import ChatMessages from '@/components/ChatMessages';
import ChatInput from '@/components/ChatInput';
import SettingsPanel from '@/components/SettingsPanel';
import PersonaEditor from '@/components/PersonaEditor';
import WebSearchModal from '@/components/WebSearchModal';
import DocumentPanel from '@/components/DocumentPanel';
import WebSourcesDisplay from '@/components/WebSourcesDisplay';
import { 
  webSearch, 
  webScrape, 
  getUserDocuments, 
  deleteDocument,
  apiConfig 
} from '@/lib/api';

interface WebSource {
  url: string;
  title: string;
}

function ChatPageContent() {
  const { state } = useApp();
  const [mounted, setMounted] = useState(false);
  
  // Web search state
  const [webSearchOpen, setWebSearchOpen] = useState(false);
  const [webContext, setWebContext] = useState<string | null>(null);
  const [webSources, setWebSources] = useState<WebSource[]>([]);
  
  // Document panel state
  const [documentPanelOpen, setDocumentPanelOpen] = useState(false);
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);

  // Page mount effect
  useEffect(() => {
    setMounted(true);
  }, []);

  // Listen for custom events from ChatInput
  useEffect(() => {
    const handleOpenWebSearch = () => setWebSearchOpen(true);
    const handleOpenDocPanel = () => setDocumentPanelOpen(true);
    
    window.addEventListener('openWebSearch', handleOpenWebSearch);
    window.addEventListener('openDocumentPanel', handleOpenDocPanel);
    
    return () => {
      window.removeEventListener('openWebSearch', handleOpenWebSearch);
      window.removeEventListener('openDocumentPanel', handleOpenDocPanel);
    };
  }, []);

  const handleWebSearch = async (query: string) => {
    const result = await webSearch(query);
    if (result.success && result.data) {
      return result.data;
    }
    throw new Error(result.error || 'Search failed');
  };

  const handleWebApprove = async (urls: string[]) => {
    const result = await webScrape(urls);
    if (result.success && result.data) {
      return result.data;
    }
    throw new Error(result.error || 'Scraping failed');
  };

  const handleUseWebContext = (context: string, sources: WebSource[]) => {
    setWebContext(context);
    setWebSources(sources);
  };

  const handleClearWebContext = () => {
    setWebContext(null);
    setWebSources([]);
  };

  const handleFetchDocuments = async () => {
    const result = await getUserDocuments();
    if (result.success && result.data) {
      return result.data;
    }
    throw new Error(result.error || 'Failed to fetch documents');
  };

  const handleDeleteDocument = async (id: string) => {
    const result = await deleteDocument(id);
    if (!result.success) {
      throw new Error(result.error || 'Failed to delete document');
    }
  };

  return (
    <div className={`flex h-screen bg-background overflow-hidden transition-opacity duration-500 ${mounted ? 'opacity-100' : 'opacity-0'}`}>
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 relative">
        {/* Gradient background for chat */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-violet-900/10 via-transparent to-transparent pointer-events-none" />
        
        <div className="relative flex-1 flex flex-col">
          {/* Header */}
          <Header />

          {/* Web Sources Display */}
          <WebSourcesDisplay sources={webSources} onClear={handleClearWebContext} />

          {/* Chat Messages */}
          <ChatMessages />

          {/* Chat Input */}
          <ChatInput />
        </div>
      </main>

      {/* Settings Panel (Overlay) */}
      <SettingsPanel />

      {/* Persona Editor (Modal) */}
      <PersonaEditor />

      {/* Web Search Modal */}
      <WebSearchModal
        isOpen={webSearchOpen}
        onClose={() => setWebSearchOpen(false)}
        onSearch={handleWebSearch}
        onApprove={handleWebApprove}
        onUseContext={handleUseWebContext}
        isOffline={state.settings.offlineMode}
      />

      {/* Document Panel */}
      <DocumentPanel
        isOpen={documentPanelOpen}
        onClose={() => setDocumentPanelOpen(false)}
        userId={apiConfig.DEFAULT_USER_ID}
        selectedDocIds={selectedDocIds}
        onSelectionChange={setSelectedDocIds}
        onFetchDocuments={handleFetchDocuments}
        onDeleteDocument={handleDeleteDocument}
      />
    </div>
  );
}

export default function ChatPage() {
  return (
    <AppProvider>
      <ChatPageContent />
    </AppProvider>
  );
}
