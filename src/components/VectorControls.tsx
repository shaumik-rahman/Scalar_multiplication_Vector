/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Eye, 
  EyeOff, 
  Plus, 
  Minus,
  Maximize2,
  Info
} from 'lucide-react';
import { DimensionMode, Vector3D, ConfigOptions } from '../types';

interface VectorControlsProps {
  mode: DimensionMode;
  setMode: (mode: DimensionMode) => void;
  v: Vector3D;
  setV: (updater: Vector3D | ((prev: Vector3D) => Vector3D)) => void;
  k: number;
  setK: React.Dispatch<React.SetStateAction<number>>;
  config: ConfigOptions;
  setConfig: (updater: ConfigOptions | ((prev: ConfigOptions) => ConfigOptions)) => void;
}

export default function VectorControls({
  mode,
  setMode,
  v,
  setV,
  k,
  setK,
  config,
  setConfig,
}: VectorControlsProps) {
  const [isSweeping, setIsSweeping] = React.useState(false);
  const sweepIntervalRef = useRef<number | null>(null);
  const sweepDirRef = useRef<number>(1); // 1 for increasing, -1 for decreasing

  // Calculated properties
  const originalMag = Math.sqrt(v.x * v.x + v.y * v.y + (mode === '3D' ? v.z * v.z : 0));
  const resultantV = {
    x: Number((v.x * k).toFixed(2)),
    y: Number((v.y * k).toFixed(2)),
    z: mode === '3D' ? Number((v.z * k).toFixed(2)) : 0,
  };
  const resultantMag = Math.abs(originalMag * k);

  const keyPresets = [-2.0, -1.0, -0.5, 0.0, 0.5, 1.0, 1.5, 2.0];

  // Scalar sweeping (animate scalar product changing)
  useEffect(() => {
    if (isSweeping) {
      const step = 0.03;
      const minK = -2.5;
      const maxK = 2.5;

      sweepIntervalRef.current = window.setInterval(() => {
        setK((prev) => {
          let next = prev + step * sweepDirRef.current;
          if (next >= maxK) {
            next = maxK;
            sweepDirRef.current = -1;
          } else if (next <= minK) {
            next = minK;
            sweepDirRef.current = 1;
          }
          return Number(next.toFixed(3));
        });
      }, 30) as unknown as number;
    } else {
      if (sweepIntervalRef.current) {
        clearInterval(sweepIntervalRef.current);
        sweepIntervalRef.current = null;
      }
    }

    return () => {
      if (sweepIntervalRef.current) {
        clearInterval(sweepIntervalRef.current);
      }
    };
  }, [isSweeping, setK]);

  const handleComponentChange = (axis: 'x' | 'y' | 'z', value: number) => {
    // Clamp coordinates to practical grid boundaries (-10 to 10)
    const clamped = Math.min(10, Math.max(-10, value));
    setV((prev) => ({
      ...prev,
      [axis]: Number(clamped.toFixed(1)),
    }));
  };

  const incrementComponent = (axis: 'x' | 'y' | 'z', amount: number) => {
    setV((prev) => {
      const val = prev[axis] + amount;
      const clamped = Math.min(10, Math.max(-10, val));
      return {
        ...prev,
        [axis]: Number(clamped.toFixed(1)),
      };
    });
  };

  // Explanation strings depending on 'k' value
  let scalingDescription = '';
  if (k === 0) {
    scalingDescription = 'The scalar is zero. The resulting vector becomes a null (zero) vector with zero magnitude and undefined direction.';
  } else if (k === 1) {
    scalingDescription = 'The scalar is 1. The vector remains completely unchanged in both magnitude and direction.';
  } else if (k === -1) {
    scalingDescription = 'The scalar is -1. The magnitude remains identical, but the vector is perfectly reversed in direction.';
  } else if (k > 1) {
    scalingDescription = `The vector's magnitude scales up by ${k.toFixed(2)}x, keeping the exact same pointing direction (dilation/stretching).`;
  } else if (k > 0 && k < 1) {
    scalingDescription = `The vector's magnitude reduces to ${k.toFixed(2)}x of original, keeping the same pointing direction (compression/shrinking).`;
  } else if (k < -1) {
    scalingDescription = `The magnitude scales up by ${Math.abs(k).toFixed(2)}x, and the direction is fully reversed (reversal with dilation).`;
  } else {
    scalingDescription = `The magnitude shrinks to ${Math.abs(k).toFixed(2)}x of original, and the direction is fully reversed (reversal with compression).`;
  }

  return (
    <div className="flex flex-col h-full bg-white border-r border-[#e2e8f0] text-slate-700 select-none overflow-y-auto">
      {/* Sidebar Header */}
      <div className="p-5 border-b border-[#e2e8f0] shrink-0">
        <h1 className="text-xl font-display font-extrabold tracking-tight text-slate-800 flex items-center gap-2">
          <Maximize2 className="h-5 w-5 text-blue-600" />
          <span>Vector Lab</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">Multiplication Laboratory</p>
      </div>

      {/* Case Selector Tabs */}
      <div className="p-4 py-2 shrink-0">
        <label className="text-[10px] font-mono font-bold tracking-wider text-slate-500 block mb-2 uppercase">
          DIMENSION CASE
        </label>
        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
          <button
            id="mode-tab-2d"
            onClick={() => setMode('2D')}
            className={`py-1.5 text-xs font-semibold rounded transition-all cursor-pointer ${
              mode === '2D'
                ? 'bg-white text-slate-800 shadow-sm border-b-2 border-blue-600'
                : 'text-slate-500 hover:text-slate-850 hover:bg-white/40'
            }`}
          >
            2D Case (x, y)
          </button>
          <button
            id="mode-tab-3d"
            onClick={() => setMode('3D')}
            className={`py-1.5 text-xs font-semibold rounded transition-all cursor-pointer ${
              mode === '3D'
                ? 'bg-white text-slate-800 shadow-sm border-b-2 border-orange-600'
                : 'text-slate-500 hover:text-slate-850 hover:bg-white/40'
            }`}
          >
            3D Case (x, y, z)
          </button>
        </div>
      </div>

      {/* Vector Coordinates Input Section */}
      <div className="p-4 space-y-4 border-b border-slate-100 shrink-0">
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-[10px] font-mono font-bold tracking-wider text-slate-500 uppercase">
              VECTOR COMPONENTS (v)
            </label>
            <span className="text-[10px] text-blue-600 font-mono">Range: -10 to 10</span>
          </div>

          <div className="space-y-3">
            {/* Component X */}
            <div className="flex items-center gap-3 bg-slate-50 p-2 rounded-lg border border-slate-200">
              <span className="text-xs font-mono font-bold text-blue-600 w-6">v_x:</span>
              <button
                id="dec-vx"
                type="button"
                onClick={() => incrementComponent('x', -0.5)}
                className="p-1 rounded bg-white hover:bg-slate-100 border border-slate-200 cursor-pointer text-slate-600"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <input
                id="input-vx"
                type="number"
                step="0.5"
                min="-10"
                max="10"
                value={v.x}
                onChange={(e) => handleComponentChange('x', parseFloat(e.target.value) || 0)}
                className="w-full text-center bg-white border border-slate-200 rounded py-1 px-2 text-sm font-mono text-slate-800 focus:outline-none focus:border-blue-500"
              />
              <button
                id="inc-vx"
                type="button"
                onClick={() => incrementComponent('x', 0.5)}
                className="p-1 rounded bg-white hover:bg-slate-100 border border-slate-200 cursor-pointer text-slate-600"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Component Y */}
            <div className="flex items-center gap-3 bg-slate-50 p-2 rounded-lg border border-slate-200">
              <span className="text-xs font-mono font-bold text-emerald-600 w-6">v_y:</span>
              <button
                id="dec-vy"
                type="button"
                onClick={() => incrementComponent('y', -0.5)}
                className="p-1 rounded bg-white hover:bg-slate-100 border border-slate-200 cursor-pointer text-slate-600"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <input
                id="input-vy"
                type="number"
                step="0.5"
                min="-10"
                max="10"
                value={v.y}
                onChange={(e) => handleComponentChange('y', parseFloat(e.target.value) || 0)}
                className="w-full text-center bg-white border border-slate-200 rounded py-1 px-2 text-sm font-mono text-slate-800 focus:outline-none focus:border-emerald-500"
              />
              <button
                id="inc-vy"
                type="button"
                onClick={() => incrementComponent('y', 0.5)}
                className="p-1 rounded bg-white hover:bg-slate-100 border border-slate-200 cursor-pointer text-slate-600"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Component Z (Only rendered in 3D mode) */}
            {mode === '3D' && (
              <div className="flex items-center gap-3 bg-slate-50 p-2 rounded-lg border border-slate-200">
                <span className="text-xs font-mono font-bold text-pink-600 w-6">v_z:</span>
                <button
                  id="dec-vz"
                  type="button"
                  onClick={() => incrementComponent('z', -0.5)}
                  className="p-1 rounded bg-white hover:bg-slate-100 border border-slate-200 cursor-pointer text-slate-600"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <input
                  id="input-vz"
                  type="number"
                  step="0.5"
                  min="-10"
                  max="10"
                  value={v.z}
                  onChange={(e) => handleComponentChange('z', parseFloat(e.target.value) || 0)}
                  className="w-full text-center bg-white border border-slate-200 rounded py-1 px-2 text-sm font-mono text-slate-800 focus:outline-none focus:border-pink-500"
                />
                <button
                  id="inc-vz"
                  type="button"
                  onClick={() => incrementComponent('z', 0.5)}
                  className="p-1 rounded bg-white hover:bg-slate-100 border border-slate-200 cursor-pointer text-slate-600"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Scalar Input & Animation Section */}
      <div className="p-4 space-y-4 border-b border-slate-100 shrink-0">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[10px] font-mono font-bold tracking-wider text-slate-500 uppercase">
              SCALAR VALUE (k)
            </label>
            <div className="flex items-center gap-1">
              <button
                id="toggle-sweep"
                onClick={() => setIsSweeping(!isSweeping)}
                title={isSweeping ? 'Pause scalar sweep' : 'Animate scalar sweep'}
                className={`p-1.5 rounded transition-colors cursor-pointer ${
                  isSweeping ? 'bg-[#ef4444] text-white hover:bg-red-600' : 'bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {isSweeping ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
              <button
                id="reset-k"
                onClick={() => {
                  setIsSweeping(false);
                  setK(1.5);
                }}
                title="Reset Scalar k to Default"
                className="p-1.5 rounded bg-slate-50 text-slate-500 hover:text-slate-800 border border-slate-200 hover:bg-slate-100 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Range Slider and Number Input */}
          <div className="grid grid-cols-5 gap-3 items-center">
            <input
              id="scalar-slider"
              type="range"
              min="-2.5"
              max="2.5"
              step="0.05"
              value={k}
              onChange={(e) => {
                setIsSweeping(false);
                setK(parseFloat(e.target.value));
              }}
              className="col-span-3 h-1.5 bg-slate-200 rounded-lg cursor-pointer accent-[#f97316]"
            />
            <input
              id="input-scalar"
              type="number"
              step="0.05"
              min="-3"
              max="3"
              value={k}
              onChange={(e) => {
                setIsSweeping(false);
                const val = parseFloat(e.target.value);
                setK(isNaN(val) ? 1 : Math.min(3, Math.max(-3, val)));
              }}
              className="col-span-2 text-center bg-white border border-slate-200 rounded py-1 px-1 text-sm font-mono text-orange-600 font-semibold focus:outline-none focus:border-orange-500"
            />
          </div>

          {/* Quick Config Preset Multipliers */}
          <div className="mt-3">
            <span className="text-[9px] font-mono font-bold text-slate-400 block mb-1.5">PRESETS</span>
            <div className="grid grid-cols-4 gap-1">
              {keyPresets.map((val) => (
                <button
                  id={`preset-${val}`}
                  key={val}
                  type="button"
                  onClick={() => {
                    setIsSweeping(false);
                    setK(val);
                  }}
                  className={`py-1 px-0.5 text-[10px] font-mono rounded transition-colors cursor-pointer ${
                    k === val
                      ? 'bg-[#0f172a] text-white font-bold'
                      : 'bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {val >= 0 ? `+${val.toFixed(1)}` : val.toFixed(1)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Toggles & View Controls */}
      <div className="p-4 border-b border-slate-100 space-y-2.5 shrink-0 bg-slate-50/50">
        <label className="text-[10px] font-mono font-bold tracking-wider text-slate-500 block uppercase">
          DISPLAY LAYOUT
        </label>

        {/* Toggle Grid */}
        <button
          id="toggle-grid"
          type="button"
          onClick={() => setConfig((prev) => ({ ...prev, showGrid: !prev.showGrid }))}
          className="flex items-center justify-between w-full text-left text-xs bg-white p-2 rounded border border-slate-200 hover:border-slate-350 cursor-pointer shadow-xs"
        >
          <span className="text-slate-600 font-medium">Coordinate Grid Lines</span>
          {config.showGrid ? (
            <span className="text-blue-600 font-mono text-[10px] flex items-center gap-1 font-bold">
              <Eye className="h-3 w-3" /> ON
            </span>
          ) : (
            <span className="text-slate-400 font-mono text-[10px] flex items-center gap-1">
              <EyeOff className="h-3 w-3" /> OFF
            </span>
          )}
        </button>

        {/* Toggle Original Components */}
        <button
          id="toggle-components-original"
          type="button"
          onClick={() => setConfig((prev) => ({ ...prev, showOriginalComponents: !prev.showOriginalComponents }))}
          className="flex items-center justify-between w-full text-left text-xs bg-white p-2 rounded border border-slate-200 hover:border-slate-350 cursor-pointer shadow-xs"
        >
          <span className="text-slate-600 font-medium">Original Components (v)</span>
          {config.showOriginalComponents ? (
            <span className="text-blue-600 font-mono text-[10px] flex items-center gap-1 font-bold">
              <Eye className="h-3 w-3" /> ON
            </span>
          ) : (
            <span className="text-slate-400 font-mono text-[10px] flex items-center gap-1">
              <EyeOff className="h-3 w-3" /> OFF
            </span>
          )}
        </button>

        {/* Toggle Resultant Components */}
        <button
          id="toggle-components-resultant"
          type="button"
          onClick={() => setConfig((prev) => ({ ...prev, showResultantComponents: !prev.showResultantComponents }))}
          className="flex items-center justify-between w-full text-left text-xs bg-white p-2 rounded border border-slate-200 hover:border-slate-350 cursor-pointer shadow-xs"
        >
          <span className="text-slate-600 font-medium">Resultant Components (k·v)</span>
          {config.showResultantComponents ? (
            <span className="text-orange-600 font-mono text-[10px] flex items-center gap-1 font-bold">
              <Eye className="h-3 w-3" /> ON
            </span>
          ) : (
            <span className="text-slate-400 font-mono text-[10px] flex items-center gap-1">
              <EyeOff className="h-3 w-3" /> OFF
            </span>
          )}
        </button>

        {/* Rotation for 3D */}
        {mode === '3D' && (
          <button
            id="toggle-rotate"
            type="button"
            onClick={() => setConfig((prev) => ({ ...prev, autoRotate: !prev.autoRotate }))}
            className="flex items-center justify-between w-full text-left text-xs bg-white p-2 rounded border border-slate-200 hover:border-slate-350 cursor-pointer shadow-xs"
          >
            <span className="text-slate-600 font-medium">Orbit Auto-Rotation</span>
            {config.autoRotate ? (
              <span className="text-pink-600 font-mono text-[10px] flex items-center gap-1 font-bold">
                <Eye className="h-3 w-3" /> ON
              </span>
            ) : (
              <span className="text-slate-400 font-mono text-[10px] flex items-center gap-1">
                <EyeOff className="h-3 w-3" /> OFF
              </span>
            )}
          </button>
        )}
      </div>

      {/* Analytical Calculations and Equations Output */}
      <div className="p-4 flex-grow space-y-4">
        <label className="text-[10px] font-mono font-bold tracking-wider text-slate-500 block mb-1 uppercase">
          SIMULATION OUTCOME
        </label>

        {/* Mathematical Expression (Result Card style) */}
        <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-sm space-y-2">
          <div className="text-[9px] font-mono text-slate-400 flex justify-between uppercase font-bold">
            <span>Calculated Result</span>
          </div>
          <div className="font-mono text-xs text-slate-700 space-y-1.5 pt-1 border-t border-slate-100 leading-relaxed">
            <div>
              <span className="text-blue-600 font-semibold text-xs">v</span> = (
              <span className="text-blue-600">{v.x.toFixed(1)}</span>)î + (
              <span className="text-emerald-600">{v.y.toFixed(1)}</span>)ĵ
              {mode === '3D' && <> + (<span className="text-pink-600">{v.z.toFixed(1)}</span>)k̂</>}
            </div>
            <div className="text-slate-400 text-[10px] flex items-center gap-1.5">
              <span>Scalar value:</span> 
              <span className="text-orange-600 font-bold">k = {k.toFixed(2)}</span>
            </div>
            <div className="pt-2 border-t border-slate-100 text-sm text-orange-600 font-bold">
              <span>k·v</span> = (
              <span className="text-orange-600">{resultantV.x.toFixed(1)}</span>)î + (
              <span className="text-orange-600">{resultantV.y.toFixed(1)}</span>)ĵ
              {mode === '3D' && <> + (<span className="text-orange-600">{resultantV.z.toFixed(1)}</span>)k̂</>}
            </div>
          </div>
        </div>

        {/* Magnitudes comparison */}
        <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs space-y-2 font-mono text-xs">
          <div className="flex justify-between items-center text-slate-500">
            <span>Original Magnitude |v|:</span>
            <span className="text-blue-600 font-bold">{originalMag.toFixed(3)}</span>
          </div>
          <div className="flex justify-between items-center text-slate-500 pt-1.5 border-t border-slate-100">
            <span>Scaled Magnitude |k·v|:</span>
            <span className="text-orange-600 font-extrabold">{resultantMag.toFixed(3)}</span>
          </div>
        </div>

        {/* Educational Physics Insight Card */}
        <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 leading-relaxed text-xs text-slate-600">
          <div className="flex items-center gap-1.5 text-slate-800 font-bold mb-1 font-mono uppercase text-[9px] tracking-wider">
            <Info className="h-3.5 w-3.5 text-slate-500" />
            <span>Geometric Insight</span>
          </div>
          <p className="text-slate-500 mt-1 pr-1">
            {scalingDescription}
          </p>
        </div>
      </div>
    </div>
  );
}
