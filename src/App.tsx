/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useEffect, useState } from 'react';
import { CosmicCanvas } from './components/CosmicCanvas';
import { useGameStore, PaletteType, BackgroundStyleType, FpsTargetType, QualityPresetType } from './store/useGameStore';
import { audioManager } from './utils/audioManager';
import { Users, Palette as PaletteIcon, Camera, Activity, Volume2, VolumeX, Image as ImageIcon, Sparkles, ArrowDown, Save, FolderOpen, Maximize, Minimize, Gauge, Sliders, X, Monitor, Cpu, Settings, MousePointer, Radio } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

function FpsCounter() {
  const [fps, setFps] = useState(0);

  useEffect(() => {
    let frameCount = 0;
    let lastTime = performance.now();
    let animationFrameId: number;

    const updateFps = () => {
      const now = performance.now();
      const delta = now - lastTime;
      frameCount++;

      if (delta >= 1000) {
        setFps(Math.round((frameCount * 1000) / delta));
        frameCount = 0;
        lastTime = now;
      }
      animationFrameId = requestAnimationFrame(updateFps);
    };

    animationFrameId = requestAnimationFrame(updateFps);

    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  return (
    <motion.div 
      className="absolute bottom-6 right-6 flex items-center gap-2 bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10 text-xs text-gray-400 font-mono shadow-[0_8px_32px_rgba(0,0,0,0.4)] pointer-events-none"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: "easeOut", delay: 0.5 }}
    >
      <Activity size={14} className={fps < 30 ? 'text-red-400' : 'text-emerald-400'} />
      <span>{fps} FPS</span>
    </motion.div>
  );
}

export default function App() {
  const connect = useGameStore((state) => state.connect);
  const disconnect = useGameStore((state) => state.disconnect);
  const players = useGameStore((state) => state.players);
  const myColor = useGameStore((state) => state.myColor);
  const palette = useGameStore((state) => state.palette);
  const setPalette = useGameStore((state) => state.setPalette);
  const bgStyle = useGameStore((state) => state.bgStyle);
  const setBgStyle = useGameStore((state) => state.setBgStyle);
  const ghostTrail = useGameStore((state) => state.ghostTrail);
  const setGhostTrail = useGameStore((state) => state.setGhostTrail);
  const gravity = useGameStore((state) => state.gravity);
  const setGravity = useGameStore((state) => state.setGravity);
  const particleSpeed = useGameStore((state) => state.particleSpeed);
  const setParticleSpeed = useGameStore((state) => state.setParticleSpeed);
  const fpsTarget = useGameStore((state) => state.fpsTarget);
  const setFpsTarget = useGameStore((state) => state.setFpsTarget);
  const qualityPreset = useGameStore((state) => state.qualityPreset);
  const setQualityPreset = useGameStore((state) => state.setQualityPreset);

  const [isIdle, setIsIdle] = useState(false);

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;

    const resetTimer = () => {
      setIsIdle(false);
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        setIsIdle(true);
      }, 5000);
    };

    // Events indicating user is active
    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'touchmove', 'wheel', 'click'];
    
    events.forEach(event => {
      window.addEventListener(event, resetTimer, { passive: true });
    });

    // Start timer on mount
    resetTimer();

    return () => {
      clearTimeout(timeoutId);
      events.forEach(event => {
        window.removeEventListener(event, resetTimer);
      });
    };
  }, []);

  const palettes: PaletteType[] = ['default', 'fire', 'ocean', 'neon'];
  const bgStyles: BackgroundStyleType[] = ['gradient', 'starfield', 'fluid'];
  const speeds = [0.5, 1, 2, 4];
  
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [autoMood, setAutoMood] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);

  useEffect(() => {
    if (window.innerWidth >= 768) {
      setControlsOpen(true);
    }
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable fullscreen: ${err.message}`);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  const cycleSpeed = () => {
    const nextIdx = (speeds.indexOf(particleSpeed) + 1) % speeds.length;
    setParticleSpeed(speeds[nextIdx] || 1);
  };

  const cyclePalette = () => {
    const nextIdx = (palettes.indexOf(palette) + 1) % palettes.length;
    setPalette(palettes[nextIdx]);
  };

  const cycleBgStyle = () => {
    const nextIdx = (bgStyles.indexOf(bgStyle) + 1) % bgStyles.length;
    setBgStyle(bgStyles[nextIdx]);
  };

  useEffect(() => {
    if (!autoMood) return;
    
    const interval = setInterval(() => {
      setPalette(palettes[(palettes.indexOf(useGameStore.getState().palette) + 1) % palettes.length]);
      setBgStyle(bgStyles[(bgStyles.indexOf(useGameStore.getState().bgStyle) + 1) % bgStyles.length]);
    }, 15000); // 15 seconds

    return () => clearInterval(interval);
  }, [autoMood]);

  const captureCanvas = () => {
    const canvas = document.querySelector('canvas');
    if (canvas) {
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = 'cosmic-flow-capture.png';
      link.href = dataUrl;
      link.click();
    }
  };

  const toggleAudio = () => {
    audioManager.toggle();
    setAudioEnabled(audioManager.enabled);
  };

  const savePreset = () => {
    const preset = {
      palette,
      bgStyle,
      gravity,
      ghostTrail,
      autoMood,
      particleSpeed,
      fpsTarget,
      qualityPreset
    };
    localStorage.setItem('cosmicFlowPreset', JSON.stringify(preset));
    
    // Optional: visual feedback
    const btn = document.getElementById('save-preset-btn');
    if (btn) {
      btn.style.color = '#4ade80'; // emerald-400
      setTimeout(() => btn.style.color = '', 1000);
    }
  };

  const loadPreset = () => {
    const saved = localStorage.getItem('cosmicFlowPreset');
    if (saved) {
      try {
        const preset = JSON.parse(saved);
        if (preset.palette) setPalette(preset.palette);
        if (preset.bgStyle) setBgStyle(preset.bgStyle);
        if (preset.gravity !== undefined) setGravity(preset.gravity);
        if (preset.ghostTrail !== undefined) setGhostTrail(preset.ghostTrail);
        if (preset.autoMood !== undefined) setAutoMood(preset.autoMood);
        if (preset.particleSpeed !== undefined) setParticleSpeed(preset.particleSpeed);
        if (preset.fpsTarget !== undefined) setFpsTarget(preset.fpsTarget);
        if (preset.qualityPreset !== undefined) setQualityPreset(preset.qualityPreset);
        
        // Optional: visual feedback
        const btn = document.getElementById('load-preset-btn');
        if (btn) {
          btn.style.color = '#4ade80'; // emerald-400
          setTimeout(() => btn.style.color = '', 1000);
        }
      } catch (e) {
        console.error("Failed to load preset", e);
      }
    }
  };

  useEffect(() => {
    connect();
    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  const playerCount = Object.keys(players).length + 1;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-black text-gray-200 font-sans selection:bg-cyan-500/30">
      <CosmicCanvas />
      
      {/* UI Overlay */}
      <div className="absolute top-0 left-0 w-full h-full p-4 sm:p-6 pointer-events-none flex flex-col md:flex-row justify-between items-start z-10 overflow-y-auto md:overflow-hidden select-none">
        <motion.div 
          className="space-y-2 sm:space-y-3 pointer-events-auto"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut", delay: 0.2 }}
        >
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-cyan-300 to-emerald-300 bg-[length:200%_auto] animate-gradient-x font-display">
            Cosmic Flow
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 max-w-[280px] sm:max-w-xs leading-relaxed border-l-2 border-cyan-500/30 pl-3">
            <span className="hidden sm:inline">Move cursor / drag to spawn particles.<br/></span>
            <span className="text-white font-medium">Tap / Click</span> for attractor.<br/>
            <span className="text-white font-medium">Double-tap / Spacebar</span> for repulsor.
          </p>
          
          {myColor && (
            <motion.div 
              className="flex items-center gap-2 mt-2 sm:mt-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
            >
              <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full shadow-[0_0_10px_rgba(255,255,255,0.5)]" style={{ backgroundColor: myColor }} />
              <span className="text-[10px] sm:text-xs text-gray-400 uppercase tracking-wider font-semibold">Your Cosmic Core</span>
            </motion.div>
          )}
        </motion.div>

        <motion.div 
          className="flex flex-col items-end gap-3 pointer-events-auto w-full md:w-auto mt-4 md:mt-0"
          initial="hidden"
          animate="visible"
          variants={{
            hidden: { opacity: 0, y: 15 },
            visible: { 
              opacity: 1, 
              y: 0,
              transition: { 
                duration: 0.6, 
                ease: "easeOut", 
                delay: 0.2
              }
            }
          }}
        >
          <div className="flex items-center gap-2 w-full md:w-auto justify-end">
            <motion.div 
              className="flex items-center gap-2 h-10 sm:h-11 bg-black/40 backdrop-blur-xl px-4 rounded-full border border-white/10 border-t-white/20 shadow-[0_8px_32px_rgba(0,0,0,0.4)]"
            >
              <Users size={15} className="text-cyan-400 animate-pulse" />
              <span className="text-xs sm:text-sm font-semibold tracking-wide text-cyan-100">{playerCount} {playerCount === 1 ? 'Player' : 'Players'}</span>
            </motion.div>

            <motion.button 
              whileHover={{ scale: 1.05, boxShadow: "0 0 15px rgba(99, 102, 241, 0.4)" }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setControlsOpen(!controlsOpen)}
              className="flex items-center gap-2 bg-indigo-500/20 hover:bg-indigo-500/35 text-indigo-200 transition-all backdrop-blur-xl h-10 sm:h-11 px-4 rounded-full border border-indigo-500/40 shadow-[0_8px_32px_rgba(0,0,0,0.4)] cursor-pointer outline-none text-xs sm:text-sm font-semibold"
              title={controlsOpen ? "Hide Controls" : "Show Controls"}
            >
              {controlsOpen ? <X size={15} className="text-indigo-400" /> : <Sliders size={15} className="text-indigo-400" />}
              <span>{controlsOpen ? 'Close Menu' : 'Controls'}</span>
            </motion.button>
          </div>
          
          {controlsOpen && (
            <motion.div 
              className="w-full md:w-80 bg-black/65 backdrop-blur-2xl rounded-2xl border border-white/10 p-4 shadow-[0_16px_48px_rgba(0,0,0,0.7)] max-h-[60vh] md:max-h-[75vh] overflow-y-auto pointer-events-auto flex flex-col gap-4 text-left select-none [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-black/10 [&::-webkit-scrollbar-thumb]:bg-white/10 hover:[&::-webkit-scrollbar-thumb]:bg-white/20 [&::-webkit-scrollbar-thumb]:rounded-full"
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
            >
              {/* Category 1: Performance Console */}
              <div className="space-y-2.5 pb-3 border-b border-white/5">
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-indigo-300 uppercase tracking-widest">
                  <Cpu size={12} />
                  <span>Engine Control</span>
                </div>
                
                {/* FPS Selector */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                    <span className="flex items-center gap-1"><Monitor size={11} className="text-cyan-400" /> Target Frame Rate</span>
                    <span className="text-cyan-300 font-mono text-[10px]">{fpsTarget === 'unlimited' ? 'Max' : `${fpsTarget} FPS`}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1 bg-black/40 p-1 rounded-lg border border-white/5">
                    {(['unlimited', 60, 30] as const).map((target) => (
                      <button
                        key={target}
                        onClick={() => setFpsTarget(target)}
                        className={`py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                          fpsTarget === target
                            ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shadow-[0_0_10px_rgba(99,102,241,0.2)]'
                            : 'text-gray-400 hover:text-white border border-transparent'
                        }`}
                      >
                        {target === 'unlimited' ? 'Max' : `${target} FPS`}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quality Preset Selector */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                    <span className="flex items-center gap-1"><Settings size={11} className="text-cyan-400" /> Simulation Density</span>
                    <span className="text-cyan-300 font-mono text-[10px] capitalize">{qualityPreset}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1 bg-black/40 p-1 rounded-lg border border-white/5">
                    {(['performance', 'balanced', 'cinematic'] as const).map((preset) => (
                      <button
                        key={preset}
                        onClick={() => setQualityPreset(preset)}
                        className={`py-1 text-[10px] sm:text-xs font-semibold rounded-md transition-all cursor-pointer capitalize ${
                          qualityPreset === preset
                            ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shadow-[0_0_10px_rgba(99,102,241,0.2)]'
                            : 'text-gray-400 hover:text-white border border-transparent'
                        }`}
                        title={
                          preset === 'performance' ? 'Fewer particles, trails and collision calculations' :
                          preset === 'balanced' ? 'Moderate particles and optimal collision calculations' :
                          'Maximum particles, long glowing trails, full interactive physics'
                        }
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Category 2: Aesthetics */}
              <div className="space-y-2 pb-3 border-b border-white/5">
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-indigo-300 uppercase tracking-widest">
                  <PaletteIcon size={12} />
                  <span>Visual Aesthetics</span>
                </div>

                <div className="space-y-2">
                  {/* Theme Button */}
                  <button 
                    onClick={cyclePalette}
                    className="flex items-center justify-between w-full bg-black/40 hover:bg-black/50 text-white transition-colors h-9 px-3 rounded-lg border border-white/10 text-xs font-medium cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <PaletteIcon size={14} className="text-cyan-400" />
                      <span>Color Palette</span>
                    </span>
                    <span className="text-gray-400 capitalize bg-white/5 px-2 py-0.5 rounded text-[10px]">{palette}</span>
                  </button>

                  {/* BG Style Button */}
                  <button 
                    onClick={cycleBgStyle}
                    className="flex items-center justify-between w-full bg-black/40 hover:bg-black/50 text-white transition-colors h-9 px-3 rounded-lg border border-white/10 text-xs font-medium cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <ImageIcon size={14} className="text-cyan-400" />
                      <span>Space Layer</span>
                    </span>
                    <span className="text-gray-400 capitalize bg-white/5 px-2 py-0.5 rounded text-[10px]">{bgStyle}</span>
                  </button>

                  {/* Auto Mood Button */}
                  <button 
                    onClick={() => setAutoMood(!autoMood)}
                    className={`flex items-center justify-between w-full transition-all h-9 px-3 rounded-lg border text-xs font-medium cursor-pointer ${
                      autoMood 
                        ? 'bg-cyan-950/40 hover:bg-cyan-900/40 border-cyan-500/35 text-cyan-200 shadow-[0_0_10px_rgba(34,211,238,0.15)]' 
                        : 'bg-black/40 hover:bg-black/50 border-white/10 text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Sparkles size={14} className="text-cyan-400" />
                      <span>Dynamic Auto-Mood</span>
                    </span>
                    <span className={`text-[10px] px-2 py-0.5 rounded ${autoMood ? 'bg-cyan-400/20 text-cyan-300' : 'bg-white/5 text-gray-400'}`}>
                      {autoMood ? 'ON' : 'OFF'}
                    </span>
                  </button>

                  {/* Ghost Trail Button */}
                  <button 
                    onClick={() => setGhostTrail(!ghostTrail)}
                    className={`flex items-center justify-between w-full transition-all h-9 px-3 rounded-lg border text-xs font-medium cursor-pointer ${
                      ghostTrail 
                        ? 'bg-cyan-950/40 hover:bg-cyan-900/40 border-cyan-500/35 text-cyan-200 shadow-[0_0_10px_rgba(34,211,238,0.15)]' 
                        : 'bg-black/40 hover:bg-black/50 border-white/10 text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Activity size={14} className="text-cyan-400" />
                      <span>Ethereal Trails</span>
                    </span>
                    <span className={`text-[10px] px-2 py-0.5 rounded ${ghostTrail ? 'bg-cyan-400/20 text-cyan-300' : 'bg-white/5 text-gray-400'}`}>
                      {ghostTrail ? 'ON' : 'OFF'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Category 3: Simulation Physics */}
              <div className="space-y-2 pb-3 border-b border-white/5">
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-indigo-300 uppercase tracking-widest">
                  <Gauge size={12} />
                  <span>Physics Dynamics</span>
                </div>

                <div className="space-y-2">
                  {/* Speed Button */}
                  <button 
                    onClick={cycleSpeed}
                    className="flex items-center justify-between w-full bg-black/40 hover:bg-black/50 text-white transition-colors h-9 px-3 rounded-lg border border-white/10 text-xs font-medium cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Gauge size={14} className="text-cyan-400" />
                      <span>Flow Velocity</span>
                    </span>
                    <span className="text-cyan-300 font-mono bg-white/5 px-2 py-0.5 rounded text-[10px]">{particleSpeed}x</span>
                  </button>

                  {/* Gravity Button */}
                  <button 
                    onClick={() => setGravity(!gravity)}
                    className={`flex items-center justify-between w-full transition-all h-9 px-3 rounded-lg border text-xs font-medium cursor-pointer ${
                      gravity 
                        ? 'bg-cyan-950/40 hover:bg-cyan-900/40 border-cyan-500/35 text-cyan-200 shadow-[0_0_10px_rgba(34,211,238,0.15)]' 
                        : 'bg-black/40 hover:bg-black/50 border-white/10 text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <ArrowDown size={14} className="text-cyan-400" />
                      <span>Gravity Stream</span>
                    </span>
                    <span className={`text-[10px] px-2 py-0.5 rounded ${gravity ? 'bg-cyan-400/20 text-cyan-300' : 'bg-white/5 text-gray-400'}`}>
                      {gravity ? 'ON' : 'OFF'}
                    </span>
                  </button>

                  {/* Audio Button */}
                  <button 
                    onClick={toggleAudio}
                    className={`flex items-center justify-between w-full transition-all h-9 px-3 rounded-lg border text-xs font-medium cursor-pointer ${
                      audioEnabled 
                        ? 'bg-cyan-950/40 hover:bg-cyan-900/40 border-cyan-500/35 text-cyan-200 shadow-[0_0_10px_rgba(34,211,238,0.15)]' 
                        : 'bg-black/40 hover:bg-black/50 border-white/10 text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      {audioEnabled ? <Volume2 size={14} className="text-cyan-400" /> : <VolumeX size={14} className="text-gray-400" />}
                      <span>Synth Harmonics</span>
                    </span>
                    <span className={`text-[10px] px-2 py-0.5 rounded ${audioEnabled ? 'bg-cyan-400/20 text-cyan-300' : 'bg-white/5 text-gray-400'}`}>
                      {audioEnabled ? 'ON' : 'OFF'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Category 4: Save, Restore, Export */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-indigo-300 uppercase tracking-widest">
                  <Camera size={12} />
                  <span>State & Export</span>
                </div>

                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    {/* Save State */}
                    <button 
                      id="save-preset-btn"
                      onClick={savePreset}
                      className="flex items-center justify-center gap-1.5 bg-black/40 hover:bg-black/50 text-white transition-all h-9 rounded-lg border border-white/10 text-xs font-medium cursor-pointer"
                    >
                      <Save size={13} className="text-cyan-400" />
                      <span>Save State</span>
                    </button>
                    {/* Load State */}
                    <button 
                      id="load-preset-btn"
                      onClick={loadPreset}
                      className="flex items-center justify-center gap-1.5 bg-black/40 hover:bg-black/50 text-white transition-all h-9 rounded-lg border border-white/10 text-xs font-medium cursor-pointer"
                    >
                      <FolderOpen size={13} className="text-cyan-400" />
                      <span>Load State</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {/* Capture */}
                    <button 
                      onClick={captureCanvas}
                      className="flex items-center justify-center gap-1.5 bg-black/40 hover:bg-black/50 text-white transition-all h-9 rounded-lg border border-white/10 text-xs font-medium cursor-pointer"
                    >
                      <Camera size={13} className="text-cyan-400" />
                      <span>Capture png</span>
                    </button>
                    {/* Fullscreen */}
                    <button 
                      onClick={toggleFullscreen}
                      className="flex items-center justify-center gap-1.5 bg-black/40 hover:bg-black/50 text-white transition-all h-9 rounded-lg border border-white/10 text-xs font-medium cursor-pointer"
                    >
                      {isFullscreen ? <Minimize size={13} className="text-cyan-400" /> : <Maximize size={13} className="text-cyan-400" />}
                      <span>{isFullscreen ? 'Exit Full' : 'Fullscreen'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </motion.div>
      </div>
      
      <AnimatePresence>
        {isIdle && (
          <motion.div
            className="absolute inset-0 flex items-center justify-center p-4 bg-black/30 backdrop-blur-[1px] pointer-events-none z-50 select-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
          >
            <motion.div
              className="w-full max-w-sm sm:max-w-md bg-zinc-950/85 backdrop-blur-2xl rounded-2xl border border-cyan-500/30 p-5 sm:p-6 shadow-[0_0_50px_rgba(34,211,238,0.15)] flex flex-col gap-4 text-left pointer-events-auto"
              initial={{ scale: 0.92, y: 15 }}
              animate={{ 
                scale: 1, 
                y: 0,
                boxShadow: [
                  "0 0 30px rgba(34,211,238,0.1)",
                  "0 0 50px rgba(99,102,241,0.22)",
                  "0 0 30px rgba(34,211,238,0.1)"
                ]
              }}
              exit={{ scale: 0.92, y: 15 }}
              transition={{ 
                scale: { type: "spring", damping: 25, stiffness: 120 },
                boxShadow: { repeat: Infinity, duration: 4, ease: "easeInOut" }
              }}
            >
              {/* Header */}
              <div className="flex items-center gap-2.5 pb-2.5 border-b border-white/10">
                <div className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-cyan-500"></span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest leading-none">Quantum Portal</span>
                  <span className="text-xs sm:text-sm font-semibold text-white tracking-tight">Cosmic Interaction Guide</span>
                </div>
              </div>

              {/* Instructions */}
              <div className="flex flex-col gap-3.5">
                <div className="flex items-start gap-3">
                  <div className="p-1.5 bg-indigo-500/10 border border-indigo-500/20 rounded-lg text-indigo-400 mt-0.5 flex-shrink-0">
                    <MousePointer size={16} />
                  </div>
                  <div>
                    <h4 className="text-[11px] font-bold text-gray-200 uppercase tracking-wide">1. Flow Stream</h4>
                    <p className="text-[11px] text-gray-400 mt-0.5 leading-relaxed">
                      Hover, move, or drag across the screen to release cascading streams of beautiful glowing stardust.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="p-1.5 bg-cyan-500/10 border border-cyan-500/20 rounded-lg text-cyan-400 mt-0.5 flex-shrink-0">
                    <Radio size={16} className="animate-pulse" />
                  </div>
                  <div>
                    <h4 className="text-[11px] font-bold text-gray-200 uppercase tracking-wide">2. Attractor Gravity</h4>
                    <p className="text-[11px] text-gray-400 mt-0.5 leading-relaxed">
                      Click or tap anywhere to create a high-density gravity well that pulls all particles toward your touch.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="p-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-emerald-400 mt-0.5 flex-shrink-0">
                    <Sparkles size={16} />
                  </div>
                  <div>
                    <h4 className="text-[11px] font-bold text-gray-200 uppercase tracking-wide">3. Shockwave Repulsor</h4>
                    <p className="text-[11px] text-gray-400 mt-0.5 leading-relaxed">
                      Press <kbd className="px-1.5 py-0.5 bg-white/10 border border-white/20 rounded font-mono text-[9px] text-white">Space</kbd> or double-tap to release a kinetic blast pushing particles away.
                    </p>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between pt-2.5 border-t border-white/5 text-[9px] text-gray-500 font-medium tracking-wide">
                <span>ACTIVE SIMULATION</span>
                <span className="animate-pulse text-cyan-400 font-bold uppercase tracking-wider">Move Mouse to Close</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <FpsCounter />
    </div>
  );
}
