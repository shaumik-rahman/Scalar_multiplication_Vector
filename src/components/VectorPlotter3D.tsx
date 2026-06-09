/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState, useEffect } from 'react';
import { Vector3D, ConfigOptions } from '../types';
import { RefreshCw } from 'lucide-react';

interface VectorPlotter3DProps {
  v: Vector3D;
  k: number;
  config: ConfigOptions;
}

export default function VectorPlotter3D({
  v,
  k,
  config,
}: VectorPlotter3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // Layout size
  const [size, setSize] = useState({ width: 600, height: 600 });
  
  // Real-time Camera Orbit state
  const [yaw, setYaw] = useState<number>(0.65); // Rotation around vertical axis
  const [pitch, setPitch] = useState<number>(0.38); // Tilting of lookat coordinate
  const [isOrbiting, setIsOrbiting] = useState(false);
  const lastMousePos = useRef({ x: 0, y: 0 });

  // Responsive sizing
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

  // Auto-Orbit effect
  useEffect(() => {
    if (!config.autoRotate || isOrbiting) return;

    let frameId: number;
    const tick = () => {
      setYaw((y) => (y + 0.006) % (Math.PI * 2));
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [config.autoRotate, isOrbiting]);

  const { width, height } = size;
  const cx = width / 2;
  const cy = height / 2;
  const maxCoordinate = 18; // Leave breathing space for multiplier values
  const scale = (cx - 40) / maxCoordinate;

  // 3D Isometric Projection Math
  // Converts math space (x, y, z) to 2D screen projection mapping
  const project3D = (x: number, y: number, z: number) => {
    // 1. Rotate around vertical Y-axis (Yaw)
    const x1 = x * Math.cos(yaw) - z * Math.sin(yaw);
    const z1 = x * Math.sin(yaw) + z * Math.cos(yaw);
    const y1 = y; // Vertical axis

    // 2. Rotate around horizontal axis (Pitch)
    const x2 = x1;
    const y2 = y1 * Math.cos(pitch) - z1 * Math.sin(pitch);
    const z2 = y1 * Math.sin(pitch) + z1 * Math.cos(pitch);

    // Apply standard camera projection scaling
    return {
      x: cx + x2 * scale,
      y: cy - y2 * scale, // Negated since SVG goes downwards
      depth: z2, // Useful for layering if needed
    };
  };

  // Pointer triggers for orbiting the camera viewport
  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    setIsOrbiting(true);
    lastMousePos.current = { x: e.clientX, y: e.clientY };
    if (svgRef.current) {
      svgRef.current.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isOrbiting) return;
    const dx = e.clientX - lastMousePos.current.x;
    const dy = e.clientY - lastMousePos.current.y;

    // Scale dragging multipliers
    setYaw((y) => y - dx * 0.007);
    setPitch((p) => Math.min(1.4, Math.max(-0.2, p - dy * 0.007))); // Clamp pitch so view doesn't invert

    lastMousePos.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    setIsOrbiting(false);
    if (svgRef.current) {
      svgRef.current.releasePointerCapture(e.pointerId);
    }
  };

  const resetCamera = () => {
    setYaw(0.65);
    setPitch(0.38);
  };

  // Draw Coordinate Axes lines
  const groundTicks = [-10, -5, 0, 5, 10];
  const axisLength = 12;

  const origin3D = project3D(0, 0, 0);
  
  // Axes definitions
  const xAxisEnd = project3D(axisLength, 0, 0);
  const yAxisEnd = project3D(0, axisLength, 0);
  const zAxisEnd = project3D(0, 0, axisLength);

  const xAxisStart = project3D(-axisLength, 0, 0);
  const yAxisStart = project3D(0, -axisLength, 0);
  const zAxisStart = project3D(0, 0, -axisLength);

  // Main Vector v variables
  const vTip3D = project3D(v.x, v.y, v.z);
  
  // Scaled Vector KV components
  const scaledX = v.x * k;
  const scaledY = v.y * k;
  const scaledZ = v.z * k;
  const kvTip3D = project3D(scaledX, scaledY, scaledZ);

  // Projections calculations
  const vGnd = project3D(v.x, 0, v.z); // Project v on ground (XZ plane)
  const vGndX = project3D(v.x, 0, 0);
  const vGndZ = project3D(0, 0, v.z);

  const kvGnd = project3D(scaledX, 0, scaledZ);
  const kvGndX = project3D(scaledX, 0, 0);
  const kvGndZ = project3D(0, 0, scaledZ);

  return (
    <div 
      className="flex flex-col items-center justify-center p-3 w-full h-full bg-[#f1f5f9] shrink-1 relative" 
      ref={containerRef}
    >
      {/* Header labels */}
      <div className="absolute top-4 left-6 pointer-events-none select-none z-10 space-y-1">
        <h2 className="text-sm font-display font-bold tracking-wider text-slate-700 uppercase">
          3D Perspective Studio
        </h2>
        <p className="text-[11px] font-mono text-slate-400">
          Drag background to spin viewport. Yaw: {(yaw * (180 / Math.PI)).toFixed(0)}° Pitch: {(pitch * (180 / Math.PI)).toFixed(0)}°
        </p>
      </div>

      {/* Mini HUD Buttons */}
      <div className="absolute bottom-4 right-6 pointer-events-auto z-10">
        <button
          id="btn-reset-cam"
          onClick={resetCamera}
          className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-mono rounded-lg bg-white border border-slate-200 hover:text-slate-800 hover:border-slate-400 text-slate-500 shadow-sm transition-colors cursor-pointer"
        >
          <RefreshCw className="h-3 w-3" />
          <span>RESET VIEWPORT</span>
        </button>
      </div>

      {/* Axis color legend */}
      <div className="absolute top-4 right-6 pointer-events-none select-none z-10 flex gap-4 text-xs font-mono">
        <div className="flex items-center gap-1.5">
          <span className="inline-block w-2.5 h-0.5 bg-blue-500"></span>
          <span className="text-slate-500">X-Axis</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block w-2.5 h-0.5 bg-emerald-500"></span>
          <span className="text-slate-500">Y-Axis</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block w-2.5 h-0.5 bg-pink-500"></span>
          <span className="text-slate-500">Z-Axis</span>
        </div>
      </div>

      {/* Main SVG arena drawing canvas */}
      <div 
        className="relative bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex items-center justify-center cursor-all-scroll"
        style={{ width: `${width}px`, height: `${height}px` }}
      >
        <svg
          id="vector-svg-3d"
          ref={svgRef}
          width={width}
          height={height}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className="select-none touch-none"
        >
          {/* Defs/Markers */}
          <defs>
            <marker
              id="arrow-blue-3d"
              viewBox="0 0 10 10"
              refX="6"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#3b82f6" />
            </marker>
            <marker
              id="arrow-orange-3d"
              viewBox="0 0 10 10"
              refX="6"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#f97316" />
            </marker>
            <radialGradient id="radial-gnd" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#cbd5e1" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#f8fafc" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Isometric Shadow Background on Center */}
          <ellipse cx={cx} cy={cy} rx={width * 0.4} ry={height * 0.25} fill="url(#radial-gnd)" />

          {/* Floor grid / shadow mesh (XZ-plane at coordinate y=0) */}
          {config.showGrid && (
            <g stroke="#cbd5e1" strokeWidth="0.75" opacity="0.6">
              {/* Lines running key parallel to Z-axis across X-positions */}
              {groundTicks.map((val) => {
                const ptStart = project3D(val, 0, -10);
                const ptEnd = project3D(val, 0, 10);
                return (
                  <line
                    key={`zline-${val}`}
                    x1={ptStart.x}
                    y1={ptStart.y}
                    x2={ptEnd.x}
                    y2={ptEnd.y}
                  />
                );
              })}
              {/* Lines running key parallel to X-axis across Z-positions */}
              {groundTicks.map((val) => {
                const ptStart = project3D(-10, 0, val);
                const ptEnd = project3D(10, 0, val);
                return (
                  <line
                    key={`xline-${val}`}
                    x1={ptStart.x}
                    y1={ptStart.y}
                    x2={ptEnd.x}
                    y2={ptEnd.y}
                  />
                );
              })}
            </g>
          )}

          {/* Coordinate Axes in 3D Space */}
          <g strokeWidth="1.25">
            {/* X-Axis (True space horizontal, colored Blueish-Indigo) */}
            <line x1={xAxisStart.x} y1={xAxisStart.y} x2={xAxisEnd.x} y2={xAxisEnd.y} stroke="#cbd5e1" strokeDasharray="3,3" />
            <line x1={origin3D.x} y1={origin3D.y} x2={xAxisEnd.x} y2={xAxisEnd.y} stroke="#3b82f6" />

            {/* Z-Axis (True space depth, colored Pinkish/Magenta) */}
            <line x1={zAxisStart.x} y1={zAxisStart.y} x2={zAxisEnd.x} y2={zAxisEnd.y} stroke="#cbd5e1" strokeDasharray="3,3" />
            <line x1={origin3D.x} y1={origin3D.y} x2={zAxisEnd.x} y2={zAxisEnd.y} stroke="#ec4899" />

            {/* Y-Axis (True space vertical, colored Emerald) */}
            <line x1={yAxisStart.x} y1={yAxisStart.y} x2={yAxisEnd.x} y2={yAxisEnd.y} stroke="#cbd5e1" strokeDasharray="3,3" />
            <line x1={origin3D.x} y1={origin3D.y} x2={yAxisEnd.x} y2={yAxisEnd.y} stroke="#10b981" />
          </g>

          {/* 3D Axial labels */}
          <g fill="#475569" className="font-mono text-[9px] font-bold" stroke="none">
            <text x={xAxisEnd.x + 8} y={xAxisEnd.y + 3} textAnchor="start" className="fill-blue-600">X</text>
            <text x={yAxisEnd.x} y={yAxisEnd.y - 12} textAnchor="middle" className="fill-emerald-600">Y</text>
            <text x={zAxisEnd.x - 8} y={zAxisEnd.y + 10} textAnchor="end" className="fill-pink-600">Z</text>
          </g>

          {/* Ground Projection guides for v (original) */}
          {config.showOriginalComponents && (
            <g stroke="#3b82f6/40" strokeWidth="1" strokeDasharray="2.5,2.5">
              {/* Vertical line from tip down to ground XZ plane */}
              <line x1={vTip3D.x} y1={vTip3D.y} x2={vGnd.x} y2={vGnd.y} stroke="#3b82f6" opacity="0.6" strokeDasharray="3,2" />
              {/* Dotted lines from ground intersection to ground axes */}
              <line x1={vGnd.x} y1={vGnd.y} x2={vGndX.x} y2={vGndX.y} stroke="#3b82f6" opacity="0.5" />
              <line x1={vGnd.x} y1={vGnd.y} x2={vGndZ.x} y2={vGndZ.y} stroke="#ec4899" opacity="0.5" />
              
              {/* Highlight projection footprint on ground floor */}
              <circle cx={vGnd.x} cy={vGnd.y} r={3} fill="#3b82f6" opacity="0.7" />
            </g>
          )}

          {/* Ground Projection guides for k·v (resultant) */}
          {config.showResultantComponents && Math.abs(k) > 0.01 && (
            <g stroke="#f97316/40" strokeWidth="0.75" strokeDasharray="2,2">
              {/* Vertical line from tip down to ground XZ plane */}
              <line x1={kvTip3D.x} y1={kvTip3D.y} x2={kvGnd.x} y2={kvGnd.y} stroke="#f97316" opacity="0.6" strokeDasharray="3,2" />
              {/* Ground projection trace lines */}
              <line x1={kvGnd.x} y1={kvGnd.y} x2={kvGndX.x} y2={kvGndX.y} stroke="#f97316" opacity="0.5" />
              <line x1={kvGnd.x} y1={kvGnd.y} x2={kvGndZ.x} y2={kvGndZ.y} stroke="#f97316" opacity="0.5" />
              
              <circle cx={kvGnd.x} cy={kvGnd.y} r={2.5} fill="#f97316" opacity="0.7" />
            </g>
          )}

          {/* ORIGINAL VECTOR (v) - Drawn behind resultant */}
          {Math.hypot(v.x, v.y, v.z) > 0.1 && (
            <g className="glow-blue">
              <line
                id="vector-v-line-3d"
                 x1={origin3D.x}
                 y1={origin3D.y}
                 x2={vTip3D.x}
                 y2={vTip3D.y}
                stroke="#3b82f6"
                strokeWidth="3.5"
                markerEnd="url(#arrow-blue-3d)"
              />
            </g>
          )}

          {/* SCALED/RESULTANT VECTOR (k·v) - Rendered in front of v as a dotted line */}
          {Math.hypot(scaledX, scaledY, scaledZ) > 0.1 && (
            <g className="glow-orange">
              <line
                id="vector-kv-line-3d"
                 x1={origin3D.x}
                 y1={origin3D.y}
                 x2={kvTip3D.x}
                 y2={kvTip3D.y}
                stroke="#f97316"
                strokeWidth="3.5"
                strokeDasharray="6,4"
                markerEnd="url(#arrow-orange-3d)"
              />
            </g>
          )}

          {/* Vector tip labels */}
          <g className="font-mono select-none pointer-events-none text-[10px] font-bold">
            <text x={vTip3D.x + 8} y={vTip3D.y - 4} className="fill-blue-600">v</text>
            {Math.abs(k - 1) > 0.05 && (
              <text x={kvTip3D.x + 8} y={kvTip3D.y - 4} className="fill-orange-600">k·v</text>
            )}
          </g>

          {/* HUD viewport guide */}
          <g transform={`translate(${40}, ${height - 65})`} className="font-mono select-none pointer-events-none text-xs">
            <rect x="0" y="-12" width="130" height="42" fill="rgba(255, 255, 255, 0.95)" rx="6" stroke="#e2e8f0" strokeWidth="1" />
            <text x="10" y="8" className="fill-indigo-600 font-mono text-[10px] font-bold">MODE: 3D SPACE</text>
            <text x="10" y="22" className="fill-slate-600 font-mono text-[11px]">|v| = {Math.sqrt(v.x*v.x + v.y*v.y + v.z*v.z).toFixed(2)} units</text>
          </g>
        </svg>
      </div>

      {/* Numerical status table below canvas */}
      <div className="mt-2.5 max-w-full font-mono text-xs text-slate-500 grid grid-cols-3 gap-6 text-center border-t border-slate-200 pt-2 px-4 shadow-xs">
        <div>
          <span className="text-slate-400">Original v:</span>{' '}
          <span className="text-slate-800 font-bold font-mono">[{v.x.toFixed(1)}, {v.y.toFixed(1)}, {v.z.toFixed(1)}]</span>
        </div>
        <div>
          <span className="text-slate-400">Scalar:</span>{' '}
          <span className="text-orange-600 font-bold font-mono">k = {k.toFixed(2)}</span>
        </div>
        <div>
          <span className="text-slate-400">Result k·v:</span>{' '}
          <span className="text-indigo-600 font-bold font-mono">[{scaledX.toFixed(1)}, {scaledY.toFixed(1)}, {scaledZ.toFixed(1)}]</span>
        </div>
      </div>
    </div>
  );
}
