import { OAuth2Client } from 'google-auth-library';
import { env, isGoogleConfigured } from '../config/env.js';
import { isDbConnected } from '../config/db.js';
import { signAuthToken } from '../middleware/auth.js';
import { findOrCreateGuestUser, upsertGoogleUser } from '../services/userStore.js';

function getOAuthClient() {
  return new OAuth2Client(
    env.GOOGLE_CLIENT_ID,
    env.GOOGLE_CLIENT_SECRET,
    env.GOOGLE_CALLBACK_URL
  );
}

export function getAuthConfig(_req, res) {
  res.json({
    googleConfigured: isGoogleConfigured(),
    googleClientId: env.GOOGLE_CLIENT_ID || null,
    dbConnected: isDbConnected(),
  });
}

export async function guestLogin(req, res, next) {
  try {
    const { userId, username, avatar } = req.body || {};
    const user = await findOrCreateGuestUser({ userId, username, avatar });
    const token = signAuthToken({
      userId: user.userId,
      username: user.username,
      avatar: user.avatar,
      isGuest: true,
    });
    res.json({ token, user });
  } catch (err) {
    next(err);
  }
}

export function googleAuthRedirect(_req, res) {
  if (!isGoogleConfigured()) {
    return res.status(503).json({
      error: 'Google OAuth is not configured on the server. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.',
    });
  }

  const client = getOAuthClient();
  const url = client.generateAuthUrl({
    access_type: 'offline',
    scope: ['openid', 'profile', 'email'],
    prompt: 'select_account',
  });
  res.redirect(url);
}

export async function googleAuthCallback(req, res) {
  if (!isGoogleConfigured()) {
    return res.redirect(`${env.FRONTEND_URL}/?authError=google_not_configured`);
  }

  const { code } = req.query;
  if (!code) {
    return res.redirect(`${env.FRONTEND_URL}/?authError=missing_code`);
  }

  try {
    const client = getOAuthClient();
    const { tokens } = await client.getToken(String(code));
    if (!tokens.id_token) {
      return res.redirect(`${env.FRONTEND_URL}/?authError=missing_id_token`);
    }

    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token,
      audience: env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    const user = await upsertGoogleUser({
      googleId: payload.sub,
      email: payload.email,
      name: payload.name,
    });

    const jwtToken = signAuthToken({
      userId: user.userId,
      username: user.username,
      avatar: user.avatar,
      isGuest: false,
    });

    res.redirect(`${env.FRONTEND_URL}/?token=${encodeURIComponent(jwtToken)}`);
  } catch (err) {
    console.error('[Google Auth Callback Error]', err);
    res.redirect(`${env.FRONTEND_URL}/?authError=google_auth_failed`);
  }
}

export async function verifyGoogleIdToken(req, res, next) {
  try {
    if (!env.GOOGLE_CLIENT_ID) {
      return res.status(503).json({
        error: 'Google OAuth is not configured on the server. Set GOOGLE_CLIENT_ID in .env.',
      });
    }

    const { credential } = req.body || {};
    if (!credential) {
      return res.status(400).json({ error: 'Missing Google credential token.' });
    }

    const client = new OAuth2Client(env.GOOGLE_CLIENT_ID);
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    const user = await upsertGoogleUser({
      googleId: payload.sub,
      email: payload.email,
      name: payload.name,
    });

    const token = signAuthToken({
      userId: user.userId,
      username: user.username,
      avatar: user.avatar,
      isGuest: false,
    });

    res.json({ token, user });
  } catch (err) {
    next(err);
  }
}
