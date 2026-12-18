import React, { useState, useEffect } from 'react';
import { Upload, Trash2, Save, CheckCircle2, Plus, X } from 'lucide-react';
import BrandLogo, { DEFAULT_SIGNATURE_SRC } from './BrandLogo';
import SignatureAdjuster from './SignatureAdjuster';

const inputCls =
  'w-full rounded-md border border-[#E5DEC9] bg-white px-3 py-2 text-sm text-[#172B23] placeholder-[#4A5F56]/50 focus:border-[#06452F] focus:outline-none focus:ring-1 focus:ring-[#06452F]';
const labelCls = 'block text-xs font-semibold text-[#06452F] mb-1';

function readFileAsDataUrl(file, cb) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => cb(reader.result);
  reader.readAsDataURL(file);
}

export default function BusinessProfile({ profile, onSave }) {
  const [form, setForm] = useState(profile);
  const [newService, setNewService] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  const update = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const addService = () => {
    const trimmed = newService.trim();
    if (!trimmed) return;
    if (!form.services?.includes(trimmed)) {
      update('services', [...(form.services || []), trimmed]);
    }
    setNewService('');
  };

  const removeService = (srv) => {
    update(
      'services',
      (form.services || []).filter((s) => s !== srv)
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="bg-white border border-[#E5DEC9] rounded-lg p-6 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1 bg-[#D6A536]" />
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-serif font-bold text-[#06452F]">
              Business Profile
            </h1>
            <p className="mt-1 text-sm text-[#4A5F56]">
              Configure your RiyaX identity, logo, signature, and payment details. Saved locally and auto-populated into every new document.
            </p>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-semibold bg-[#06452F] text-white hover:bg-[#003D2B] shadow-sm"
          >
            {saved ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-[#EBCB83]" />
                Profile Saved
              </>
            ) : (
              <>
                <Save className="w-4 h-4 text-[#EBCB83]" />
                Save Business Profile
              </>
            )}
          </button>
        </div>
      </div>

      {/* Brand Assets: Logo & Signature */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white border border-[#E5DEC9] rounded-lg p-5 shadow-sm space-y-4">
          <h2 className="text-base font-serif font-bold text-[#06452F] border-b border-[#FAF6EE] pb-2">
            Business Logo Upload
          </h2>
          <div className="min-h-[112px] rounded-md border border-dashed border-[#D6A536] bg-white flex items-center justify-center p-4">
            <BrandLogo
              logoDataUrl={form.logoDataUrl}
              businessName={form.businessName}
              variant="light"
              maxHeightClass="max-h-20"
              maxWidthClass="max-w-[240px]"
            />
          </div>
          <p className="text-[11px] text-[#4A5F56]">
            Your transparent-background RiyaX logo is active on documents by default. You can upload an alternate file here anytime; it is displayed in its exact original proportions without cropping or distortion.
          </p>
          <div className="flex items-center gap-2">
            <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-semibold bg-[#06452F] text-white hover:bg-[#003D2B]">
              <Upload className="w-3.5 h-3.5 text-[#EBCB83]" />
              {form.logoDataUrl ? 'Replace Custom Logo' : 'Upload Custom Logo'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) =>
                  readFileAsDataUrl(e.target.files?.[0], (url) => update('logoDataUrl', url))
                }
              />
            </label>
            {form.logoDataUrl && (
              <button
                type="button"
                onClick={() => update('logoDataUrl', '')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium border border-[#E5DEC9] text-[#06452F] hover:bg-[#FAF6EE]"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Reset to Default Logo
              </button>
            )}
          </div>
        </div>

        <div className="bg-white border border-[#E5DEC9] rounded-lg p-5 shadow-sm space-y-4">
          <h2 className="text-base font-serif font-bold text-[#06452F] border-b border-[#FAF6EE] pb-2">
            Authorized Signature Upload
          </h2>
          <div className="min-h-[112px] rounded-md border border-dashed border-[#D6A536] bg-white flex items-center justify-center p-4 overflow-hidden">
            <img
              src={form.signatureDataUrl || DEFAULT_SIGNATURE_SRC}
              alt="Authorized Signature"
              style={{
                maxHeight: `${(56 * (form.signatureScale ?? 100)) / 100}px`,
                maxWidth: `${(180 * (form.signatureScale ?? 100)) / 100}px`,
                transform: `translate(${form.signatureOffsetX ?? 0}px, ${
                  form.signatureOffsetY ?? 0
                }px)`,
              }}
              className="w-auto h-auto object-contain"
            />
          </div>
          <p className="text-[11px] text-[#4A5F56]">
            Your default signature is active on all documents. You can replace it with another image or adjust its size and exact placement below.
          </p>
          <div className="flex items-center gap-2">
            <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-semibold bg-[#06452F] text-white hover:bg-[#003D2B]">
              <Upload className="w-3.5 h-3.5 text-[#EBCB83]" />
              {form.signatureDataUrl ? 'Replace Custom Signature' : 'Upload Custom Signature'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) =>
                  readFileAsDataUrl(e.target.files?.[0], (url) =>
                    update('signatureDataUrl', url)
                  )
                }
              />
            </label>
            {form.signatureDataUrl && (
              <button
                type="button"
                onClick={() => update('signatureDataUrl', '')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium border border-[#E5DEC9] text-[#06452F] hover:bg-[#FAF6EE]"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Reset to Default Signature
              </button>
            )}
          </div>
          <SignatureAdjuster
            signatureSrc={form.signatureDataUrl || DEFAULT_SIGNATURE_SRC}
            signerName={form.ownerName || 'PRIYA K'}
            signerRole={form.ownerRole || 'Software Developer'}
            scale={form.signatureScale ?? 100}
            offsetX={form.signatureOffsetX ?? 0}
            offsetY={form.signatureOffsetY ?? 0}
            onChange={({ scale, offsetX, offsetY }) =>
              setForm((prev) => ({
                ...prev,
                signatureScale: scale,
                signatureOffsetX: offsetX,
                signatureOffsetY: offsetY,
              }))
            }
            onReset={() =>
              setForm((prev) => ({
                ...prev,
                signatureScale: 100,
                signatureOffsetX: 0,
                signatureOffsetY: 0,
              }))
            }
          />
        </div>
      </div>

      {/* Studio & Contact Details */}
      <div className="bg-white border border-[#E5DEC9] rounded-lg p-5 shadow-sm space-y-4">
        <h2 className="text-base font-serif font-bold text-[#06452F] border-b border-[#FAF6EE] pb-2">
          Brand & Contact Details
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Business Name</label>
            <input
              type="text"
              className={inputCls}
              value={form.businessName || ''}
              onChange={(e) => update('businessName', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Tagline</label>
            <input
              type="text"
              className={inputCls}
              value={form.tagline || ''}
              onChange={(e) => update('tagline', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Owner / Signatory Name</label>
            <input
              type="text"
              className={inputCls}
              placeholder="e.g. PRIYA K"
              value={form.ownerName || ''}
              onChange={(e) => update('ownerName', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Role / Designation (Signature)</label>
            <input
              type="text"
              className={inputCls}
              placeholder="e.g. Software Developer"
              value={form.ownerRole || ''}
              onChange={(e) => update('ownerRole', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Email Address</label>
            <input
              type="email"
              className={inputCls}
              value={form.email || ''}
              onChange={(e) => update('email', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Phone Number</label>
            <input
              type="text"
              className={inputCls}
              value={form.phone || ''}
              onChange={(e) => update('phone', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>GSTIN (Optional — leave blank if unregistered)</label>
            <input
              type="text"
              className={`${inputCls} font-mono uppercase`}
              placeholder="Optional"
              value={form.gstin || ''}
              onChange={(e) => update('gstin', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Website URL</label>
            <input
              type="url"
              className={inputCls}
              placeholder="https://riyax.tech"
              value={form.websiteUrl || ''}
              onChange={(e) => update('websiteUrl', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Portfolio URL</label>
            <input
              type="url"
              className={inputCls}
              placeholder="https://portfolio.riyax.tech"
              value={form.portfolioUrl || ''}
              onChange={(e) => update('portfolioUrl', e.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <label className={labelCls}>Business Address</label>
            <textarea
              rows={2}
              className={inputCls}
              placeholder="City, State, Pincode, Country"
              value={form.address || ''}
              onChange={(e) => update('address', e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Banking & UPI Payment Details */}
      <div className="bg-white border border-[#E5DEC9] rounded-lg p-5 shadow-sm space-y-4">
        <h2 className="text-base font-serif font-bold text-[#06452F] border-b border-[#FAF6EE] pb-2">
          Banking & UPI Details
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>UPI ID</label>
            <input
              type="text"
              className={`${inputCls} font-mono`}
              placeholder="yourname@okaxis"
              value={form.upiId || ''}
              onChange={(e) => update('upiId', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Bank Name</label>
            <input
              type="text"
              className={inputCls}
              placeholder="e.g. HDFC Bank"
              value={form.bankName || ''}
              onChange={(e) => update('bankName', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Account Holder Name</label>
            <input
              type="text"
              className={inputCls}
              value={form.accountHolder || ''}
              onChange={(e) => update('accountHolder', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Account Number</label>
            <input
              type="text"
              className={`${inputCls} font-mono`}
              value={form.accountNumber || ''}
              onChange={(e) => update('accountNumber', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>IFSC Code</label>
            <input
              type="text"
              className={`${inputCls} font-mono uppercase`}
              value={form.ifscCode || ''}
              onChange={(e) => update('ifscCode', e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Services Quick-Pick List */}
      <div className="bg-white border border-[#E5DEC9] rounded-lg p-5 shadow-sm space-y-4">
        <h2 className="text-base font-serif font-bold text-[#06452F] border-b border-[#FAF6EE] pb-2">
          Core Services Offered
        </h2>
        <div className="flex flex-wrap gap-2">
          {(form.services || []).map((srv) => (
            <span
              key={srv}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#FFF5E5] border border-[#D6A536]/50 text-xs font-medium text-[#06452F]"
            >
              {srv}
              <button
                type="button"
                onClick={() => removeService(srv)}
                className="text-[#4A5F56] hover:text-red-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          ))}
        </div>
        <div className="flex gap-2 max-w-md">
          <input
            type="text"
            className={inputCls}
            placeholder="Add a service (e.g. UI/UX Design)"
            value={newService}
            onChange={(e) => setNewService(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addService();
              }
            }}
          />
          <button
            type="button"
            onClick={addService}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-md text-xs font-semibold bg-[#06452F] text-white hover:bg-[#003D2B]"
          >
            <Plus className="w-3.5 h-3.5 text-[#EBCB83]" />
            Add
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between bg-white border border-[#E5DEC9] rounded-lg px-5 py-3.5 shadow-sm">
        <span className="text-xs text-[#4A5F56]">
          Changes are saved to your browser cache (`localStorage` + IndexedDB/Cache).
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
              Save Business Profile
            </>
          )}
        </button>
      </div>
    </form>
  );
}
