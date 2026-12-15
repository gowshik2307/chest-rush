import React, { createContext, useContext, useEffect, useState } from 'react';
import { soundManager } from '../assets/soundManager';

const SettingsContext = createContext(null);

const VISUAL_STORAGE_KEY = 'chest_rush_visual_settings';

export function SettingsProvider({ children }) {
  const [soundSettings, setSoundSettings] = useState(() => soundManager.loadSettings());
  const [visualSettings, setVisualSettings] = useState(() => {
    try {
      const raw = localStorage.getItem(VISUAL_STORAGE_KEY);
      if (raw) return { cameraFollow: true, highQuality: true, ...JSON.parse(raw) };
    } catch {
      // ignore
    }
    return { cameraFollow: true, highQuality: true };
  });

  useEffect(() => {
    soundManager.saveSettings(soundSettings);
  }, [soundSettings]);

  useEffect(() => {
    try {
      localStorage.setItem(VISUAL_STORAGE_KEY, JSON.stringify(visualSettings));
    } catch {
      // ignore
    }
  }, [visualSettings]);

  const updateSound = (partial) => {
    setSoundSettings((prev) => ({ ...prev, ...partial }));
  };

  const toggleMute = () => {
    setSoundSettings((prev) => ({ ...prev, muted: !prev.muted }));
  };

  const updateVisual = (partial) => {
    setVisualSettings((prev) => ({ ...prev, ...partial }));
  };

  return (
    <SettingsContext.Provider
      value={{
        soundSettings,
        updateSound,
        toggleMute,
        visualSettings,
        updateVisual,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
