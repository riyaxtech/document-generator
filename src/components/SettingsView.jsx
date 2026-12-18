import React, { useState, useEffect } from 'react';
import { Save, CheckCircle2, Download, Upload, RotateCcw } from 'lucide-react';
import { DOCUMENT_TYPES } from '../data/documentTypes';
import { buildDefaultSettings } from '../utils/storage';

const inputCls =
  'w-full rounded-md border border-[#E5DEC9] bg-white px-3 py-2 text-sm text-[#172B23] focus:border-[#06452F] focus:outline-none focus:ring-1 focus:ring-[#06452F]';
const labelCls = 'block text-xs font-semibold text-[#06452F] mb-1';

export default function SettingsView({
  settings,
  documents,
  businessProfile,
  onSaveSettings,
  onImportBackup,
}) {
  const [form, setForm] = useState(settings);
  const [saved, setSaved] = useState(false);
  const [backupMessage, setBackupMessage] = useState('');

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSave = (e) => {
    e.preventDefault();
    onSaveSettings(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 2400);
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'RiyaX Document Studio',
      version: '1.0.0',
      businessProfile,
      settings: form,
      documents,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `RiyaX_Studio_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        onImportBackup(parsed);
        setBackupMessage('Backup restored successfully.');
        setTimeout(() => setBackupMessage(''), 3000);
      } catch {
        setBackupMessage('Invalid backup JSON file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="bg-white border border-[#E5DEC9] rounded-lg p-6 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1 bg-[#D6A536]" />
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-serif font-bold text-[#06452F]">Settings</h1>
            <p className="mt-1 text-sm text-[#4A5F56]">
              Configure automatic document numbering sequences, default tax behavior, and local backups.
            </p>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-semibold bg-[#06452F] text-white hover:bg-[#003D2B] shadow-sm"
          >
            {saved ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-[#EBCB83]" />
                Settings Saved
              </>
            ) : (
              <>
                <Save className="w-4 h-4 text-[#EBCB83]" />
                Save Settings
              </>
            )}
          </button>
        </div>
      </div>

      {/* Document Numbering */}
      <div className="bg-white border border-[#E5DEC9] rounded-lg p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-[#FAF6EE] pb-2">
          <div>
            <h2 className="text-base font-serif font-bold text-[#06452F]">
              Automatic Document Numbering
            </h2>
            <p className="text-xs text-[#4A5F56]">
              Separate prefixes and next sequence numbers for each document type.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setForm(buildDefaultSettings())}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4A5F56] hover:text-[#06452F]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Defaults
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {DOCUMENT_TYPES.map((t) => {
            const prefix = form.prefixes?.[t.id] || t.prefix;
            const counter = form.counters?.[t.id] ?? 1;
            const preview = `${prefix}-${String(counter).padStart(3, '0')}`;
            return (
              <div
                key={t.id}
                className="p-3 rounded-md bg-[#FAF6EE] border border-[#E5DEC9] space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#06452F]">{t.title}</span>
                  <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-white border border-[#D6A536]/40 text-[#06452F]">
                    {preview}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-[#4A5F56] block mb-0.5">Prefix</label>
                    <input
                      type="text"
                      className={`${inputCls} font-mono uppercase py-1.5`}
                      value={prefix}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          prefixes: {
                            ...prev.prefixes,
                            [t.id]: e.target.value.toUpperCase(),
                          },
                        }))
                      }
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-[#4A5F56] block mb-0.5">Next #</label>
                    <input
                      type="number"
                      min="1"
                      className={`${inputCls} font-mono py-1.5`}
                      value={counter}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          counters: {
                            ...prev.counters,
                            [t.id]: Math.max(1, Number(e.target.value) || 1),
                          },
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Pricing, Tax & Date Defaults */}
      <div className="bg-white border border-[#E5DEC9] rounded-lg p-5 shadow-sm space-y-4">
        <h2 className="text-base font-serif font-bold text-[#06452F] border-b border-[#FAF6EE] pb-2">
          Default Dates & Optional Tax Settings
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Default Payment Due Days (Invoices)</label>
            <input
              type="number"
              min="0"
              className={`${inputCls} font-mono`}
              value={form.defaultDueDays ?? 14}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  defaultDueDays: Math.max(0, Number(e.target.value) || 0),
                }))
              }
            />
          </div>
          <div>
            <label className={labelCls}>Default Validity Days (Quotations / Proposals)</label>
            <input
              type="number"
              min="1"
              className={`${inputCls} font-mono`}
              value={form.defaultValidityDays ?? 15}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  defaultValidityDays: Math.max(1, Number(e.target.value) || 1),
                }))
              }
            />
          </div>
        </div>

        <div className="p-4 rounded-md bg-[#FAF6EE] border border-[#E5DEC9] space-y-3">
          <label className="flex items-center justify-between cursor-pointer">
            <div>
              <span className="text-xs font-semibold text-[#06452F] block">
                Enable Tax by Default on New Documents
              </span>
              <span className="text-[11px] text-[#4A5F56]">
                Keep disabled unless your business is GST-registered.
              </span>
            </div>
            <input
              type="checkbox"
              checked={Boolean(form.defaultTaxEnabled)}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, defaultTaxEnabled: e.target.checked }))
              }
              className="w-4 h-4 accent-[#06452F]"
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Default Tax Label</label>
              <input
                type="text"
                className={inputCls}
                value={form.defaultTaxLabel || 'GST'}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, defaultTaxLabel: e.target.value }))
                }
              />
            </div>
            <div>
              <label className={labelCls}>Default Tax Rate (%)</label>
              <input
                type="number"
                min="0"
                step="any"
                className={`${inputCls} font-mono`}
                value={form.defaultTaxRate ?? 18}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    defaultTaxRate: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
              />
            </div>
          </div>
        </div>
      </div>

      {/* Local Data Backup & Restore */}
      <div className="bg-white border border-[#E5DEC9] rounded-lg p-5 shadow-sm space-y-4">
        <h2 className="text-base font-serif font-bold text-[#06452F] border-b border-[#FAF6EE] pb-2">
          Local Backup & Restore (localStorage)
        </h2>
        <p className="text-xs text-[#4A5F56]">
          All documents and profile settings are stored locally in your browser. Export a JSON backup anytime to transfer or safeguard your records.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold bg-[#06452F] text-white hover:bg-[#003D2B]"
          >
            <Download className="w-3.5 h-3.5 text-[#EBCB83]" />
            Export JSON Backup ({documents.length} docs)
          </button>
          <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold bg-[#FFF5E5] text-[#06452F] border border-[#D6A536] hover:bg-[#EBCB83]/40">
            <Upload className="w-3.5 h-3.5" />
            Restore JSON Backup
            <input
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => handleImportFile(e.target.files?.[0])}
            />
          </label>
          {backupMessage && (
            <span className="text-xs font-medium text-[#06452F]">{backupMessage}</span>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between bg-white border border-[#E5DEC9] rounded-lg px-5 py-3.5 shadow-sm">
        <span className="text-xs text-[#4A5F56]">
          Settings are saved locally in your browser cache.
        </span>
        <button
          type="submit"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-semibold bg-[#06452F] text-white hover:bg-[#003D2B] shadow-sm"
        >
          {saved ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-[#EBCB83]" />
              Saved in Cache
            </>
          ) : (
            <>
              <Save className="w-4 h-4 text-[#EBCB83]" />
              Save Settings
            </>
          )}
        </button>
      </div>
    </form>
  );
}
