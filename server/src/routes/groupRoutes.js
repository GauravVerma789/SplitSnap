const express = require("express");
const router = express.Router();

const {
  createGroup,
  joinGroup,
  getGroupDetails,
  claimMembership,
  getMyGroups,
} = require("../controllers/groupController");

const protect = require("../middleware/authMiddleware");

router.post("/", protect, createGroup);
router.post("/join", protect, joinGroup);

// IMPORTANT: Keep this before /:groupId
router.get("/my-groups", protect, getMyGroups);

router.get("/:groupId", protect, getGroupDetails);
router.post("/:groupId/claim-membership", protect, claimMembership);

module.exports = router;