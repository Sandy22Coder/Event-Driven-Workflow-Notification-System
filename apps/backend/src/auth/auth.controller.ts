import crypto from "node:crypto";
import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/app-error.js";
import type { AuthenticatedRequest } from "./auth.middleware.js";
import { success } from "../types/api.js";

const cookieOptions = { httpOnly: true, sameSite: "lax" as const, secure: config.environment === "production", path: "/" };
const requireGoogle = () => {
  if (!config.oauth.google.clientId || !config.oauth.google.clientSecret || !config.oauth.google.callbackUrl) throw new AppError(503, "INTEGRATION_ERROR", "Google OAuth is not configured.");
};

export const googleLogin: RequestHandler = (_req, res, next) => {
  try {
    requireGoogle();
    const state = crypto.randomBytes(24).toString("hex");
    res.cookie("google_oauth_state", state, { ...cookieOptions, maxAge: 600000 });
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.search = new URLSearchParams({ client_id: config.oauth.google.clientId!, redirect_uri: config.oauth.google.callbackUrl!, response_type: "code", scope: "openid email profile", state }).toString();
    res.redirect(url.toString());
  } catch (error) { next(error); }
};

export const googleCallback: RequestHandler = async (req, res, next) => {
  try {
    requireGoogle();
    if (req.query.state !== req.cookies?.google_oauth_state || typeof req.query.code !== "string") throw new AppError(400, "INVALID_REQUEST", "Google OAuth state or code is invalid.");
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ code: req.query.code, client_id: config.oauth.google.clientId!, client_secret: config.oauth.google.clientSecret!, redirect_uri: config.oauth.google.callbackUrl!, grant_type: "authorization_code" }) });
    if (!tokenResponse.ok) throw new AppError(401, "UNAUTHORIZED", "Google authorization failed.");
    const token = await tokenResponse.json() as { access_token: string };
    const profileResponse = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", { headers: { Authorization: `Bearer ${token.access_token}` } });
    const profile = await profileResponse.json() as { sub?: string; email?: string; name?: string; picture?: string };
    if (!profileResponse.ok || !profile.sub || !profile.email) throw new AppError(401, "UNAUTHORIZED", "Google profile did not include a verified identity.");
    const user = await prisma.user.upsert({ where: { googleId: profile.sub }, create: { googleId: profile.sub, email: profile.email, name: profile.name ?? profile.email, avatarUrl: profile.picture }, update: { email: profile.email, name: profile.name ?? profile.email, avatarUrl: profile.picture } });
    res.clearCookie("google_oauth_state", cookieOptions);
    res.cookie("reachinbox_session", jwt.sign({}, config.auth.jwtSecret, { subject: user.id, expiresIn: "7d" }), { ...cookieOptions, maxAge: 604800000 });
    res.redirect(config.frontendUrl);
  } catch (error) { next(error); }
};

export const me: RequestHandler = async (req, res, next) => { try { const user = await prisma.user.findUnique({ where: { id: (req as AuthenticatedRequest).userId! }, select: { id: true, name: true, email: true, avatarUrl: true } }); res.json(success(user)); } catch (error) { next(error); } };
export const logout: RequestHandler = (_req, res) => { res.clearCookie("reachinbox_session", cookieOptions).json(success({ loggedOut: true })); };
