import { Router } from "express";
import { phaseTwoPending } from "../controllers/phase-boundary.controller.js";

export const apiRouter = Router();
apiRouter.use("/auth", phaseTwoPending("Google OAuth authentication"));
apiRouter.use("/campaigns", phaseTwoPending("Campaign management"));
apiRouter.use("/emails", phaseTwoPending("Email scheduling and delivery"));
apiRouter.use("/senders", phaseTwoPending("Sender management"));
apiRouter.use("/queue", phaseTwoPending("Queue operations"));
apiRouter.use("/search", phaseTwoPending("Elasticsearch email search"));
apiRouter.use("/integrations", phaseTwoPending("Slack integration"));
