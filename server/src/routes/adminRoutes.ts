import { Router } from "express";
import { authMiddleware, requireAdmin } from "../middleware/authMiddleware";
import { adminOverview, moderateProperty } from "../controllers/adminControllers";

const router = Router();
router.use(authMiddleware(["tenant", "manager"]), requireAdmin);
router.use((_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});
router.get("/", adminOverview);
router.patch("/properties/:id", moderateProperty);
export default router;
