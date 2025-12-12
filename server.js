const express = require("express");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./config/db");
const FashionShopData = require("./models/FashionShopData");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Connect DB
connectDB();

// TASK 1.5 — ADD PRODUCT
app.post("/addProduct", async (req, res) => {
  try {
    const newProduct = new FashionShopData(req.body);
    await newProduct.save();
    res
      .status(201)
      .json({ message: "Product added successfully", data: newProduct });
  } catch (err) {
    console.error("ADD PRODUCT ERROR:", err);
    res.status(400).json({ error: err.message });
  }
});

// Task 1.6 - Update a product by Product Name
app.post("/updateProduct", async (req, res) => {
  try {
    const {
      productCategory,
      productName,
      unitsSold,
      returns,
      revenue,
      customerRating,
      stockLevel,
      season,
      trendScore
    } = req.body;

    // Find product by productName and update it
    const updatedProduct = await FashionShopData.findOneAndUpdate(
      { productName: productName },
      {
        productCategory,
        productName,
        unitsSold,
        returns,
        revenue,
        customerRating,
        stockLevel,
        season,
        trendScore
      }, // new values
      { new: true } // return updated document
    );

    if (!updatedProduct) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json({
      message: "Product updated successfully",
      data: updatedProduct
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Task 1.7 - Delete a product by Product Name
app.post("/deleteProduct", async (req, res) => {
  try {
    const { productName } = req.body;

    const deletedProduct = await FashionShopData.findOneAndDelete({
      productName: productName
    });

    if (!deletedProduct) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json({
      message: "Product deleted successfully",
      deleted: deletedProduct
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Task 1.8 - Get total Units Sold, Returns, Revenue for a given Season
app.get("/seasonTotals/:season", async (req, res) => {
  try {
    const season = req.params.season;

    const totals = await FashionShopData.aggregate([
      {
        $addFields: {
          seasonField: { $ifNull: ["$season", "$Season"] },
          unitsSoldField: { $ifNull: ["$unitsSold", "$Units Sold"] },
          returnsField: { $ifNull: ["$returns", "$Returns"] },
          revenueField: { $ifNull: ["$revenue", "$Revenue"] }
        }
      },
      { $match: { seasonField: season } },
      {
        $group: {
          _id: "$seasonField",
          totalUnitsSold: { $sum: "$unitsSoldField" },
          totalReturns: { $sum: "$returnsField" },
          totalRevenue: { $sum: "$revenueField" }
        }
      }
    ]);

    if (totals.length === 0) {
      return res.status(404).json({ message: "Season not found" });
    }

    res.json({
      season: season,
      totals: totals[0]
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Task 1.9 - Get first 10 products where Units Sold > value AND Season = chosen season
app.get("/filterProducts/:season/:minUnitsSold", async (req, res) => {
  try {
    const season = req.params.season;
    const minUnitsSold = parseInt(req.params.minUnitsSold);

    const products = await FashionShopData.aggregate([
      {
        $addFields: {
          seasonField: { $ifNull: ["$season", "$Season"] },
          unitsSoldField: { $ifNull: ["$unitsSold", "$Units Sold"] }
        }
      },
      {
        $match: {
          seasonField: season,
          unitsSoldField: { $gt: minUnitsSold }
        }
      },
      { $limit: 10 }
    ]);

    res.json({
      message: "Filtered products fetched successfully",
      season,
      minUnitsSold,
      results: products
    });

  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Task 1.10 - Get products where average Customer Rating for a given Season meets a condition
// Endpoint: GET /productsByAvgRating/:season/:minRating
app.get("/productsByAvgRating/:season/:minRating", async (req, res) => {
  try {
    const season = req.params.season;                
    const minRating = parseFloat(req.params.minRating);

    const results = await FashionShopData.aggregate([
      {
        $addFields: {
          seasonField: { $ifNull: ["$season", "$Season"] },
          ratingField: {
            $ifNull: ["$customerRating", "$Customer Rating"]
          },
          productNameField: {
            $ifNull: ["$productName", "$Product Name"]
          }
        }
      },
      { $match: { seasonField: season } },
      {
        $group: {
          _id: "$productNameField",
          avgRating: { $avg: "$ratingField" },
          firstDoc: { $first: "$$ROOT" } 
        }
      },
      { $match: { avgRating: { $gte: minRating } } },
      {
        $project: {
          _id: 0,
          productName: "$_id",
          avgRating: 1,
          productData: "$firstDoc"
        }
      }
    ]);

    res.json({
      message: "Products with avg rating found",
      season,
      minRating,
      count: results.length,
      results
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});


// Test route
app.get("/", (req, res) => {
  res.send("Fashion Shop REST API is running...");
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
