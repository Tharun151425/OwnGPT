'use client';

import { AppProvider } from '@/context/AppContext';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import ChatMessages from '@/components/ChatMessages';
import ChatInput from '@/components/ChatInput';
import SettingsPanel from '@/components/SettingsPanel';
import PersonaEditor from '@/components/PersonaEditor';

export default function Home() {
  return (
    <AppProvider>
      <div className="flex h-screen bg-background">
        {/* Sidebar */}
        <Sidebar />

        {/* Main Content */}
        <main className="flex-1 flex flex-col min-w-0">
          {/* Header */}
          <Header />

          {/* Chat Messages */}
          <ChatMessages />

          {/* Chat Input */}
          <ChatInput />
        </main>

        {/* Settings Panel (Overlay) */}
        <SettingsPanel />

        {/* Persona Editor (Modal) */}
        <PersonaEditor />
      </div>
    </AppProvider>
  );
}
