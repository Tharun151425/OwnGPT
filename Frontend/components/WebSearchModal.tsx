'use client';

import React, { useState } from 'react';
import { GlobeIcon, XIcon, CheckIcon, AlertIcon, LoaderIcon, ExternalLinkIcon } from './Icons';

interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

interface WebSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSearch: (query: string) => Promise<SearchResult[]>;
  onApprove: (urls: string[]) => Promise<{ context: string; sources: { url: string; title: string }[] }>;
  onUseContext: (context: string, sources: { url: string; title: string }[]) => void;
  isOffline: boolean;
}

export default function WebSearchModal({
  isOpen,
  onClose,
  onSearch,
  onApprove,
  onUseContext,
  isOffline
}: WebSearchModalProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [selectedUrls, setSelectedUrls] = useState<Set<string>>(new Set());
  const [isSearching, setIsSearching] = useState(false);
  const [isScraping, setIsScraping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<'search' | 'select' | 'ready'>('search');
  const [scrapedContext, setScrapedContext] = useState<string | null>(null);
  const [sources, setSources] = useState<{ url: string; title: string }[]>([]);

  const handleSearch = async () => {
    if (!query.trim()) return;
    
    setError(null);
    setIsSearching(true);
    
    try {
      const searchResults = await onSearch(query);
      setResults(searchResults);
      setStep('select');
      setSelectedUrls(new Set());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed');
    } finally {
      setIsSearching(false);
    }
  };

  const toggleUrl = (url: string) => {
    const newSelected = new Set(selectedUrls);
    if (newSelected.has(url)) {
      newSelected.delete(url);
    } else {
      if (newSelected.size < 5) {
        newSelected.add(url);
      }
    }
    setSelectedUrls(newSelected);
  };

  const handleApprove = async () => {
    if (selectedUrls.size === 0) return;
    
    setError(null);
    setIsScraping(true);
    
    try {
      const { context, sources: scrapedSources } = await onApprove(Array.from(selectedUrls));
      setScrapedContext(context);
      setSources(scrapedSources);
      setStep('ready');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch content');
    } finally {
      setIsScraping(false);
    }
  };

  const handleUseContext = () => {
    if (scrapedContext) {
      onUseContext(scrapedContext, sources);
      handleClose();
    }
  };

  const handleClose = () => {
    setQuery('');
    setResults([]);
    setSelectedUrls(new Set());
    setStep('search');
    setScrapedContext(null);
    setSources([]);
    setError(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-2xl glass rounded-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-accent/20">
              <GlobeIcon size={20} className="text-accent" />
            </div>
            <div>
              <h2 className="font-semibold">Web Search</h2>
              <p className="text-xs text-muted">Search and approve sources</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-2 rounded-lg hover:bg-white/10 transition-colors"
          >
            <XIcon size={20} />
          </button>
        </div>

        {/* Offline Warning */}
        {isOffline && (
          <div className="mx-4 mt-4 p-3 rounded-lg bg-yellow-500/20 border border-yellow-500/30 flex items-center gap-2">
            <AlertIcon size={18} className="text-yellow-400" />
            <span className="text-sm text-yellow-200">
              Offline mode is active. Web search requires internet connection.
            </span>
          </div>
        )}

        {/* Content */}
        <div className="p-4 max-h-[60vh] overflow-y-auto">
          {/* Step 1: Search */}
          {step === 'search' && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  placeholder="Search the web..."
                  disabled={isOffline}
                  className="flex-1 px-4 py-2 rounded-lg bg-white/5 border border-white/10 
                           focus:border-accent/50 focus:outline-none disabled:opacity-50"
                />
                <button
                  onClick={handleSearch}
                  disabled={isSearching || isOffline || !query.trim()}
                  className="px-4 py-2 rounded-lg bg-accent/20 hover:bg-accent/30 
                           transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {isSearching ? (
                    <LoaderIcon size={18} className="animate-spin" />
                  ) : (
                    <GlobeIcon size={18} />
                  )}
                  Search
                </button>
              </div>
              
              <p className="text-xs text-muted text-center">
                🔒 Search uses DuckDuckGo (privacy-focused). No tracking.
              </p>
            </div>
          )}

          {/* Step 2: Select URLs */}
          {step === 'select' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium">
                  Select sources to use ({selectedUrls.size}/5)
                </h3>
                <button
                  onClick={() => setStep('search')}
                  className="text-xs text-accent hover:underline"
                >
                  ← New search
                </button>
              </div>

              <div className="space-y-2">
                {results.map((result, index) => (
                  <div
                    key={index}
                    onClick={() => toggleUrl(result.url)}
                    className={`
                      p-3 rounded-lg border cursor-pointer transition-all
                      ${selectedUrls.has(result.url)
                        ? 'border-accent bg-accent/10'
                        : 'border-white/10 bg-white/5 hover:border-white/20'
                      }
                    `}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`
                        mt-1 w-5 h-5 rounded border flex items-center justify-center flex-shrink-0
                        ${selectedUrls.has(result.url)
                          ? 'bg-accent border-accent'
                          : 'border-white/30'
                        }
                      `}>
                        {selectedUrls.has(result.url) && (
                          <CheckIcon size={14} className="text-white" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-sm truncate">{result.title}</h4>
                        <a
                          href={result.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-xs text-accent hover:underline flex items-center gap-1 truncate"
                        >
                          {result.url}
                          <ExternalLinkIcon size={10} />
                        </a>
                        <p className="text-xs text-muted mt-1 line-clamp-2">{result.snippet}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {results.length === 0 && (
                <p className="text-center text-muted py-8">No results found</p>
              )}
            </div>
          )}

          {/* Step 3: Ready to Use */}
          {step === 'ready' && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-green-500/20 border border-green-500/30">
                <div className="flex items-center gap-2 mb-2">
                  <CheckIcon size={18} className="text-green-400" />
                  <span className="font-medium text-green-200">Content Ready</span>
                </div>
                <p className="text-sm text-green-100">
                  {sources.length} source(s) loaded. Click &quot;Use in Chat&quot; to add this context.
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="text-sm font-medium">Sources loaded:</h4>
                {sources.map((source, index) => (
                  <div key={index} className="p-2 rounded-lg bg-white/5 text-sm">
                    <span className="font-medium">{source.title || 'Untitled'}</span>
                    <br />
                    <span className="text-xs text-muted truncate block">{source.url}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Error Display */}
          {error && (
            <div className="mt-4 p-3 rounded-lg bg-red-500/20 border border-red-500/30 flex items-center gap-2">
              <AlertIcon size={18} className="text-red-400" />
              <span className="text-sm text-red-200">{error}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-white/10 flex justify-end gap-2">
          <button
            onClick={handleClose}
            className="px-4 py-2 rounded-lg hover:bg-white/10 transition-colors"
          >
            Cancel
          </button>
          
          {step === 'select' && (
            <button
              onClick={handleApprove}
              disabled={selectedUrls.size === 0 || isScraping}
              className="px-4 py-2 rounded-lg bg-accent/20 hover:bg-accent/30 
                       transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {isScraping ? (
                <>
                  <LoaderIcon size={18} className="animate-spin" />
                  Fetching...
                </>
              ) : (
                <>
                  <CheckIcon size={18} />
                  Approve & Fetch ({selectedUrls.size})
                </>
              )}
            </button>
          )}
          
          {step === 'ready' && (
            <button
              onClick={handleUseContext}
              className="px-4 py-2 rounded-lg bg-accent hover:bg-accent/80 
                       transition-colors flex items-center gap-2"
            >
              <CheckIcon size={18} />
              Use in Chat
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
