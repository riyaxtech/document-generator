import React, { useState, useMemo } from 'react';
import {
  Search,
  Eye,
  Edit3,
  Download,
  Printer,
  Copy,
  Trash2,
  ArrowRightLeft,
  FilterX,
  Plus,
} from 'lucide-react';
import { DOCUMENT_TYPES, DOC_TYPE_MAP, formatDisplayDate } from '../data/documentTypes';
import { formatINR } from '../utils/currency';
import { getDocumentDisplayAmount } from '../utils/analytics';

export default function MyDocuments({
  documents,
  onCreateNew,
  onOpenDocument,
  onDownloadPdf,
  onPrintDocument,
  onDuplicateDocument,
  onDeleteDocument,
  onConvertToInvoice,
}) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...documents]
      .filter((doc) => {
        if (typeFilter !== 'all' && doc.type !== typeFilter) return false;
        const docDate = doc.issueDate || (doc.createdAt ? doc.createdAt.slice(0, 10) : '');
        if (dateFrom && docDate < dateFrom) return false;
        if (dateTo && docDate > dateTo) return false;

        if (q) {
          const hay = [
            doc.documentNumber,
            doc.client?.name,
            doc.client?.company,
            doc.projectTitle,
            DOC_TYPE_MAP[doc.type]?.title,
            doc.status,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt));
  }, [documents, search, typeFilter, dateFrom, dateTo]);

  const hasFilters = search || typeFilter !== 'all' || dateFrom || dateTo;

  const clearFilters = () => {
    setSearch('');
    setTypeFilter('all');
    setDateFrom('');
    setDateTo('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-[#E5DEC9] rounded-lg p-6 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1 bg-[#D6A536]" />
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-serif font-bold text-[#06452F]">My Documents</h1>
            <p className="mt-1 text-sm text-[#4A5F56]">
              Manage, search, preview, print, duplicate, or export your locally saved RiyaX documents.
            </p>
          </div>
          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md text-sm font-semibold bg-[#06452F] text-white hover:bg-[#003D2B] shadow-sm"
          >
            <Plus className="w-4 h-4 text-[#EBCB83]" />
            Create Document
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E5DEC9] rounded-lg p-4 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <label className="block text-[11px] font-semibold text-[#06452F] mb-1">
              Search
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#4A5F56] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Doc #, client, company, project..."
                className="w-full rounded-md border border-[#E5DEC9] pl-9 pr-3 py-2 text-sm focus:border-[#06452F] focus:outline-none"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <label className="block text-[11px] font-semibold text-[#06452F] mb-1">
              Document Type
            </label>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full rounded-md border border-[#E5DEC9] px-3 py-2 text-sm bg-white focus:border-[#06452F] focus:outline-none"
            >
              <option value="all">All Document Types</option>
              {DOCUMENT_TYPES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-[11px] font-semibold text-[#06452F] mb-1">
              From Date
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full rounded-md border border-[#E5DEC9] px-2.5 py-2 text-sm focus:border-[#06452F] focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-[11px] font-semibold text-[#06452F] mb-1">
              To Date
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full rounded-md border border-[#E5DEC9] px-2.5 py-2 text-sm focus:border-[#06452F] focus:outline-none"
            />
          </div>

          <div className="md:col-span-1">
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="w-full inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-md border border-[#E5DEC9] text-xs font-medium text-[#4A5F56] hover:text-[#06452F] hover:bg-[#FAF6EE]"
                title="Clear Filters"
              >
                <FilterX className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Documents Table */}
      <div className="bg-white border border-[#E5DEC9] rounded-lg shadow-sm overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-[#4A5F56]">
              {documents.length === 0
                ? 'You have no saved documents yet.'
                : 'No documents match your current search or filters.'}
            </p>
            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="px-4 py-2 rounded-md text-xs font-semibold bg-[#FFF5E5] text-[#06452F] border border-[#D6A536]"
              >
                Reset Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={onCreateNew}
                className="px-4 py-2 rounded-md text-xs font-semibold bg-[#06452F] text-white"
              >
                Create Your First Document
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAF6EE] text-[11px] uppercase tracking-wider text-[#4A5F56] border-b border-[#E5DEC9]">
                  <th className="py-3 px-4 font-semibold">Document Number</th>
                  <th className="py-3 px-4 font-semibold">Document Type</th>
                  <th className="py-3 px-4 font-semibold">Client Name</th>
                  <th className="py-3 px-4 font-semibold">Created Date</th>
                  <th className="py-3 px-4 font-semibold text-right">Total Amount</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#FAF6EE] text-sm">
                {filtered.map((doc) => {
                  const meta = DOC_TYPE_MAP[doc.type];
                  const amount = getDocumentDisplayAmount(doc);
                  return (
                    <tr key={doc.id} className="hover:bg-[#FFF5E5]/45 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-semibold text-[#06452F]">
                        {doc.documentNumber}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-[#172B23]">
                        {meta?.title || doc.type}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-[#172B23]">
                          {doc.client?.name || doc.client?.company || (
                            <span className="text-[#4A5F56]/60 italic">Unspecified</span>
                          )}
                        </div>
                        {doc.client?.name && doc.client?.company && (
                          <div className="text-[11px] text-[#4A5F56]">{doc.client.company}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#4A5F56]">
                        {formatDisplayDate(doc.issueDate || doc.createdAt?.slice(0, 10))}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold text-[#172B23]">
                        {amount !== null ? formatINR(amount) : '—'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex px-2 py-0.5 rounded text-[11px] font-medium bg-[#FFF5E5] text-[#06452F] border border-[#D6A536]/40">
                          {doc.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          {doc.type === 'quotation' && (
                            <button
                              type="button"
                              onClick={() => onConvertToInvoice(doc)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold bg-[#FFF5E5] text-[#06452F] border border-[#D6A536]/60 hover:bg-[#EBCB83]/40 mr-1"
                              title="Convert Quotation to Invoice"
                            >
                              <ArrowRightLeft className="w-3 h-3" />
                              To Invoice
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onOpenDocument(doc, true)}
                            className="p-1.5 rounded text-[#4A5F56] hover:text-[#06452F] hover:bg-[#FAF6EE]"
                            title="View"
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
                            onClick={() => onDownloadPdf(doc)}
                            className="p-1.5 rounded text-[#4A5F56] hover:text-[#06452F] hover:bg-[#FAF6EE]"
                            title="Download PDF"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onPrintDocument(doc)}
                            className="p-1.5 rounded text-[#4A5F56] hover:text-[#06452F] hover:bg-[#FAF6EE]"
                            title="Print"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicateDocument(doc)}
                            className="p-1.5 rounded text-[#4A5F56] hover:text-[#06452F] hover:bg-[#FAF6EE]"
                            title="Duplicate"
                          >
                            <Copy className="w-4 h-4" />
                          </button>

                          {confirmDeleteId === doc.id ? (
                            <div className="inline-flex items-center gap-1 ml-1">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteDocument(doc.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2 py-1 rounded text-[11px] font-semibold bg-red-700 text-white hover:bg-red-800"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 rounded text-[11px] border border-[#E5DEC9]"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(doc.id)}
                              className="p-1.5 rounded text-[#4A5F56] hover:text-red-700 hover:bg-red-50"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
