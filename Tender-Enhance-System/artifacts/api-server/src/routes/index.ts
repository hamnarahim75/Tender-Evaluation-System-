import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import tendersRouter from "./tenders";
import biddersRouter from "./bidders";
import criteriaRouter from "./criteria";
import documentsRouter from "./documents";
import evaluationsRouter from "./evaluations";
import reviewsRouter from "./reviews";
import auditRouter from "./audit";
import analyticsRouter from "./analytics";
import dashboardRouter from "./dashboard";
import usersRouter from "./users";
import reportsRouter from "./reports";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(tendersRouter);
router.use(biddersRouter);
router.use(criteriaRouter);
router.use(documentsRouter);
router.use(evaluationsRouter);
router.use(reviewsRouter);
router.use(auditRouter);
router.use(analyticsRouter);
router.use(dashboardRouter);
router.use(usersRouter);
router.use(reportsRouter);

export default router;
