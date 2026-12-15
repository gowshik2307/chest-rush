import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  PlusCircle,
  LogIn,
  Copy,
  Check,
  Play,
  CheckCircle2,
  Clock,
  LogOut,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { AVATARS, BOT_DIFFICULTIES, MAX_PLAYERS } from '@shared/constants/gameConfig.js';
import { BOARD_MAPS, DEFAULT_MAP_ID, getMapMeta } from '@shared/constants/board.js';
import { ROOM_STATUS } from '@shared/constants/events.js';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { useMultiplayer } from '../context/MultiplayerContext';
import { soundManager } from '../assets/soundManager';

export function FriendsLobbyPage() {
  const navigate = useNavigate();
  const { user, updateProfile } = useAuth();
  const {
    connected,
    room,
    playerId,
    gameState,
    socketError,
    createRoom,
    joinRoom,
    toggleReady,
    updateBots,
    updateSettings,
    startGame,
    leaveRoom,
  } = useMultiplayer();

  const [joinCode, setJoinCode] = useState('');
  const [displayName, setDisplayName] = useState(user?.username || 'Player');
  const [avatar, setAvatar] = useState(user?.avatar || AVATARS[0].id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  // Navigate automatically to gameplay arena when host starts the match
  useEffect(() => {
    if (room && room.gameStatus === ROOM_STATUS.PLAYING && gameState) {
      navigate(`/play/online/${room.roomCode}`);
    }
  }, [room, gameState, navigate]);

  const syncIdentity = async () => {
    const clean = displayName.trim();
    if (clean && (clean !== user?.username || avatar !== user?.avatar)) {
      await updateProfile({ username: clean, avatar }).catch(() => {});
    }
  };

  const handleCreate = async () => {
    setBusy(true);
    setError('');
    try {
      soundManager.startBgm();
      await syncIdentity();
      await createRoom({ botCount: 0, botDifficulty: BOT_DIFFICULTIES.MEDIUM });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    const code = joinCode.trim().toUpperCase();
    if (code.length < 6) {
      setError('Enter a valid 6–8 character room code.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      soundManager.startBgm();
      await syncIdentity();
      await joinRoom(code);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const copyInviteCode = async () => {
    if (!room?.roomCode) return;
    try {
      await navigator.clipboard.writeText(room.roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const isHost = room && room.hostId === playerId;
  const humansCount = room ? room.players.filter((p) => !p.isBot).length : 0;
  const maxBots = Math.max(0, MAX_PLAYERS - humansCount);
  const myMember = room?.players.find((p) => p.id === playerId);
  const totalParticipants = room?.players.length || 0;
  const allNonHostHumansReady = room
    ? room.players.filter((p) => !p.isBot && p.id !== room.hostId).every((p) => p.ready)
    : false;
  const canHostStart = isHost && totalParticipants >= 2 && allNonHostHumansReady;

  return (
    <div className="min-h-screen bg-[#090b1a] arcade-grid-bg">
      <Navbar />

      <main className="mx-auto max-w-4xl px-4 py-8">
        {!room ? (
          <div className="pixel-panel rounded-3xl p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/20 border border-cyan-400 text-cyan-300">
                  <Users className="h-6 w-6" />
                </div>
                <div>
                  <h1 className="font-display text-2xl font-black text-white">PLAY WITH FRIENDS</h1>
                  <p className="text-xs text-slate-300">
                    Create a private room or enter an invitation code from your friend.
                  </p>
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                  connected
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/40'
                    : 'bg-slate-800 text-slate-300 border border-slate-700'
                }`}
              >
                {connected ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
                {connected ? 'Server Online' : 'Ready to Connect'}
              </span>
            </div>

            {/* Identity Selection */}
            <div className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-indigo-500/30 bg-slate-950/80 p-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                  Your Username
                </label>
                <input
                  type="text"
                  maxLength={20}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-indigo-500/40 bg-slate-900 px-3.5 py-2 text-sm text-white outline-none focus:border-cyan-400"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                  Avatar
                </label>
                <div className="mt-1.5 flex gap-2">
                  {AVATARS.map((av) => (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setAvatar(av.id)}
                      title={av.name}
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border text-lg transition ${
                        avatar === av.id
                          ? 'border-cyan-400 bg-cyan-500/20 shadow-neonCyan'
                          : 'border-indigo-500/30 bg-slate-900'
                      }`}
                    >
                      {av.badge}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {(error || socketError) && (
              <div className="mt-4 rounded-xl border border-rose-500/50 bg-rose-950/60 px-4 py-2.5 text-xs font-bold text-rose-200">
                {error || socketError}
              </div>
            )}

            <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
              {/* Create Room Card */}
              <div className="flex flex-col justify-between rounded-2xl border border-cyan-400/40 bg-cyan-950/20 p-5">
                <div>
                  <h2 className="font-display text-lg font-black text-cyan-300">CREATE PRIVATE ROOM</h2>
                  <p className="mt-1 text-xs text-slate-300">
                    Host a match for 2–4 players. You can fill any empty slots with AI bots inside the lobby.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleCreate}
                  className="arcade-btn mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 py-3.5 font-display text-sm font-black text-slate-950 shadow-neonCyan"
                >
                  <PlusCircle className="h-4 w-4" />
                  {busy ? 'CREATING...' : 'CREATE ROOM'}
                </button>
              </div>

              {/* Join Room Card */}
              <form
                onSubmit={handleJoin}
                className="flex flex-col justify-between rounded-2xl border border-pink-400/40 bg-pink-950/20 p-5"
              >
                <div>
                  <h2 className="font-display text-lg font-black text-pink-300">JOIN WITH CODE</h2>
                  <p className="mt-1 text-xs text-slate-300">
                    Enter your friend&apos;s 6–8 character room code (e.g. CR7X92).
                  </p>
                  <input
                    type="text"
                    maxLength={8}
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                    placeholder="ENTER CODE"
                    className="mt-3 w-full rounded-xl border border-pink-400/50 bg-slate-950 px-4 py-2.5 text-center font-display text-lg font-black tracking-[0.25em] text-white outline-none focus:border-amber-400"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="arcade-btn mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-pink-500 to-orange-500 py-3.5 font-display text-sm font-black text-white shadow-neonPink"
                >
                  <LogIn className="h-4 w-4" />
                  {busy ? 'JOINING...' : 'JOIN ROOM'}
                </button>
              </form>
            </div>
          </div>
        ) : (
          /* ROOM LOBBY VIEW */
          <div className="pixel-panel rounded-3xl p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-indigo-500/30 pb-5">
              <div>
                <div className="text-xs font-bold uppercase tracking-widest text-cyan-300">
                  Private Multiplayer Lobby
                </div>
                <div className="mt-1 flex items-center gap-3">
                  <span className="font-display text-2xl font-black tracking-[0.2em] text-amber-300 sm:text-3xl">
                    {room.roomCode}
                  </span>
                  <button
                    type="button"
                    onClick={copyInviteCode}
                    className="flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Copied!' : 'Copy Code'}
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={leaveRoom}
                className="flex items-center gap-1.5 rounded-xl border border-rose-500/50 bg-rose-950/50 px-4 py-2 text-xs font-bold text-rose-200 hover:bg-rose-900/60"
              >
                <LogOut className="h-4 w-4" />
                Leave Room
              </button>
            </div>

            {(error || socketError) && (
              <div className="mt-4 rounded-xl border border-rose-500/50 bg-rose-950/60 px-4 py-2.5 text-xs font-bold text-rose-200">
                {error || socketError}
              </div>
            )}

            {/* Player Slots (2-4) */}
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {Array.from({ length: MAX_PLAYERS }).map((_, slotIdx) => {
                const p = room.players[slotIdx];
                if (!p) {
                  return (
                    <div
                      key={`empty-${slotIdx}`}
                      className="flex items-center justify-center rounded-2xl border border-dashed border-indigo-500/30 bg-slate-950/40 p-4 text-xs font-semibold text-slate-500"
                    >
                      Player {slotIdx + 1}: Empty Slot (Invite friend or add Bot)
                    </div>
                  );
                }
                const av = AVATARS.find((a) => a.id === p.avatar) || AVATARS[0];
                const isRoomHost = p.id === room.hostId;
                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-2xl border border-indigo-500/40 bg-slate-950/85 p-4"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-11 w-11 items-center justify-center rounded-xl text-xl"
                        style={{ backgroundColor: `${av.color}25`, border: `2px solid ${av.color}` }}
                      >
                        {av.badge}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white">{p.username}</span>
                          {isRoomHost && (
                            <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                              HOST
                            </span>
                          )}
                          {p.isBot && (
                            <span className="rounded bg-purple-500/20 px-1.5 py-0.5 text-[10px] font-bold text-purple-300">
                              BOT ({p.botDifficulty})
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-400">
                          {p.connected === false ? (
                            <span className="text-rose-400">Reconnecting...</span>
                          ) : (
                            <span className="text-emerald-400">Connected</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div>
                      {p.ready ? (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Ready
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-300">
                          <Clock className="h-3.5 w-3.5" />
                          Waiting
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Host Controls: Bots & Settings */}
            {isHost && (
              <div className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-indigo-500/35 bg-slate-950/80 p-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-300">
                    Fill Empty Slots With Bots
                  </label>
                  <div className="mt-2 flex gap-2">
                    {[0, 1, 2, 3]
                      .filter((n) => n <= maxBots)
                      .map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => updateBots({ botCount: n, botDifficulty: room.botDifficulty })}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                            room.botCount === n
                              ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                              : 'border-indigo-500/30 bg-slate-900 text-slate-400'
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-300">
                    Bot Difficulty
                  </label>
                  <select
                    value={room.botDifficulty}
                    onChange={(e) => updateBots({ botCount: room.botCount, botDifficulty: e.target.value })}
                    className="mt-2 w-full rounded-lg border border-indigo-500/40 bg-slate-900 px-3 py-1.5 text-xs font-bold text-white"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-300">
                    Arena Map Pathway
                  </label>
                  <select
                    value={room.mapId || DEFAULT_MAP_ID}
                    onChange={(e) => updateSettings({ mapId: e.target.value })}
                    className="mt-2 w-full rounded-lg border border-indigo-500/40 bg-slate-900 px-3 py-1.5 text-xs font-bold text-white"
                  >
                    {BOARD_MAPS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-300">
                    Chest Shift (Rolls)
                  </label>
                  <div className="mt-2 flex items-center gap-2">
                    <input
                      type="number"
                      min={2}
                      max={50}
                      defaultValue={room.chestRelocateRolls || 8}
                      key={room.chestRelocateRolls}
                      onBlur={(e) => {
                        const val = Math.min(50, Math.max(2, Math.round(Number(e.target.value) || 8)));
                        e.target.value = val;
                        if (val !== room.chestRelocateRolls) {
                          updateSettings({ chestRelocateRolls: val });
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.currentTarget.blur();
                        }
                      }}
                      className="w-20 rounded-lg border border-amber-400/50 bg-slate-900 px-2.5 py-1.5 text-center font-display text-xs font-black text-amber-200 outline-none focus:border-cyan-400"
                    />
                    <span className="text-[11px] font-semibold text-slate-400">rolls (2–50)</span>
                  </div>
                </div>
              </div>
            )}

            {!isHost && (
              <div className="mt-5 flex items-center justify-between rounded-xl border border-indigo-500/30 bg-slate-950/70 px-4 py-2.5 text-xs text-slate-300">
                <span>
                  Arena Map:{' '}
                  <strong className="text-cyan-300">
                    {getMapMeta(room.mapId || DEFAULT_MAP_ID).name}
                  </strong>
                </span>
                <span>Chest shifts every {room.chestRelocateRolls || 8} rolls</span>
              </div>
            )}

            {/* Start / Ready Actions */}
            <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
              {!isHost && (
                <button
                  type="button"
                  onClick={() => toggleReady()}
                  className={`arcade-btn rounded-xl px-6 py-3 font-display text-sm font-black ${
                    myMember?.ready
                      ? 'border border-amber-400 bg-amber-500/20 text-amber-200'
                      : 'bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950'
                  }`}
                >
                  {myMember?.ready ? 'CANCEL READY' : 'READY UP'}
                </button>
              )}

              {isHost && (
                <button
                  type="button"
                  disabled={!canHostStart}
                  onClick={async () => {
                    setError('');
                    try {
                      await startGame();
                    } catch (err) {
                      setError(err.message);
                    }
                  }}
                  className={`arcade-btn flex items-center gap-2 rounded-xl px-7 py-3.5 font-display text-sm font-black ${
                    canHostStart
                      ? 'bg-gradient-to-r from-amber-400 via-orange-500 to-pink-500 text-slate-950 shadow-neonGold'
                      : 'cursor-not-allowed border border-slate-700 bg-slate-900 text-slate-500'
                  }`}
                >
                  <Play className="h-4 w-4 fill-current" />
                  {totalParticipants < 2
                    ? 'NEED AT LEAST 2 PLAYERS'
                    : !allNonHostHumansReady
                      ? 'WAITING FOR PLAYERS TO READY'
                      : 'START MATCH'}
                </button>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
