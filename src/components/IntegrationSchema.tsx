import React, { useState } from 'react';
import { LocalFinanceDB } from '../lib/db';
import { isSupabaseConfigured } from '../lib/supabase';
import { pushLocalDataToSupabase, SyncStats } from '../lib/supabaseSync';
import { Database, Check, Copy, Flame, Shield, HelpCircle, Cloud, RefreshCw, AlertTriangle, CheckCircle2 } from 'lucide-react';

export default function IntegrationSchema() {
  const [copied, setCopied] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<{ success: boolean; stats?: SyncStats; error?: string } | null>(null);

  const schemaCode = LocalFinanceDB.getSupabasePostgresSchemaCode();
  const isConfigured = isSupabaseConfigured();
  const user = LocalFinanceDB.getLoggedInUser();

  const handleCopy = () => {
    navigator.clipboard.writeText(schemaCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSync = async () => {
    if (!user) return;
    setSyncing(true);
    setSyncResult(null);
    try {
      const res = await pushLocalDataToSupabase(user.id);
      setSyncResult(res);
    } catch (err: any) {
      setSyncResult({ success: false, error: err.message || "Failed unexpected connection" });
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-100 dark:border-slate-900 shadow-sm animate-fade-in space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-100 dark:border-slate-900">
        <div>
          <h2 className="text-xl font-display font-semibold text-slate-900 dark:text-white mb-2 flex items-center gap-2">
            <Database className="w-5 h-5 text-indigo-500" />
            Supabase PostgreSQL Core Integration
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-sans">
            Deploy your database schemas, enable Row-Level Security (RLS), and synchronize user tables into your cloud Supabase account easily.
          </p>
        </div>

        {/* Dynamic connection indicator badge */}
        <div className="flex items-center gap-2 self-start md:self-center">
          {isConfigured ? (
            <div className="flex items-center gap-1.5 py-1 px-3.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400 border border-emerald-100/50 dark:border-emerald-900/50">
              <Cloud className="w-3.5 h-3.5 animate-pulse" />
              <span>Supabase Connected</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 py-1 px-3.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-600 dark:bg-amber-950/20 dark:text-amber-400 border border-amber-100/50 dark:border-amber-900/50">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Local Sandbox Mode</span>
            </div>
          )}
        </div>
      </div>

      {/* Cloud Synchronizer Module */}
      <div className="p-5.5 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/55 dark:bg-slate-900/15 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-250 flex items-center gap-2">
              <RefreshCw className={`w-3.5 h-3.5 text-indigo-500 ${syncing ? 'animate-spin' : ''}`} />
              Instant Sandbox-to-Cloud Synchronizer
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed max-w-xl">
              Push your offline test data ledger directly to your cloud PostgreSQL database tables. This preserves cumulative savings progress when exporting folders to GitHub and hosting with Vercel!
            </p>
          </div>

          <button
            onClick={handleSync}
            disabled={syncing || !user}
            className={`py-2 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs ${
              syncing 
                ? 'bg-slate-100 dark:bg-slate-900 text-slate-400 border border-slate-200 dark:border-slate-800 cursor-not-allowed'
                : !user
                ? 'bg-slate-50 text-slate-400 border border-slate-100 cursor-not-allowed'
                : isConfigured
                ? 'bg-indigo-600 hover:bg-indigo-700 text-white hover:shadow-xs'
                : 'bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-850 text-slate-700 dark:text-slate-350 border border-slate-200 dark:border-slate-800'
            }`}
          >
            {syncing ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Syncing Database...</span>
              </>
            ) : (
              <>
                <Cloud className="w-3.5 h-3.5" />
                <span>{isConfigured ? "Publish Ledger to Supabase" : "Trigger Sandbox Mock Sync"}</span>
              </>
            )}
          </button>
        </div>

        {/* Sync Status Response reports */}
        {syncResult && (
          <div className={`p-4 rounded-xl text-xs space-y-2.5 leading-relaxed border animate-fade-in ${
            syncResult.success 
              ? 'bg-emerald-50/50 dark:bg-emerald-950/10 text-emerald-700 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900' 
              : 'bg-rose-50/50 dark:bg-rose-950/10 text-rose-700 dark:text-rose-400 border-rose-100 dark:border-rose-900'
          }`}>
            <div className="flex items-center gap-2 font-bold uppercase tracking-wider font-mono text-[10px]">
              {syncResult.success ? (
                <>
                  <CheckCircle2 className="w-4.5 h-4.5 text-emerald-500" />
                  <span>Cloud Synchronized Successfully!</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4.5 h-4.5 text-rose-500" />
                  <span>Synchronization Status Details</span>
                </>
              )}
            </div>

            {syncResult.success && syncResult.stats ? (
              <div className="space-y-1.5 font-mono text-[11px] pt-1 border-t border-emerald-150/20">
                <div className="font-sans font-semibold mb-1 text-[11px]">Calculated records exported to your PostgreSQL tables:</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="bg-white/80 dark:bg-slate-950/40 p-2 rounded-lg border border-emerald-100/40 dark:border-emerald-900">
                    <span className="text-slate-400 block text-[9px] uppercase">Incomes</span>
                    <span className="font-bold font-display text-sm text-slate-800 dark:text-white">{syncResult.stats.incomes}</span>
                  </div>
                  <div className="bg-white/80 dark:bg-slate-950/40 p-2 rounded-lg border border-emerald-100/40 dark:border-emerald-900">
                    <span className="text-slate-400 block text-[9px] uppercase">Online UPI</span>
                    <span className="font-bold font-display text-sm text-slate-800 dark:text-white">{syncResult.stats.onlineTransactions}</span>
                  </div>
                  <div className="bg-white/80 dark:bg-slate-950/40 p-2 rounded-lg border border-emerald-100/40 dark:border-emerald-900">
                    <span className="text-slate-400 block text-[9px] uppercase">Cash Spend</span>
                    <span className="font-bold font-display text-sm text-slate-800 dark:text-white">{syncResult.stats.offlineExpenses}</span>
                  </div>
                  <div className="bg-white/80 dark:bg-slate-950/40 p-2 rounded-lg border border-emerald-100/40 dark:border-emerald-900">
                    <span className="text-slate-400 block text-[9px] uppercase">Budgets / Goals</span>
                    <span className="font-bold font-display text-sm text-slate-800 dark:text-white">{syncResult.stats.budgets + syncResult.stats.goals}</span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-[11px] pt-1">
                {syncResult.error || "Please double check your Supabase server settings or configuration keys."}
              </p>
            )}

            {!isConfigured && (
              <div className="mt-2 text-[10px] text-slate-400 italic font-sans">
                Note: Currently running in Sandbox. The mock syncer completed validation of client-side schema compatibility. To link actual databases, add keys to Vercel/environment.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 bg-indigo-50/50 dark:bg-indigo-950/10 border border-indigo-100/30 dark:border-indigo-950 rounded-xl space-y-2">
          <h3 className="text-xs font-bold text-indigo-600 dark:text-indigo-400 items-center flex gap-1.5 uppercase font-mono">
            <Shield className="w-4 h-4" /> Row-Level Security
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            All user transactions require matching active JWT credentials. The system guarantees cryptographic tenant separation on cloud databases using:
            <code className="block mt-1 p-1 bg-white dark:bg-slate-900 rounded font-mono text-[10px] text-indigo-700 dark:text-indigo-300">
              CREATE POLICY USING (user_id = auth.uid())
            </code>
          </p>
        </div>

        <div className="p-4 bg-amber-50/50 dark:bg-amber-950/10 border border-amber-100/30 dark:border-amber-950 rounded-xl space-y-2">
          <h3 className="text-xs font-bold text-amber-600 dark:text-amber-400 items-center flex gap-1.5 uppercase font-mono">
            <Flame className="w-4 h-4" /> High-Utility Indexes
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Pre-configured compound indexes on date ranges and category filters guarantee high-performance, millisecond-level analytics when the charts query thousands of rows.
          </p>
        </div>
      </div>

      {/* SQL Schema Code Viewer */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-widest font-mono">Postgres SQL DDL Script</span>
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 text-xs font-semibold py-1 px-3 rounded-lg bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-all border border-slate-200/40 dark:border-slate-850 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-emerald-500 font-bold">SQL Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy SQL Query</span>
              </>
            )}
          </button>
        </div>

        <div className="relative">
          <pre className="p-4 bg-slate-900 text-slate-100 dark:bg-black dark:text-slate-300 text-[11px] rounded-xl overflow-x-auto max-h-[380px] font-mono leading-relaxed border border-slate-950 shadow-inner select-all">
            <code>{schemaCode}</code>
          </pre>
        </div>
      </div>

      <div className="bg-slate-50 dark:bg-slate-900 rounded-xl p-4 border border-slate-150/40 dark:border-slate-850 text-xs">
        <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5 flex items-center gap-1.5">
          <HelpCircle className="w-4.5 h-4.5 text-indigo-500" />
          How do I deploy this to Vercel/Supabase?
        </h4>
        <ol className="text-xs text-slate-500 dark:text-slate-400 list-decimal pl-4.5 space-y-1.5">
          <li>Create a free backend project on <a href="https://supabase.com" target="_blank" rel="noopener noreferrer" className="text-indigo-500 underline">Supabase.com</a>.</li>
          <li>Navigate to the **SQL Editor**, launch a **New Query**, paste the code above, and run it.</li>
          <li>Define your dynamic credentials in your **Vercel Project Settings → Environment Variables**:
            <div className="mt-1 flex flex-col gap-1 font-mono text-[10px] text-indigo-500 dark:text-indigo-400 bg-white dark:bg-slate-950 p-2 rounded-lg border border-slate-200 dark:border-slate-900">
              <span>VITE_SUPABASE_URL = {"<your-supabase-project-url>"}</span>
              <span>VITE_SUPABASE_ANON_KEY = {"<your-supabase-public-anon-key>"}</span>
              <span>GEMINI_API_KEY = {"<your-google-ai-studio-api-key>"}</span>
            </div>
          </li>
          <li>Import your repository from GitHub into Vercel. Vercel will automatically detect the Vite config and publish!</li>
        </ol>
      </div>
    </div>
  );
}

