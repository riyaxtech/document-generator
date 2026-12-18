import React, { useState, useEffect } from 'react';
import { Menu } from 'lucide-react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import DocumentEditor from './components/DocumentEditor';
import MyDocuments from './components/MyDocuments';
import BusinessProfile from './components/BusinessProfile';
import SettingsView from './components/SettingsView';
import {
  loadBusinessProfile,
  saveBusinessProfile,
  loadSettings,
  saveSettings,
  loadDocuments,
  saveDocuments,
  hydrateFromBrowserCache,
  generateNextDocNumber,
  bumpCounterForType,
} from './utils/storage';
import { createNewDocument, DOC_TYPE_MAP, todayISO, addDaysISO } from './data/documentTypes';
import { generateDocumentPDF } from './utils/pdfGenerator';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [businessProfile, setBusinessProfile] = useState(() => loadBusinessProfile());
  const [settings, setSettings] = useState(() => loadSettings());
  const [documents, setDocuments] = useState(() => loadDocuments());

  // Currently opened document in editor
  const [editingDoc, setEditingDoc] = useState(null);
  const [openInPreview, setOpenInPreview] = useState(false);

  const [toast, setToast] = useState('');

  // Hydrate from IndexedDB / Cache API if localStorage was empty or overflowed
  useEffect(() => {
    let active = true;
    hydrateFromBrowserCache().then((cached) => {
      if (!active) return;
      if (cached.documents && cached.documents.length > 0 && documents.length === 0) {
        setDocuments(cached.documents);
      }
      if (cached.businessProfile && !localStorage.getItem('riyax_studio_business_profile_v1')) {
        setBusinessProfile(cached.businessProfile);
      }
      if (cached.settings && !localStorage.getItem('riyax_studio_settings_v1')) {
        setSettings(cached.settings);
      }
    });
    return () => {
      active = false;
    };
    // Run once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const handleQuickPdf = async (doc) => {
    try {
      const filename = await generateDocumentPDF(null, doc, businessProfile);
      showToast(`Downloaded ${filename}`);
    } catch (err) {
      alert(`PDF export failed: ${err?.message || 'Unknown error'}`);
    }
  };

  const handleSaveProfile = (nextProfile) => {
    setBusinessProfile(nextProfile);
    saveBusinessProfile(nextProfile);
    showToast('Business profile saved locally.');
  };

  const handleSaveSettings = (nextSettings) => {
    setSettings(nextSettings);
    saveSettings(nextSettings);
    showToast('Settings saved.');
  };

  const handleCreateDocument = (typeId) => {
    const { documentNumber } = generateNextDocNumber(typeId, settings, documents);
    const freshDoc = createNewDocument(typeId, businessProfile, settings, documentNumber);
    setOpenInPreview(false);
    setEditingDoc(freshDoc);
  };

  const handleOpenDocument = (doc, previewFirst = false) => {
    setOpenInPreview(previewFirst);
    setEditingDoc(JSON.parse(JSON.stringify(doc)));
  };

  const handleSaveDocument = (docToSave) => {
    const exists = documents.some((d) => d.id === docToSave.id);
    const nextDocs = exists
      ? documents.map((d) => (d.id === docToSave.id ? docToSave : d))
      : [docToSave, ...documents];

    setDocuments(nextDocs);
    saveDocuments(nextDocs);

    if (!exists) {
      const nextSettings = bumpCounterForType(
        docToSave.type,
        docToSave.documentNumber,
        settings
      );
      setSettings(nextSettings);
      saveSettings(nextSettings);
    }

    showToast(`Saved ${docToSave.documentNumber} to browser cache`);
  };

  const handleDeleteDocument = (docId) => {
    setDocuments((prev) => {
      const next = prev.filter((d) => d.id !== docId);
      saveDocuments(next);
      return next;
    });
    showToast('Document deleted.');
  };

  const handleDuplicateDocument = (doc) => {
    const { documentNumber } = generateNextDocNumber(doc.type, settings, documents);
    const copy = {
      ...JSON.parse(JSON.stringify(doc)),
      id: `doc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      documentNumber,
      issueDate: todayISO(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      status: DOC_TYPE_MAP[doc.type]?.defaultStatus || doc.status,
    };

    setDocuments((prev) => {
      const next = [copy, ...prev];
      saveDocuments(next);
      return next;
    });
    const nextSettings = bumpCounterForType(doc.type, documentNumber, settings);
    setSettings(nextSettings);
    saveSettings(nextSettings);
    showToast(`Duplicated as ${documentNumber}`);
  };

  const handleConvertToInvoice = (quotationDoc) => {
    const { documentNumber } = generateNextDocNumber('invoice', settings, documents);
    const issueDate = todayISO();
    const dueDate = addDaysISO(issueDate, settings?.defaultDueDays ?? 14);

    const clonedItems = (quotationDoc.items || []).map((item, idx) => ({
      ...item,
      id: `item_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
    }));

    const paymentTermsNote = quotationDoc.quotation?.paymentSchedule
      ? `Payment Terms (from ${quotationDoc.documentNumber}):\n${quotationDoc.quotation.paymentSchedule}\n\n`
      : '';

    const newInvoice = createNewDocument('invoice', businessProfile, settings, documentNumber, {
      issueDate,
      dueDate,
      status: 'Unpaid',
      client: { ...(quotationDoc.client || {}) },
      projectTitle: quotationDoc.projectTitle || '',
      projectDescription:
        quotationDoc.projectDescription || quotationDoc.quotation?.overview || '',
      items: clonedItems,
      discountType: quotationDoc.discountType || 'fixed',
      discountValue: Number(quotationDoc.discountValue) || 0,
      taxEnabled: Boolean(quotationDoc.taxEnabled),
      taxLabel: quotationDoc.taxLabel || 'GST',
      taxRate: Number(quotationDoc.taxRate) || 18,
      paymentDetails: { ...(quotationDoc.paymentDetails || {}) },
      termsAndConditions: `${paymentTermsNote}${DOC_TYPE_MAP.invoice.defaultTerms}`,
      notes: `Converted from Quotation ${quotationDoc.documentNumber}. ${quotationDoc.notes || ''}`.trim(),
      customLogo: quotationDoc.customLogo || null,
      customSignature: quotationDoc.customSignature || null,
      sourceQuotationId: quotationDoc.id,
      sourceQuotationNumber: quotationDoc.documentNumber,
    });

    setDocuments((prev) => {
      const next = [newInvoice, ...prev];
      saveDocuments(next);
      return next;
    });
    const nextSettings = bumpCounterForType('invoice', documentNumber, settings);
    setSettings(nextSettings);
    saveSettings(nextSettings);

    setOpenInPreview(false);
    setEditingDoc(newInvoice);
    showToast(`Converted ${quotationDoc.documentNumber} → ${documentNumber}`);
  };

  const handlePrintFromList = (doc) => {
    setOpenInPreview(true);
    setEditingDoc(JSON.parse(JSON.stringify(doc)));
    setTimeout(() => window.print(), 250);
  };

  const handleImportBackup = (parsed) => {
    if (parsed?.businessProfile) {
      setBusinessProfile(parsed.businessProfile);
      saveBusinessProfile(parsed.businessProfile);
    }
    if (parsed?.settings) {
      setSettings(parsed.settings);
      saveSettings(parsed.settings);
    }
    if (Array.isArray(parsed?.documents)) {
      setDocuments(parsed.documents);
      saveDocuments(parsed.documents);
    }
    showToast('Backup imported successfully.');
  };

  const handleNavigate = (tab) => {
    setEditingDoc(null);
    setActiveTab(tab);
  };

  return (
    <div className="min-h-screen flex bg-[#FFF5E5] text-[#172B23]">
      <Sidebar
        activeTab={editingDoc ? 'create' : activeTab}
        onNavigate={handleNavigate}
        businessProfile={businessProfile}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        documentCount={documents.length}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Header */}
        <header className="no-print lg:hidden bg-[#06452F] text-white px-4 py-3 flex items-center justify-between border-b border-[#D6A536]/40 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-1.5 rounded text-[#EBCB83] hover:bg-[#003D2B]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <span className="font-serif font-bold text-lg tracking-tight">
                {businessProfile?.businessName || 'RiyaX'}
              </span>
              <span className="block text-[10px] text-[#EBCB83]">
                Document Studio
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleCreateDocument('invoice')}
            className="px-3 py-1.5 rounded text-xs font-semibold bg-[#D6A536] text-[#172B23]"
          >
            + Invoice
          </button>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          {editingDoc ? (
            <DocumentEditor
              initialDoc={editingDoc}
              businessProfile={businessProfile}
              allDocuments={documents}
              onSave={handleSaveDocument}
              onBack={() => setEditingDoc(null)}
              onConvertToInvoice={handleConvertToInvoice}
              initialPreviewOpen={openInPreview}
            />
          ) : activeTab === 'dashboard' ? (
            <Dashboard
              documents={documents}
              businessProfile={businessProfile}
              onCreateDocument={handleCreateDocument}
              onOpenDocument={handleOpenDocument}
              onNavigate={handleNavigate}
              onQuickPdf={handleQuickPdf}
            />
          ) : activeTab === 'create' ? (
            <Dashboard
              documents={documents}
              businessProfile={businessProfile}
              onCreateDocument={handleCreateDocument}
              onOpenDocument={handleOpenDocument}
              onNavigate={handleNavigate}
              onQuickPdf={handleQuickPdf}
              showTemplatesOnly
            />
          ) : activeTab === 'documents' ? (
            <MyDocuments
              documents={documents}
              onCreateNew={() => handleNavigate('create')}
              onOpenDocument={handleOpenDocument}
              onDownloadPdf={handleQuickPdf}
              onPrintDocument={handlePrintFromList}
              onDuplicateDocument={handleDuplicateDocument}
              onDeleteDocument={handleDeleteDocument}
              onConvertToInvoice={handleConvertToInvoice}
            />
          ) : activeTab === 'profile' ? (
            <BusinessProfile
              profile={businessProfile}
              onSave={handleSaveProfile}
            />
          ) : (
            <SettingsView
              settings={settings}
              documents={documents}
              businessProfile={businessProfile}
              onSaveSettings={handleSaveSettings}
              onImportBackup={handleImportBackup}
            />
          )}
        </main>
      </div>

      {/* Subtle Toast Notification */}
      {toast && (
        <div className="no-print fixed bottom-5 right-5 z-50 bg-[#06452F] text-white px-4 py-2.5 rounded-md shadow-lg border border-[#D6A536] text-xs font-medium flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#D6A536]" />
          {toast}
        </div>
      )}
    </div>
  );
}
