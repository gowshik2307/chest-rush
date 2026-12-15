import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SettingsProvider } from './context/SettingsContext';
import { MultiplayerProvider } from './context/MultiplayerContext';
import { LandingPage } from './pages/LandingPage';
import { FriendsLobbyPage } from './pages/FriendsLobbyPage';
import { BotsSetupPage } from './pages/BotsSetupPage';
import { GamePage } from './pages/GamePage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';
import { HowToPlayPage } from './pages/HowToPlayPage';

export default function App() {
  return (
    <BrowserRouter>
      <SettingsProvider>
        <AuthProvider>
          <MultiplayerProvider>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/friends" element={<FriendsLobbyPage />} />
              <Route path="/bots" element={<BotsSetupPage />} />
              <Route path="/play/offline" element={<GamePage mode="offline" />} />
              <Route path="/play/online/:roomCode" element={<GamePage mode="online" />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/how-to-play" element={<HowToPlayPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </MultiplayerProvider>
        </AuthProvider>
      </SettingsProvider>
    </BrowserRouter>
  );
}
