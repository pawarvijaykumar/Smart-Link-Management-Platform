import express from "express";
import { Router } from "express";
import { clerkWebhook } from "../controllers/clerk.controller.js";

const router = Router();

// Clerk webhook - uses raw body parser for signature verification
router.post("/webhook", express.raw({ type: "*/*" }), clerkWebhook);

export default router;
