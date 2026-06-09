/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState, useEffect } from 'react';
import { Vector3D, ConfigOptions } from '../types';

interface VectorPlotter2DProps {
  v: Vector3D;
  setV: (updater: Vector3D | ((prev: Vector3D) => Vector3D)) => void;
  k: number;
  config: ConfigOptions;
}

export default function VectorPlotter2D({
  v,
  setV,
  k,
  config,
}: VectorPlotter2DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // Responsive size tracking
  const [size, setSize] = useState({ width: 600, height: 600 });
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        const squareSize = Math.max(300, Math.min(width, height, 800));
        setSize({ width: squareSize, height: squareSize });
      }
    });
    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  const { width, height } = size;
  const padding = 40;
  const cx = width / 2;
  const cy = height / 2;
  // Maximum value is 10, let's leave some margin
  const maxCoordinate = 11; 
  const scale = (cx - padding) / maxCoordinate;

  // Map math coordinate (x, y) to SVG pixel coordinate
  const toPixels = (x: number, y: number) => {
    return {
      x: cx + x * scale,
      y: cy - y * scale,
    };
  };

  // Map SVG pixel coordinate back to math coordinate (x, y)
  const toMath = (pixelX: number, pixelY: number) => {
    return {
      x: (pixelX - cx) / scale,
      y: (cy - pixelY) / scale,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;

    // Detect if clicking near the tip of original vector v
    const rect = svg.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;

    const vTip = toPixels(v.x, v.y);
    const distance = Math.hypot(clientX - vTip.x, clientY - vTip.y);

    // Draggable within 20px radius of the vector end
    if (distance <= 24) {
      setIsDragging(true);
      svg.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDragging || !svgRef.current) return;

    const rect = svgRef.current.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;

    const mathCoord = toMath(clientX, clientY);
    
    // Clamp to boundaries (-10 and 10)
    const clampedX = Math.min(10, Math.max(-10, Math.round(mathCoord.x * 2) / 2));
    const clampedY = Math.min(10, Math.max(-10, Math.round(mathCoord.y * 2) / 2));

    setV((prev) => ({
      ...prev,
      x: clampedX,
      y: clampedY,
    }));
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (isDragging && svgRef.current) {
      setIsDragging(false);
      svgRef.current.releasePointerCapture(e.pointerId);
    }
  };

  // Math conversions
  const oPixel = toPixels(0, 0);
  const vPixel = toPixels(v.x, v.y);
  
  const scaledX = v.x * k;
  const scaledY = v.y * k;
  const kvPixel = toPixels(scaledX, scaledY);

  // Coordinates array for rendering grid lines
  const ticks = Array.from({ length: 21 }, (_, i) => i - 10);

  // Label background offsets
  const angleRad = Math.atan2(v.y, v.x);
  const angleDeg = (angleRad * 180) / Math.PI;
  const displayAngle = angleDeg >= 0 ? angleDeg : 360 + angleDeg;

  return (
    <div 
      className="flex flex-col items-center justify-center p-3 w-full h-full bg-[#f1f5f9] shrink-1 relative" 
      ref={containerRef}
    >
      <div className="absolute top-4 left-6 pointer-events-none select-none z-10 space-y-1">
        <h2 className="text-sm font-display font-bold tracking-wider text-slate-700 uppercase">
          2D Vector Stage
        </h2>
        <p className="text-[11px] font-mono text-slate-400">
          Click & drag the blue node at <span className="text-blue-600 font-bold">({v.x.toFixed(1)}, {v.y.toFixed(1)})</span>
        </p>
      </div>

      <div className="absolute top-4 right-6 pointer-events-none select-none z-10 flex gap-4 text-xs font-mono">
        <div className="flex items-center gap-1.5">
          <span className="inline-block w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.8)]"></span>
          <span className="text-slate-500">v (Original)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block w-2 h-2 rounded-full bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.8)]"></span>
          <span className="text-slate-500">k·v (Scaled)</span>
        </div>
      </div>

      {/* Main SVG Plotting field */}
      <div 
        className="relative bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex items-center justify-center cursor-crosshair"
        style={{ width: `${width}px`, height: `${height}px` }}
      >
        <svg
          id="vector-svg-2d"
          ref={svgRef}
          width={width}
          height={height}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className="select-none touch-none"
        >
          {/* Arrow Markers Definitions */}
          <defs>
            <marker
              id="arrow-blue"
              viewBox="0 0 10 10"
              refX="6"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#3b82f6" />
            </marker>
            <marker
              id="arrow-orange"
              viewBox="0 0 10 10"
              refX="6"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#f97316" />
            </marker>
            <pattern id="dot-pattern" width="20" height="20" patternUnits="userSpaceOnUse">
              <circle cx="1.5" cy="1.5" r="1.5" fill="#cbd5e1" />
            </pattern>
          </defs>

          {/* Dotted Grid Background */}
          <rect width="100%" height="100%" fill="url(#dot-pattern)" />

          {/* Grid lines (Subgrid) */}
          {config.showGrid && (
            <g className="opacity-80">
              {ticks.map((val) => {
                const px = toPixels(val, val);
                return (
                  <React.Fragment key={val}>
                    {/* Vertical grid lines */}
                    {val !== 0 && (
                      <line
                        x1={px.x}
                        y1={padding}
                        x2={px.x}
                        y2={height - padding}
                        stroke="#e2e8f0"
                        strokeWidth="1"
                        strokeDasharray={val % 5 === 0 ? "0" : "2,3"}
                      />
                    )}
                    {/* Horizontal grid lines */}
                    {val !== 0 && (
                      <line
                        x1={padding}
                        y1={px.y}
                        x2={width - padding}
                        y2={px.y}
                        stroke="#e2e8f0"
                        strokeWidth="1"
                        strokeDasharray={val % 5 === 0 ? "0" : "2,3"}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </g>
          )}

          {/* Major Axes X and Y */}
          <g stroke="#94a3b8" strokeWidth="1.5">
            {/* X Axis */}
            <line x1={padding} y1={cy} x2={width - padding} y2={cy} />
            {/* Y Axis */}
            <line x1={cx} y1={padding} x2={cx} y2={height - padding} />
          </g>

          {/* Core Axis Arrows */}
          <g fill="#64748b">
            <polygon points={`${width - padding + 8},${cy} ${width - padding},${cy - 4} ${width - padding},${cy + 4}`} />
            <polygon points={`${cx},${padding - 8} ${cx - 4},${padding} ${cx + 4},${padding}`} />
          </g>

          {/* Axis Labels */}
          <g fill="#475569" className="font-mono text-[10px] font-semibold" stroke="none">
            <text x={width - padding + 15} y={cy + 4} textAnchor="start">X</text>
            <text x={cx} y={padding - 15} textAnchor="middle">Y</text>
            <text x={cx - 12} y={cy + 14} textAnchor="end">O</text>

            {/* Numerical indicators and ticks */}
            {ticks.filter(t => t !== 0 && t % 5 === 0).map((val) => {
              const p = toPixels(val, val);
              return (
                <React.Fragment key={val}>
                  {/* X Axis Ticks */}
                  <line x1={p.x} y1={cy - 4} x2={p.x} y2={cy + 4} stroke="#94a3b8" strokeWidth="1.5" />
                  <text x={p.x} y={cy + 18} textAnchor="middle" className="fill-slate-400">
                    {val}
                  </text>

                  {/* Y Axis Ticks */}
                  <line x1={cx - 4} y1={p.y} x2={cx + 4} y2={p.y} stroke="#94a3b8" strokeWidth="1.5" />
                  <text x={cx - 8} y={p.y + 3} textAnchor="end" className="fill-slate-400">
                    {val}
                  </text>
                </React.Fragment>
              );
            })}
          </g>

          {/* Original Vector (v) Projection Lines */}
          {config.showOriginalComponents && (
            <g strokeDasharray="3,3" strokeWidth="1">
              {/* x projection */}
              <line 
                x1={vPixel.x} 
                y1={vPixel.y} 
                x2={vPixel.x} 
                y2={cy} 
                stroke="#3b82f6" 
                className="opacity-60"
              />
              {/* y projection */}
              <line 
                x1={vPixel.x} 
                y1={vPixel.y} 
                x2={cx} 
                y2={vPixel.y} 
                stroke="#10b981" 
                className="opacity-60"
              />
            </g>
          )}

          {/* Resultant Vector (k·v) Projection Lines */}
          {config.showResultantComponents && (
            <g strokeDasharray="3,3" strokeWidth="1">
              {/* x projection */}
              <line 
                x1={kvPixel.x} 
                y1={kvPixel.y} 
                x2={kvPixel.x} 
                y2={cy} 
                stroke="#f97316" 
                className="opacity-60"
              />
              {/* y projection */}
              <line 
                x1={kvPixel.x} 
                y1={kvPixel.y} 
                x2={cx} 
                y2={kvPixel.y} 
                stroke="#f97316" 
                className="opacity-60"
              />
            </g>
          )}

          {/* ORIGINAL VECTOR (v) (Drawn behind resultant) */}
          {Math.hypot(v.x, v.y) > 0.05 && (
            <g className="glow-blue">
              <line
                id="vector-v-line"
                x1={oPixel.x}
                y1={oPixel.y}
                x2={vPixel.x}
                y2={vPixel.y}
                stroke="#3b82f6"
                strokeWidth="3.5"
                markerEnd="url(#arrow-blue)"
              />
            </g>
          )}

          {/* SCALED/RESULTANT VECTOR (k·v) - Rendered in front of v as a dotted line */}
          {Math.hypot(scaledX, scaledY) > 0.05 && (
            <g className="glow-orange">
              <line
                id="vector-kv-line"
                x1={oPixel.x}
                y1={oPixel.y}
                x2={kvPixel.x}
                y2={kvPixel.y}
                stroke="#f97316"
                strokeWidth="3.5"
                strokeDasharray="6,4"
                markerEnd="url(#arrow-orange)"
                className="transition-all duration-75"
              />
            </g>
          )}

          {/* Component shading blocks on axes for original vector */}
          {config.showOriginalComponents && (
            <g strokeWidth="3.5" opacity="0.85">
              {/* X Component segments (shifted slightly up) */}
              <line x1={oPixel.x} y1={cy - 3} x2={vPixel.x} y2={cy - 3} stroke="#3b82f6" />
              {/* Y Component segments (shifted slightly left) */}
              <line x1={cx - 3} y1={oPixel.y} x2={cx - 3} y2={vPixel.y} stroke="#10b981" />
            </g>
          )}

          {/* Component shading blocks on axes for resultant vector */}
          {config.showResultantComponents && (
            <g strokeWidth="2.5" opacity="0.85">
              {/* X Component segments (shifted slightly down) */}
              <line x1={oPixel.x} y1={cy + 3} x2={kvPixel.x} y2={cy + 3} stroke="#f97316" />
              {/* Y Component segments (shifted slightly right) */}
              <line x1={cx + 3} y1={oPixel.y} x2={cx + 3} y2={kvPixel.y} stroke="#ea580c" />
            </g>
          )}

          {/* Quick HUD overlay in viewport corner */}
          <g transform={`translate(${padding + 10}, ${height - padding - 15})`} className="font-mono select-none pointer-events-none text-xs">
            <rect x="0" y="-12" width="130" height="42" fill="rgba(255, 255, 255, 0.95)" rx="6" stroke="#e2e8f0" strokeWidth="1" />
            <text x="10" y="8" className="fill-blue-600 font-mono text-[10px] font-bold">MODE: 2D CARTESIAN</text>
            <text x="10" y="22" className="fill-slate-600 font-mono text-[11px]">θ = {displayAngle.toFixed(1)}°</text>
          </g>
        </svg>
      </div>

      {/* Responsive coordinates table for instant review */}
      <div className="mt-2.5 max-w-full font-mono text-xs text-slate-500 grid grid-cols-3 gap-6 text-center border-t border-slate-200 pt-2 px-4">
        <div>
          <span className="text-slate-400">Original v:</span>{' '}
          <span className="text-slate-800 font-bold font-mono">[{v.x.toFixed(1)}, {v.y.toFixed(1)}]</span>
        </div>
        <div>
          <span className="text-slate-400">Scalar:</span>{' '}
          <span className="text-orange-600 font-bold font-mono">k = {k.toFixed(2)}</span>
        </div>
        <div>
          <span className="text-slate-400">Result k·v:</span>{' '}
          <span className="text-indigo-600 font-bold font-mono">[{scaledX.toFixed(1)}, {scaledY.toFixed(1)}]</span>
        </div>
      </div>
    </div>
  );
}
