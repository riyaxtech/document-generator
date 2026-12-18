export const DOCUMENT_TYPES = [
  {
    id: 'invoice',
    title: 'Invoice',
    docHeading: 'INVOICE',
    prefix: 'INV',
    description: 'Bill clients for completed milestones, web builds, or consulting services.',
    icon: 'FileText',
    dateLabel: 'Invoice Date',
    dueDateLabel: 'Due Date',
    statuses: ['Unpaid', 'Paid', 'Advance', 'Pending', 'Partially Paid', 'Overdue', 'Draft'],
    defaultStatus: 'Unpaid',
    hasItemsTable: true,
    defaultTerms:
      '1. Payments are accepted via UPI or Bank Transfer.\n2. One month of free support and bug corrections is provided after project deployment.\n3. Additional changes or corrections after the free support period will be charged separately based on the work involved.\n4. Kindly complete the payment within the specified due date.',
  },
  {
    id: 'quotation',
    title: 'Quotation / Estimate',
    docHeading: 'QUOTATION',
    prefix: 'QUO',
    description: 'Present transparent project pricing, scope of work, and deliverables.',
    icon: 'FileSpreadsheet',
    dateLabel: 'Quotation Date',
    dueDateLabel: 'Valid Until',
    statuses: ['Draft', 'Sent', 'Accepted', 'Declined', 'Expired'],
    defaultStatus: 'Sent',
    hasItemsTable: true,
    defaultTerms:
      '1. This quotation is valid until the date specified above.\n2. Work commences upon written acceptance and receipt of the initial advance.\n3. Any additional features outside the agreed scope will be quoted separately.',
  },
  {
    id: 'receipt',
    title: 'Payment Receipt',
    docHeading: 'PAYMENT RECEIPT',
    prefix: 'REC',
    description: 'Issue official confirmation for advance, milestone, or final payments.',
    icon: 'BadgeCheck',
    dateLabel: 'Payment Date',
    dueDateLabel: 'Receipt Date',
    statuses: ['Issued', 'Cleared'],
    defaultStatus: 'Issued',
    hasItemsTable: false,
    defaultTerms:
      'This receipt acknowledges payment received against the referenced invoice/project. Thank you for your prompt settlement and continued partnership with RiyaX.',
  },
  {
    id: 'proforma',
    title: 'Proforma Invoice',
    docHeading: 'PROFORMA INVOICE',
    prefix: 'PRO',
    description: 'Provide a preliminary bill of sale prior to project kickoff or dispatch.',
    icon: 'FileCheck2',
    dateLabel: 'Issue Date',
    dueDateLabel: 'Validity Date',
    statuses: ['Draft', 'Sent', 'Approved', 'Converted'],
    defaultStatus: 'Sent',
    hasItemsTable: true,
    defaultTerms:
      '1. This is a proforma invoice issued for advance processing and is not a final tax invoice.\n2. Project initiation begins upon confirmation of the advance payment.\n3. Pricing remains valid for the period stated above.',
  },
  {
    id: 'proposal',
    title: 'Project Proposal',
    docHeading: 'PROJECT PROPOSAL',
    prefix: 'PROP',
    description: 'Pitch website, web app, SEO, or digital solutions with clear milestones.',
    icon: 'Briefcase',
    dateLabel: 'Proposal Date',
    dueDateLabel: 'Valid Until',
    statuses: ['Draft', 'Submitted', 'Approved', 'Archived'],
    defaultStatus: 'Submitted',
    hasItemsTable: true,
    defaultTerms:
      '1. Proposal pricing and timeline are subject to timely provision of content, brand assets, and feedback.\n2. Standard milestone split: 40% advance, 30% staging sign-off, 30% final launch.\n3. Post-launch support window is 14 days for bug fixes within delivered scope.',
  },
  {
    id: 'reminder',
    title: 'Payment Reminder',
    docHeading: 'PAYMENT REMINDER',
    prefix: 'REM',
    description: 'Send a courteous, structured follow-up for upcoming or overdue invoices.',
    icon: 'BellRing',
    dateLabel: 'Reminder Date',
    dueDateLabel: 'Original Due Date',
    statuses: ['Sent', 'Resolved'],
    defaultStatus: 'Sent',
    hasItemsTable: false,
    defaultTerms:
      'If payment has already been initiated, please disregard this reminder and share the transaction reference number so we can update our records promptly.',
  },
  {
    id: 'work_agreement',
    title: 'Work Agreement',
    docHeading: 'WORK AGREEMENT',
    prefix: 'AGR',
    description: 'Formalize scope, timelines, revisions, IP ownership, and payment terms.',
    icon: 'Handshake',
    dateLabel: 'Effective Date',
    dueDateLabel: 'Target Completion',
    statuses: ['Draft', 'Pending Signature', 'Active', 'Completed'],
    defaultStatus: 'Pending Signature',
    hasItemsTable: true,
    defaultTerms:
      '1. Both parties agree to communicate promptly and provide feedback within 3 business days.\n2. Intellectual property transfers to the Client upon full and final settlement of all dues.\n3. Any disputes shall be resolved amicably in good faith before pursuing formal remedies.',
  },
  {
    id: 'handover',
    title: 'Project Handover Document',
    docHeading: 'PROJECT HANDOVER',
    prefix: 'HND',
    description: 'Document completed deliverables, source code, domains, and credentials.',
    icon: 'PackageCheck',
    dateLabel: 'Delivery Date',
    dueDateLabel: 'Support End Date',
    statuses: ['Ready', 'Handed Over', 'Signed Off'],
    defaultStatus: 'Handed Over',
    hasItemsTable: false,
    defaultTerms:
      '1. Client confirms receipt of all source code, hosting access, and project assets listed above.\n2. Client is advised to rotate temporary passwords immediately after handover.\n3. Ongoing updates or new features after the support window require a separate maintenance plan.',
  },
  {
    id: 'maintenance_agreement',
    title: 'Website Maintenance Agreement',
    docHeading: 'MAINTENANCE AGREEMENT',
    prefix: 'MNT',
    description: 'Define ongoing retainer coverage, SLAs, exclusions, and billing cycles.',
    icon: 'ShieldCheck',
    dateLabel: 'Agreement Date',
    dueDateLabel: 'Renewal Date',
    statuses: ['Draft', 'Active', 'Paused', 'Expired'],
    defaultStatus: 'Active',
    hasItemsTable: true,
    defaultTerms:
      '1. Retainer fees are billed in advance for the selected billing cycle.\n2. Emergency security patches are prioritized within agreed SLA response hours.\n3. Either party may terminate with 30 days written notice prior to the next billing cycle.',
  },
];

export const DOC_TYPE_MAP = Object.fromEntries(DOCUMENT_TYPES.map((t) => [t.id, t]));

export function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDaysISO(baseIso, days) {
  const d = baseIso ? new Date(baseIso) : new Date();
  if (Number.isNaN(d.getTime())) return todayISO();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatDisplayDate(iso) {
  if (!iso) return '—';
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function createLineItem(description = '', quantity = 1, unitPrice = 0) {
  return {
    id: `item_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    description,
    quantity,
    unitPrice,
  };
}

export function createNewDocument(typeId, businessProfile, settings, docNumber, overrides = {}) {
  const meta = DOC_TYPE_MAP[typeId] || DOC_TYPE_MAP.invoice;
  const issueDate = todayISO();
  const validityDays =
    typeId === 'quotation' || typeId === 'proforma' || typeId === 'proposal'
      ? settings?.defaultValidityDays ?? 15
      : settings?.defaultDueDays ?? 14;
  const dueDate = addDaysISO(issueDate, validityDays);

  const defaultItems = meta.hasItemsTable
    ? [createLineItem('Website Development', 1, 28000)]
    : [];

  const base = {
    id: `doc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    type: typeId,
    documentNumber: docNumber,
    issueDate,
    dueDate,
    status: meta.defaultStatus,
    showDueDate: typeId !== 'invoice' && typeId !== 'receipt',
    showStatus: typeId !== 'invoice',
    showAdvanceBreakdown: false,
    advanceLabel: 'Advance Paid',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),

    // Client details
    client: {
      name: '',
      company: '',
      email: '',
      phone: '',
      address: '',
      gstin: '',
    },

    // Optional per-doc branding override (defaults to businessProfile dynamically if null)
    customLogo: null,
    customSignature: null,
    customSignatureScale: null,
    customSignatureOffsetX: null,
    customSignatureOffsetY: null,

    // General project / summary fields
    projectTitle: '',
    projectDescription: '',
    items: defaultItems,
    discountType: 'fixed',
    discountValue: 0,
    taxEnabled: Boolean(settings?.defaultTaxEnabled), // false by default
    taxLabel: settings?.defaultTaxLabel || 'GST',
    taxRate: Number(settings?.defaultTaxRate) || 18,

    // Invoice specific
    amountPaid: 0,

    // Payment Receipt specific
    receipt: {
      invoiceRef: '',
      amountReceived: 0,
      paymentMethod: 'UPI',
      transactionId: '',
      remainingBalance: 0,
      confirmationNote:
        'We hereby confirm receipt of the above payment towards the specified invoice/project.',
    },

    // Quotation / Proforma / Proposal specific
    quotation: {
      overview: '',
      scopeOfWork: '',
      deliverables: '',
      paymentSchedule: '50% Advance upon approval, 50% upon project completion.',
    },

    proposal: {
      overview: '',
      objectives: '',
      scopeOfWork: '',
      features: '',
      techStack: 'React.js, Tailwind CSS, Node.js, Cloud Hosting, Technical SEO',
      timeline: 'Week 1: Discovery & UI Design\nWeek 2-3: Core Development\nWeek 4: Testing, SEO & Launch',
      paymentMilestones: '40% Kickoff Advance | 30% Design & Staging Approval | 30% Final Deployment',
    },

    // Payment Reminder specific
    reminder: {
      invoiceRef: '',
      invoiceDate: '',
      pendingAmount: 0,
      tone: 'Polite Follow-Up',
      message:
        'We hope you are doing well. This is a gentle reminder regarding the pending invoice referenced below. We kindly request you to process the payment at your earliest convenience.',
    },

    // Work Agreement specific
    agreement: {
      freelancerName: businessProfile?.ownerName || 'RiyaX Studio',
      projectScope: '',
      deliverables: '',
      timeline: '',
      paymentTerms: '50% advance prior to commencement; 50% upon final delivery.',
      revisionPolicy: 'Up to 2 rounds of consolidated design/functional revisions are included.',
      cancellationPolicy:
        'If cancelled mid-project, work completed up to the cancellation date will be billed proportionally.',
      ownershipTerms:
        'Upon receipt of full payment, all custom code and deliverables created specifically for the Client become Client property.',
    },

    // Handover specific
    handover: {
      projectName: '',
      deliveryDate: issueDate,
      completedFeatures: '',
      sourceCodeDetails: 'Git repository / compressed archive transferred to Client.',
      domainHostingInfo: '',
      credentialsChecklist: [
        { id: 'c1', item: 'Website Admin / CMS Access', status: 'Transferred', notes: 'Admin URL & owner email configured' },
        { id: 'c2', item: 'Hosting & Server Control Panel', status: 'Transferred', notes: 'Primary ownership verified' },
        { id: 'c3', item: 'Domain Registrar DNS Access', status: 'Transferred', notes: 'DNS records active & SSL enabled' },
        { id: 'c4', item: 'Source Code & Documentation', status: 'Transferred', notes: 'Final production build & README' },
      ],
      maintenanceDetails: '14-day post-launch warranty support for bugs within delivered scope.',
      clientAcknowledgement:
        'I confirm that all deliverables, assets, and access credentials listed in this document have been received in satisfactory condition.',
    },

    // Website Maintenance Agreement specific
    maintenance: {
      websiteName: '',
      websiteUrl: '',
      maintenancePeriod: '12 Months (Annual Retainer)',
      billingCycle: 'Monthly',
      servicesIncluded:
        '• Uptime & security monitoring\n• Core & dependency updates\n• Regular off-site backups\n• Minor content/UI updates (up to 3 hrs/month)\n• Performance & broken-link checks',
      supportAvailability: 'Monday – Saturday, 10:00 AM – 7:00 PM IST (Response within 4 business hours)',
      excludedServices:
        '• Complete website redesigns or new module development\n• Third-party paid plugin/API/hosting subscription fees\n• Paid ad campaigns or off-page link building',
      paymentTerms: 'Payable in advance within 5 days of billing cycle start.',
    },

    // Footer & Payment Override
    paymentDetails: {
      upiId: businessProfile?.upiId || '',
      bankName: businessProfile?.bankName || '',
      accountHolder: businessProfile?.accountHolder || '',
      accountNumber: businessProfile?.accountNumber || '',
      ifscCode: businessProfile?.ifscCode || '',
    },
    termsAndConditions: settings?.defaultTermsByType?.[typeId] ?? meta.defaultTerms,
    notes: 'Thank you for choosing RiyaX. We look forward to building great technology together.',
    thankYouMessage: 'Thank You for Your Business!',
  };

  return {
    ...base,
    ...overrides,
    client: { ...base.client, ...(overrides.client || {}) },
    paymentDetails: { ...base.paymentDetails, ...(overrides.paymentDetails || {}) },
  };
}
