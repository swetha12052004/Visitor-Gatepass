require("dotenv").config();
const express = require("express");
const sql = require("mssql");
const cors = require("cors");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const axios = require("axios");
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Serve uploaded images
if (!fs.existsSync("uploads")) fs.mkdirSync("uploads");
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ================= MULTER SETUP =================
const storage = multer.diskStorage({
  destination: "uploads/",
  filename: (req, file, cb) => {
    const mobile = req.body.mobile;
    const timestamp = Date.now();
    const ext = path.extname(file.originalname) || ".jpeg";
    cb(null, `${mobile}_${timestamp}${ext}`);
  }
});
const upload = multer({ storage });

// ================= SQL CONFIG =================
const dbConfig = {
  server: process.env.DB_SERVER,
  port: 1433,
  database: process.env.DB_DATABASE,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  options: {
    trustServerCertificate: true,
    encrypt: false,
  },
};

// Connect SQL once
sql.connect(dbConfig)
  .then(() => console.log("✅ SQL Server Connected"))
  .catch((err) => console.error("❌ DB Connection Error:", err));

// ================= HELPER: Fix Base64 Padding =================
const fixBase64Padding = (base64) => {
  let cleanBase64 = base64.replace(/=+$/, '');
  const padding = (4 - (cleanBase64.length % 4)) % 4;
  return cleanBase64 + '='.repeat(padding);
};

// ================= HELPER: Clean Base64 String =================
const cleanBase64String = (base64String) => {
  let cleanString = base64String;
  if (base64String.includes(',')) {
    cleanString = base64String.split(',')[1];
  }
  cleanString = cleanString.replace(/\s/g, '');
  cleanString = fixBase64Padding(cleanString);
  return cleanString;
};

// ================= MAIN EXTRACT ENDPOINT (SIMPLIFIED - NO VALIDATION) =================
app.post("/extract_invoice", async (req, res) => {
  try {
    const { image, qr_value } = req.body;

    if (!image) {
      return res.status(400).json({ error: "Invoice image is required" });
    }

    console.log("✅ Processing invoice...");
   
    // Ensure qr_value is a string
    let qrValueString = qr_value;
    if (typeof qr_value === 'object') {
      qrValueString = JSON.stringify(qr_value);
    }

    // Clean and fix the base64 image data
    let cleanedImage = image;
    if (!image.startsWith('data:')) {
      const mimeType = req.body.mimeType || 'image/jpeg';
      cleanedImage = `data:${mimeType};base64,${cleanBase64String(image)}`;
    } else {
      const parts = image.split(',');
      if (parts.length === 2) {
        const cleanedBase64 = cleanBase64String(parts[1]);
        cleanedImage = `${parts[0]},${cleanedBase64}`;
      }
    }

    // Forward to sir's API - SIMPLY PASS THROUGH
    const response = await axios.post('http://192.168.101.21:5001/extract_invoice', {
      image: cleanedImage,
      qr_value: qrValueString
    }, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 30000
    });

    console.log("✅ Received response from sir's API");
   
    // Pass through the response exactly as received - NO MODIFICATIONS
    res.json(response.data);

  } catch (err) {
    console.error("❌ Proxy error:", err.message);
   
    if (err.response) {
      return res.status(err.response.status).json({
        error: "External API error",
        status: err.response.status,
        details: err.response.data
      });
    }
   
    if (err.code === 'ECONNREFUSED') {
      return res.status(503).json({
        error: "Sir's API is not reachable",
        details: "Please check if the API server is running at http://192.168.101.21:5001"
      });
    }
   
    res.status(500).json({
      error: "Failed to process invoice",
      details: err.message
    });
  }
});
// ================= ASN HEADER PROXY =================
app.post("/api/asn_header", async (req, res) => {
  try {
    console.log("\n" + "=".repeat(50));
    console.log("📦 ASN Payload Received:");
    console.log(JSON.stringify(req.body, null, 2));
    console.log("=".repeat(50));
    
    const response = await axios.post('http://192.168.101.13:8412/trn_asn_hdr', req.body, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 30000
    });
    console.log("✅ ASN Response:", JSON.stringify(response.data, null, 2));
    res.json(response.data);
    
  } catch (error) {
    console.error("❌ ASN Error:", error.message);
    res.status(500).json({ error: error.message });
  }
});

// ================= VISITOR ROUTES (Keep as is) =================
app.get("/api/visitors", async (req, res) => {
  try {
    const pool = await sql.connect(dbConfig);
    const result = await pool.request().query("SELECT * FROM visitors");
    res.json(result.recordset);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Fetch failed" });
  }
});

app.post("/api/visitors", upload.single("photo"), async (req, res) => {
  try {
    const pool = await sql.connect(dbConfig);
    const {
      mobile,
      name,
      address,
      company,
      departmentName,
      departmentCode,
      personName,
      empCode,
      purpose,
      extraMembers,
      photoFilename,
    } = req.body;

    const visitorId = "V" + Date.now();
    const transactionId = "T" + Math.floor(Math.random() * 100000);

    let photoPath = null;
    if (req.file) {
      photoPath = req.file.filename;
    } else if (photoFilename) {
      photoPath = photoFilename;
    }

    await pool.request()
      .input("visitorId", sql.NVarChar, visitorId)
      .input("transactionId", sql.NVarChar, transactionId)
      .input("mobile", sql.NVarChar, mobile)
      .input("name", sql.NVarChar, name || null)
      .input("address", sql.NVarChar, address || null)
      .input("company", sql.NVarChar, company || null)
      .input("department", sql.NVarChar, departmentName || null)
      .input("departmentCode", sql.VarChar, departmentCode || null)
      .input("personToMeet", sql.NVarChar, personName || null)
      .input("employeeCode", sql.VarChar, empCode || null)
      .input("purpose", sql.NVarChar, purpose || null)
      .input("extraMembers", sql.Int, parseInt(extraMembers) || 0)
      .input("photo", sql.VarChar, photoPath || null)
      .query(`
        INSERT INTO visitors
        (visitorId, transactionId, mobile, name, address, company, department,
         departmentCode, personToMeet, employeeCode, purpose, extraMembers, photo, inTime)
        VALUES
        (@visitorId, @transactionId, @mobile, @name, @address, @company, @department,
         @departmentCode, @personToMeet, @employeeCode, @purpose, @extraMembers, @photo, GETDATE())
      `);

    res.json({ message: "Visitor added successfully", visitorId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Insert failed", details: err.message });
  }
});

app.get("/api/visitors/active", async (req, res) => {
  try {
    const pool = await sql.connect(dbConfig);
    const result = await pool.request().query("SELECT * FROM visitors WHERE outTime IS NULL");
    res.json(result.recordset);
  } catch (err) {
    res.status(500).json({ error: "Active visitors fetch failed" });
  }
});

app.put("/api/visitors/exit/:mobile", async (req, res) => {
  try {
    const mobile = req.params.mobile;
    const pool = await sql.connect(dbConfig);
    await pool.request()
      .input("mobile", sql.VarChar, mobile)
      .query(`UPDATE visitors SET outTime = GETDATE() WHERE mobile = @mobile AND outTime IS NULL`);
    res.json({ message: "Visitor exited successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Exit failed" });
  }
});

app.get("/api/visitors/history", async (req, res) => {
  try {
    const pool = await sql.connect(dbConfig);
    const result = await pool.request().query("SELECT * FROM visitors ORDER BY inTime DESC");
    res.json(result.recordset);
  } catch (err) {
    res.status(500).json({ error: "History fetch failed" });
  }
});

app.get("/api/visitors/check/:mobile", async (req, res) => {
  try {
    const mobile = req.params.mobile;
    const pool = await sql.connect(dbConfig);
    const result = await pool.request()
      .input("mobile", sql.VarChar, mobile)
      .query("SELECT * FROM visitors WHERE mobile = @mobile AND outTime IS NULL");
    res.json({ isActive: result.recordset.length > 0, visitor: result.recordset[0] || null });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.get("/test", (req, res) => {
  res.json({ message: "Server is running!" });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📡 Test endpoint: http://localhost:${PORT}/test`);
  console.log(`📡 Extract endpoint: http://localhost:${PORT}/extract_invoice`);
});