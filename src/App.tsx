/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { DimensionMode, Vector3D, ConfigOptions } from './types';
import VectorControls from './components/VectorControls';
import VectorPlotter2D from './components/VectorPlotter2D';
import VectorPlotter3D from './components/VectorPlotter3D';
import { HelpCircle, Sparkles } from 'lucide-react';

export default function App() {
  const [mode, setMode] = useState<DimensionMode>('2D');
  
  // Vector v definition (default coordinates [4.0, 5.0, 3.0])
  const [v, setV] = useState<Vector3D>({ x: 4.0, y: 5.0, z: 3.0 });
  
  // Scalar k value multiplier (default 1.5)
  const [k, setK] = useState<number>(1.5);

  // Visualization options
  const [config, setConfig] = useState<ConfigOptions>({
    showGrid: true,
    showComponents: false,
    showProjections: true,
    autoRotate: false,
    showOriginalComponents: false,
    showResultantComponents: false,
  });

  const [showLogoHelp, setShowLogoHelp] = useState(false);

  return (
    <div className="flex flex-col lg:flex-row h-screen w-screen bg-[#f8fafc] text-slate-800 overflow-hidden font-sans">
      
      {/* 1. Left controls column (Exactly 20% width on Desktop view) */}
      <aside className="w-full lg:w-[20%] min-w-[280px] h-1/3 lg:h-full shrink-0 z-20">
        <VectorControls
          mode={mode}
          setMode={setMode}
          v={v}
          setV={setV}
          k={k}
          setK={setK}
          config={config}
          setConfig={setConfig}
        />
      </aside>

      {/* 2. Right vector plotting viewport (Remaining 80% with visualizer content) */}
      <main className="flex-grow h-2/3 lg:h-full flex flex-col relative bg-[#f1f5f9] z-10 select-none">
        
        {/* Red Pulsating "UDVASH" Logo in the top container */}
        <div className="absolute top-4 right-6 z-50 flex flex-col items-end">
          <div 
            id="udvash-logo"
            onClick={() => setShowLogoHelp(!showLogoHelp)}
            className="text-2xl font-display font-extrabold tracking-widest text-[#ef4444] pulsate-udvash cursor-help select-none flex items-center gap-1.5 hover:scale-105 active:scale-95 transition-transform"
          >
            <span>UDVASH</span>
          </div>
          <span className="text-[9px] font-mono tracking-widest text-slate-400 uppercase pr-0.5">
            Physics Lab
          </span>

          {/* Quick HUD Tooltip on clicking the pulsating Logo */}
          {showLogoHelp && (
            <div className="mt-2 p-3.5 w-68 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-sans shadow-xl backdrop-blur-md animate-in fade-in slide-in-from-top-1 duration-150">
              <div className="flex items-center gap-1.5 text-red-500 font-bold mb-1">
                <Sparkles className="h-3.5 w-3.5" />
                <span>UDVASH Physics Lab</span>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                This laboratory teaches vector scaling. Scalar multiplication changes vector magnitude by <code className="text-orange-600 font-semibold">|k|</code>. 
                If <code className="text-red-500 font-semibold">k &lt; 0</code>, the vector points in the perfect opposite direction.
              </p>
              <button 
                onClick={() => setShowLogoHelp(false)}
                className="mt-2.5 text-[10px] text-blue-600 font-semibold underline hover:text-blue-500 cursor-pointer block font-mono"
              >
                Dismiss Info
              </button>
            </div>
          )}
        </div>

        {/* Floating Quick Action/Guide Banner */}
        <div className="absolute bottom-4 left-6 z-30 pointer-events-auto hidden md:flex items-center gap-2 bg-white/95 backdrop-blur border border-slate-200 shadow-sm px-3.5 py-1.5 rounded-full text-[10px] font-mono text-slate-500">
          <HelpCircle className="h-3.5 w-3.5 text-blue-500" />
          <span>Interactive Vector-Scalar Lab</span>
          <span className="text-slate-300">|</span>
          <span className="text-slate-600">Drag high-contrast node coordinates or rotate 3D viewport</span>
        </div>

        {/* Coordinate Display Stage */}
        <div className="w-full h-full flex items-center justify-center">
          {mode === '2D' ? (
            <VectorPlotter2D
              v={v}
              setV={setV}
              k={k}
              config={config}
            />
          ) : (
            <VectorPlotter3D
              v={v}
              k={k}
              config={config}
            />
          )}
        </div>
      </main>
    </div>
  );
}
