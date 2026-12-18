import { jsPDF } from 'jspdf';
import { DOC_TYPE_MAP, formatDisplayDate } from '../data/documentTypes';
import { calculateDocumentTotals, formatINR, numberToIndianWords } from './currency';

const A4_W = 210;
const A4_H = 297;
const MARGIN_X = 12;
const CONTENT_W = A4_W - MARGIN_X * 2; // 186mm
const PAGE1_TOP_Y = 9;
const CONT_TOP_Y = 17;
const PAGE_BOTTOM_Y = 278;

const COLORS = {
  green: [6, 69, 47],         // #06452F (Logo deep green)
  deepGreen: [0, 61, 43],     // #003D2B
  gold: [214, 165, 54],       // #D6A536 (Logo gold accent)
  lightGold: [235, 203, 131], // #EBCB83
  ivory: [255, 245, 229],     // #FFF5E5
  cream: [250, 246, 238],     // #FAF6EE
  border: [229, 222, 201],    // #E5DEC9
  black: [0, 0, 0],           // #000000 (Crisp pure black, no gray)
  white: [255, 255, 255],
};

let cachedFontsPromise = null;

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function fetchFontBase64(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load font ${url}`);
  const buf = await res.arrayBuffer();
  return arrayBufferToBase64(buf);
}

async function getEmbeddedFonts() {
  if (!cachedFontsPromise) {
    cachedFontsPromise = Promise.all([
      fetchFontBase64('/fonts/Inter-Regular.ttf'),
      fetchFontBase64('/fonts/Inter-Bold.ttf'),
      fetchFontBase64('/fonts/Inter-Italic.ttf'),
      fetchFontBase64('/fonts/PlayfairDisplay-Bold.ttf'),
    ]).then(([regular, bold, italic, playfairBold]) => ({
      regular,
      bold,
      italic,
      playfairBold,
    }));
  }
  return cachedFontsPromise;
}

async function loadImageAsset(src) {
  if (!src) return null;
  try {
    let dataUrl = src;
    if (!src.startsWith('data:')) {
      const res = await fetch(src);
      if (!res.ok) return null;
      const blob = await res.blob();
      dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    }

    const dims = await new Promise((resolve) => {
      const img = new Image();
      img.onload = () =>
        resolve({
          width: img.naturalWidth || 1,
          height: img.naturalHeight || 1,
        });
      img.onerror = () => resolve({ width: 1, height: 1 });
      img.src = dataUrl;
    });

    const isPng = dataUrl.startsWith('data:image/png');
    const isJpeg =
      dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg');

    if (isPng || isJpeg) {
      return {
        dataUrl,
        format: isPng ? 'PNG' : 'JPEG',
        width: dims.width,
        height: dims.height,
      };
    }

    const canvas = document.createElement('canvas');
    canvas.width = dims.width;
    canvas.height = dims.height;
    const ctx = canvas.getContext('2d');
    const imgEl = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = dataUrl;
    });
    ctx.drawImage(imgEl, 0, 0);
    return {
      dataUrl: canvas.toDataURL('image/png'),
      format: 'PNG',
      width: dims.width,
      height: dims.height,
    };
  } catch {
    return null;
  }
}

function fitDimensions(naturalW, naturalH, maxW, maxH) {
  if (!naturalW || !naturalH) return { w: maxW, h: maxH };
  const ratio = Math.min(maxW / naturalW, maxH / naturalH);
  return {
    w: naturalW * ratio,
    h: naturalH * ratio,
  };
}

/**
 * Generates a crisp, 100% vector-text A4 Portrait PDF using Inter + Playfair Display,
 * pure black body text + logo colors (#06452F & #D6A536), transparent PNG logo,
 * and Terms & Conditions + Notes placed last after the signature.
 */
export async function generateDocumentPDF(_unusedEl, doc, businessProfile) {
  if (!doc) throw new Error('No document provided.');

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const fonts = await getEmbeddedFonts();
  pdf.addFileToVFS('Inter-Regular.ttf', fonts.regular);
  pdf.addFont('Inter-Regular.ttf', 'Inter', 'normal');
  pdf.addFileToVFS('Inter-Bold.ttf', fonts.bold);
  pdf.addFont('Inter-Bold.ttf', 'Inter', 'bold');
  pdf.addFileToVFS('Inter-Italic.ttf', fonts.italic);
  pdf.addFont('Inter-Italic.ttf', 'Inter', 'italic');
  pdf.addFileToVFS('PlayfairDisplay-Bold.ttf', fonts.playfairBold);
  pdf.addFont('PlayfairDisplay-Bold.ttf', 'Playfair', 'bold');

  const logoSrc = doc.customLogo || businessProfile?.logoDataUrl || '/riyax-logo-transparent.png';
  const sigSrc =
    doc.customSignature || businessProfile?.signatureDataUrl || '/riyax-signature.png';
  const [logoAsset, sigAsset] = await Promise.all([
    loadImageAsset(logoSrc),
    loadImageAsset(sigSrc),
  ]);

  const meta = DOC_TYPE_MAP[doc.type] || DOC_TYPE_MAP.invoice;
  const totals = calculateDocumentTotals(doc);
  const brandName = businessProfile?.businessName || 'RiyaX';
  const tagline = businessProfile?.tagline || 'Your Vision. Our Technology.';

  let y = PAGE1_TOP_Y;

  const ensureSpace = (neededMm) => {
    if (y + neededMm > PAGE_BOTTOM_Y) {
      pdf.addPage();
      y = CONT_TOP_Y;
      return true;
    }
    return false;
  };

  const setColor = (rgb) => pdf.setTextColor(rgb[0], rgb[1], rgb[2]);
  const setFill = (rgb) => pdf.setFillColor(rgb[0], rgb[1], rgb[2]);
  const setStroke = (rgb) => pdf.setDrawColor(rgb[0], rgb[1], rgb[2]);

  // -------------------------------------------------------------------------
  // TOP ACCENT STRIP
  // -------------------------------------------------------------------------
  setFill(COLORS.green);
  pdf.rect(MARGIN_X, y, CONTENT_W * 0.66, 1.6, 'F');
  setFill(COLORS.gold);
  pdf.rect(MARGIN_X + CONTENT_W * 0.66, y, CONTENT_W * 0.34, 1.6, 'F');
  y += 6;

  // -------------------------------------------------------------------------
  // DOCUMENT HEADER (Logo + Contact Left | Title + Metadata Right)
  // -------------------------------------------------------------------------
  const headerStartY = y;
  let leftY = headerStartY;

  if (logoAsset) {
    const fitted = fitDimensions(logoAsset.width, logoAsset.height, 60, 21);
    pdf.addImage(
      logoAsset.dataUrl,
      logoAsset.format,
      MARGIN_X,
      leftY,
      fitted.w,
      fitted.h,
      undefined,
      'FAST'
    );
    leftY += fitted.h + 2.8;
  }

  if (businessProfile?.ownerName) {
    pdf.setFont('Inter', 'bold');
    pdf.setFontSize(10.5);
    setColor(COLORS.green);
    pdf.text(businessProfile.ownerName, MARGIN_X, leftY + 3.2);
    leftY += 5;
  }

  pdf.setFont('Inter', 'normal');
  pdf.setFontSize(9.2);
  setColor(COLORS.black);

  const customLogoUsed = Boolean(doc.customLogo || businessProfile?.logoDataUrl);
  if (customLogoUsed && tagline) {
    pdf.setFont('Inter', 'italic');
    pdf.text(tagline, MARGIN_X, leftY + 2.8);
    leftY += 4.4;
    pdf.setFont('Inter', 'normal');
  }

  const contactParts = [];
  if (businessProfile?.phone) contactParts.push(`Phone: ${businessProfile.phone}`);
  if (businessProfile?.email) contactParts.push(`Email: ${businessProfile.email}`);
  if (contactParts.length) {
    pdf.text(contactParts.join('  |  '), MARGIN_X, leftY + 2.8);
    leftY += 4.4;
  }
  if (businessProfile?.address) {
    const addrLines = pdf.splitTextToSize(businessProfile.address, 102);
    pdf.text(addrLines, MARGIN_X, leftY + 2.8);
    leftY += addrLines.length * 4.2;
  }
  const webParts = [];
  if (businessProfile?.websiteUrl) webParts.push(businessProfile.websiteUrl);
  if (businessProfile?.portfolioUrl) webParts.push(businessProfile.portfolioUrl);
  if (webParts.length) {
    const webLines = pdf.splitTextToSize(webParts.join('  |  '), 102);
    pdf.text(webLines, MARGIN_X, leftY + 2.8);
    leftY += webLines.length * 4.2;
  }
  if (businessProfile?.gstin) {
    pdf.text(`GSTIN: ${businessProfile.gstin}`, MARGIN_X, leftY + 2.8);
    leftY += 4.4;
  }

  // Right side of Header
  let rightY = headerStartY + 6;
  pdf.setFont('Playfair', 'bold');
  pdf.setFontSize(25);
  setColor(COLORS.green);
  pdf.text(meta.docHeading, MARGIN_X + CONTENT_W, rightY, { align: 'right' });
  rightY += 7.5;

  const drawMetaRow = (label, val, isDocNo = false) => {
    pdf.setFont('Inter', 'bold');
    pdf.setFontSize(9.8);
    setColor(isDocNo ? COLORS.green : COLORS.black);
    const valW = pdf.getTextWidth(val);
    pdf.text(val, MARGIN_X + CONTENT_W, rightY, { align: 'right' });

    pdf.setFont('Inter', 'normal');
    setColor(COLORS.black);
    pdf.text(label, MARGIN_X + CONTENT_W - valW - 2.5, rightY, { align: 'right' });
    rightY += 5;
  };

  drawMetaRow('Document No:', doc.documentNumber || '—', true);
  drawMetaRow(`${meta.dateLabel}:`, formatDisplayDate(doc.issueDate));
  if (doc.type !== 'receipt' && (doc.type !== 'invoice' || doc.showDueDate)) {
    drawMetaRow(`${meta.dueDateLabel}:`, formatDisplayDate(doc.dueDate));
  }

  if (doc.status && (doc.type !== 'invoice' || doc.showStatus)) {
    const statusText = String(doc.status).toUpperCase();
    pdf.setFont('Inter', 'bold');
    pdf.setFontSize(8.2);
    const badgeW = pdf.getTextWidth(statusText) + 7;
    const badgeX = MARGIN_X + CONTENT_W - badgeW;
    setFill(COLORS.ivory);
    setStroke(COLORS.gold);
    pdf.setLineWidth(0.35);
    pdf.roundedRect(badgeX, rightY - 1.5, badgeW, 5.8, 0.8, 0.8, 'FD');
    setColor(COLORS.green);
    pdf.text(statusText, badgeX + badgeW / 2, rightY + 2.4, { align: 'center' });
    rightY += 7;
  }

  y = Math.max(leftY, rightY) + 2.5;

  // Gold Header Separator
  setStroke(COLORS.gold);
  pdf.setLineWidth(0.65);
  pdf.line(MARGIN_X, y, MARGIN_X + CONTENT_W, y);
  y += 5.5;

  // -------------------------------------------------------------------------
  // TWO-COLUMN CLIENT DETAILS & SERVICE DETAILS CARDS
  // -------------------------------------------------------------------------
  const colGap = 5;
  const colW = (CONTENT_W - colGap) / 2;

  const clientBlockTitle =
    doc.type === 'invoice' || doc.type === 'proforma'
      ? 'BILLED TO'
      : doc.type === 'receipt'
      ? 'RECEIVED FROM'
      : doc.type === 'work_agreement' || doc.type === 'maintenance_agreement'
      ? 'CLIENT DETAILS'
      : 'PREPARED FOR';

  const rightBoxTitle =
    doc.type === 'work_agreement'
      ? 'SERVICE PROVIDER'
      : doc.type === 'handover'
      ? 'PROJECT SUMMARY'
      : doc.type === 'maintenance_agreement'
      ? 'WEBSITE COVERED'
      : 'SERVICE DETAILS';

  const buildLines = (arr, maxW) => {
    const out = [];
    for (const entry of arr) {
      if (!entry || !entry.text) continue;
      pdf.setFont('Inter', entry.style || 'normal');
      pdf.setFontSize(entry.size || 9.8);
      const wrapped = pdf.splitTextToSize(String(entry.text), maxW);
      for (const line of wrapped) {
        out.push({ ...entry, text: line });
      }
    }
    return out;
  };

  const clientRaw = [
    { text: doc.client?.name || 'Client Name', style: 'bold', size: 10.5, color: COLORS.green },
    doc.client?.company ? { text: doc.client.company, style: 'bold', size: 9.8, color: COLORS.black } : null,
    doc.client?.address ? { text: doc.client.address, style: 'normal', size: 9.5, color: COLORS.black } : null,
    doc.client?.phone || doc.client?.email
      ? {
          text: [
            doc.client?.phone ? `Ph: ${doc.client.phone}` : '',
            doc.client?.email || '',
          ]
            .filter(Boolean)
            .join(' • '),
          style: 'normal',
          size: 9.5,
          color: COLORS.black,
        }
      : null,
    doc.client?.gstin
      ? { text: `GSTIN: ${doc.client.gstin}`, style: 'normal', size: 9.5, color: COLORS.black }
      : null,
  ];

  let rightRaw = [];
  if (doc.type === 'work_agreement') {
    rightRaw = [
      {
        text: doc.agreement?.freelancerName || businessProfile?.ownerName || brandName,
        style: 'bold',
        size: 10.5,
        color: COLORS.green,
      },
      { text: `Representing ${brandName}`, style: 'normal', size: 9.5, color: COLORS.black },
      doc.projectTitle ? { text: `Project: ${doc.projectTitle}`, style: 'bold', size: 9.8, color: COLORS.black } : null,
    ];
  } else if (doc.type === 'maintenance_agreement') {
    rightRaw = [
      {
        text: doc.maintenance?.websiteName || doc.projectTitle || 'Client Website',
        style: 'bold',
        size: 10.5,
        color: COLORS.green,
      },
      doc.maintenance?.websiteUrl ? { text: doc.maintenance.websiteUrl, style: 'normal', size: 9.5, color: COLORS.black } : null,
      { text: `Period: ${doc.maintenance?.maintenancePeriod || '—'}`, style: 'normal', size: 9.5, color: COLORS.black },
      { text: `Billing: ${doc.maintenance?.billingCycle || 'Monthly'}`, style: 'normal', size: 9.5, color: COLORS.black },
    ];
  } else if (doc.type === 'handover') {
    rightRaw = [
      {
        text: doc.handover?.projectName || doc.projectTitle || 'Delivered Solution',
        style: 'bold',
        size: 10.5,
        color: COLORS.green,
      },
      {
        text: `Handover Date: ${formatDisplayDate(doc.handover?.deliveryDate || doc.issueDate)}`,
        style: 'normal',
        size: 9.5,
        color: COLORS.black,
      },
      doc.projectDescription ? { text: doc.projectDescription, style: 'normal', size: 9.5, color: COLORS.black } : null,
    ];
  } else if (doc.projectTitle || doc.projectDescription) {
    rightRaw = [
      doc.projectTitle ? { text: doc.projectTitle, style: 'bold', size: 10.5, color: COLORS.green } : null,
      doc.projectDescription ? { text: doc.projectDescription, style: 'normal', size: 9.5, color: COLORS.black } : null,
    ];
  } else {
    rightRaw = [
      {
        text: `${meta.title} — ${doc.documentNumber}`,
        style: 'bold',
        size: 10,
        color: COLORS.green,
      },
    ];
  }

  const clientLines = buildLines(clientRaw, colW - 8);
  const rightLines = buildLines(rightRaw, colW - 8);
  const boxH = Math.max(27, Math.max(clientLines.length, rightLines.length) * 4.7 + 13);

  ensureSpace(boxH + 5);

  const drawInfoCard = (x, title, lines) => {
    setFill(COLORS.cream);
    setStroke(COLORS.border);
    pdf.setLineWidth(0.32);
    pdf.roundedRect(x, y, colW, boxH, 1.2, 1.2, 'FD');

    pdf.setFont('Inter', 'bold');
    pdf.setFontSize(8.8);
    setColor(COLORS.green);
    pdf.text(title, x + 4, y + 5.5);

    setStroke(COLORS.gold);
    pdf.setLineWidth(0.3);
    pdf.line(x + 4, y + 7.1, x + colW - 4, y + 7.1);

    let ly = y + 11.8;
    for (const ln of lines) {
      pdf.setFont('Inter', ln.style || 'normal');
      pdf.setFontSize(ln.size || 9.5);
      setColor(ln.color || COLORS.black);
      pdf.text(ln.text, x + 4, ly);
      ly += 4.7;
    }
  };

  drawInfoCard(MARGIN_X, clientBlockTitle, clientLines);
  drawInfoCard(MARGIN_X + colW + colGap, rightBoxTitle, rightLines);
  y += boxH + 5.5;

  // -------------------------------------------------------------------------
  // HELPER: SECTION BLOCK (with page break safety)
  // -------------------------------------------------------------------------
  const drawSectionBlock = (title, rawText) => {
    if (!rawText || !String(rawText).trim()) return;
    pdf.setFont('Inter', 'normal');
    pdf.setFontSize(9.8);
    const lines = pdf.splitTextToSize(String(rawText).trim(), CONTENT_W - 8);
    const lineH = 4.7;
    const needed = 7 + lines.length * lineH + 6;

    if (needed < PAGE_BOTTOM_Y - CONT_TOP_Y) {
      ensureSpace(needed);
    } else {
      ensureSpace(20);
    }

    setFill(COLORS.gold);
    pdf.rect(MARGIN_X, y, 1.4, 4, 'F');
    pdf.setFont('Inter', 'bold');
    pdf.setFontSize(9.2);
    setColor(COLORS.green);
    pdf.text(title.toUpperCase(), MARGIN_X + 3.2, y + 3.4);
    y += 5.8;

    let idx = 0;
    while (idx < lines.length) {
      const avail = PAGE_BOTTOM_Y - y - 4;
      const maxLinesHere = Math.max(1, Math.floor(avail / lineH));
      const slice = lines.slice(idx, idx + maxLinesHere);
      const sliceBoxH = slice.length * lineH + 5.5;

      setFill(COLORS.cream);
      setStroke(COLORS.border);
      pdf.setLineWidth(0.3);
      pdf.roundedRect(MARGIN_X, y, CONTENT_W, sliceBoxH, 1, 1, 'FD');

      pdf.setFont('Inter', 'normal');
      pdf.setFontSize(9.8);
      setColor(COLORS.black);
      let ly = y + 4.8;
      for (const line of slice) {
        pdf.text(line, MARGIN_X + 4, ly);
        ly += lineH;
      }

      y += sliceBoxH + 4;
      idx += slice.length;
      if (idx < lines.length) {
        pdf.addPage();
        y = CONT_TOP_Y;
      }
    }
  };

  // -------------------------------------------------------------------------
  // PRE-TABLE TYPE-SPECIFIC SECTIONS
  // -------------------------------------------------------------------------
  if (doc.type === 'quotation') {
    drawSectionBlock('Project Overview', doc.quotation?.overview);
    drawSectionBlock('Scope of Work', doc.quotation?.scopeOfWork);
    drawSectionBlock('Key Deliverables', doc.quotation?.deliverables);
  }

  if (doc.type === 'proposal') {
    drawSectionBlock('Project Overview', doc.proposal?.overview);
    drawSectionBlock('Objectives', doc.proposal?.objectives);
    drawSectionBlock('Scope of Work', doc.proposal?.scopeOfWork);
    drawSectionBlock('Proposed Features', doc.proposal?.features);
    drawSectionBlock('Technology Stack', doc.proposal?.techStack);
    drawSectionBlock('Estimated Timeline', doc.proposal?.timeline);
  }

  if (doc.type === 'work_agreement') {
    drawSectionBlock('1. Project Scope', doc.agreement?.projectScope);
    drawSectionBlock('2. Deliverables', doc.agreement?.deliverables);
    drawSectionBlock('3. Project Timeline', doc.agreement?.timeline);
  }

  if (doc.type === 'maintenance_agreement') {
    drawSectionBlock('Services Included', doc.maintenance?.servicesIncluded);
    drawSectionBlock('Support Availability & SLA', doc.maintenance?.supportAvailability);
  }

  // -------------------------------------------------------------------------
  // PAYMENT RECEIPT PANEL
  // -------------------------------------------------------------------------
  if (doc.type === 'receipt') {
    ensureSpace(52);
    const panelH = 42;
    setStroke(COLORS.green);
    pdf.setLineWidth(0.55);
    setFill(COLORS.cream);
    pdf.roundedRect(MARGIN_X, y, CONTENT_W, panelH, 1.2, 1.2, 'FD');

    setFill(COLORS.green);
    pdf.rect(MARGIN_X, y, CONTENT_W, 8.8, 'F');
    pdf.setFont('Inter', 'bold');
    pdf.setFontSize(9.5);
    setColor(COLORS.lightGold);
    pdf.text('PAYMENT ACKNOWLEDGEMENT SUMMARY', MARGIN_X + 4, y + 5.8);
    setColor(COLORS.white);
    pdf.text(
      doc.receipt?.invoiceRef ? `Ref: ${doc.receipt.invoiceRef}` : 'Direct Payment',
      MARGIN_X + CONTENT_W - 4,
      y + 5.8,
      { align: 'right' }
    );

    const by = y + 14;
    pdf.setFont('Inter', 'bold');
    pdf.setFontSize(8.2);
    setColor(COLORS.black);
    pdf.text('AMOUNT RECEIVED', MARGIN_X + 4, by);
    pdf.text('REMAINING BALANCE', MARGIN_X + CONTENT_W - 4, by, { align: 'right' });

    pdf.setFont('Inter', 'bold');
    pdf.setFontSize(17);
    setColor(COLORS.green);
    pdf.text(formatINR(doc.receipt?.amountReceived || 0), MARGIN_X + 4, by + 6.8);

    pdf.setFontSize(13.5);
    setColor(COLORS.black);
    pdf.text(formatINR(doc.receipt?.remainingBalance || 0), MARGIN_X + CONTENT_W - 4, by + 6.8, {
      align: 'right',
    });

    const row2Y = by + 13;
    pdf.setFont('Inter', 'bold');
    pdf.setFontSize(8.2);
    setColor(COLORS.black);
    pdf.text('PAYMENT METHOD', MARGIN_X + 4, row2Y);
    pdf.text('TRANSACTION / UTR ID', MARGIN_X + CONTENT_W - 4, row2Y, { align: 'right' });

    pdf.setFont('Inter', 'bold');
    pdf.setFontSize(10);
    setColor(COLORS.black);
    pdf.text(doc.receipt?.paymentMethod || 'UPI', MARGIN_X + 4, row2Y + 4.8);
    pdf.text(doc.receipt?.transactionId || '—', MARGIN_X + CONTENT_W - 4, row2Y + 4.8, {
      align: 'right',
    });

    const wordsY = y + panelH - 8.5;
    setFill(COLORS.ivory);
    pdf.rect(MARGIN_X + 0.3, wordsY, CONTENT_W - 0.6, 8.2, 'F');
    setStroke(COLORS.gold);
    pdf.setLineWidth(0.3);
    pdf.line(MARGIN_X, wordsY, MARGIN_X + CONTENT_W, wordsY);

    pdf.setFont('Inter', 'bold');
    pdf.setFontSize(9.2);
    setColor(COLORS.green);
    const prefixW = pdf.getTextWidth('Amount in Words: ');
    pdf.text('Amount in Words: ', MARGIN_X + 4, wordsY + 5.5);
    setColor(COLORS.black);
    pdf.text(
      numberToIndianWords(doc.receipt?.amountReceived || 0),
      MARGIN_X + 4 + prefixW,
      wordsY + 5.5
    );

    y += panelH + 5;
    if (doc.receipt?.confirmationNote) {
      drawSectionBlock('Payment Confirmation', doc.receipt.confirmationNote);
    }
  }

  // -------------------------------------------------------------------------
  // PAYMENT REMINDER PANEL
  // -------------------------------------------------------------------------
  if (doc.type === 'reminder') {
    ensureSpace(38);
    const panelH = 33;
    setStroke(COLORS.gold);
    pdf.setLineWidth(0.45);
    setFill(COLORS.cream);
    pdf.roundedRect(MARGIN_X, y, CONTENT_W, panelH, 1.2, 1.2, 'FD');

    setFill(COLORS.green);
    pdf.rect(MARGIN_X, y, CONTENT_W, 8.8, 'F');
    pdf.setFont('Inter', 'bold');
    pdf.setFontSize(9.5);
    setColor(COLORS.lightGold);
    pdf.text(
      `OUTSTANDING PAYMENT NOTICE (${String(doc.reminder?.tone || 'Follow-Up').toUpperCase()})`,
      MARGIN_X + 4,
      y + 5.8
    );
    setColor(COLORS.white);
    if (doc.reminder?.invoiceRef) {
      pdf.text(`Invoice: ${doc.reminder.invoiceRef}`, MARGIN_X + CONTENT_W - 4, y + 5.8, {
        align: 'right',
      });
    }

    const ry = y + 14;
    pdf.setFont('Inter', 'bold');
    pdf.setFontSize(8.2);
    setColor(COLORS.black);
    pdf.text('INVOICE REFERENCE', MARGIN_X + 4, ry);
    pdf.text('INVOICE DATE', MARGIN_X + 68, ry);
    pdf.text('PENDING AMOUNT', MARGIN_X + CONTENT_W - 4, ry, { align: 'right' });

    pdf.setFont('Inter', 'bold');
    pdf.setFontSize(10.5);
    setColor(COLORS.green);
    pdf.text(doc.reminder?.invoiceRef || '—', MARGIN_X + 4, ry + 5.2);
    setColor(COLORS.black);
    pdf.text(formatDisplayDate(doc.reminder?.invoiceDate), MARGIN_X + 68, ry + 5.2);
    pdf.setFontSize(13.5);
    setColor(COLORS.green);
    pdf.text(formatINR(doc.reminder?.pendingAmount || 0), MARGIN_X + CONTENT_W - 4, ry + 5.5, {
      align: 'right',
    });

    const wordsY = y + panelH - 8.5;
    setFill(COLORS.ivory);
    pdf.rect(MARGIN_X + 0.3, wordsY, CONTENT_W - 0.6, 8.2, 'F');
    setStroke(COLORS.gold);
    pdf.setLineWidth(0.3);
    pdf.line(MARGIN_X, wordsY, MARGIN_X + CONTENT_W, wordsY);

    pdf.setFont('Inter', 'bold');
    pdf.setFontSize(9.2);
    setColor(COLORS.green);
    const pW = pdf.getTextWidth('Pending Amount in Words: ');
    pdf.text('Pending Amount in Words: ', MARGIN_X + 4, wordsY + 5.5);
    setColor(COLORS.black);
    pdf.text(numberToIndianWords(doc.reminder?.pendingAmount || 0), MARGIN_X + 4 + pW, wordsY + 5.5);

    y += panelH + 5;
    drawSectionBlock('Reminder Message', doc.reminder?.message);
  }

  // -------------------------------------------------------------------------
  // PROJECT HANDOVER SECTIONS & CHECKLIST TABLE
  // -------------------------------------------------------------------------
  if (doc.type === 'handover') {
    drawSectionBlock('Completed Features & Deliverables', doc.handover?.completedFeatures);
    drawSectionBlock('Source Code Handover Details', doc.handover?.sourceCodeDetails);
    drawSectionBlock('Domain & Hosting Information', doc.handover?.domainHostingInfo);

    const checklist = doc.handover?.credentialsChecklist || [];
    if (checklist.length > 0) {
      ensureSpace(20);
      setFill(COLORS.gold);
      pdf.rect(MARGIN_X, y, 1.4, 4, 'F');
      pdf.setFont('Inter', 'bold');
      pdf.setFontSize(9.2);
      setColor(COLORS.green);
      pdf.text('CREDENTIALS & ASSET HANDOVER CHECKLIST', MARGIN_X + 3.2, y + 3.4);
      y += 5.8;

      const cols = [14, 54, 28, CONTENT_W - 96];
      const drawChecklistHeader = () => {
        setFill(COLORS.green);
        pdf.rect(MARGIN_X, y, CONTENT_W, 8.5, 'F');
        pdf.setFont('Inter', 'bold');
        pdf.setFontSize(9.2);
        setColor(COLORS.white);
        pdf.text('S.No', MARGIN_X + 3, y + 5.6);
        pdf.text('Asset / Credential', MARGIN_X + cols[0] + 2, y + 5.6);
        pdf.text('Status', MARGIN_X + cols[0] + cols[1] + 2, y + 5.6);
        pdf.text('Handover Notes', MARGIN_X + cols[0] + cols[1] + cols[2] + 2, y + 5.6);
        y += 8.5;
      };

      drawChecklistHeader();

      checklist.forEach((row, idx) => {
        pdf.setFont('Inter', 'normal');
        pdf.setFontSize(9.2);
        const itemLines = pdf.splitTextToSize(row.item || '—', cols[1] - 4);
        const noteLines = pdf.splitTextToSize(row.notes || '—', cols[3] - 4);
        const maxLines = Math.max(1, itemLines.length, noteLines.length);
        const rowH = maxLines * 4.6 + 4.5;

        if (y + rowH > PAGE_BOTTOM_Y) {
          pdf.addPage();
          y = CONT_TOP_Y;
          drawChecklistHeader();
        }

        setFill(idx % 2 === 1 ? COLORS.cream : COLORS.white);
        setStroke(COLORS.border);
        pdf.setLineWidth(0.25);
        pdf.rect(MARGIN_X, y, CONTENT_W, rowH, 'FD');

        setColor(COLORS.black);
        pdf.text(String(idx + 1), MARGIN_X + 3, y + 5.2);

        pdf.setFont('Inter', 'bold');
        pdf.text(itemLines, MARGIN_X + cols[0] + 2, y + 5.2);

        setColor(COLORS.green);
        pdf.text(row.status || '—', MARGIN_X + cols[0] + cols[1] + 2, y + 5.2);

        pdf.setFont('Inter', 'normal');
        setColor(COLORS.black);
        pdf.text(noteLines, MARGIN_X + cols[0] + cols[1] + cols[2] + 2, y + 5.2);

        y += rowH;
      });
      y += 5;
    }

    drawSectionBlock('Post-Handover Support & Maintenance', doc.handover?.maintenanceDetails);
    drawSectionBlock('Client Acknowledgement', doc.handover?.clientAcknowledgement);
  }

  // -------------------------------------------------------------------------
  // ITEMIZED PRICING TABLE & TOTALS
  // -------------------------------------------------------------------------
  const showItemsTable =
    meta.hasItemsTable && Array.isArray(doc.items) && doc.items.length > 0;

  if (showItemsTable) {
    const wSno = 14;
    const wDesc = 94;
    const wQty = 18;
    const wUnit = 29;

    const drawTableHeader = () => {
      setFill(COLORS.green);
      pdf.rect(MARGIN_X, y, CONTENT_W, 9, 'F');
      pdf.setFont('Inter', 'bold');
      pdf.setFontSize(9.5);
      setColor(COLORS.white);
      pdf.text('S.No', MARGIN_X + 3, y + 6);
      pdf.text('Description', MARGIN_X + wSno + 2, y + 6);
      pdf.text('Qty', MARGIN_X + wSno + wDesc + wQty / 2, y + 6, { align: 'center' });
      pdf.text('Unit Price', MARGIN_X + wSno + wDesc + wQty + wUnit - 3, y + 6, {
        align: 'right',
      });
      pdf.text('Total', MARGIN_X + CONTENT_W - 3, y + 6, { align: 'right' });
      y += 9;
    };

    ensureSpace(18);
    drawTableHeader();

    doc.items.forEach((item, idx) => {
      const qty = Number(item.quantity) || 0;
      const unitPrice = Number(item.unitPrice) || 0;
      const lineTotal = qty * unitPrice;

      pdf.setFont('Inter', 'normal');
      pdf.setFontSize(9.8);
      const descLines = pdf.splitTextToSize(item.description || 'Service Item', wDesc - 5);
      const rowH = Math.max(9.2, descLines.length * 4.8 + 4.5);

      if (y + rowH > PAGE_BOTTOM_Y) {
        pdf.addPage();
        y = CONT_TOP_Y;
        drawTableHeader();
      }

      setFill(idx % 2 === 1 ? COLORS.cream : COLORS.white);
      setStroke(COLORS.border);
      pdf.setLineWidth(0.25);
      pdf.rect(MARGIN_X, y, CONTENT_W, rowH, 'FD');

      setColor(COLORS.black);
      pdf.text(String(idx + 1), MARGIN_X + 3, y + 5.6);
      pdf.text(descLines, MARGIN_X + wSno + 2, y + 5.6);
      pdf.text(String(qty), MARGIN_X + wSno + wDesc + wQty / 2, y + 5.6, { align: 'center' });
      pdf.text(formatINR(unitPrice), MARGIN_X + wSno + wDesc + wQty + wUnit - 3, y + 5.6, {
        align: 'right',
      });

      pdf.setFont('Inter', 'bold');
      setColor(COLORS.green);
      pdf.text(formatINR(lineTotal), MARGIN_X + CONTENT_W - 3, y + 5.6, { align: 'right' });

      y += rowH;
    });

    y += 5;

    // Totals & Amount in Words Row
    const summaryRows = [{ label: 'Subtotal', val: formatINR(totals.subtotal) }];
    if (totals.discountAmount > 0) {
      summaryRows.push({
        label: `Discount${doc.discountType === 'percent' ? ` (${doc.discountValue}%)` : ''}`,
        val: `- ${formatINR(totals.discountAmount)}`,
        color: COLORS.green,
      });
    }
    if (doc.taxEnabled) {
      summaryRows.push({
        label: `${doc.taxLabel || 'GST'} (${doc.taxRate}%)`,
        val: formatINR(totals.taxAmount),
      });
    }

    const showAdvanceRows =
      doc.type === 'invoice' &&
      (doc.showAdvanceBreakdown ||
        doc.status === 'Advance' ||
        doc.status === 'Partially Paid');
    const totalsBoxH = summaryRows.length * 7.5 + 9.5 + (showAdvanceRows ? 15 : 0);

    pdf.setFont('Inter', 'bold');
    pdf.setFontSize(9.5);
    const wordsW = 102;
    const wordsLines = pdf.splitTextToSize(totals.amountInWords, wordsW - 8);
    const wordsBoxH = Math.max(17, wordsLines.length * 4.8 + 11);

    ensureSpace(Math.max(totalsBoxH, wordsBoxH) + 5);

    // Left: Amount in Words
    setFill(COLORS.ivory);
    setStroke(COLORS.gold);
    pdf.setLineWidth(0.38);
    pdf.roundedRect(MARGIN_X, y, wordsW, wordsBoxH, 1, 1, 'FD');

    pdf.setFont('Inter', 'bold');
    pdf.setFontSize(8.2);
    setColor(COLORS.green);
    pdf.text('AMOUNT IN WORDS', MARGIN_X + 4, y + 5.2);

    pdf.setFont('Inter', 'bold');
    pdf.setFontSize(9.6);
    setColor(COLORS.black);
    pdf.text(wordsLines, MARGIN_X + 4, y + 10.5);

    // Right: Summary Box
    const sumX = MARGIN_X + wordsW + 5;
    const sumW = CONTENT_W - wordsW - 5; // 79mm
    let sy = y;

    setStroke(COLORS.border);
    pdf.setLineWidth(0.3);
    summaryRows.forEach((r) => {
      setFill(COLORS.white);
      pdf.rect(sumX, sy, sumW, 7.5, 'FD');
      pdf.setFont('Inter', 'normal');
      pdf.setFontSize(9.5);
      setColor(COLORS.black);
      pdf.text(r.label, sumX + 3.5, sy + 5.1);
      pdf.setFont('Inter', 'bold');
      setColor(r.color || COLORS.black);
      pdf.text(r.val, sumX + sumW - 3.5, sy + 5.1, { align: 'right' });
      sy += 7.5;
    });

    // Grand Total Bar
    setFill(COLORS.green);
    pdf.rect(sumX, sy, sumW, 9.5, 'F');
    pdf.setFont('Inter', 'bold');
    pdf.setFontSize(10.2);
    setColor(COLORS.lightGold);
    pdf.text('Grand Total', sumX + 3.5, sy + 6.2);
    setColor(COLORS.white);
    pdf.setFontSize(11.5);
    pdf.text(formatINR(totals.grandTotal), sumX + sumW - 3.5, sy + 6.3, { align: 'right' });
    sy += 9.5;

    if (showAdvanceRows) {
      const paidAmt = Number(doc.amountPaid) || 0;
      const pendingAmt = Math.max(0, totals.grandTotal - paidAmt);
      const paidLabel =
        doc.advanceLabel ||
        (doc.status === 'Advance' ? 'Advance Paid' : 'Amount Paid');

      setFill(COLORS.cream);
      setStroke(COLORS.border);
      pdf.setLineWidth(0.3);
      pdf.rect(sumX, sy, sumW, 7.5, 'FD');
      pdf.setFont('Inter', 'normal');
      pdf.setFontSize(9.2);
      setColor(COLORS.black);
      pdf.text(paidLabel, sumX + 3.5, sy + 5.1);
      pdf.setFont('Inter', 'bold');
      setColor(COLORS.green);
      pdf.text(formatINR(paidAmt), sumX + sumW - 3.5, sy + 5.1, { align: 'right' });
      sy += 7.5;

      setFill(COLORS.ivory);
      setStroke(COLORS.gold);
      pdf.rect(sumX, sy, sumW, 7.5, 'FD');
      pdf.setFont('Inter', 'bold');
      pdf.setFontSize(9.5);
      setColor(COLORS.green);
      pdf.text('Pending Balance', sumX + 3.5, sy + 5.1);
      pdf.text(formatINR(pendingAmt), sumX + sumW - 3.5, sy + 5.1, { align: 'right' });
      sy += 7.5;
    }

    y = Math.max(y + wordsBoxH, sy) + 5.5;
  }

  // -------------------------------------------------------------------------
  // POST-TABLE TYPE-SPECIFIC SECTIONS
  // -------------------------------------------------------------------------
  if (doc.type === 'quotation') {
    drawSectionBlock('Payment Schedule', doc.quotation?.paymentSchedule);
  }
  if (doc.type === 'proposal') {
    drawSectionBlock('Payment Milestones', doc.proposal?.paymentMilestones);
  }
  if (doc.type === 'work_agreement') {
    drawSectionBlock('4. Payment Terms', doc.agreement?.paymentTerms);
    drawSectionBlock('5. Revision Policy', doc.agreement?.revisionPolicy);
    drawSectionBlock('6. Cancellation Policy', doc.agreement?.cancellationPolicy);
    drawSectionBlock('7. Intellectual Property & Ownership', doc.agreement?.ownershipTerms);
  }
  if (doc.type === 'maintenance_agreement') {
    drawSectionBlock('Excluded Services', doc.maintenance?.excludedServices);
    drawSectionBlock('Payment Terms', doc.maintenance?.paymentTerms);
  }

  // -------------------------------------------------------------------------
  // PAYMENT DETAILS BOX
  // -------------------------------------------------------------------------
  const pd = doc.paymentDetails || {};
  const paymentEntries = [
    pd.upiId ? ['UPI ID:', pd.upiId] : null,
    pd.bankName ? ['Bank:', pd.bankName] : null,
    pd.accountHolder ? ['Account Holder:', pd.accountHolder] : null,
    pd.accountNumber ? ['Account No:', pd.accountNumber] : null,
    pd.ifscCode ? ['IFSC Code:', pd.ifscCode] : null,
  ].filter(Boolean);

  if (paymentEntries.length > 0 && doc.type !== 'receipt' && doc.type !== 'handover') {
    const rowsCount = Math.ceil(paymentEntries.length / 2);
    const pBoxH = 11.5 + rowsCount * 5.6;
    ensureSpace(pBoxH + 5);

    setFill(COLORS.cream);
    setStroke(COLORS.gold);
    pdf.setLineWidth(0.35);
    pdf.roundedRect(MARGIN_X, y, CONTENT_W, pBoxH, 1.2, 1.2, 'FD');

    pdf.setFont('Inter', 'bold');
    pdf.setFontSize(8.8);
    setColor(COLORS.green);
    pdf.text('PAYMENT DETAILS', MARGIN_X + 4, y + 5.6);

    let py = y + 11.2;
    for (let i = 0; i < paymentEntries.length; i += 2) {
      const [l1, v1] = paymentEntries[i];
      pdf.setFont('Inter', 'normal');
      pdf.setFontSize(9.2);
      setColor(COLORS.black);
      pdf.text(l1, MARGIN_X + 4, py);
      const l1W = pdf.getTextWidth(`${l1} `);
      pdf.setFont('Inter', 'bold');
      setColor(i === 0 && l1 === 'UPI ID:' ? COLORS.green : COLORS.black);
      pdf.text(v1, MARGIN_X + 4 + l1W, py);

      if (paymentEntries[i + 1]) {
        const [l2, v2] = paymentEntries[i + 1];
        const midX = MARGIN_X + CONTENT_W / 2 + 2;
        pdf.setFont('Inter', 'normal');
        setColor(COLORS.black);
        pdf.text(l2, midX, py);
        const l2W = pdf.getTextWidth(`${l2} `);
        pdf.setFont('Inter', 'bold');
        pdf.text(v2, midX + l2W, py);
      }
      py += 5.6;
    }
    y += pBoxH + 5;
  }

  // -------------------------------------------------------------------------
  // TERMS & CONDITIONS + ADDITIONAL NOTES (BEFORE SIGNATURE)
  // -------------------------------------------------------------------------
  const hasTerms = Boolean(doc.termsAndConditions && String(doc.termsAndConditions).trim());
  const hasNotes = Boolean(doc.notes && String(doc.notes).trim());

  if (hasTerms) {
    pdf.setFont('Inter', 'normal');
    pdf.setFontSize(9);
    const tLines = pdf.splitTextToSize(String(doc.termsAndConditions).trim(), CONTENT_W);
    ensureSpace(Math.min(26, 7 + tLines.length * 4.4));

    pdf.setFont('Inter', 'bold');
    pdf.setFontSize(8.8);
    setColor(COLORS.green);
    pdf.text('TERMS & CONDITIONS', MARGIN_X, y + 3);
    y += 6;

    pdf.setFont('Inter', 'normal');
    pdf.setFontSize(9);
    setColor(COLORS.black);
    for (const line of tLines) {
      if (y + 4.5 > PAGE_BOTTOM_Y) {
        pdf.addPage();
        y = CONT_TOP_Y;
      }
      pdf.text(line, MARGIN_X, y + 2.8);
      y += 4.4;
    }
    y += 3.5;
  }

  if (hasNotes) {
    pdf.setFont('Inter', 'normal');
    pdf.setFontSize(9.2);
    const noteText = `Notes: ${String(doc.notes).trim()}`;
    const nLines = pdf.splitTextToSize(noteText, CONTENT_W - 7);
    const nBoxH = nLines.length * 4.5 + 5;
    ensureSpace(nBoxH + 4);

    setFill(COLORS.ivory);
    pdf.rect(MARGIN_X, y, CONTENT_W, nBoxH, 'F');
    setFill(COLORS.gold);
    pdf.rect(MARGIN_X, y, 1.3, nBoxH, 'F');

    setColor(COLORS.black);
    let ny = y + 4.8;
    for (const line of nLines) {
      pdf.text(line, MARGIN_X + 4, ny);
      ny += 4.5;
    }
    y += nBoxH + 4;
  }

  // -------------------------------------------------------------------------
  // SIGNATURE & THANK YOU FOOTER BLOCK
  // -------------------------------------------------------------------------
  const needsClientSignature = [
    'quotation',
    'work_agreement',
    'handover',
    'maintenance_agreement',
  ].includes(doc.type);

  const sigBlockH = needsClientSignature ? 42 : 34;
  ensureSpace(sigBlockH + 2);

  // Anchor cleanly towards bottom if space remains on last page
  if (PAGE_BOTTOM_Y - sigBlockH - 2 > y) {
    y = PAGE_BOTTOM_Y - sigBlockH - 2;
  }

  setStroke(COLORS.gold);
  pdf.setLineWidth(0.4);
  pdf.line(MARGIN_X, y, MARGIN_X + CONTENT_W, y);
  y += 4.5;

  if (needsClientSignature) {
    setStroke(COLORS.black);
    pdf.setLineWidth(0.3);
    pdf.line(MARGIN_X, y + 14, MARGIN_X + 64, y + 14);
    pdf.setFont('Inter', 'bold');
    pdf.setFontSize(9.5);
    setColor(COLORS.green);
    pdf.text('Client Acceptance Signature', MARGIN_X, y + 19);
    pdf.setFont('Inter', 'normal');
    pdf.setFontSize(8.8);
    setColor(COLORS.black);
    pdf.text(
      `${doc.client?.name || 'Authorized Signatory'} • Date: ____________`,
      MARGIN_X,
      y + 23.5
    );
  } else {
    pdf.setFont('Playfair', 'bold');
    pdf.setFontSize(14);
    setColor(COLORS.green);
    pdf.text(doc.thankYouMessage || 'Thank You for Your Business!', MARGIN_X, y + 12.5);
    pdf.setFont('Inter', 'normal');
    pdf.setFontSize(9.2);
    setColor(COLORS.black);
    pdf.text(`${brandName} — ${tagline}`, MARGIN_X, y + 18);
  }

  const sigRightX = MARGIN_X + CONTENT_W;
  const sigCenterX = sigRightX - 28;
  const sigScale =
    (doc.customSignatureScale ?? businessProfile?.signatureScale ?? 100) / 100;
  const sigOffsetX =
    doc.customSignatureOffsetX ?? businessProfile?.signatureOffsetX ?? 0;
  const sigOffsetY =
    doc.customSignatureOffsetY ?? businessProfile?.signatureOffsetY ?? 0;
  const PX_TO_MM = A4_W / 794;

  if (sigAsset) {
    const fittedSig = fitDimensions(
      sigAsset.width,
      sigAsset.height,
      48 * sigScale,
      14.5 * sigScale
    );
    const drawX = sigCenterX - fittedSig.w / 2 + sigOffsetX * PX_TO_MM;
    const drawY = y + 13.5 - fittedSig.h + sigOffsetY * PX_TO_MM;
    pdf.addImage(
      sigAsset.dataUrl,
      sigAsset.format,
      drawX,
      drawY,
      fittedSig.w,
      fittedSig.h,
      undefined,
      'FAST'
    );
  } else {
    setStroke(COLORS.black);
    pdf.setLineWidth(0.3);
    pdf.line(sigCenterX - 26, y + 14, sigCenterX + 26, y + 14);
  }

  let sigTextY = y + 18.5;
  if (businessProfile?.ownerName) {
    pdf.setFont('Inter', 'bold');
    pdf.setFontSize(10);
    setColor(COLORS.black);
    pdf.text(businessProfile.ownerName, sigCenterX, sigTextY, { align: 'center' });
    sigTextY += 4.3;
  }
  if (businessProfile?.ownerRole) {
    pdf.setFont('Inter', 'normal');
    pdf.setFontSize(9.2);
    setColor(COLORS.black);
    pdf.text(businessProfile.ownerRole, sigCenterX, sigTextY, { align: 'center' });
    sigTextY += 4.8;
  }
  pdf.setFont('Inter', 'bold');
  pdf.setFontSize(11.5);
  setColor(COLORS.green);
  pdf.text('Authorized Signature', sigCenterX, sigTextY, {
    align: 'center',
  });

  if (needsClientSignature) {
    pdf.setFont('Playfair', 'bold');
    pdf.setFontSize(12.5);
    setColor(COLORS.green);
    pdf.text(
      doc.thankYouMessage || 'Thank You for Your Business!',
      A4_W / 2,
      Math.max(y + 31, sigTextY + 6),
      { align: 'center' }
    );
  }

  // -------------------------------------------------------------------------
  // PAGE NUMBERS & CONTINUATION HEADERS ON ALL PAGES
  // -------------------------------------------------------------------------
  const totalPages = pdf.getNumberOfPages();
  const docNo = doc.documentNumber || '';

  for (let i = 1; i <= totalPages; i++) {
    pdf.setPage(i);

    if (i > 1) {
      pdf.setFont('Inter', 'bold');
      pdf.setFontSize(9.2);
      setColor(COLORS.green);
      pdf.text(brandName, MARGIN_X, 9.8);

      pdf.setFont('Inter', 'normal');
      pdf.setFontSize(8.8);
      setColor(COLORS.black);
      pdf.text(`${meta.docHeading}  •  ${docNo}`, MARGIN_X + CONTENT_W, 9.8, {
        align: 'right',
      });

      setStroke(COLORS.gold);
      pdf.setLineWidth(0.35);
      pdf.line(MARGIN_X, 12, MARGIN_X + CONTENT_W, 12);
    }

    // Bottom Vector Footer
    const footerY = A4_H - 12;
    setStroke(COLORS.gold);
    pdf.setLineWidth(0.35);
    pdf.line(MARGIN_X, footerY, MARGIN_X + CONTENT_W, footerY);

    pdf.setFont('Inter', 'normal');
    pdf.setFontSize(8.5);
    setColor(COLORS.black);
    pdf.text(`${brandName} — ${tagline}`, MARGIN_X, footerY + 5);

    if (docNo) {
      pdf.setFont('Inter', 'bold');
      setColor(COLORS.green);
      pdf.text(docNo, A4_W / 2, footerY + 5, { align: 'center' });
    }

    pdf.setFont('Inter', 'normal');
    setColor(COLORS.black);
    pdf.text(`Page ${i} of ${totalPages}`, MARGIN_X + CONTENT_W, footerY + 5, {
      align: 'right',
    });
  }

  const safeDocNo = (docNo || meta.prefix || 'Document').replace(/[^a-zA-Z0-9_-]+/g, '_');
  const safeClient = (doc?.client?.name || doc?.client?.company || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_');
  const filename = safeClient ? `${safeDocNo}_${safeClient}.pdf` : `${safeDocNo}.pdf`;

  pdf.save(filename);
  return filename;
}
