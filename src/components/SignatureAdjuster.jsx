import React, { useRef, useState } from 'react';
import {
  RotateCcw,
  Move,
  ZoomIn,
  ZoomOut,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';

/**
 * Reusable interactive Signature Size (Scale) & Position (Move/Place) control
 * with drag-to-place pad, sliders, and fine-nudge buttons.
 */
export default function SignatureAdjuster({
  signatureSrc,
  signerName = 'PRIYA K',
  signerRole = 'Software Developer',
  scale = 100,
  offsetX = 0,
  offsetY = 0,
  onChange,
  onReset,
  compact = false,
}) {
  const dragStateRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  if (!signatureSrc) return null;

  const clamp = (val, min, max) => Math.min(max, Math.max(min, val));

  const update = (patch) => {
    onChange({
      scale,
      offsetX,
      offsetY,
      ...patch,
    });
  };

  const handlePointerDown = (e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: offsetX,
      origY: offsetY,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    if (!dragStateRef.current) return;
    const dx = Math.round(e.clientX - dragStateRef.current.startX);
    const dy = Math.round(e.clientY - dragStateRef.current.startY);
    update({
      offsetX: clamp(dragStateRef.current.origX + dx, -80, 80),
      offsetY: clamp(dragStateRef.current.origY + dy, -40, 40),
    });
  };

  const handlePointerUp = () => {
    dragStateRef.current = null;
    setIsDragging(false);
  };

  const stepNudge = (dx, dy) => {
    update({
      offsetX: clamp(offsetX + dx, -80, 80),
      offsetY: clamp(offsetY + dy, -40, 40),
    });
  };

  return (
    <div className="p-3.5 rounded-md bg-[#FAF6EE] border border-[#E5DEC9] space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#06452F]">
          <Move className="w-3.5 h-3.5 text-[#D6A536]" />
          <span>Signature Size & Placement</span>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#4A5F56] hover:text-[#06452F]"
        >
          <RotateCcw className="w-3 h-3" />
          Reset
        </button>
      </div>

      {/* Interactive Drag-to-Place Preview Box */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative rounded border border-dashed border-[#D6A536] bg-white px-4 pt-5 pb-2.5 flex flex-col items-center justify-end overflow-hidden select-none touch-none ${
          compact ? 'min-h-[115px]' : 'min-h-[135px]'
        } ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        title="Drag signature to move and place it"
      >
        <span className="absolute top-1.5 left-2 text-[10px] text-[#4A5F56]/80 pointer-events-none">
          Drag signature to move & place
        </span>
        <div className="h-14 flex items-end justify-center mb-1 pointer-events-none">
          <img
            src={signatureSrc}
            alt="Signature placement preview"
            style={{
              maxHeight: `${(56 * scale) / 100}px`,
              maxWidth: `${(180 * scale) / 100}px`,
              transform: `translate(${offsetX}px, ${offsetY}px)`,
            }}
            className="w-auto h-auto object-contain select-none"
            draggable={false}
          />
        </div>
        <div className="w-48 border-t border-[#172B23]/25 pt-1 text-center pointer-events-none">
          <span className="text-[11px] font-bold text-[#000000] block">
            {signerName}
          </span>
          {signerRole && (
            <span className="text-[10px] font-medium text-[#000000] block">
              {signerRole}
            </span>
          )}
          <span className="text-[12px] font-bold text-[#06452F] block mt-0.5">
            Authorized Signature
          </span>
        </div>
      </div>

      {/* Scale Slider */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-semibold text-[#06452F]">Size / Scale</span>
          <span className="font-mono font-semibold text-[#172B23]">{scale}%</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => update({ scale: clamp(scale - 10, 40, 200) })}
            className="p-1 rounded border border-[#E5DEC9] bg-white text-[#06452F] hover:bg-[#FFF5E5]"
            title="Smaller"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <input
            type="range"
            min="40"
            max="200"
            step="5"
            value={scale}
            onChange={(e) => update({ scale: Number(e.target.value) })}
            className="flex-1 accent-[#06452F]"
          />
          <button
            type="button"
            onClick={() => update({ scale: clamp(scale + 10, 40, 200) })}
            className="p-1 rounded border border-[#E5DEC9] bg-white text-[#06452F] hover:bg-[#FFF5E5]"
            title="Larger"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* X & Y Move Sliders + Nudge Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <div className="flex items-center justify-between text-[11px] mb-1">
            <span className="font-semibold text-[#06452F]">Move Left / Right</span>
            <span className="font-mono text-[#172B23]">{offsetX}px</span>
          </div>
          <input
            type="range"
            min="-80"
            max="80"
            step="2"
            value={offsetX}
            onChange={(e) => update({ offsetX: Number(e.target.value) })}
            className="w-full accent-[#06452F]"
          />
        </div>

        <div>
          <div className="flex items-center justify-between text-[11px] mb-1">
            <span className="font-semibold text-[#06452F]">Move Up / Down</span>
            <span className="font-mono text-[#172B23]">{offsetY}px</span>
          </div>
          <input
            type="range"
            min="-40"
            max="40"
            step="2"
            value={offsetY}
            onChange={(e) => update({ offsetY: Number(e.target.value) })}
            className="w-full accent-[#06452F]"
          />
        </div>
      </div>

      {/* Quick Fine Nudge Pad */}
      <div className="flex items-center justify-between pt-1">
        <span className="text-[11px] text-[#4A5F56]">Fine nudge (4px):</span>
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => stepNudge(-4, 0)}
            className="p-1.5 rounded border border-[#E5DEC9] bg-white text-[#06452F] hover:bg-[#FFF5E5]"
            title="Move Left"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => stepNudge(0, -4)}
            className="p-1.5 rounded border border-[#E5DEC9] bg-white text-[#06452F] hover:bg-[#FFF5E5]"
            title="Move Up"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => stepNudge(0, 4)}
            className="p-1.5 rounded border border-[#E5DEC9] bg-white text-[#06452F] hover:bg-[#FFF5E5]"
            title="Move Down"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => stepNudge(4, 0)}
            className="p-1.5 rounded border border-[#E5DEC9] bg-white text-[#06452F] hover:bg-[#FFF5E5]"
            title="Move Right"
          >
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
