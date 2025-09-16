const multer = require("multer");
const fs = require("fs");
const path = require("path");
const jwt = require("jsonwebtoken");
const Category = require("../Model/Category");
const Product = require("../Model/Product");
const upload = require("../Config/multerConfig");
const AdminDetail = require("../Model/Admin");
const Order = require("../Model/order");
const sequelize = require("../Config/dbConnect");

const getAllCategories = async (req, res) => {
  try {
    const categories = await Category.findAll();
    res
      .status(200)
      .json({ data: categories, message: "Categories fetched", success: true });
  } catch (error) {
    console.error("Error fetching categories:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const postProduct = async (req, res) => {
  upload(req, res, async function (err) {
    if (err instanceof multer.MulterError || err) {
      return res.status(500).json({ message: err.message, success: false });
    }

    try {
      const {
        name,
        features,
        mrp,
        selling_price,
        size,
        color,
        storage,
        disp_order,
        from_csv,
      } = req.body;

      const files = req.files || [];

      // Assign image file paths to img1 to img5
      const imageFields = {};
      files.forEach((file, index) => {
        if (index < 5) {
          imageFields[`img${index + 1}`] = "/ProductImages/" + file.filename;
        }
      });

      const newProduct = await Product.create({
        name: name,
        features: features,
        selling_price: selling_price,
        mrp: mrp,
        color,
        size,
        storage,
        disp_order: disp_order || 0,
        from_csv: from_csv || 0,
        ...imageFields,
        created_at: new Date(),
      });

      res.status(200).json({
        message: "Product saved successfully!",
        data: newProduct,
        success: true,
      });
    } catch (error) {
      console.error("Product upload error:", error);
      res.status(500).json({ message: error.message, success: false });
    }
  });
};

const editProduct = async (req, res) => {
  upload(req, res, async function (err) {
    if (err instanceof multer.MulterError || err) {
      return res.status(500).json({ message: err.message, success: false });
    }

    try {
      // Log uploaded files
      if (req.files && req.files.length > 0) {
        console.log("Files uploaded:");
        req.files.forEach((file, index) => {
          console.log(`File ${index + 1}:`);
          console.log("  Original name:", file.originalname);
          console.log("  Stored filename:", file.filename);
          console.log("  Stored path:", file.path);
          console.log("  MIME type:", file.mimetype);
          console.log("  Size:", file.size);
        });
      } else {
        console.log("No files uploaded.");
      }
      const { productId } = req.params;

      const {
        name,
        features,
        mrp,
        selling_price,
        size,
        color,
        storage,
        disp_order,
        from_csv,
      } = req.body;

      const product = await Product.findByPk(productId);

      if (!product) {
        return res
          .status(404)
          .json({ message: "Product not found", success: false });
      }

      const files = req.files || [];

      // Assign uploaded images to img1 to img5
      const imageFields = {};
      files.forEach((file, index) => {
        if (index < 5) {
          imageFields[`img${index + 1}`] = "/ProductImages/" + file.filename;
        }
      });

      // Update fields manually like in postProduct
      product.name = name;
      product.features = features;
      product.selling_price = selling_price;
      product.mrp = mrp;
      product.size = size;
      product.color = color;
      product.storage = storage;
      product.disp_order = disp_order || 0;
      product.from_csv = from_csv || 0;
      product.img1 = imageFields.img1 || null;
      product.img2 = imageFields.img2 || null;
      product.img3 = imageFields.img3 || null;
      product.img4 = imageFields.img4 || null;
      product.img5 = imageFields.img5 || null;

      console.log("imageFields", imageFields);
      // Apply new images (if uploaded)
      Object.assign(product, imageFields);

      await product.save();

      res.status(200).json({
        message: "Product updated successfully!",
        data: product,
        success: true,
      });
    } catch (error) {
      console.error("Product update error:", error);
      res.status(500).json({ message: error.message, success: false });
    }
  });
};

const postOrders = async (req, res) => {
  console.log(req.body);
  try {
    const order = await Order.create(req.body);
    if (!order) {
      return res.status(404).json({ success: false, message: "Not Insert" });
    }
    res
      .status(200)
      .json({ success: true, message: "Insert", data: order.toJSON() });
  } catch (error) {
    console.log(error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// with first sort by rank and then in 10 datas for pagination
const getAllProducts = async (req, res) => {
  try {
    const pageNumber = parseInt(req.query.pageNumber, 10) || 1;
    const pageSize = parseInt(req.query.pageSize, 10) || 10;

    if (pageNumber < 1 || pageSize < 1) {
      return res
        .status(400)
        .json({ error: "Invalid page number or page size" });
    }

    const offset = (pageNumber - 1) * pageSize;

    const query = `
    SELECT * FROM \`${"tbl_product"}\`
    ORDER BY created_at DESC
    LIMIT :limit OFFSET :offset
  `;

    const products = await sequelize.query(query, {
      replacements: { limit: pageSize, offset },
      type: sequelize.QueryTypes.SELECT,
    });

    console.log("products", products);

    const data = products.map((product) => {
      return {
        ...product,
        img1: product.img1
          ? product.img1.startsWith("http") || product.img1.startsWith("http")
            ? product.img1
            : "http://localhost:3000" + product.img1
          : null,
      };
    });

    // const products = await Product.findAll({
    //     order: [['rank', 'ASC']],
    //     limit: pageSize,
    //     offset: (pageNumber - 1) * pageSize,
    // });

    const countQuery = `SELECT COUNT(*) as total FROM \`tbl_product\``;
    const countResult = await sequelize.query(countQuery, {
      type: sequelize.QueryTypes.SELECT,
    });

    const totalResult = countResult[0].total;

    // const totalResult = await Product.findAll({
    //     order: [['rank', 'ASC']],
    // });
    if (data.length == 0)
      return res.status(404).json({ success: false, message: "Not Founded" });

    res.status(200).json({
      success: true,
      message: "Products Founded",
      data: data,
      totalResult: totalResult.length,
    });
  } catch (error) {
    console.error("Error fetching products:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const getProductDetail = async (req, res) => {
  try {
    const productId = req.params.productId;
    console.log("productId", productId);
    const query = `
      SELECT * FROM \`tbl_product\`
      WHERE id = :id
    `;

    const [products] = await sequelize.query(query, {
      replacements: { id: productId },
      type: sequelize.QueryTypes.SELECT,
    });

    products["img1"] =
      !!products.img1 && products.img1 !== null
        ? products.img1.startsWith("http") || products.img1.startsWith("http")
          ? products.img1
          : "http://localhost:3000" + products.img1
        : null;
    products["img2"] =
      !!products.img2 && products.img2 !== null
        ? products.img2.startsWith("http") || products.img2.startsWith("http")
          ? products.img2
          : "http://localhost:3000" + products.img2
        : null;
    products["img3"] =
      !!products.img3 && products.img3 !== null
        ? products.img3.startsWith("http") || products.img3.startsWith("http")
          ? products.img3
          : "http://localhost:3000" + products.img3
        : null;
    products["img4"] =
      !!products.img4 && products.img4 !== null
        ? products.img4.startsWith("http") || products.img4.startsWith("http")
          ? products.img4
          : "http://localhost:3000" + products.img4
        : null;
    products["img5"] =
      !!products.img5 && products.img5 !== null
        ? products.img5.startsWith("http") || products.img5.startsWith("http")
          ? products.img5
          : "http://localhost:3000" + products.img5
        : null;

    if (!products || products.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Product retrieved successfully",
      data: products,
    });
  } catch (error) {
    console.error("Error fetching product:", error);
    res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const id = req.params.productId;
    const product = await Product.findOne({ where: { id: id } });
    if (!product)
      return res.status(404).json({ success: false, message: "Not Founded" });
    // Delete product images from the file system
    const imagePaths = [
      product.img1,
      product.img2,
      product.img3,
      product.img4,
      product.img5,
    ].filter((img) => img && img !== null);
    imagePaths.forEach((imagePath) => {
      const fullPath = path.join(__dirname, "..", imagePath);
      fs.unlink(fullPath, (err) => {
        if (err) {
          console.error(`Error deleting file ${imagePath}:`, err);
        }
      });
    });
    const products = await Product.destroy({ where: { id: id } });
    res
      .status(200)
      .json({ success: true, message: "Products Deleted", data: products });
  } catch (error) {
    console.error("Error fetching products:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const testing = async (req, res) => {
  try {
    const id = req.params.productId;
    const products = await Product.findByPk(1);
    process.exit(1);
    if (!products)
      return res
        .status(404)
        .json({ success: false, message: "Produc Not Founded" });
    res
      .status(200)
      .json({ success: true, message: "Products Founded", data: products });
  } catch (error) {
    process.exit(1);
  }
};

const getAllProductsByCategory = async (req, res) => {
  try {
    const id = req.params.categoryId;
    const category = await Category.findByPk(id);

    const pageNumber = parseInt(req.query.pageNumber, 10) || 1;
    const pageSize = parseInt(req.query.pageSize, 10) || 10;

    if (pageNumber < 1 || pageSize < 1) {
      return res
        .status(400)
        .json({ error: "Invalid page number or page size" });
    }

    if (!category) {
      return res
        .status(404)
        .json({ success: false, message: "Category not found" });
    }

    const products = await Product.findAll({
      where: {
        CategoryId: category.id,
      },
      limit: pageSize,
      offset: (pageNumber - 1) * pageSize,
    });
    const totalResult = await Product.findAll({
      where: {
        CategoryId: category.id,
      },
    });
    if (products.length == 0) {
      return res
        .status(404)
        .json({ success: false, message: "products not found" });
    }
    res.status(200).json({
      success: true,
      message: "Products Founded",
      data: products,
      totalResult: totalResult.length,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
    console.error("Error fetching category and products:", error);
  }
};

const getOrders = async (req, res) => {
  try {
    const orders = await Order.findAll();
    if (orders.length == 0)
      return res.status(404).json({ message: "Not Founded", success: true });
    res
      .status(200)
      .json({ data: orders, message: "orders fetched", success: true });
  } catch (error) {
    console.error("Error fetching orders:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const adminLogin = async (req, res) => {
  try {
    const users = { username: "Admin@123", password: "Str0ngP@ssw0rd!" };
    const { username, password } = req.body;

    if (username === users.username && password === users.password) {
      const accessToken = jwt.sign(
        { username: users.username, password: users.password },
        "Str0ngP@ssw0rd!",
        { expiresIn: "30m" }
      );
      res
        .status(200)
        .json({ token: accessToken, message: "User is Valid", success: true });
    } else {
      res
        .status(404)
        .json({ message: "Username or password incorrect", success: false });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

const deleteOrders = async (req, res) => {
  try {
    const orders = await Order.destroy({
      where: {}, // No condition, deletes all rows
      truncate: true, // This option can be used to reset the auto-increment value
    });
    console.log(orders);
    if (orders) return res.status(404).json({ message: "Not Founded" });
    res.status(200).json({ message: "Order Deleted" });
  } catch (error) {
    console.error("Error fetching Order:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const isGoogleEnable = async (req, res) => {
  try {
    // Replace 'admin1' with the actual username you're looking for
    const adminDetail = await AdminDetail.findOne({
      where: { username: "Admin@123" },
    });
    if (adminDetail) {
      res.status(200).json({
        message: "Data fetched",
        success: true,
        isGoogleEnabled: adminDetail.isGoogleEnabled,
        upi: adminDetail.upi,
      });
    } else {
      res.status(404).json({ message: "Admin not found", success: false });
    }
  } catch (error) {
    res.status(500).json({
      message: "An error occurred",
      error: error.message,
      success: false,
    });
  }
};

const getAdminDetail = async (req, res) => {
  try {
    // Replace 'admin1' with the actual username you're looking for
    const {
      adminId,
      isGoogleEnabled,
      facebookPixelId,
      googlePixelId,
      username,
      upi,
    } = await AdminDetail.findOne({ where: { username: "Admin@123" } });
    if (adminId) {
      res.status(200).json({
        message: "Data fetched",
        success: true,
        adminId,
        isGoogleEnabled,
        facebookPixelId,
        googlePixelId,
        username,
        upi,
      });
    } else {
      res.status(404).json({ message: "Admin not found", success: false });
    }
  } catch (error) {
    res.status(500).json({
      message: "An error occurred",
      error: error.message,
      success: false,
    });
  }
};

const updateAdminDetail = async (req, res) => {
  const { adminId } = req.params;
  const { isGoogleEnabled, facebookPixelId, googlePixelId, username, upi } =
    req.body;

  try {
    if (!adminId)
      return res
        .status(400)
        .json({ message: "Admin ID is required", success: false });

    const adminDetail = await AdminDetail.findByPk(adminId);
    if (!adminDetail)
      return res
        .status(404)
        .json({ message: "Admin not found", success: false });

    await adminDetail.update({
      isGoogleEnabled: isGoogleEnabled ?? adminDetail.isGoogleEnabled,
      facebookPixelId: facebookPixelId ?? adminDetail.facebookPixelId,
      googlePixelId: googlePixelId ?? adminDetail.googlePixelId,
      username: username ?? adminDetail.username,
      upi: upi ?? adminDetail.upi,
    });

    res.status(200).json({
      message: "Admin details updated successfully",
      success: true,
      adminId,
      isGoogleEnabled: adminDetail.isGoogleEnabled,
      facebookPixelId: adminDetail.facebookPixelId,
      googlePixelId: adminDetail.googlePixelId,
      username: adminDetail.username,
      upi: adminDetail.upi,
    });
  } catch (error) {
    console.log(error.message);
    res.status(500).json({
      message: "An error occurred",
      error: error.message,
      success: false,
    });
  }
};

module.exports = {
  getAllCategories,
  postProduct,
  editProduct,
  getAllProducts,
  getProductDetail,
  deleteProduct,
  getAllProductsByCategory,
  postOrders,
  getOrders,
  adminLogin,
  deleteOrders,
  testing,
  isGoogleEnable,
  getAdminDetail,
  updateAdminDetail,
};
