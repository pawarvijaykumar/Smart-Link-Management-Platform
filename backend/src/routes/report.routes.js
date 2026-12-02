import { Router } from "express";
import {
  downloadCsvReport,
  downloadPdfReport,
  getReportCategories,
} from "../controllers/report.controller.js";
import { requireClerkAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.use(requireClerkAuth);

router.get("/csv", downloadCsvReport);
router.get("/pdf", downloadPdfReport);
router.get("/categories", getReportCategories);

export default router;
