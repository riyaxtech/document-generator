import React from 'react';
import { X, Printer, Download, Save, CheckCircle2 } from 'lucide-react';
import A4DocumentPreview from './A4DocumentPreview';

export default function FullPreviewModal({
  doc,
  businessProfile,
  onClose,
  onSave,
  savedNotice,
  onPrint,
  onDownloadPdf,
  isGeneratingPdf,
  previewRef,
}) {
  if (!doc) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#172B23]/75 backdrop-blur-sm flex flex-col">
      {/* Top Toolbar (hidden on print) */}
      <div className="no-print bg-[#06452F] text-white px-5 py-3 border-b border-[#D6A536]/40 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="font-mono text-sm font-bold text-[#EBCB83]">
            {doc.documentNumber}
          </span>
          <span className="text-xs text-[#FFF5E5]/80">
            Print & PDF Preview (Zero editing controls)
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          {onSave && (
            <button
              type="button"
              onClick={onSave}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold bg-[#003D2B] text-white border border-[#D6A536]/50 hover:bg-[#003D2B]/80"
            >
              {savedNotice ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#EBCB83]" />
                  Saved
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5 text-[#EBCB83]" />
                  Save
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onPrint}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold bg-[#003D2B] text-white border border-[#D6A536]/50 hover:bg-[#003D2B]/80"
          >
            <Printer className="w-3.5 h-3.5 text-[#EBCB83]" />
            Print Document
          </button>
          <button
            type="button"
            onClick={onDownloadPdf}
            disabled={isGeneratingPdf}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold bg-[#D6A536] text-[#172B23] hover:bg-[#EBCB83] disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" />
            {isGeneratingPdf ? 'Generating PDF...' : 'Download PDF'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded text-[#FFF5E5]/80 hover:text-white hover:bg-[#003D2B]"
            aria-label="Close Preview"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Scrollable A4 Paper Container */}
      <div className="flex-1 overflow-auto p-4 sm:p-8 flex justify-center items-start bg-[#E5DEC9]/40 print-only-container">
        <div className="shadow-2xl">
          <A4DocumentPreview
            doc={doc}
            businessProfile={businessProfile}
            forwardRef={previewRef}
          />
        </div>
      </div>
    </div>
  );
}
