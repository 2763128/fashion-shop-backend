const mongoose = require("mongoose");

const FashionShopSchema = new mongoose.Schema(
  {
    productCategory: { type: String, required: true },
    productName: { type: String, required: true, unique: true },
    unitsSold: { type: Number, required: true },
    returns: { type: Number, required: true },
    revenue: { type: Number, required: true },
    customerRating: { type: Number, required: true },
    stockLevel: { type: Number, required: true },
    season: { type: String, required: true },
    trendScore: { type: Number, required: true }
  },
  {
    collection: "FashionShopData"
  }
);

module.exports = mongoose.model("FashionShopData", FashionShopSchema);
