import express from "express";
import { geocode, reverse, nearby } from "../controllers/mapController.js";

const router = express.Router();

router.get("/geocode", geocode);
router.get("/reverse", reverse);
router.get("/nearby", nearby);

export default router;
