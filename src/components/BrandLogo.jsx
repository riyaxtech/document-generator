import React from 'react';

export const DEFAULT_SIDEBAR_LOGO_SRC = '/riyax-logo.jpg';
export const DEFAULT_DOC_LOGO_SRC = '/riyax-logo-transparent.png';
export const DEFAULT_SIGNATURE_SRC = '/riyax-signature.png';

/**
 * Renders the actual RiyaX logo image preserving its exact natural proportions
 * (object-contain, never cropped, stretched, or recreated).
 * - variant="light": uses transparent PNG on white document paper with no border box
 * - variant="dark": uses forest-green/cream brand badge on the dark sidebar
 */
export default function BrandLogo({
  logoDataUrl,
  businessName = 'RiyaX',
  variant = 'light',
  maxHeightClass = 'max-h-16',
  maxWidthClass = 'max-w-[220px]',
}) {
  const isDarkBg = variant === 'dark';
  const src = logoDataUrl || (isDarkBg ? DEFAULT_SIDEBAR_LOGO_SRC : DEFAULT_DOC_LOGO_SRC);

  return (
    <div className={`inline-flex items-center justify-start ${maxWidthClass}`}>
      <img
        src={src}
        alt={`${businessName} Logo`}
        className={`w-auto h-auto ${maxHeightClass} ${maxWidthClass} object-contain block ${
          isDarkBg ? 'rounded-[3px] border border-[#D6A536]/75 shadow-sm' : ''
        }`}
      />
    </div>
  );
}
