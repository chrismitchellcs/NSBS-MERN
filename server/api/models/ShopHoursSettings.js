const mongoose = require("mongoose");

const DayHoursSchema = new mongoose.Schema(
  {
    day: { type: String, required: true },
    open: { type: String, default: "" },
    close: { type: String, default: "" },
    closed: { type: Boolean, default: false },
  },
  { _id: false }
);

const DateOverrideSchema = new mongoose.Schema(
  {
    date: { type: String, required: true },
    closed: { type: Boolean, default: false },
    open: { type: String, default: "" },
    close: { type: String, default: "" },
    note: { type: String, default: "" },
  },
  { _id: false }
);

/**
 * Seasonal weekly hours and date-specific overrides (one document, _id "shop-hours").
 */
const ShopHoursSettingsSchema = new mongoose.Schema(
  {
    _id: { type: String, default: "shop-hours" },
    weekly: { type: [DayHoursSchema], default: [] },
    dateOverrides: { type: [DateOverrideSchema], default: [] },
    scheduleNote: { type: String, default: "" },
  },
  { timestamps: true, collection: "shop_hours_settings" }
);

module.exports = mongoose.model("ShopHoursSettings", ShopHoursSettingsSchema);