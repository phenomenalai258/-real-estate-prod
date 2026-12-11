import { writeLimit } from "../middleware/writeLimit";
import express from "express";
import {
  getProperties,
  getNeighbourhoods,
  getProperty,
  createProperty,
  getManagedProperty,
  updateProperty,
  replacePropertyPhoto,
} from "../controllers/propertyControllers";
import multer from "multer";
import { authMiddleware } from "../middleware/authMiddleware";

const storage = multer.memoryStorage();
const upload = multer({
  storage, limits: { fileSize: 5 * 1024 * 1024, files: 10, fields: 30, fieldSize: 20000 },
  fileFilter: (_req, file, cb) => {
    if (["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) cb(null, true);
    else cb(new Error("Use fotografias JPEG, PNG ou WebP."));
  },
});

import { getLeases } from "../controllers/leaseControllers";

const router = express.Router();
router.get("/:id/manage", authMiddleware(["manager"]), getManagedProperty);
router.patch("/:id", authMiddleware(["manager"]), updateProperty);
router.patch("/:id/photo", authMiddleware(["manager"]), writeLimit(30), upload.single("photo"), replacePropertyPhoto);
router.get("/:propertyId/leases", authMiddleware(["manager", "tenant"]), getLeases);

router.get("/", getProperties);
router.get("/neighbourhoods", getNeighbourhoods);
router.get("/:id", getProperty);
router.post(
  "/",
  authMiddleware(["manager"]),
  writeLimit(10),
  upload.array("photos"),
  createProperty
);

export default router;
