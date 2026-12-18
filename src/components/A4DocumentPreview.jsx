import React from 'react';
import { DOC_TYPE_MAP, formatDisplayDate } from '../data/documentTypes';
import { calculateDocumentTotals, formatINR, numberToIndianWords } from '../utils/currency';
import BrandLogo, { DEFAULT_SIGNATURE_SRC } from './BrandLogo';

function renderMultiline(text) {
  if (!text) return null;
  return text.split('\n').map((line, idx) => (
    <p key={idx} className={idx > 0 ? 'mt-1.5' : ''}>
      {line}
    </p>
  ));
}

function SectionBlock({ title, children, className = '' }) {
  if (!children) return null;
  return (
    <div className={`avoid-break pdf-section mb-4 ${className}`}>
      <div className="flex items-center gap-2 mb-1.5">
        <span className="w-1.5 h-4 bg-[#D6A536] inline-block rounded-[1px]" />
        <h3 className="text-[12.5px] font-bold uppercase tracking-[0.12em] text-[#06452F]">
          {title}
        </h3>
      </div>
      <div className="text-[13px] leading-relaxed text-[#000000] bg-[#FAF6EE]/70 border border-[#E5DEC9] rounded px-4 py-3">
        {children}
      </div>
    </div>
  );
}

export default function A4DocumentPreview({
  doc,
  businessProfile,
  forwardRef,
}) {
  if (!doc) return null;

  const meta = DOC_TYPE_MAP[doc.type] || DOC_TYPE_MAP.invoice;
  const totals = calculateDocumentTotals(doc);
  const logoSrc = doc.customLogo || businessProfile?.logoDataUrl || '';
  const signatureSrc =
    doc.customSignature || businessProfile?.signatureDataUrl || DEFAULT_SIGNATURE_SRC;
  const signatureScale =
    doc.customSignatureScale ?? businessProfile?.signatureScale ?? 100;
  const signatureOffsetX =
    doc.customSignatureOffsetX ?? businessProfile?.signatureOffsetX ?? 0;
  const signatureOffsetY =
    doc.customSignatureOffsetY ?? businessProfile?.signatureOffsetY ?? 0;

  const showItemsTable =
    meta.hasItemsTable && Array.isArray(doc.items) && doc.items.length > 0;

  const hasPaymentInfo = Boolean(
    doc.paymentDetails?.upiId ||
      doc.paymentDetails?.bankName ||
      doc.paymentDetails?.accountHolder ||
      doc.paymentDetails?.accountNumber ||
      doc.paymentDetails?.ifscCode
  );

  const needsClientSignature = [
    'quotation',
    'work_agreement',
    'handover',
    'maintenance_agreement',
  ].includes(doc.type);

  const clientBlockTitle =
    doc.type === 'invoice' || doc.type === 'proforma'
      ? 'Billed To'
      : doc.type === 'receipt'
      ? 'Received From'
      : doc.type === 'work_agreement' || doc.type === 'maintenance_agreement'
      ? 'Client Details'
      : 'Prepared For';

  const hasRightDetails = Boolean(doc.projectTitle || doc.projectDescription);

  return (
    <div
      ref={forwardRef}
      className="a4-paper bg-white text-[#000000] font-sans px-9 py-8 shadow-md border border-[#E5DEC9] flex flex-col justify-between"
    >
      <div>
        {/* Top Accent Strip */}
        <div className="h-1.5 w-full bg-[#06452F] rounded-t-sm mb-5 flex">
          <div className="w-2/3 h-full bg-[#06452F]" />
          <div className="w-1/3 h-full bg-[#D6A536]" />
        </div>

        {/* DOCUMENT HEADER */}
        <header className="avoid-break pdf-section flex justify-between items-start gap-6 pb-5 border-b-2 border-[#D6A536]">
          {/* Left: RiyaX Brand & Contact */}
          <div className="max-w-[56%]">
            <BrandLogo
              logoDataUrl={logoSrc}
              businessName={businessProfile?.businessName || 'RiyaX'}
              variant="light"
              maxHeightClass="max-h-16"
              maxWidthClass="max-w-[230px]"
            />
            <div className="mt-2.5 text-[12.5px] text-[#000000] space-y-0.5 leading-snug">
              {businessProfile?.ownerName && (
                <p className="font-bold text-[#06452F] text-[13.5px]">
                  {businessProfile.ownerName}
                </p>
              )}
              {logoSrc && businessProfile?.tagline && (
                <p className="italic text-[#000000]">{businessProfile.tagline}</p>
              )}
              <div className="pt-1 space-y-0.5 text-[#000000]">
                {(businessProfile?.phone || businessProfile?.email) && (
                  <p>
                    {businessProfile?.phone ? `Phone: ${businessProfile.phone}` : ''}
                    {businessProfile?.phone && businessProfile?.email ? '  |  ' : ''}
                    {businessProfile?.email ? `Email: ${businessProfile.email}` : ''}
                  </p>
                )}
                {businessProfile?.address && <p>{businessProfile.address}</p>}
                {(businessProfile?.websiteUrl || businessProfile?.portfolioUrl) && (
                  <p>
                    {businessProfile?.websiteUrl || ''}
                    {businessProfile?.websiteUrl && businessProfile?.portfolioUrl ? '  |  ' : ''}
                    {businessProfile?.portfolioUrl || ''}
                  </p>
                )}
                {businessProfile?.gstin && (
                  <p className="font-mono text-[12px] text-[#000000]">
                    GSTIN: {businessProfile.gstin}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Right: Document Title & Metadata */}
          <div className="text-right min-w-[38%]">
            <h1 className="font-serif text-[30px] font-bold tracking-wide text-[#06452F] leading-none">
              {meta.docHeading}
            </h1>
            <div className="mt-3.5 inline-block text-right space-y-1.5 text-[13px]">
              <div className="flex justify-end gap-3">
                <span className="text-[#000000] font-medium">Document No:</span>
                <span className="font-mono font-bold text-[#06452F]">
                  {doc.documentNumber || '—'}
                </span>
              </div>
              <div className="flex justify-end gap-3">
                <span className="text-[#000000] font-medium">{meta.dateLabel}:</span>
                <span className="font-semibold text-[#000000]">
                  {formatDisplayDate(doc.issueDate)}
                </span>
              </div>
              {doc.type !== 'receipt' && (doc.type !== 'invoice' || doc.showDueDate) && (
                <div className="flex justify-end gap-3">
                  <span className="text-[#000000] font-medium">{meta.dueDateLabel}:</span>
                  <span className="font-semibold text-[#000000]">
                    {formatDisplayDate(doc.dueDate)}
                  </span>
                </div>
              )}
              {doc.status && (doc.type !== 'invoice' || doc.showStatus) && (
                <div className="pt-1 flex justify-end">
                  <span className="inline-block px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider rounded border border-[#D6A536] bg-[#FFF5E5] text-[#06452F]">
                    {doc.status}
                  </span>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* CLIENT DETAILS + SERVICE DETAILS */}
        <section className="avoid-break pdf-section grid grid-cols-2 gap-5 my-5">
          <div className="bg-[#FAF6EE] border border-[#E5DEC9] rounded p-4">
            <div className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#06452F] mb-2 border-b border-[#D6A536]/50 pb-1">
              {clientBlockTitle}
            </div>
            <div className="text-[13px] space-y-0.5 text-[#000000]">
              <p className="font-bold text-[14px] text-[#06452F]">
                {doc.client?.name || 'Client Name'}
              </p>
              {doc.client?.company && (
                <p className="font-semibold text-[#000000]">{doc.client.company}</p>
              )}
              {doc.client?.address && (
                <p className="text-[#000000] leading-snug">{doc.client.address}</p>
              )}
              {(doc.client?.email || doc.client?.phone) && (
                <p className="text-[#000000] pt-0.5">
                  {doc.client?.phone ? `Ph: ${doc.client.phone}` : ''}
                  {doc.client?.phone && doc.client?.email ? ' • ' : ''}
                  {doc.client?.email || ''}
                </p>
              )}
              {doc.client?.gstin && (
                <p className="font-mono text-[12px] text-[#000000] pt-0.5">
                  GSTIN: {doc.client.gstin}
                </p>
              )}
            </div>
          </div>

          <div className="bg-[#FAF6EE] border border-[#E5DEC9] rounded p-4">
            <div className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#06452F] mb-2 border-b border-[#D6A536]/50 pb-1">
              {doc.type === 'work_agreement'
                ? 'Service Provider'
                : doc.type === 'handover'
                ? 'Project Summary'
                : doc.type === 'maintenance_agreement'
                ? 'Website Covered'
                : 'Service Details'}
            </div>
            <div className="text-[13px] space-y-1 text-[#000000]">
              {doc.type === 'work_agreement' ? (
                <>
                  <p className="font-bold text-[14px] text-[#06452F]">
                    {doc.agreement?.freelancerName ||
                      businessProfile?.ownerName ||
                      businessProfile?.businessName ||
                      'RiyaX'}
                  </p>
                  <p className="text-[#000000]">
                    Representing {businessProfile?.businessName || 'RiyaX'}
                  </p>
                  {doc.projectTitle && (
                    <p className="pt-1 font-semibold text-[#000000]">
                      Project: {doc.projectTitle}
                    </p>
                  )}
                </>
              ) : doc.type === 'maintenance_agreement' ? (
                <>
                  <p className="font-bold text-[14px] text-[#06452F]">
                    {doc.maintenance?.websiteName || doc.projectTitle || 'Client Website'}
                  </p>
                  {doc.maintenance?.websiteUrl && (
                    <p className="text-[#000000] break-all">{doc.maintenance.websiteUrl}</p>
                  )}
                  <p className="text-[#000000]">
                    Period: <span className="font-semibold">{doc.maintenance?.maintenancePeriod}</span>
                  </p>
                  <p className="text-[#000000]">
                    Billing: <span className="font-semibold">{doc.maintenance?.billingCycle}</span>
                  </p>
                </>
              ) : doc.type === 'handover' ? (
                <>
                  <p className="font-bold text-[14px] text-[#06452F]">
                    {doc.handover?.projectName || doc.projectTitle || 'Delivered Solution'}
                  </p>
                  <p className="text-[#000000]">
                    Handover Date:{' '}
                    <span className="font-semibold">
                      {formatDisplayDate(doc.handover?.deliveryDate || doc.issueDate)}
                    </span>
                  </p>
                  {doc.projectDescription && (
                    <p className="text-[#000000]">{doc.projectDescription}</p>
                  )}
                </>
              ) : hasRightDetails ? (
                <>
                  {doc.projectTitle && (
                    <p className="font-bold text-[14px] text-[#06452F]">{doc.projectTitle}</p>
                  )}
                  {doc.projectDescription && (
                    <div className="text-[#000000] leading-snug">
                      {renderMultiline(doc.projectDescription)}
                    </div>
                  )}
                </>
              ) : (
                <p className="font-semibold text-[#06452F]">
                  {meta.title} — {doc.documentNumber}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* TYPE-SPECIFIC BODY SECTIONS BEFORE ITEMS */}
        {doc.type === 'quotation' && (
          <>
            {doc.quotation?.overview && (
              <SectionBlock title="Project Overview">
                {renderMultiline(doc.quotation.overview)}
              </SectionBlock>
            )}
            {doc.quotation?.scopeOfWork && (
              <SectionBlock title="Scope of Work">
                {renderMultiline(doc.quotation.scopeOfWork)}
              </SectionBlock>
            )}
            {doc.quotation?.deliverables && (
              <SectionBlock title="Key Deliverables">
                {renderMultiline(doc.quotation.deliverables)}
              </SectionBlock>
            )}
          </>
        )}

        {doc.type === 'proposal' && (
          <>
            {doc.proposal?.overview && (
              <SectionBlock title="Project Overview">
                {renderMultiline(doc.proposal.overview)}
              </SectionBlock>
            )}
            {doc.proposal?.objectives && (
              <SectionBlock title="Objectives">
                {renderMultiline(doc.proposal.objectives)}
              </SectionBlock>
            )}
            {doc.proposal?.scopeOfWork && (
              <SectionBlock title="Scope of Work">
                {renderMultiline(doc.proposal.scopeOfWork)}
              </SectionBlock>
            )}
            {doc.proposal?.features && (
              <SectionBlock title="Proposed Features">
                {renderMultiline(doc.proposal.features)}
              </SectionBlock>
            )}
            {doc.proposal?.techStack && (
              <SectionBlock title="Technology Stack">
                {renderMultiline(doc.proposal.techStack)}
              </SectionBlock>
            )}
            {doc.proposal?.timeline && (
              <SectionBlock title="Estimated Timeline">
                {renderMultiline(doc.proposal.timeline)}
              </SectionBlock>
            )}
          </>
        )}

        {doc.type === 'work_agreement' && (
          <>
            {doc.agreement?.projectScope && (
              <SectionBlock title="1. Project Scope">
                {renderMultiline(doc.agreement.projectScope)}
              </SectionBlock>
            )}
            {doc.agreement?.deliverables && (
              <SectionBlock title="2. Deliverables">
                {renderMultiline(doc.agreement.deliverables)}
              </SectionBlock>
            )}
            {doc.agreement?.timeline && (
              <SectionBlock title="3. Project Timeline">
                {renderMultiline(doc.agreement.timeline)}
              </SectionBlock>
            )}
          </>
        )}

        {doc.type === 'maintenance_agreement' && (
          <>
            {doc.maintenance?.servicesIncluded && (
              <SectionBlock title="Services Included">
                {renderMultiline(doc.maintenance.servicesIncluded)}
              </SectionBlock>
            )}
            {doc.maintenance?.supportAvailability && (
              <SectionBlock title="Support Availability & SLA">
                {renderMultiline(doc.maintenance.supportAvailability)}
              </SectionBlock>
            )}
          </>
        )}

        {/* PAYMENT RECEIPT DEDICATED PANEL */}
        {doc.type === 'receipt' && (
          <section className="avoid-break pdf-section mb-5">
            <div className="border-2 border-[#06452F] rounded-md overflow-hidden">
              <div className="bg-[#06452F] text-white px-4 py-2.5 flex items-center justify-between">
                <span className="text-[12.5px] font-bold uppercase tracking-wider text-[#EBCB83]">
                  Payment Acknowledgement Summary
                </span>
                <span className="text-[12.5px] font-mono">
                  {doc.receipt?.invoiceRef ? `Ref: ${doc.receipt.invoiceRef}` : 'Direct Payment'}
                </span>
              </div>
              <div className="p-4 bg-[#FAF6EE]/60 grid grid-cols-2 gap-4 text-[13px]">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-[#000000] font-semibold block">
                    Amount Received
                  </span>
                  <span className="text-2xl font-bold font-mono text-[#06452F]">
                    {formatINR(doc.receipt?.amountReceived || 0)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[11px] uppercase tracking-wider text-[#000000] font-semibold block">
                    Remaining Balance
                  </span>
                  <span className="text-xl font-bold font-mono text-[#000000]">
                    {formatINR(doc.receipt?.remainingBalance || 0)}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-[#000000] font-semibold block">
                    Payment Method
                  </span>
                  <span className="font-semibold text-[#000000]">
                    {doc.receipt?.paymentMethod || 'UPI'}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[11px] uppercase tracking-wider text-[#000000] font-semibold block">
                    Transaction / UTR ID
                  </span>
                  <span className="font-mono font-semibold text-[#000000]">
                    {doc.receipt?.transactionId || '—'}
                  </span>
                </div>
              </div>
              <div className="px-4 py-2.5 bg-[#FFF5E5] border-t border-[#D6A536]/50 text-[12.5px]">
                <span className="font-bold text-[#06452F]">Amount in Words: </span>
                <span className="text-[#000000] font-semibold">
                  {numberToIndianWords(doc.receipt?.amountReceived || 0)}
                </span>
              </div>
            </div>
            {doc.receipt?.confirmationNote && (
              <div className="mt-3 text-[13px] text-[#000000] bg-white border border-[#E5DEC9] rounded px-4 py-3">
                {renderMultiline(doc.receipt.confirmationNote)}
              </div>
            )}
          </section>
        )}

        {/* PAYMENT REMINDER DEDICATED PANEL */}
        {doc.type === 'reminder' && (
          <section className="avoid-break pdf-section mb-5 space-y-4">
            <div className="border border-[#D6A536] rounded-md overflow-hidden">
              <div className="bg-[#06452F] text-white px-4 py-2.5 flex items-center justify-between">
                <span className="text-[12.5px] font-bold uppercase tracking-wider text-[#EBCB83]">
                  Outstanding Payment Notice ({doc.reminder?.tone || 'Follow-Up'})
                </span>
                <span className="text-[12.5px] font-mono">
                  {doc.reminder?.invoiceRef ? `Invoice: ${doc.reminder.invoiceRef}` : ''}
                </span>
              </div>
              <div className="p-4 bg-[#FAF6EE] grid grid-cols-3 gap-4 text-[13px]">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-[#000000] font-semibold block">
                    Invoice Reference
                  </span>
                  <span className="font-mono font-bold text-[#06452F]">
                    {doc.reminder?.invoiceRef || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-[#000000] font-semibold block">
                    Invoice Date
                  </span>
                  <span className="font-semibold text-[#000000]">
                    {formatDisplayDate(doc.reminder?.invoiceDate)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[11px] uppercase tracking-wider text-[#000000] font-semibold block">
                    Pending Amount
                  </span>
                  <span className="text-xl font-bold font-mono text-[#06452F]">
                    {formatINR(doc.reminder?.pendingAmount || 0)}
                  </span>
                </div>
              </div>
              <div className="px-4 py-2.5 bg-[#FFF5E5] border-t border-[#D6A536]/40 text-[12.5px]">
                <span className="font-bold text-[#06452F]">Pending Amount in Words: </span>
                <span className="text-[#000000] font-semibold">
                  {numberToIndianWords(doc.reminder?.pendingAmount || 0)}
                </span>
              </div>
            </div>
            {doc.reminder?.message && (
              <SectionBlock title="Reminder Message">
                {renderMultiline(doc.reminder.message)}
              </SectionBlock>
            )}
          </section>
        )}

        {/* PROJECT HANDOVER DEDICATED CONTENT */}
        {doc.type === 'handover' && (
          <div className="space-y-3 mb-4">
            {doc.handover?.completedFeatures && (
              <SectionBlock title="Completed Features & Deliverables">
                {renderMultiline(doc.handover.completedFeatures)}
              </SectionBlock>
            )}
            {doc.handover?.sourceCodeDetails && (
              <SectionBlock title="Source Code Handover Details">
                {renderMultiline(doc.handover.sourceCodeDetails)}
              </SectionBlock>
            )}
            {doc.handover?.domainHostingInfo && (
              <SectionBlock title="Domain & Hosting Information">
                {renderMultiline(doc.handover.domainHostingInfo)}
              </SectionBlock>
            )}
            {Array.isArray(doc.handover?.credentialsChecklist) &&
              doc.handover.credentialsChecklist.length > 0 && (
                <div className="avoid-break pdf-section mb-4">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="w-1.5 h-4 bg-[#D6A536] inline-block rounded-[1px]" />
                    <h3 className="text-[12.5px] font-bold uppercase tracking-[0.12em] text-[#06452F]">
                      Credentials & Asset Handover Checklist
                    </h3>
                  </div>
                  <table className="w-full border-collapse text-[12.5px] border border-[#E5DEC9]">
                    <thead>
                      <tr className="bg-[#06452F] text-white">
                        <th className="py-2.5 px-3 text-left font-semibold w-12">S.No</th>
                        <th className="py-2.5 px-3 text-left font-semibold">Asset / Credential</th>
                        <th className="py-2.5 px-3 text-left font-semibold w-28">Status</th>
                        <th className="py-2.5 px-3 text-left font-semibold">Handover Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {doc.handover.credentialsChecklist.map((row, idx) => (
                        <tr
                          key={row.id || idx}
                          className={idx % 2 === 1 ? 'bg-[#FAF6EE]/70' : 'bg-white'}
                        >
                          <td className="py-2.5 px-3 border-t border-[#E5DEC9] font-mono text-[#000000]">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-3 border-t border-[#E5DEC9] font-semibold text-[#000000]">
                            {row.item}
                          </td>
                          <td className="py-2.5 px-3 border-t border-[#E5DEC9] text-[#06452F] font-bold">
                            {row.status}
                          </td>
                          <td className="py-2.5 px-3 border-t border-[#E5DEC9] text-[#000000]">
                            {row.notes}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            {doc.handover?.maintenanceDetails && (
              <SectionBlock title="Post-Handover Support & Maintenance">
                {renderMultiline(doc.handover.maintenanceDetails)}
              </SectionBlock>
            )}
            {doc.handover?.clientAcknowledgement && (
              <SectionBlock title="Client Acknowledgement">
                {renderMultiline(doc.handover.clientAcknowledgement)}
              </SectionBlock>
            )}
          </div>
        )}

        {/* ITEMIZED TABLE & PRICE SUMMARY */}
        {showItemsTable && (
          <section className="mb-5">
            <table className="w-full border-collapse text-[13px] border border-[#E5DEC9]">
              <thead>
                <tr className="bg-[#06452F] text-white">
                  <th className="py-3 px-3 text-left font-semibold w-12">S.No</th>
                  <th className="py-3 px-3 text-left font-semibold">Description</th>
                  <th className="py-3 px-3 text-center font-semibold w-20">Qty</th>
                  <th className="py-3 px-3 text-right font-semibold w-28">Unit Price</th>
                  <th className="py-3 px-3 text-right font-semibold w-32">Total</th>
                </tr>
              </thead>
              <tbody>
                {doc.items.map((item, index) => {
                  const qty = Number(item.quantity) || 0;
                  const unitPrice = Number(item.unitPrice) || 0;
                  const lineTotal = qty * unitPrice;
                  return (
                    <tr
                      key={item.id || index}
                      className={index % 2 === 1 ? 'bg-[#FAF6EE]/75' : 'bg-white'}
                    >
                      <td className="py-3 px-3 border-t border-[#E5DEC9] font-mono text-[#000000] align-top">
                        {index + 1}
                      </td>
                      <td className="py-3 px-3 border-t border-[#E5DEC9] text-[#000000] align-top whitespace-pre-line">
                        {item.description || 'Service Item'}
                      </td>
                      <td className="py-3 px-3 border-t border-[#E5DEC9] text-center font-mono text-[#000000] align-top">
                        {qty}
                      </td>
                      <td className="py-3 px-3 border-t border-[#E5DEC9] text-right font-mono text-[#000000] align-top">
                        {formatINR(unitPrice)}
                      </td>
                      <td className="py-3 px-3 border-t border-[#E5DEC9] text-right font-mono font-bold text-[#06452F] align-top">
                        {formatINR(lineTotal)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Totals & Amount in Words */}
            <div className="avoid-break pdf-section mt-4 grid grid-cols-12 gap-4 items-start">
              <div className="col-span-7 bg-[#FFF5E5] border border-[#D6A536]/60 rounded px-4 py-3">
                <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#06452F]">
                  Amount in Words
                </div>
                <p className="mt-1 text-[13px] font-semibold text-[#000000]">
                  {totals.amountInWords}
                </p>
              </div>

              <div className="col-span-5 border border-[#E5DEC9] rounded overflow-hidden text-[13px]">
                <div className="flex justify-between px-4 py-2 bg-white border-b border-[#FAF6EE]">
                  <span className="text-[#000000]">Subtotal</span>
                  <span className="font-mono font-semibold text-[#000000]">
                    {formatINR(totals.subtotal)}
                  </span>
                </div>
                {totals.discountAmount > 0 && (
                  <div className="flex justify-between px-4 py-2 bg-white border-b border-[#FAF6EE]">
                    <span className="text-[#000000]">
                      Discount
                      {doc.discountType === 'percent' ? ` (${doc.discountValue}%)` : ''}
                    </span>
                    <span className="font-mono font-semibold text-[#06452F]">
                      − {formatINR(totals.discountAmount)}
                    </span>
                  </div>
                )}
                {doc.taxEnabled && (
                  <div className="flex justify-between px-4 py-2 bg-white border-b border-[#FAF6EE]">
                    <span className="text-[#000000]">
                      {doc.taxLabel || 'GST'} ({doc.taxRate}%)
                    </span>
                    <span className="font-mono font-semibold text-[#000000]">
                      {formatINR(totals.taxAmount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between px-4 py-2.5 bg-[#06452F] text-white font-bold">
                  <span className="text-[#EBCB83]">Grand Total</span>
                  <span className="font-mono text-[15px]">{formatINR(totals.grandTotal)}</span>
                </div>
                {doc.type === 'invoice' &&
                  (doc.showAdvanceBreakdown ||
                    doc.status === 'Advance' ||
                    doc.status === 'Partially Paid') && (
                    <>
                      <div className="flex justify-between px-4 py-2 bg-[#FAF6EE] border-t border-[#E5DEC9]">
                        <span className="text-[#000000]">
                          {doc.advanceLabel ||
                            (doc.status === 'Advance' ? 'Advance Paid' : 'Amount Paid')}
                        </span>
                        <span className="font-mono font-semibold text-[#06452F]">
                          {formatINR(doc.amountPaid || 0)}
                        </span>
                      </div>
                      <div className="flex justify-between px-4 py-2 bg-[#FFF5E5] border-t border-[#D6A536]/50 font-bold">
                        <span className="text-[#06452F]">Pending Balance</span>
                        <span className="font-mono text-[#06452F]">
                          {formatINR(
                            Math.max(0, totals.grandTotal - (Number(doc.amountPaid) || 0))
                          )}
                        </span>
                      </div>
                    </>
                  )}
              </div>
            </div>
          </section>
        )}

        {/* TYPE-SPECIFIC POST-TABLE SECTIONS */}
        {doc.type === 'quotation' && doc.quotation?.paymentSchedule && (
          <SectionBlock title="Payment Schedule">
            {renderMultiline(doc.quotation.paymentSchedule)}
          </SectionBlock>
        )}

        {doc.type === 'proposal' && doc.proposal?.paymentMilestones && (
          <SectionBlock title="Payment Milestones">
            {renderMultiline(doc.proposal.paymentMilestones)}
          </SectionBlock>
        )}

        {doc.type === 'work_agreement' && (
          <>
            {doc.agreement?.paymentTerms && (
              <SectionBlock title="4. Payment Terms">
                {renderMultiline(doc.agreement.paymentTerms)}
              </SectionBlock>
            )}
            {doc.agreement?.revisionPolicy && (
              <SectionBlock title="5. Revision Policy">
                {renderMultiline(doc.agreement.revisionPolicy)}
              </SectionBlock>
            )}
            {doc.agreement?.cancellationPolicy && (
              <SectionBlock title="6. Cancellation Policy">
                {renderMultiline(doc.agreement.cancellationPolicy)}
              </SectionBlock>
            )}
            {doc.agreement?.ownershipTerms && (
              <SectionBlock title="7. Intellectual Property & Ownership">
                {renderMultiline(doc.agreement.ownershipTerms)}
              </SectionBlock>
            )}
          </>
        )}

        {doc.type === 'maintenance_agreement' && (
          <>
            {doc.maintenance?.excludedServices && (
              <SectionBlock title="Excluded Services">
                {renderMultiline(doc.maintenance.excludedServices)}
              </SectionBlock>
            )}
            {doc.maintenance?.paymentTerms && (
              <SectionBlock title="Payment Terms">
                {renderMultiline(doc.maintenance.paymentTerms)}
              </SectionBlock>
            )}
          </>
        )}

        {/* PAYMENT DETAILS */}
        {hasPaymentInfo && doc.type !== 'receipt' && doc.type !== 'handover' && (
          <section className="avoid-break pdf-section mb-5">
            <div className="bg-[#FAF6EE] border border-[#D6A536]/60 rounded px-4 py-3">
              <div className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#06452F] mb-2">
                Payment Details
              </div>
              <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-[12.5px] text-[#000000]">
                {doc.paymentDetails?.upiId && (
                  <p>
                    <span>UPI ID: </span>
                    <span className="font-mono font-bold text-[#06452F]">
                      {doc.paymentDetails.upiId}
                    </span>
                  </p>
                )}
                {doc.paymentDetails?.bankName && (
                  <p>
                    <span>Bank: </span>
                    <span className="font-semibold">{doc.paymentDetails.bankName}</span>
                  </p>
                )}
                {doc.paymentDetails?.accountHolder && (
                  <p>
                    <span>Account Holder: </span>
                    <span className="font-semibold">{doc.paymentDetails.accountHolder}</span>
                  </p>
                )}
                {doc.paymentDetails?.accountNumber && (
                  <p>
                    <span>Account No: </span>
                    <span className="font-mono font-semibold">
                      {doc.paymentDetails.accountNumber}
                    </span>
                  </p>
                )}
                {doc.paymentDetails?.ifscCode && (
                  <p>
                    <span>IFSC Code: </span>
                    <span className="font-mono font-semibold">{doc.paymentDetails.ifscCode}</span>
                  </p>
                )}
              </div>
            </div>
          </section>
        )}
        {/* TERMS & CONDITIONS + NOTES BEFORE SIGNATURE */}
        {(doc.termsAndConditions || doc.notes) && (
          <section className="avoid-break pdf-section mb-5 grid grid-cols-1 gap-3">
            {doc.termsAndConditions && (
              <div>
                <div className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#06452F] mb-1">
                  Terms & Conditions
                </div>
                <div className="text-[12px] leading-relaxed text-[#000000] whitespace-pre-line">
                  {doc.termsAndConditions}
                </div>
              </div>
            )}
            {doc.notes && (
              <div className="bg-[#FFF5E5]/75 border-l-2 border-[#D6A536] px-3.5 py-2.5 text-[12.5px] text-[#000000]">
                <span className="font-bold text-[#06452F]">Notes: </span>
                {doc.notes}
              </div>
            )}
          </section>
        )}
      </div>

      {/* SIGNATURE & THANK YOU FOOTER */}
      <footer className="avoid-break pdf-section pt-4 border-t border-[#D6A536]/70 mt-4">
        <div className="flex items-end justify-between gap-6">
          {needsClientSignature ? (
            <div className="w-56">
              <div className="h-14 border-b border-[#000000]/40 mb-1.5" />
              <p className="text-[12.5px] font-bold text-[#06452F]">
                Client Acceptance Signature
              </p>
              <p className="text-[11.5px] text-[#000000]">
                {doc.client?.name || 'Authorized Signatory'} • Date: ____________
              </p>
            </div>
          ) : (
            <div>
              <p className="font-serif text-[18px] font-bold text-[#06452F]">
                {doc.thankYouMessage || 'Thank You for Your Business!'}
              </p>
              <p className="text-[12px] text-[#000000] mt-0.5">
                {businessProfile?.businessName || 'RiyaX'} —{' '}
                {businessProfile?.tagline || 'Your Vision. Our Technology.'}
              </p>
            </div>
          )}

          <div className="text-center min-w-[220px]">
            <div className="h-14 flex items-end justify-center mb-1.5 overflow-visible">
              {signatureSrc ? (
                <img
                  src={signatureSrc}
                  alt="Authorized Signature"
                  style={{
                    maxHeight: `${(56 * signatureScale) / 100}px`,
                    maxWidth: `${(180 * signatureScale) / 100}px`,
                    transform: `translate(${signatureOffsetX}px, ${signatureOffsetY}px)`,
                  }}
                  className="w-auto h-auto object-contain"
                />
              ) : (
                <div className="w-44 border-b border-[#000000]/40" />
              )}
            </div>
            {businessProfile?.ownerName && (
              <p className="text-[13px] font-bold text-[#000000]">
                {businessProfile.ownerName}
              </p>
            )}
            {businessProfile?.ownerRole && (
              <p className="text-[12px] font-medium text-[#000000]">
                {businessProfile.ownerRole}
              </p>
            )}
            <p className="text-[15px] font-bold text-[#06452F] mt-1">
              Authorized Signature
            </p>
          </div>
        </div>

        {needsClientSignature && (
          <div className="mt-4 pt-2 border-t border-[#FAF6EE] text-center">
            <p className="font-serif text-[16px] font-bold text-[#06452F]">
              {doc.thankYouMessage || 'Thank You for Your Business!'}
            </p>
          </div>
        )}
      </footer>
    </div>
  );
}
