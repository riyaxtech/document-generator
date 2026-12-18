import React from 'react';
import {
  Files,
  FileText,
  FileSpreadsheet,
  IndianRupee,
  Clock,
  ArrowRight,
  Plus,
  Eye,
  Edit3,
  Download,
} from 'lucide-react';
import { DOCUMENT_TYPES, DOC_TYPE_MAP, formatDisplayDate } from '../data/documentTypes';
import { formatINR } from '../utils/currency';
import { computeDashboardAnalytics, getDocumentDisplayAmount } from '../utils/analytics';
import DocTypeIcon from './DocTypeIcon';

export default function Dashboard({
  documents,
  businessProfile,
  onCreateDocument,
  onOpenDocument,
  onNavigate,
  onQuickPdf,
  showTemplatesOnly = false,
}) {
  const analytics = computeDashboardAnalytics(documents);
  const recentDocs = [...documents]
    .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt))
    .slice(0, 5);

  const statCards = [
    {
      label: 'Total Documents',
      value: analytics.totalDocuments,
      sub: 'Across all 9 templates',
      icon: Files,
    },
    {
      label: 'Total Invoices',
      value: analytics.totalInvoices,
      sub: `Billed: ${formatINR(analytics.totalInvoicedValue)}`,
      icon: FileText,
    },
    {
      label: 'Total Quotations',
      value: analytics.totalQuotations,
      sub: 'Ready for invoice conversion',
      icon: FileSpreadsheet,
    },
    {
      label: 'Payments Received',
      value: formatINR(analytics.paymentsReceived),
      sub: 'Net collected (no double-count)',
      icon: IndianRupee,
      highlight: true,
    },
    {
      label: 'Pending Payments',
      value: formatINR(analytics.pendingPayments),
      sub: 'Outstanding invoice balance',
      icon: Clock,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Banner (hidden in Create Document dedicated tab if desired, or shown cleanly) */}
      {!showTemplatesOnly ? (
        <section className="bg-white border border-[#E5DEC9] rounded-lg p-6 sm:p-7 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-[#D6A536]" />
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.18em] text-[#06452F] bg-[#FFF5E5] border border-[#D6A536]/40 px-2.5 py-1 rounded">
                {businessProfile?.businessName || 'RiyaX'} • Document Studio
              </span>
              <h1 className="mt-3 text-2xl sm:text-3xl font-serif font-bold text-[#06452F] tracking-tight">
                Welcome to RiyaX Document Studio
              </h1>
              <p className="mt-1.5 text-sm sm:text-base text-[#4A5F56]">
                Create professional business documents with your brand identity.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md text-sm font-medium bg-[#FFF5E5] text-[#06452F] border border-[#D6A536] hover:bg-[#EBCB83]/30 transition-colors"
              >
                Business Profile
              </button>
              <button
                type="button"
                onClick={() => onCreateDocument('invoice')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md text-sm font-semibold bg-[#06452F] text-white hover:bg-[#003D2B] transition-colors shadow-sm"
              >
                <Plus className="w-4 h-4 text-[#EBCB83]" />
                New Invoice
              </button>
            </div>
          </div>
        </section>
      ) : (
        <section className="bg-white border border-[#E5DEC9] rounded-lg p-6 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-[#D6A536]" />
          <h1 className="text-2xl font-serif font-bold text-[#06452F]">
            Create Business Document
          </h1>
          <p className="mt-1 text-sm text-[#4A5F56]">
            Select a RiyaX document template below to launch the split-screen editor and live A4 preview.
          </p>
        </section>
      )}

      {/* Analytics Cards */}
      {!showTemplatesOnly && (
        <section aria-label="Studio Analytics">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
            {statCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className={`rounded-lg border p-4 shadow-sm transition-shadow hover:shadow-md ${
                    card.highlight
                      ? 'bg-[#06452F] text-white border-[#003D2B]'
                      : 'bg-white text-[#172B23] border-[#E5DEC9]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-semibold uppercase tracking-wider ${
                        card.highlight ? 'text-[#EBCB83]' : 'text-[#4A5F56]'
                      }`}
                    >
                      {card.label}
                    </span>
                    <div
                      className={`p-2 rounded-md ${
                        card.highlight
                          ? 'bg-[#003D2B] text-[#D6A536]'
                          : 'bg-[#FFF5E5] text-[#06452F] border border-[#D6A536]/30'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>
                  <div
                    className={`mt-3 text-2xl font-bold font-mono tracking-tight ${
                      card.highlight ? 'text-white' : 'text-[#06452F]'
                    }`}
                  >
                    {card.value}
                  </div>
                  <p
                    className={`mt-1 text-[11px] ${
                      card.highlight ? 'text-[#FFF5E5]/75' : 'text-[#4A5F56]'
                    }`}
                  >
                    {card.sub}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Document Selection Cards */}
      <section aria-label="Document Templates">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-serif font-bold text-[#06452F]">
              Document Templates
            </h2>
            <p className="text-xs text-[#4A5F56]">
              All documents include automatic numbering, live A4 preview, and branded PDF export.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {DOCUMENT_TYPES.map((docType) => (
            <div
              key={docType.id}
              className="group bg-white border border-[#E5DEC9] hover:border-[#D6A536] rounded-lg p-5 shadow-sm hover:shadow-md transition-all duration-150 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="w-10 h-10 rounded-md bg-[#FFF5E5] border border-[#D6A536]/40 flex items-center justify-center text-[#06452F] group-hover:bg-[#06452F] group-hover:text-[#EBCB83] transition-colors">
                    <DocTypeIcon name={docType.icon} className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded bg-[#FAF6EE] text-[#06452F] border border-[#E5DEC9]">
                    {docType.prefix}-XXX
                  </span>
                </div>
                <h3 className="mt-4 text-base font-semibold text-[#06452F]">
                  {docType.title}
                </h3>
                <p className="mt-1.5 text-xs text-[#4A5F56] leading-relaxed">
                  {docType.description}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-[#FAF6EE]">
                <button
                  type="button"
                  onClick={() => onCreateDocument(docType.id)}
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-md text-xs font-semibold bg-[#06452F] text-white hover:bg-[#003D2B] transition-colors"
                >
                  <span>Create Document</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#EBCB83]" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Documents Section */}
      {!showTemplatesOnly && (
        <section className="bg-white border border-[#E5DEC9] rounded-lg shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5DEC9] flex items-center justify-between">
            <div>
              <h2 className="text-base font-serif font-bold text-[#06452F]">
                Recent Documents
              </h2>
              <p className="text-xs text-[#4A5F56]">
                Quickly resume editing, preview, or export your latest saved documents.
              </p>
            </div>
            {documents.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('documents')}
                className="text-xs font-semibold text-[#06452F] hover:text-[#D6A536] inline-flex items-center gap-1"
              >
                View All ({documents.length})
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {recentDocs.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-[#4A5F56]">
                No documents saved yet. Choose any template above to create your first RiyaX document.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF6EE] text-[11px] uppercase tracking-wider text-[#4A5F56] border-b border-[#E5DEC9]">
                    <th className="py-3 px-4 font-semibold">Doc #</th>
                    <th className="py-3 px-4 font-semibold">Type</th>
                    <th className="py-3 px-4 font-semibold">Client</th>
                    <th className="py-3 px-4 font-semibold">Date</th>
                    <th className="py-3 px-4 font-semibold text-right">Amount</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#FAF6EE] text-sm">
                  {recentDocs.map((doc) => {
                    const meta = DOC_TYPE_MAP[doc.type];
                    const amount = getDocumentDisplayAmount(doc);
                    return (
                      <tr key={doc.id} className="hover:bg-[#FFF5E5]/40 transition-colors">
                        <td className="py-3 px-4 font-mono font-semibold text-[#06452F]">
                          {doc.documentNumber}
                        </td>
                        <td className="py-3 px-4 text-[#172B23] text-xs font-medium">
                          {meta?.title || doc.type}
                        </td>
                        <td className="py-3 px-4 text-[#172B23]">
                          {doc.client?.company || doc.client?.name || (
                            <span className="text-[#4A5F56]/60 italic">Unspecified Client</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#4A5F56]">
                          {formatDisplayDate(doc.issueDate)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-medium text-[#172B23]">
                          {amount !== null ? formatINR(amount) : '—'}
                        </td>
                        <td className="py-3 px-4">
                          <span className="inline-flex px-2 py-0.5 rounded text-[11px] font-medium bg-[#FFF5E5] text-[#06452F] border border-[#D6A536]/40">
                            {doc.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenDocument(doc, true)}
                              className="p-1.5 rounded text-[#4A5F56] hover:text-[#06452F] hover:bg-[#FAF6EE]"
                              title="Preview"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenDocument(doc, false)}
                              className="p-1.5 rounded text-[#4A5F56] hover:text-[#06452F] hover:bg-[#FAF6EE]"
                              title="Edit"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onQuickPdf(doc)}
                              className="p-1.5 rounded text-[#4A5F56] hover:text-[#06452F] hover:bg-[#FAF6EE]"
                              title="Download PDF"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
