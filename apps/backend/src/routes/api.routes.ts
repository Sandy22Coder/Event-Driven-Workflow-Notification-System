import { Router } from "express";
import { phaseTwoPending } from "../controllers/phase-boundary.controller.js";
import { requireAuth } from "../auth/auth.middleware.js";
import { googleLogin, googleCallback, logout, me } from "../auth/auth.controller.js";
import { createCampaignController, getCampaignController, listCampaignsController, parseLeadsController, scheduleCampaignController } from "../controllers/campaign.controller.js";
import { listEmails, getEmail } from "../controllers/email.controller.js";
import { queueStats } from "../controllers/queue.controller.js";
import { createSenderController, listSenders, senderHealth } from "../controllers/sender.controller.js";
import { searchEmails } from "../controllers/search.controller.js";
import { disconnectSlack, getSlack, slackCallback, slackConnect } from "../controllers/slack.controller.js";

export const apiRouter = Router();
apiRouter.get("/auth/google", googleLogin); apiRouter.get("/auth/google/callback", googleCallback); apiRouter.get("/auth/me", requireAuth, me); apiRouter.post("/auth/logout", logout);
apiRouter.post("/campaigns", requireAuth, createCampaignController); apiRouter.get("/campaigns", requireAuth, listCampaignsController); apiRouter.get("/campaigns/:id", requireAuth, getCampaignController); apiRouter.post("/campaigns/:id/schedule", requireAuth, scheduleCampaignController);
apiRouter.post("/leads/parse", requireAuth, parseLeadsController);
apiRouter.get("/emails/scheduled", requireAuth, listEmails(false)); apiRouter.get("/emails/sent", requireAuth, listEmails(true)); apiRouter.get("/emails/search", requireAuth, searchEmails); apiRouter.get("/emails/:id", requireAuth, getEmail);
apiRouter.post("/senders", requireAuth, createSenderController); apiRouter.get("/senders", requireAuth, listSenders); apiRouter.get("/senders/:id/health", requireAuth, senderHealth); apiRouter.get("/queue/stats", requireAuth, queueStats);
apiRouter.get("/integrations/slack", requireAuth, getSlack); apiRouter.get("/integrations/slack/connect", requireAuth, slackConnect); apiRouter.get("/integrations/slack/callback", slackCallback); apiRouter.post("/integrations/slack/disconnect", requireAuth, disconnectSlack);
apiRouter.use("/search", phaseTwoPending("Unsupported search route"));
