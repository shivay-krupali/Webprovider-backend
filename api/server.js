const express = require("express");
const bodyParser = require("body-parser");
const morgan = require("morgan");
const cors = require("cors");
const sequelize = require("../Config/dbConnect");
const Routes = require("../Routes/Routers");
const app = express();
const path = require("path");
const serverless = require("serverless-http");

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(morgan("dev"));
app.use(
  cors({
    origin: "*", // OR: ['https://your-frontend.vercel.app']
  })
);

app.get("/", (req, res) => {
  res.send("Hello from Express on Vercel!");
});
app.use("/api", Routes);
const productImagesDir = path.join(__dirname, "ProductImages");
app.use("/ProductImages", express.static(productImagesDir));

sequelize
  .authenticate()
  .then(() => {
    console.log("✅ Database connection has been established successfully.");
  })
  .catch((err) => {
    console.error("❌ Unable to connect to the database:", err.message);
  });

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    message: "An error occurred!",
    error: err.message,
    success: false,
  });
});

module.exports = app;
module.exports.handler = serverless(app);
