import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  Save,
  Eye,
  Printer,
  Download,
  Plus,
  Trash2,
  ArrowRightLeft,
  Upload,
  RotateCcw,
  CheckCircle2,
  ZoomIn,
} from 'lucide-react';
import { DOC_TYPE_MAP, createLineItem } from '../data/documentTypes';
import { calculateDocumentTotals, formatINR } from '../utils/currency';
import { generateDocumentPDF } from '../utils/pdfGenerator';
import A4DocumentPreview from './A4DocumentPreview';
import FullPreviewModal from './FullPreviewModal';
import SignatureAdjuster from './SignatureAdjuster';
import { DEFAULT_SIGNATURE_SRC } from './BrandLogo';

const inputCls =
  'w-full rounded-md border border-[#E5DEC9] bg-white px-3 py-2 text-sm text-[#172B23] placeholder-[#4A5F56]/50 focus:border-[#06452F] focus:outline-none focus:ring-1 focus:ring-[#06452F]';
const labelCls = 'block text-xs font-semibold text-[#06452F] mb-1';
const sectionCls = 'bg-white border border-[#E5DEC9] rounded-lg p-4 sm:p-5 space-y-4 shadow-sm';

function readFileAsDataUrl(file, onDone) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => onDone(reader.result);
  reader.readAsDataURL(file);
}

export default function DocumentEditor({
  initialDoc,
  businessProfile,
  allDocuments,
  onSave,
  onBack,
  onConvertToInvoice,
  initialPreviewOpen = false,
}) {
  const [doc, setDoc] = useState(initialDoc);
  const [savedNotice, setSavedNotice] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [fullPreviewOpen, setFullPreviewOpen] = useState(initialPreviewOpen);
  const [zoomMode, setZoomMode] = useState('fit'); // 'fit' | '75' | '100'
  const [fitScale, setFitScale] = useState(0.72);

  const previewRef = useRef(null);
  const modalPreviewRef = useRef(null);
  const previewContainerRef = useRef(null);

  useEffect(() => {
    setDoc(initialDoc);
  }, [initialDoc]);

  // Responsive fit-to-width scaling for A4 (794px) inside right panel
  useEffect(() => {
    const updateScale = () => {
      if (!previewContainerRef.current) return;
      const available = previewContainerRef.current.clientWidth - 32;
      if (available > 0) {
        const computed = Math.min(1, Math.max(0.36, available / 794));
        setFitScale(computed);
      }
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  if (!doc) return null;

  const meta = DOC_TYPE_MAP[doc.type] || DOC_TYPE_MAP.invoice;
  const totals = calculateDocumentTotals(doc);
  const savedInvoices = (allDocuments || []).filter((d) => d.type === 'invoice');

  const updateField = (field, value) => {
    setDoc((prev) => ({ ...prev, [field]: value }));
  };

  const updateNested = (section, field, value) => {
    setDoc((prev) => ({
      ...prev,
      [section]: {
        ...(prev[section] || {}),
        [field]: value,
      },
    }));
  };

  const updateItem = (itemId, field, value) => {
    setDoc((prev) => ({
      ...prev,
      items: (prev.items || []).map((it) =>
        it.id === itemId ? { ...it, [field]: value } : it
      ),
    }));
  };

  const addItem = (presetDescription = '') => {
    setDoc((prev) => ({
      ...prev,
      items: [...(prev.items || []), createLineItem(presetDescription, 1, 0)],
    }));
  };

  const removeItem = (itemId) => {
    setDoc((prev) => ({
      ...prev,
      items: (prev.items || []).filter((it) => it.id !== itemId),
    }));
  };

  const handleLinkInvoice = (invoiceId) => {
    const inv = savedInvoices.find((d) => d.id === invoiceId);
    if (!inv) return;
    const invTotals = calculateDocumentTotals(inv);
    const remaining = Math.max(0, invTotals.grandTotal - (Number(inv.amountPaid) || 0));

    setDoc((prev) => ({
      ...prev,
      client: { ...inv.client },
      projectTitle: inv.projectTitle || prev.projectTitle,
      receipt:
        prev.type === 'receipt'
          ? {
              ...prev.receipt,
              invoiceRef: inv.documentNumber,
              amountReceived: remaining > 0 ? remaining : invTotals.grandTotal,
              remainingBalance: 0,
            }
          : prev.receipt,
      reminder:
        prev.type === 'reminder'
          ? {
              ...prev.reminder,
              invoiceRef: inv.documentNumber,
              invoiceDate: inv.issueDate,
              pendingAmount: remaining > 0 ? remaining : invTotals.grandTotal,
            }
          : prev.reminder,
      dueDate: prev.type === 'reminder' ? inv.dueDate : prev.dueDate,
    }));
  };

  const handleSave = () => {
    const updated = {
      ...doc,
      updatedAt: new Date().toISOString(),
    };
    setDoc(updated);
    onSave(updated);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2400);
  };

  const handleDownloadPdf = async () => {
    try {
      setIsGeneratingPdf(true);
      await generateDocumentPDF(null, doc, businessProfile);
    } catch (err) {
      alert(`PDF generation failed: ${err?.message || 'Unknown error'}`);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const activeScale =
    zoomMode === '100' ? 1 : zoomMode === '75' ? 0.75 : fitScale;

  const servicesList =
    businessProfile?.services?.length > 0
      ? businessProfile.services
      : ['Website Development', 'Web Application', 'SEO', 'Digital Solutions'];

  return (
    <div className="space-y-4">
      {/* Top Sticky Editor Action Bar */}
      <div className="no-print sticky top-0 z-20 bg-white/95 backdrop-blur border border-[#E5DEC9] rounded-lg px-4 py-3 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border border-[#E5DEC9] text-[#172B23] hover:bg-[#FAF6EE]"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#06452F]">
                {meta.title}
              </span>
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#FFF5E5] border border-[#D6A536]/50 text-[#06452F] font-semibold">
                {doc.documentNumber}
              </span>
            </div>
            <p className="text-[11px] text-[#4A5F56] hidden sm:block">
              Live split-screen editor — changes reflect immediately in the A4 preview
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {doc.type === 'quotation' && (
            <button
              type="button"
              onClick={() => {
                handleSave();
                onConvertToInvoice(doc);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold bg-[#FFF5E5] text-[#06452F] border border-[#D6A536] hover:bg-[#EBCB83]/40 transition-colors"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              Convert to Invoice
            </button>
          )}

          <button
            type="button"
            onClick={() => setFullPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold border border-[#E5DEC9] bg-white text-[#172B23] hover:bg-[#FAF6EE]"
          >
            <Eye className="w-3.5 h-3.5 text-[#06452F]" />
            <span className="hidden sm:inline">Preview Document</span>
            <span className="sm:hidden">Preview</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold border border-[#E5DEC9] bg-white text-[#172B23] hover:bg-[#FAF6EE]"
          >
            <Printer className="w-3.5 h-3.5 text-[#06452F]" />
            <span className="hidden sm:inline">Print</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isGeneratingPdf}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold bg-[#D6A536] text-[#172B23] hover:bg-[#EBCB83] transition-colors disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" />
            {isGeneratingPdf ? 'Exporting...' : 'Download PDF'}
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold bg-[#06452F] text-white hover:bg-[#003D2B] transition-colors shadow-sm"
          >
            {savedNotice ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-[#EBCB83]" />
                Saved in Cache
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5 text-[#EBCB83]" />
                Save
              </>
            )}
          </button>
        </div>
      </div>

      {/* Split Screen Layout: Form Left, Live Preview Right (Mobile: Form first, Preview below) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT PANEL: Editable Form */}
        <div className="no-print xl:col-span-5 space-y-4">
          {/* 1. Document Metadata */}
          <div className={sectionCls}>
            <h2 className="text-sm font-serif font-bold text-[#06452F] border-b border-[#FAF6EE] pb-2">
              Document Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Document Number</label>
                <input
                  type="text"
                  className={`${inputCls} font-mono`}
                  value={doc.documentNumber}
                  onChange={(e) => updateField('documentNumber', e.target.value)}
                />
              </div>
              {doc.type !== 'invoice' && (
                <div>
                  <label className={labelCls}>Status</label>
                  <select
                    className={inputCls}
                    value={doc.status}
                    onChange={(e) => updateField('status', e.target.value)}
                  >
                    {meta.statuses.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className={labelCls}>{meta.dateLabel}</label>
                <input
                  type="date"
                  className={inputCls}
                  value={doc.issueDate}
                  onChange={(e) => updateField('issueDate', e.target.value)}
                />
              </div>
              {doc.type !== 'receipt' && doc.type !== 'invoice' && (
                <div>
                  <label className={labelCls}>{meta.dueDateLabel}</label>
                  <input
                    type="date"
                    className={inputCls}
                    value={doc.dueDate}
                    onChange={(e) => updateField('dueDate', e.target.value)}
                  />
                </div>
              )}
            </div>

            {doc.type === 'invoice' && (
              <div className="p-3.5 rounded-md bg-[#FAF6EE] border border-[#E5DEC9] space-y-3">
                <div className="text-xs font-bold text-[#06452F] uppercase tracking-wider">
                  Optional Invoice Fields
                </div>

                {/* 1. Optional Due Date */}
                <div className="space-y-2">
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="text-xs font-semibold text-[#172B23]">
                      Include Due Date
                    </span>
                    <input
                      type="checkbox"
                      checked={Boolean(doc.showDueDate)}
                      onChange={(e) => updateField('showDueDate', e.target.checked)}
                      className="w-4 h-4 accent-[#06452F]"
                    />
                  </label>
                  {doc.showDueDate && (
                    <div>
                      <label className={labelCls}>Due Date</label>
                      <input
                        type="date"
                        className={inputCls}
                        value={doc.dueDate}
                        onChange={(e) => updateField('dueDate', e.target.value)}
                      />
                    </div>
                  )}
                </div>

                {/* 2. Optional Payment Status */}
                <div className="pt-2 border-t border-[#E5DEC9] space-y-2">
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="text-xs font-semibold text-[#172B23]">
                      Show Payment Status (Paid / Unpaid / Advance / Pending)
                    </span>
                    <input
                      type="checkbox"
                      checked={Boolean(doc.showStatus)}
                      onChange={(e) => updateField('showStatus', e.target.checked)}
                      className="w-4 h-4 accent-[#06452F]"
                    />
                  </label>

                  {doc.showStatus && (
                    <div className="space-y-2">
                      <div className="flex flex-wrap gap-1.5">
                        {['Paid', 'Unpaid', 'Advance', 'Pending'].map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => {
                              setDoc((prev) => ({
                                ...prev,
                                status: st,
                                showAdvanceBreakdown:
                                  st === 'Advance' ? true : prev.showAdvanceBreakdown,
                                advanceLabel:
                                  st === 'Advance' ? 'Advance Paid' : prev.advanceLabel,
                              }));
                            }}
                            className={`text-[11px] font-semibold px-2.5 py-1 rounded border transition-colors ${
                              doc.status === st
                                ? 'bg-[#06452F] text-white border-[#06452F]'
                                : 'bg-white text-[#06452F] border-[#D6A536]/60 hover:bg-[#FFF5E5]'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                      <select
                        className={inputCls}
                        value={doc.status}
                        onChange={(e) => {
                          const st = e.target.value;
                          setDoc((prev) => ({
                            ...prev,
                            status: st,
                            showAdvanceBreakdown:
                              st === 'Advance' || st === 'Partially Paid'
                                ? true
                                : prev.showAdvanceBreakdown,
                          }));
                        }}
                      >
                        {meta.statuses.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {/* 3. Optional Advance & Pending Breakdown */}
                <div className="pt-2 border-t border-[#E5DEC9] space-y-2">
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="text-xs font-semibold text-[#172B23]">
                      Include Advance & Pending Balance
                    </span>
                    <input
                      type="checkbox"
                      checked={Boolean(
                        doc.showAdvanceBreakdown ||
                          doc.status === 'Advance' ||
                          doc.status === 'Partially Paid'
                      )}
                      onChange={(e) =>
                        updateField('showAdvanceBreakdown', e.target.checked)
                      }
                      className="w-4 h-4 accent-[#06452F]"
                    />
                  </label>

                  {(doc.showAdvanceBreakdown ||
                    doc.status === 'Advance' ||
                    doc.status === 'Partially Paid') && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      <div>
                        <label className={labelCls}>Paid / Advance Label</label>
                        <select
                          className={inputCls}
                          value={doc.advanceLabel || 'Advance Paid'}
                          onChange={(e) => updateField('advanceLabel', e.target.value)}
                        >
                          <option value="Advance Paid">Advance Paid</option>
                          <option value="Amount Paid">Amount Paid</option>
                          <option value="Advance Received">Advance Received</option>
                        </select>
                      </div>
                      <div>
                        <label className={labelCls}>Advance / Paid Amount (₹)</label>
                        <input
                          type="number"
                          min="0"
                          className={`${inputCls} font-mono`}
                          value={doc.amountPaid}
                          onChange={(e) =>
                            updateField('amountPaid', Number(e.target.value) || 0)
                          }
                        />
                      </div>
                      <div className="sm:col-span-2 flex items-center justify-between px-3 py-2 rounded bg-[#FFF5E5] border border-[#D6A536]/50 text-xs">
                        <span className="font-semibold text-[#06452F]">
                          Pending Balance (Auto-Calculated)
                        </span>
                        <span className="font-mono font-bold text-[#06452F]">
                          {formatINR(
                            Math.max(0, totals.grandTotal - (Number(doc.amountPaid) || 0))
                          )}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {(doc.type === 'receipt' || doc.type === 'reminder') && savedInvoices.length > 0 && (
              <div className="pt-1">
                <label className={labelCls}>Link Saved Invoice (Optional Auto-Fill)</label>
                <select
                  className={inputCls}
                  defaultValue=""
                  onChange={(e) => handleLinkInvoice(e.target.value)}
                >
                  <option value="">-- Select an invoice to auto-fill --</option>
                  {savedInvoices.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {inv.documentNumber} — {inv.client?.name || inv.client?.company || 'Client'} ({formatINR(calculateDocumentTotals(inv).grandTotal)})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="pt-2 border-t border-[#FAF6EE] space-y-3">
              <div>
                <label className={labelCls}>Service Details (Editable Title)</label>
                <input
                  type="text"
                  className={inputCls}
                  placeholder="e.g. E-Commerce Website, Landing Page, Web Application"
                  value={doc.projectTitle}
                  onChange={(e) => updateField('projectTitle', e.target.value)}
                />
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-[#4A5F56]">Quick select:</span>
                  {[
                    'E-Commerce Website',
                    'Landing Page',
                    'Web Application',
                    'Business Website',
                    'SEO & Performance',
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => updateField('projectTitle', preset)}
                      className={`text-[11px] px-2 py-0.5 rounded border transition-colors ${
                        doc.projectTitle === preset
                          ? 'bg-[#06452F] text-white border-[#06452F]'
                          : 'bg-[#FFF5E5] text-[#06452F] border-[#D6A536]/50 hover:bg-[#EBCB83]/40'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {doc.type !== 'handover' && doc.type !== 'maintenance_agreement' && (
                <div>
                  <label className={labelCls}>Service Details Description</label>
                  <textarea
                    rows={2}
                    className={inputCls}
                    placeholder="Add scope summary, deliverables, or project notes for Service Details..."
                    value={doc.projectDescription}
                    onChange={(e) => updateField('projectDescription', e.target.value)}
                  />
                </div>
              )}
            </div>
          </div>

          {/* 2. Client Details */}
          <div className={sectionCls}>
            <h2 className="text-sm font-serif font-bold text-[#06452F] border-b border-[#FAF6EE] pb-2">
              Client Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Client Name</label>
                <input
                  type="text"
                  className={inputCls}
                  placeholder="Full Name"
                  value={doc.client?.name || ''}
                  onChange={(e) => updateNested('client', 'name', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Company Name</label>
                <input
                  type="text"
                  className={inputCls}
                  placeholder="Company / Organization"
                  value={doc.client?.company || ''}
                  onChange={(e) => updateNested('client', 'company', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Email</label>
                <input
                  type="email"
                  className={inputCls}
                  placeholder="client@company.com"
                  value={doc.client?.email || ''}
                  onChange={(e) => updateNested('client', 'email', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Phone</label>
                <input
                  type="text"
                  className={inputCls}
                  placeholder="+91 98XXXXXXXX"
                  value={doc.client?.phone || ''}
                  onChange={(e) => updateNested('client', 'phone', e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>Address</label>
              <textarea
                rows={2}
                className={inputCls}
                placeholder="Client billing address"
                value={doc.client?.address || ''}
                onChange={(e) => updateNested('client', 'address', e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls}>Client GSTIN (Optional)</label>
              <input
                type="text"
                className={`${inputCls} font-mono uppercase`}
                placeholder="Leave blank if unregistered"
                value={doc.client?.gstin || ''}
                onChange={(e) => updateNested('client', 'gstin', e.target.value)}
              />
            </div>
          </div>

          {/* 3. Document-Type Specific Editors */}
          {doc.type === 'quotation' && (
            <div className={sectionCls}>
              <h2 className="text-sm font-serif font-bold text-[#06452F] border-b border-[#FAF6EE] pb-2">
                Quotation Scope & Deliverables
              </h2>
              <div>
                <label className={labelCls}>Project Overview</label>
                <textarea
                  rows={2}
                  className={inputCls}
                  value={doc.quotation?.overview || ''}
                  onChange={(e) => updateNested('quotation', 'overview', e.target.value)}
                  placeholder="High-level summary of client objectives and proposed solution..."
                />
              </div>
              <div>
                <label className={labelCls}>Scope of Work</label>
                <textarea
                  rows={3}
                  className={inputCls}
                  value={doc.quotation?.scopeOfWork || ''}
                  onChange={(e) => updateNested('quotation', 'scopeOfWork', e.target.value)}
                  placeholder="Detailed breakdown of included pages, modules, or services..."
                />
              </div>
              <div>
                <label className={labelCls}>Deliverables</label>
                <textarea
                  rows={2}
                  className={inputCls}
                  value={doc.quotation?.deliverables || ''}
                  onChange={(e) => updateNested('quotation', 'deliverables', e.target.value)}
                  placeholder="Responsive website, admin dashboard, SEO setup..."
                />
              </div>
              <div>
                <label className={labelCls}>Payment Schedule</label>
                <textarea
                  rows={2}
                  className={inputCls}
                  value={doc.quotation?.paymentSchedule || ''}
                  onChange={(e) => updateNested('quotation', 'paymentSchedule', e.target.value)}
                />
              </div>
            </div>
          )}

          {doc.type === 'receipt' && (
            <div className={sectionCls}>
              <h2 className="text-sm font-serif font-bold text-[#06452F] border-b border-[#FAF6EE] pb-2">
                Payment Receipt Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Invoice Reference</label>
                  <input
                    type="text"
                    className={`${inputCls} font-mono`}
                    placeholder="e.g. INV-001"
                    value={doc.receipt?.invoiceRef || ''}
                    onChange={(e) => updateNested('receipt', 'invoiceRef', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>Payment Method</label>
                  <select
                    className={inputCls}
                    value={doc.receipt?.paymentMethod || 'UPI'}
                    onChange={(e) => updateNested('receipt', 'paymentMethod', e.target.value)}
                  >
                    <option value="UPI">UPI</option>
                    <option value="Bank Transfer (NEFT/IMPS)">Bank Transfer (NEFT/IMPS)</option>
                    <option value="Card">Card</option>
                    <option value="Cash">Cash</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Amount Received (₹)</label>
                  <input
                    type="number"
                    min="0"
                    className={`${inputCls} font-mono`}
                    value={doc.receipt?.amountReceived ?? 0}
                    onChange={(e) =>
                      updateNested('receipt', 'amountReceived', Number(e.target.value) || 0)
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Remaining Balance (₹)</label>
                  <input
                    type="number"
                    min="0"
                    className={`${inputCls} font-mono`}
                    value={doc.receipt?.remainingBalance ?? 0}
                    onChange={(e) =>
                      updateNested('receipt', 'remainingBalance', Number(e.target.value) || 0)
                    }
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Transaction / UTR ID</label>
                <input
                  type="text"
                  className={`${inputCls} font-mono`}
                  placeholder="UPI Reference or Bank UTR Number"
                  value={doc.receipt?.transactionId || ''}
                  onChange={(e) => updateNested('receipt', 'transactionId', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Payment Confirmation Message</label>
                <textarea
                  rows={2}
                  className={inputCls}
                  value={doc.receipt?.confirmationNote || ''}
                  onChange={(e) => updateNested('receipt', 'confirmationNote', e.target.value)}
                />
              </div>
            </div>
          )}

          {doc.type === 'proposal' && (
            <div className={sectionCls}>
              <h2 className="text-sm font-serif font-bold text-[#06452F] border-b border-[#FAF6EE] pb-2">
                Project Proposal Details
              </h2>
              <div>
                <label className={labelCls}>Project Overview</label>
                <textarea
                  rows={2}
                  className={inputCls}
                  value={doc.proposal?.overview || ''}
                  onChange={(e) => updateNested('proposal', 'overview', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Objectives</label>
                <textarea
                  rows={2}
                  className={inputCls}
                  value={doc.proposal?.objectives || ''}
                  onChange={(e) => updateNested('proposal', 'objectives', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Scope of Work</label>
                <textarea
                  rows={3}
                  className={inputCls}
                  value={doc.proposal?.scopeOfWork || ''}
                  onChange={(e) => updateNested('proposal', 'scopeOfWork', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Features</label>
                <textarea
                  rows={2}
                  className={inputCls}
                  value={doc.proposal?.features || ''}
                  onChange={(e) => updateNested('proposal', 'features', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Technology Stack</label>
                <input
                  type="text"
                  className={inputCls}
                  value={doc.proposal?.techStack || ''}
                  onChange={(e) => updateNested('proposal', 'techStack', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Timeline</label>
                <textarea
                  rows={3}
                  className={inputCls}
                  value={doc.proposal?.timeline || ''}
                  onChange={(e) => updateNested('proposal', 'timeline', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Payment Milestones</label>
                <textarea
                  rows={2}
                  className={inputCls}
                  value={doc.proposal?.paymentMilestones || ''}
                  onChange={(e) => updateNested('proposal', 'paymentMilestones', e.target.value)}
                />
              </div>
            </div>
          )}

          {doc.type === 'reminder' && (
            <div className={sectionCls}>
              <h2 className="text-sm font-serif font-bold text-[#06452F] border-b border-[#FAF6EE] pb-2">
                Payment Reminder Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Invoice Reference</label>
                  <input
                    type="text"
                    className={`${inputCls} font-mono`}
                    placeholder="e.g. INV-001"
                    value={doc.reminder?.invoiceRef || ''}
                    onChange={(e) => updateNested('reminder', 'invoiceRef', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>Original Invoice Date</label>
                  <input
                    type="date"
                    className={inputCls}
                    value={doc.reminder?.invoiceDate || ''}
                    onChange={(e) => updateNested('reminder', 'invoiceDate', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>Pending Amount (₹)</label>
                  <input
                    type="number"
                    min="0"
                    className={`${inputCls} font-mono`}
                    value={doc.reminder?.pendingAmount ?? 0}
                    onChange={(e) =>
                      updateNested('reminder', 'pendingAmount', Number(e.target.value) || 0)
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Reminder Tone</label>
                  <select
                    className={inputCls}
                    value={doc.reminder?.tone || 'Polite Follow-Up'}
                    onChange={(e) => updateNested('reminder', 'tone', e.target.value)}
                  >
                    <option value="Friendly Courtesy">Friendly Courtesy</option>
                    <option value="Polite Follow-Up">Polite Follow-Up</option>
                    <option value="Final Overdue Notice">Final Overdue Notice</option>
                  </select>
                </div>
              </div>
              <div>
                <label className={labelCls}>Reminder Message</label>
                <textarea
                  rows={3}
                  className={inputCls}
                  value={doc.reminder?.message || ''}
                  onChange={(e) => updateNested('reminder', 'message', e.target.value)}
                />
              </div>
            </div>
          )}

          {doc.type === 'work_agreement' && (
            <div className={sectionCls}>
              <h2 className="text-sm font-serif font-bold text-[#06452F] border-b border-[#FAF6EE] pb-2">
                Work Agreement Clauses
              </h2>
              <div>
                <label className={labelCls}>Freelancer / Service Provider Name</label>
                <input
                  type="text"
                  className={inputCls}
                  value={doc.agreement?.freelancerName || ''}
                  onChange={(e) => updateNested('agreement', 'freelancerName', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Project Scope</label>
                <textarea
                  rows={3}
                  className={inputCls}
                  value={doc.agreement?.projectScope || ''}
                  onChange={(e) => updateNested('agreement', 'projectScope', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Deliverables</label>
                <textarea
                  rows={2}
                  className={inputCls}
                  value={doc.agreement?.deliverables || ''}
                  onChange={(e) => updateNested('agreement', 'deliverables', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Timeline</label>
                <textarea
                  rows={2}
                  className={inputCls}
                  value={doc.agreement?.timeline || ''}
                  onChange={(e) => updateNested('agreement', 'timeline', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Payment Terms</label>
                <textarea
                  rows={2}
                  className={inputCls}
                  value={doc.agreement?.paymentTerms || ''}
                  onChange={(e) => updateNested('agreement', 'paymentTerms', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Revision Policy</label>
                <textarea
                  rows={2}
                  className={inputCls}
                  value={doc.agreement?.revisionPolicy || ''}
                  onChange={(e) => updateNested('agreement', 'revisionPolicy', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Cancellation Policy</label>
                <textarea
                  rows={2}
                  className={inputCls}
                  value={doc.agreement?.cancellationPolicy || ''}
                  onChange={(e) => updateNested('agreement', 'cancellationPolicy', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Ownership Terms</label>
                <textarea
                  rows={2}
                  className={inputCls}
                  value={doc.agreement?.ownershipTerms || ''}
                  onChange={(e) => updateNested('agreement', 'ownershipTerms', e.target.value)}
                />
              </div>
            </div>
          )}

          {doc.type === 'handover' && (
            <div className={sectionCls}>
              <h2 className="text-sm font-serif font-bold text-[#06452F] border-b border-[#FAF6EE] pb-2">
                Project Handover Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Project Name</label>
                  <input
                    type="text"
                    className={inputCls}
                    value={doc.handover?.projectName || ''}
                    onChange={(e) => updateNested('handover', 'projectName', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>Delivery Date</label>
                  <input
                    type="date"
                    className={inputCls}
                    value={doc.handover?.deliveryDate || ''}
                    onChange={(e) => updateNested('handover', 'deliveryDate', e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Completed Features</label>
                <textarea
                  rows={3}
                  className={inputCls}
                  value={doc.handover?.completedFeatures || ''}
                  onChange={(e) => updateNested('handover', 'completedFeatures', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Source Code Handover Details</label>
                <textarea
                  rows={2}
                  className={inputCls}
                  value={doc.handover?.sourceCodeDetails || ''}
                  onChange={(e) => updateNested('handover', 'sourceCodeDetails', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Domain & Hosting Information</label>
                <textarea
                  rows={2}
                  className={inputCls}
                  value={doc.handover?.domainHostingInfo || ''}
                  onChange={(e) => updateNested('handover', 'domainHostingInfo', e.target.value)}
                />
              </div>

              {/* Credentials Checklist */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className={labelCls}>Credentials Handover Checklist</label>
                  <button
                    type="button"
                    onClick={() =>
                      updateNested('handover', 'credentialsChecklist', [
                        ...(doc.handover?.credentialsChecklist || []),
                        {
                          id: `chk_${Date.now()}`,
                          item: '',
                          status: 'Transferred',
                          notes: '',
                        },
                      ])
                    }
                    className="text-xs font-semibold text-[#06452F] hover:text-[#D6A536] inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Row
                  </button>
                </div>
                <div className="space-y-2">
                  {(doc.handover?.credentialsChecklist || []).map((row, idx) => (
                    <div
                      key={row.id || idx}
                      className="p-2.5 bg-[#FAF6EE] border border-[#E5DEC9] rounded space-y-2"
                    >
                      <div className="flex gap-2">
                        <input
                          type="text"
                          className={inputCls}
                          placeholder="Asset / Account Name"
                          value={row.item}
                          onChange={(e) => {
                            const next = [...doc.handover.credentialsChecklist];
                            next[idx] = { ...row, item: e.target.value };
                            updateNested('handover', 'credentialsChecklist', next);
                          }}
                        />
                        <select
                          className="rounded-md border border-[#E5DEC9] bg-white px-2 py-1.5 text-xs"
                          value={row.status}
                          onChange={(e) => {
                            const next = [...doc.handover.credentialsChecklist];
                            next[idx] = { ...row, status: e.target.value };
                            updateNested('handover', 'credentialsChecklist', next);
                          }}
                        >
                          <option value="Transferred">Transferred</option>
                          <option value="Verified">Verified</option>
                          <option value="Pending">Pending</option>
                          <option value="N/A">N/A</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            const next = doc.handover.credentialsChecklist.filter(
                              (_, i) => i !== idx
                            );
                            updateNested('handover', 'credentialsChecklist', next);
                          }}
                          className="p-1.5 text-red-700 hover:bg-red-50 rounded"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <input
                        type="text"
                        className={inputCls}
                        placeholder="Handover notes (never store raw passwords in plain templates)"
                        value={row.notes}
                        onChange={(e) => {
                          const next = [...doc.handover.credentialsChecklist];
                          next[idx] = { ...row, notes: e.target.value };
                          updateNested('handover', 'credentialsChecklist', next);
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className={labelCls}>Maintenance Details</label>
                <textarea
                  rows={2}
                  className={inputCls}
                  value={doc.handover?.maintenanceDetails || ''}
                  onChange={(e) => updateNested('handover', 'maintenanceDetails', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Client Acknowledgement Text</label>
                <textarea
                  rows={2}
                  className={inputCls}
                  value={doc.handover?.clientAcknowledgement || ''}
                  onChange={(e) =>
                    updateNested('handover', 'clientAcknowledgement', e.target.value)
                  }
                />
              </div>
            </div>
          )}

          {doc.type === 'maintenance_agreement' && (
            <div className={sectionCls}>
              <h2 className="text-sm font-serif font-bold text-[#06452F] border-b border-[#FAF6EE] pb-2">
                Maintenance Agreement Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Website Name</label>
                  <input
                    type="text"
                    className={inputCls}
                    value={doc.maintenance?.websiteName || ''}
                    onChange={(e) => updateNested('maintenance', 'websiteName', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>Website URL</label>
                  <input
                    type="text"
                    className={inputCls}
                    placeholder="https://example.com"
                    value={doc.maintenance?.websiteUrl || ''}
                    onChange={(e) => updateNested('maintenance', 'websiteUrl', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>Maintenance Period</label>
                  <input
                    type="text"
                    className={inputCls}
                    value={doc.maintenance?.maintenancePeriod || ''}
                    onChange={(e) =>
                      updateNested('maintenance', 'maintenancePeriod', e.target.value)
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Billing Cycle</label>
                  <select
                    className={inputCls}
                    value={doc.maintenance?.billingCycle || 'Monthly'}
                    onChange={(e) => updateNested('maintenance', 'billingCycle', e.target.value)}
                  >
                    <option value="Monthly">Monthly</option>
                    <option value="Quarterly">Quarterly</option>
                    <option value="Yearly">Yearly</option>
                  </select>
                </div>
              </div>
              <div>
                <label className={labelCls}>Services Included</label>
                <textarea
                  rows={4}
                  className={inputCls}
                  value={doc.maintenance?.servicesIncluded || ''}
                  onChange={(e) => updateNested('maintenance', 'servicesIncluded', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Support Availability</label>
                <input
                  type="text"
                  className={inputCls}
                  value={doc.maintenance?.supportAvailability || ''}
                  onChange={(e) =>
                    updateNested('maintenance', 'supportAvailability', e.target.value)
                  }
                />
              </div>
              <div>
                <label className={labelCls}>Excluded Services</label>
                <textarea
                  rows={3}
                  className={inputCls}
                  value={doc.maintenance?.excludedServices || ''}
                  onChange={(e) => updateNested('maintenance', 'excludedServices', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Payment Terms</label>
                <textarea
                  rows={2}
                  className={inputCls}
                  value={doc.maintenance?.paymentTerms || ''}
                  onChange={(e) => updateNested('maintenance', 'paymentTerms', e.target.value)}
                />
              </div>
            </div>
          )}

          {/* 4. Itemized Table & Pricing */}
          {meta.hasItemsTable && (
            <div className={sectionCls}>
              <div className="flex items-center justify-between border-b border-[#FAF6EE] pb-2">
                <h2 className="text-sm font-serif font-bold text-[#06452F]">
                  Line Items & Pricing
                </h2>
                <button
                  type="button"
                  onClick={() => addItem('')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold bg-[#06452F] text-white hover:bg-[#003D2B]"
                >
                  <Plus className="w-3.5 h-3.5 text-[#EBCB83]" />
                  Add Item
                </button>
              </div>

              {/* Quick-add RiyaX services */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-[#4A5F56] mr-1">Quick add:</span>
                {servicesList.map((srv) => (
                  <button
                    key={srv}
                    type="button"
                    onClick={() => addItem(srv)}
                    className="text-[11px] px-2 py-0.5 rounded bg-[#FFF5E5] text-[#06452F] border border-[#D6A536]/40 hover:bg-[#EBCB83]/30"
                  >
                    + {srv}
                  </button>
                ))}
              </div>

              <div className="space-y-2.5">
                {(doc.items || []).map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="p-3 bg-[#FAF6EE] border border-[#E5DEC9] rounded-md space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono font-bold text-[#06452F]">
                        Item #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="inline-flex items-center gap-1 text-[11px] text-red-700 hover:underline"
                        title="Delete Item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      className={inputCls}
                      placeholder="Description of service or deliverable"
                      value={item.description}
                      onChange={(e) => updateItem(item.id, 'description', e.target.value)}
                    />
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="text-[11px] text-[#4A5F56] block mb-0.5">Qty</label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          className={`${inputCls} font-mono`}
                          value={item.quantity}
                          onChange={(e) =>
                            updateItem(item.id, 'quantity', Number(e.target.value) || 0)
                          }
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-[#4A5F56] block mb-0.5">
                          Unit Price (₹)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          className={`${inputCls} font-mono`}
                          value={item.unitPrice}
                          onChange={(e) =>
                            updateItem(item.id, 'unitPrice', Number(e.target.value) || 0)
                          }
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-[#4A5F56] block mb-0.5">Total</label>
                        <div className="h-[38px] px-2.5 rounded-md bg-white border border-[#E5DEC9] flex items-center justify-end font-mono text-xs font-semibold text-[#06452F]">
                          {formatINR((Number(item.quantity) || 0) * (Number(item.unitPrice) || 0))}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Discount & Optional Tax */}
              <div className="pt-2 border-t border-[#FAF6EE] space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls}>Discount Type</label>
                    <select
                      className={inputCls}
                      value={doc.discountType || 'fixed'}
                      onChange={(e) => updateField('discountType', e.target.value)}
                    >
                      <option value="fixed">Fixed Amount (₹)</option>
                      <option value="percent">Percentage (%)</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Discount Value</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      className={`${inputCls} font-mono`}
                      value={doc.discountValue ?? 0}
                      onChange={(e) => updateField('discountValue', Number(e.target.value) || 0)}
                    />
                  </div>
                </div>

                {/* Optional Tax (disabled by default) */}
                <div className="p-3 rounded-md bg-[#FAF6EE] border border-[#E5DEC9] space-y-2.5">
                  <label className="flex items-center justify-between cursor-pointer">
                    <div>
                      <span className="text-xs font-semibold text-[#06452F] block">
                        Include Optional Tax (e.g. GST)
                      </span>
                      <span className="text-[11px] text-[#4A5F56]">
                        Disabled by default for unregistered freelancers
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(doc.taxEnabled)}
                      onChange={(e) => updateField('taxEnabled', e.target.checked)}
                      className="w-4 h-4 accent-[#06452F]"
                    />
                  </label>
                  {doc.taxEnabled && (
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div>
                        <label className={labelCls}>Tax Label</label>
                        <input
                          type="text"
                          className={inputCls}
                          value={doc.taxLabel || 'GST'}
                          onChange={(e) => updateField('taxLabel', e.target.value)}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Tax Rate (%)</label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          className={`${inputCls} font-mono`}
                          value={doc.taxRate ?? 18}
                          onChange={(e) => updateField('taxRate', Number(e.target.value) || 0)}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="bg-[#06452F] text-white rounded-md p-3 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-[#EBCB83] block">
                      Grand Total
                    </span>
                    <span className="text-[11px] text-[#FFF5E5]/80">{totals.amountInWords}</span>
                  </div>
                  <span className="text-lg font-mono font-bold">
                    {formatINR(totals.grandTotal)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* 5. Payment Details (editable per document) */}
          {doc.type !== 'receipt' && doc.type !== 'handover' && (
            <div className={sectionCls}>
              <h2 className="text-sm font-serif font-bold text-[#06452F] border-b border-[#FAF6EE] pb-2">
                Payment Instructions
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>UPI ID</label>
                  <input
                    type="text"
                    className={`${inputCls} font-mono`}
                    value={doc.paymentDetails?.upiId || ''}
                    onChange={(e) => updateNested('paymentDetails', 'upiId', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>Bank Name</label>
                  <input
                    type="text"
                    className={inputCls}
                    value={doc.paymentDetails?.bankName || ''}
                    onChange={(e) => updateNested('paymentDetails', 'bankName', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>Account Holder</label>
                  <input
                    type="text"
                    className={inputCls}
                    value={doc.paymentDetails?.accountHolder || ''}
                    onChange={(e) =>
                      updateNested('paymentDetails', 'accountHolder', e.target.value)
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Account Number</label>
                  <input
                    type="text"
                    className={`${inputCls} font-mono`}
                    value={doc.paymentDetails?.accountNumber || ''}
                    onChange={(e) =>
                      updateNested('paymentDetails', 'accountNumber', e.target.value)
                    }
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>IFSC Code</label>
                  <input
                    type="text"
                    className={`${inputCls} font-mono uppercase`}
                    value={doc.paymentDetails?.ifscCode || ''}
                    onChange={(e) => updateNested('paymentDetails', 'ifscCode', e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}

          {/* 6. Logo & Signature Override for this Document */}
          <div className={sectionCls}>
            <h2 className="text-sm font-serif font-bold text-[#06452F] border-b border-[#FAF6EE] pb-2">
              Logo & Signature (Document Override)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Change Logo (Optional)</label>
                <div className="flex items-center gap-2">
                  <label className="flex-1 cursor-pointer inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-[#E5DEC9] bg-[#FAF6EE] text-xs font-medium text-[#06452F] hover:bg-[#FFF5E5]">
                    <Upload className="w-3.5 h-3.5" />
                    Upload Logo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        readFileAsDataUrl(e.target.files?.[0], (url) =>
                          updateField('customLogo', url)
                        )
                      }
                    />
                  </label>
                  {doc.customLogo && (
                    <button
                      type="button"
                      onClick={() => updateField('customLogo', null)}
                      className="p-2 rounded border border-[#E5DEC9] text-[#4A5F56] hover:text-[#06452F]"
                      title="Reset to Business Profile logo"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className={labelCls}>Change Signature (Optional)</label>
                <div className="flex items-center gap-2">
                  <label className="flex-1 cursor-pointer inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-[#E5DEC9] bg-[#FAF6EE] text-xs font-medium text-[#06452F] hover:bg-[#FFF5E5]">
                    <Upload className="w-3.5 h-3.5" />
                    Upload Signature
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        readFileAsDataUrl(e.target.files?.[0], (url) =>
                          updateField('customSignature', url)
                        )
                      }
                    />
                  </label>
                  {doc.customSignature && (
                    <button
                      type="button"
                      onClick={() => updateField('customSignature', null)}
                      className="p-2 rounded border border-[#E5DEC9] text-[#4A5F56] hover:text-[#06452F]"
                      title="Reset to Business Profile signature"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
            <SignatureAdjuster
              compact
              signatureSrc={
                doc.customSignature ||
                businessProfile?.signatureDataUrl ||
                DEFAULT_SIGNATURE_SRC
              }
              signerName={businessProfile?.ownerName || 'PRIYA K'}
              signerRole={businessProfile?.ownerRole || 'Software Developer'}
              scale={doc.customSignatureScale ?? businessProfile?.signatureScale ?? 100}
              offsetX={
                doc.customSignatureOffsetX ?? businessProfile?.signatureOffsetX ?? 0
              }
              offsetY={
                doc.customSignatureOffsetY ?? businessProfile?.signatureOffsetY ?? 0
              }
              onChange={({ scale, offsetX, offsetY }) =>
                setDoc((prev) => ({
                  ...prev,
                  customSignatureScale: scale,
                  customSignatureOffsetX: offsetX,
                  customSignatureOffsetY: offsetY,
                }))
              }
              onReset={() =>
                setDoc((prev) => ({
                  ...prev,
                  customSignatureScale: null,
                  customSignatureOffsetX: null,
                  customSignatureOffsetY: null,
                }))
              }
            />
          </div>

          {/* 7. Terms, Notes & Thank You */}
          <div className={sectionCls}>
            <h2 className="text-sm font-serif font-bold text-[#06452F] border-b border-[#FAF6EE] pb-2">
              Terms, Notes & Footer
            </h2>
            <div>
              <label className={labelCls}>Terms & Conditions</label>
              <textarea
                rows={4}
                className={inputCls}
                value={doc.termsAndConditions || ''}
                onChange={(e) => updateField('termsAndConditions', e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls}>Additional Notes</label>
              <textarea
                rows={2}
                className={inputCls}
                value={doc.notes || ''}
                onChange={(e) => updateField('notes', e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls}>Thank You Message</label>
              <input
                type="text"
                className={inputCls}
                value={doc.thankYouMessage || ''}
                onChange={(e) => updateField('thankYouMessage', e.target.value)}
              />
            </div>

            <div className="pt-3 border-t border-[#FAF6EE] flex items-center justify-between gap-3">
              <span className="text-[11px] text-[#4A5F56]">
                Saves locally in browser cache
              </span>
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold bg-[#06452F] text-white hover:bg-[#003D2B] transition-colors shadow-sm"
              >
                {savedNotice ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#EBCB83]" />
                    Saved in Cache
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5 text-[#EBCB83]" />
                    Save Document
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Live A4 Document Preview */}
        <div className="xl:col-span-7 xl:sticky xl:top-20">
          <div className="no-print bg-[#FAF6EE] border border-[#E5DEC9] rounded-t-lg px-4 py-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#06452F]" />
              <span className="text-xs font-semibold text-[#06452F]">
                Live A4 Document Preview
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs">
              <ZoomIn className="w-3.5 h-3.5 text-[#4A5F56] mr-1" />
              {[
                { id: 'fit', label: 'Fit' },
                { id: '75', label: '75%' },
                { id: '100', label: '100%' },
              ].map((z) => (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => setZoomMode(z.id)}
                  className={`px-2 py-1 rounded text-[11px] font-medium ${
                    zoomMode === z.id
                      ? 'bg-[#06452F] text-white'
                      : 'bg-white text-[#4A5F56] border border-[#E5DEC9] hover:text-[#06452F]'
                  }`}
                >
                  {z.label}
                </button>
              ))}
            </div>
          </div>

          <div
            ref={previewContainerRef}
            className="bg-[#E5DEC9]/45 border-x border-b border-[#E5DEC9] rounded-b-lg p-4 overflow-auto xl:max-h-[calc(100vh-145px)] print-only-container"
          >
            <div
              className="mx-auto origin-top-left transition-transform duration-150"
              style={{
                width: `${794 * activeScale}px`,
              }}
            >
              <div
                style={{
                  transform: `scale(${activeScale})`,
                  transformOrigin: 'top left',
                  width: '794px',
                }}
              >
                <A4DocumentPreview
                  doc={doc}
                  businessProfile={businessProfile}
                  forwardRef={previewRef}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Full Screen Preview Modal */}
      {fullPreviewOpen && (
        <FullPreviewModal
          doc={doc}
          businessProfile={businessProfile}
          onClose={() => setFullPreviewOpen(false)}
          onSave={handleSave}
          savedNotice={savedNotice}
          onPrint={handlePrint}
          onDownloadPdf={handleDownloadPdf}
          isGeneratingPdf={isGeneratingPdf}
          previewRef={modalPreviewRef}
        />
      )}
    </div>
  );
}
