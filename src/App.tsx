import React, { useState, useEffect } from 'react';
import { Settings, Provider, DEFAULT_SETTINGS } from './types';
import { Shield, Settings as SettingsIcon, RefreshCw, Key, Info, CheckCircle2, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Mock chrome for preview
const chromeMock = {
  storage: {
    sync: {
      get: (keys: string[], callback: (result: any) => void) => {
        const stored = localStorage.getItem('slop_settings');
        callback({ settings: stored ? JSON.parse(stored) : null });
      },
      set: (data: any, callback?: () => void) => {
        localStorage.setItem('slop_settings', JSON.stringify(data.settings));
        if (callback) callback();
      }
    }
  },
  tabs: {
    query: (queryInfo: any, callback: (result: any[]) => void) => {
      callback([{ id: 1 }]);
    },
    reload: (tabId: number) => {
      console.log('Reloading tab:', tabId);
    }
  }
};

const chromeApi = typeof chrome !== 'undefined' && chrome.storage ? chrome : chromeMock;

export default function App() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [saved, setSaved] = useState(false);
  const [activeTab, setActiveTab] = useState<'general' | 'api'>('general');

  useEffect(() => {
    chromeApi.storage.sync.get(['settings'], (result) => {
      if (result.settings) {
        setSettings(result.settings);
      }
    });
  }, []);

  const saveSettings = (newSettings: Settings) => {
    setSettings(newSettings);
    chromeApi.storage.sync.set({ settings: newSettings }, () => {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      
      if (newSettings.refreshOnSave) {
        chromeApi.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          if (tabs[0]?.id) {
            chromeApi.tabs.reload(tabs[0].id);
          }
        });
      }
    });
  };

  const handleRefresh = () => {
    chromeApi.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chromeApi.tabs.reload(tabs[0].id);
      }
    });
  };

  const isPreview = typeof chrome === 'undefined' || !chrome.storage;

  return (
    <div className="w-[350px] min-h-[450px] bg-zinc-950 text-zinc-100 font-sans p-4 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-emerald-500/20 rounded-lg">
            <Shield className="w-5 h-5 text-emerald-500" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight">SlopSentry</h1>
            <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-semibold">AI Slop Detector</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setActiveTab('general')}
            className={`p-2 rounded-md transition-colors ${activeTab === 'general' ? 'bg-zinc-800 text-emerald-500' : 'text-zinc-500 hover:text-zinc-300'}`}
          >
            <SettingsIcon className="w-4 h-4" />
          </button>
          <button 
            onClick={() => setActiveTab('api')}
            className={`p-2 rounded-md transition-colors ${activeTab === 'api' ? 'bg-zinc-800 text-emerald-500' : 'text-zinc-500 hover:text-zinc-300'}`}
          >
            <Key className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Preview Warning */}
      {isPreview && (
        <div className="mb-4 p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg flex gap-3">
          <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />
          <div className="space-y-1">
            <p className="text-[11px] font-bold text-amber-500 uppercase">Preview Mode</p>
            <p className="text-[10px] text-zinc-400">To use this extension: Download the code, run <code className="bg-zinc-800 px-1 rounded">npm run build</code>, and load the <code className="bg-zinc-800 px-1 rounded">dist</code> folder in Chrome via <code className="bg-zinc-800 px-1 rounded">chrome://extensions</code>.</p>
          </div>
        </div>
      )}

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          {activeTab === 'general' ? (
            <motion.div 
              key="general"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              className="space-y-4"
            >
              <div className="p-4 bg-zinc-900/50 rounded-xl border border-zinc-800">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 text-zinc-400" />
                    <span className="text-sm font-medium">Auto-Refresh</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="sr-only peer"
                      checked={settings.refreshOnSave}
                      onChange={(e) => saveSettings({ ...settings, refreshOnSave: e.target.checked })}
                    />
                    <div className="w-9 h-5 bg-zinc-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-zinc-400 after:border-zinc-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600 peer-checked:after:bg-white"></div>
                  </label>
                </div>
                <p className="text-xs text-zinc-500">Automatically refresh the current page when settings are updated to apply changes immediately.</p>
              </div>

              <div className="p-4 bg-zinc-900/50 rounded-xl border border-zinc-800">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-zinc-400" />
                    <span className="text-sm font-medium">Active Detection</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="sr-only peer"
                      checked={settings.enabled}
                      onChange={(e) => saveSettings({ ...settings, enabled: e.target.checked })}
                    />
                    <div className="w-9 h-5 bg-zinc-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-zinc-400 after:border-zinc-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600 peer-checked:after:bg-white"></div>
                  </label>
                </div>
                <p className="text-xs text-zinc-500">Enable or disable real-time scanning of posts on Dev.to, Hashnode, and Medium.</p>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="api"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="space-y-4"
            >
              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Provider</label>
                <select 
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500 transition-colors"
                  value={settings.provider}
                  onChange={(e) => saveSettings({ ...settings, provider: e.target.value as Provider })}
                >
                  <option value="openai">OpenAI</option>
                  <option value="claude">Claude (Anthropic)</option>
                  <option value="openrouter">OpenRouter</option>
                  <option value="aisa">AIsa.one</option>
                  <option value="ollama">Ollama (Local)</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                  {settings.provider === 'ollama' ? 'API Key (Optional)' : 'API Key'}
                </label>
                <div className="relative">
                  <input 
                    type="password"
                    placeholder={settings.provider === 'ollama' ? 'Not required for local' : 'sk-...'}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-lg pl-3 pr-10 py-2 text-sm focus:outline-none focus:border-emerald-500 transition-colors"
                    value={settings.apiKey}
                    onChange={(e) => saveSettings({ ...settings, apiKey: e.target.value })}
                  />
                  <Key className="absolute right-3 top-2.5 w-4 h-4 text-zinc-600" />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Model ID</label>
                <input 
                  type="text"
                  placeholder={settings.provider === 'ollama' ? 'llama3' : 'gpt-4o-mini'}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500 transition-colors"
                  value={settings.model}
                  onChange={(e) => saveSettings({ ...settings, model: e.target.value })}
                />
              </div>

              {settings.provider === 'ollama' && (
                <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg flex gap-3">
                  <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-blue-500 uppercase">Ollama Tip</p>
                    <p className="text-[9px] text-zinc-400 leading-tight">If connection fails, set the environment variable <code className="bg-zinc-800 px-1 rounded text-blue-400">OLLAMA_ORIGINS="*"</code> and restart Ollama to allow the extension to connect.</p>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer */}
      <div className="mt-6 pt-4 border-t border-zinc-800 space-y-4">
        <button
          onClick={handleRefresh}
          className="w-full flex items-center justify-center gap-2 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-semibold transition-colors shadow-lg shadow-emerald-900/20"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh Page
        </button>

        <div className="flex items-start gap-2 p-3 bg-zinc-900/30 rounded-lg border border-zinc-800/50">
          <Shield className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
          <p className="text-[10px] text-zinc-400 leading-relaxed">
            <span className="text-zinc-200 font-medium">Privacy First:</span> No user data is stored or transmitted by this extension. All analysis happens locally or directly via your chosen AI provider.
          </p>
        </div>
        
        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-1">
            <div className={`w-2 h-2 rounded-full ${(settings.apiKey || settings.provider === 'ollama') ? 'bg-emerald-500' : 'bg-red-500'}`}></div>
            <span className="text-[10px] font-medium text-zinc-400">{(settings.apiKey || settings.provider === 'ollama') ? 'Ready' : 'API Key Required'}</span>
          </div>
          
          <AnimatePresence>
            {saved && (
              <motion.div 
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-1 text-emerald-500 text-[10px] font-bold"
              >
                <CheckCircle2 className="w-3 h-3" />
                SAVED
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
