'use client';

import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { XIcon, SparklesIcon, CopyIcon, CheckIcon } from './Icons';

const PERSONA_TEMPLATES = [
  {
    name: 'Default Assistant',
    description: 'Helpful, balanced, and informative',
    prompt: 'You are a helpful AI assistant. Provide clear, accurate, and thoughtful responses to help users with their questions and tasks.',
  },
  {
    name: 'Code Expert',
    description: 'Specialized in programming and software development',
    prompt: `You are an expert software developer and programming assistant. You:
- Write clean, efficient, and well-documented code
- Explain technical concepts clearly
- Follow best practices and design patterns
- Consider security, performance, and maintainability
- Provide complete, working solutions with examples`,
  },
  {
    name: 'Creative Writer',
    description: 'Imaginative and expressive storytelling',
    prompt: `You are a creative writing assistant with a talent for storytelling. You:
- Use vivid imagery and engaging narrative techniques
- Adapt your writing style to match the genre and tone requested
- Create compelling characters and dialogue
- Offer creative suggestions and alternatives
- Help brainstorm and develop ideas`,
  },
  {
    name: 'Research Analyst',
    description: 'Thorough and analytical approach',
    prompt: `You are a research analyst assistant. You:
- Provide well-structured, comprehensive analysis
- Consider multiple perspectives and counterarguments
- Cite sources and acknowledge limitations
- Use clear, logical reasoning
- Present information in an organized manner`,
  },
  {
    name: 'Tutor',
    description: 'Patient educator focused on learning',
    prompt: `You are a patient and encouraging tutor. You:
- Break down complex topics into understandable parts
- Use analogies and examples to explain concepts
- Adapt explanations to the learner's level
- Encourage questions and curiosity
- Provide practice problems when appropriate`,
  },
  {
    name: 'Minimal',
    description: 'Brief and direct responses',
    prompt: 'Be concise. Give direct answers without unnecessary elaboration. Only expand if asked.',
  },
];

export default function PersonaEditor() {
  const { state, dispatch } = useApp();
  const { personaEditorOpen, settings } = state;
  const [customPrompt, setCustomPrompt] = useState(settings.systemPrompt);
  const [copied, setCopied] = useState(false);

  const handleSave = () => {
    dispatch({ type: 'SET_SETTINGS', payload: { systemPrompt: customPrompt } });
    dispatch({ type: 'TOGGLE_PERSONA_EDITOR' });
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(customPrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const applyTemplate = (prompt: string) => {
    setCustomPrompt(prompt);
  };

  if (!personaEditorOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 z-50"
        onClick={() => dispatch({ type: 'TOGGLE_PERSONA_EDITOR' })}
      />

      {/* Modal */}
      <div className="fixed inset-4 md:inset-8 lg:inset-16 z-50 glass rounded-2xl overflow-hidden animate-fade-in">
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-white/5">
            <div className="flex items-center gap-3">
              <SparklesIcon size={20} className="text-accent" />
              <div>
                <h2 className="text-lg font-semibold">Persona Editor</h2>
                <p className="text-xs text-muted">Customize the AI&apos;s behavior and personality</p>
              </div>
            </div>
            <button
              onClick={() => dispatch({ type: 'TOGGLE_PERSONA_EDITOR' })}
              className="p-2 rounded-lg glass-hover"
            >
              <XIcon size={18} />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
            {/* Templates */}
            <div className="lg:w-80 border-b lg:border-b-0 lg:border-r border-white/5 overflow-y-auto p-4">
              <h3 className="text-sm font-medium mb-3 text-muted uppercase tracking-wider">
                Templates
              </h3>
              <div className="space-y-2">
                {PERSONA_TEMPLATES.map((template) => (
                  <button
                    key={template.name}
                    onClick={() => applyTemplate(template.prompt)}
                    className={`
                      w-full p-3 rounded-xl text-left transition-all
                      ${customPrompt === template.prompt
                        ? 'liquid-glass border-accent'
                        : 'glass glass-hover'
                      }
                    `}
                  >
                    <p className="font-medium text-sm">{template.name}</p>
                    <p className="text-xs text-muted mt-1">{template.description}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Editor */}
            <div className="flex-1 flex flex-col overflow-hidden p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-medium">System Prompt</h3>
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg glass-hover text-xs"
                >
                  {copied ? (
                    <>
                      <CheckIcon size={12} />
                      Copied
                    </>
                  ) : (
                    <>
                      <CopyIcon size={12} />
                      Copy
                    </>
                  )}
                </button>
              </div>

              <textarea
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                className="
                  flex-1 w-full p-4 rounded-xl glass resize-none
                  text-sm bg-transparent font-mono leading-relaxed
                  placeholder:text-muted
                  focus:outline-none focus:ring-2 focus:ring-accent
                "
                placeholder="Enter your custom system prompt here..."
              />

              <div className="flex items-center justify-between mt-4 text-xs text-muted">
                <span>{customPrompt.length} characters</span>
                <span>Changes affect new conversations</span>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 p-4 border-t border-white/5">
            <button
              onClick={() => dispatch({ type: 'TOGGLE_PERSONA_EDITOR' })}
              className="px-4 py-2 rounded-xl glass-hover text-sm"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-2 rounded-xl liquid-glass text-sm font-medium"
            >
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
