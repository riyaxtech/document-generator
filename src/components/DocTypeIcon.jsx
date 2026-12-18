import React from 'react';
import {
  FileText,
  FileSpreadsheet,
  BadgeCheck,
  FileCheck2,
  Briefcase,
  BellRing,
  Handshake,
  PackageCheck,
  ShieldCheck,
} from 'lucide-react';

const ICON_MAP = {
  FileText,
  FileSpreadsheet,
  BadgeCheck,
  FileCheck2,
  Briefcase,
  BellRing,
  Handshake,
  PackageCheck,
  ShieldCheck,
};

export default function DocTypeIcon({ name, className = 'w-5 h-5' }) {
  const IconComponent = ICON_MAP[name] || FileText;
  return <IconComponent className={className} />;
}
