const asyncRouter = require("../utils/asyncRouter");
const authMiddleware = require("../middleware/authMiddleware");
const {
  getPublicShopHours,
  getAdminShopHours,
  updateShopHours,
} = require("../controllers/shopHoursController");

const router = asyncRouter();

router.get("/public", getPublicShopHours);
router.get("/", authMiddleware, getAdminShopHours);
router.patch("/", authMiddleware, updateShopHours);

module.exports = router;