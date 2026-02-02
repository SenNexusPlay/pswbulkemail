require("dotenv").config();
const express = require("express");
const nodemailer = require("nodemailer");
const multer = require("multer");
const xlsx = require("xlsx");
const path = require("path");
const cors = require("cors");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || "psw2026-secret-key-superman";

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

const upload = multer({ storage: multer.memoryStorage() });

mongoose
  .connect(
    process.env.MONGODB_URI || "mongodb://localhost:27017/psw_email_sender",
    {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    },
  )
  .then(() => console.log("MongoDB connected successfully"))
  .catch((err) => console.error("MongoDB connection error:", err));

const adminSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  isActive: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  createdBy: { type: String, default: null },
});

const recipientSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  kelas: { type: String, default: "" },
  emailSent: { type: Boolean, default: false },
  sentAt: { type: Date, default: null },
  createdBy: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});
const Admin = mongoose.model("Admin", adminSchema);
const Recipient = mongoose.model("Recipient", recipientSchema);

async function initializeDefaultAdmin() {
  try {
    const defaultAdmin = await Admin.findOne({ username: "psw2026" });
    if (!defaultAdmin) {
      const hashedPassword = await bcrypt.hash("270708", 10);
      await Admin.create({
        email: "admin@psw2026.com",
        username: "psw2026",
        password: hashedPassword,
        isActive: true,
        createdBy: "system",
      });
      console.log("Default admin created: username=psw2026, password=270708");
    }
  } catch (error) {
    console.error("Error initializing default admin:", error);
  }
}

initializeDefaultAdmin();

function createTransporter(email, password) {
  try {
    return nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: email,
        pass: password,
      },
    });
  } catch (error) {
    console.error("Failed to create email transporter:", error);
    return null;
  }
}

function generateEmailTemplate(name, kelas) {
  // Hitung countdown ke 27 Februari 2026
  const eventDate = new Date("2026-02-27T00:00:00");
  const today = new Date();
  const diffTime = eventDate - today;
  const daysLeft = Math.max(Math.ceil(diffTime / (1000 * 60 * 60 * 24)), 0);

  const countdownText =
    daysLeft > 0 ? `⏳ H-${daysLeft} hari menuju acara!` : "🔥 Acara hari ini!";

  const waLink = "https://wa.me/6281234567890";

  return `
<!DOCTYPE html> 
<html lang="id"> 
<head> 
<meta charset="UTF-8" /> 
<meta name="viewport" content="width=device-width, initial-scale=1.0"/> 
<title>Invitation - PSW 2026</title> 
<style>
  @media (min-width: 1024px) {
    body > div {
      justify-content: center !important;
      padding: 120px 40px !important;
    }
    body > div > div {
      max-width: 880px !important;
      margin: 0 auto !important;
    }
  }
</style>
</head> 
<body 
  style="margin:0; padding:0; font-family: Arial, sans-serif; background: url('https://image2url.com/r2/default/images/1769430698195-6805ea61-6ffb-4632-8ccb-d114e6fe29f1.png') no-repeat center center fixed; background-size: cover;"> 

<div style="min-height:100vh; display:flex; justify-content:center; padding:70px 20px; box-sizing:border-box;"> 

  <div style="
    max-width:760px;
    width:100%;
    text-align:center;
    color:#111827;
    margin:0 auto;
    background:rgba(255,255,255,0.5);
    border-radius:24px;
    padding:50px 30px;
    box-shadow:0 20px 50px rgba(0,0,0,.25);
  "> 

    <h1 style="margin:0 auto 12px; font-size:52px; font-family:'Brush Script MT','Segoe Script','Comic Sans MS',cursive;">
      Invitation
    </h1> 

    <h2 style="margin:0 auto 30px; font-size:24px; letter-spacing:2px; font-family:'Marker Felt','Segoe Print','Arial Black',fantasy;">
      PADMANABA SOCIAL WEEK
    </h2> 

    <div style="margin:0 auto 25px; padding:12px 20px; background:#111827; color:#fff; display:inline-block; border-radius:999px; font-size:14px; font-weight:600;">
      ${countdownText}
    </div>

    <p style="font-size:18px; margin:10px auto 6px;">
      Anda terdaftar sebagai
    </p>

    <p style="font-size:28px; margin:0 auto 12px; font-weight:700; font-family:'Blippo','Arial Black','Impact',fantasy;">
      Peserta Try Out SUPERMAN
    </p>

    <p style="font-size:18px; margin:0 auto 8px;">
      yang akan dilaksanakan pada
    </p>

    <p style="font-size:22px; margin:0 auto 6px; font-weight:600; text-decoration:underline;">
      27 Februari 2026
    </p>

    <p style="font-size:18px; margin:0 auto 30px;">
      di kelas <strong>${kelas || "-"}</strong>
    </p>

    <p style="font-size:16px;line-height:1.9;margin:0 auto 30px;max-width:640px;">
      Silahkan join community WhatsApp di bawah ini lalu masuk ke grup sesuai pembagian kelas 👇
    </p>

    <div style="margin:30px auto 50px;">
      <a href="${waLink}"
         style="
           display:inline-block;
           background:#00CED1;
           color:#ffffff;
           text-decoration:none;
           padding:14px 40px;
           border-radius:999px;
           font-size:16px;
           font-weight:700;
           letter-spacing:.5px;
           box-shadow:0 6px 18px rgba(0,0,0,.25);
         ">
        💬 JOIN GROUP Telegram
      </a>
    </div>

    <div style="margin:40px auto; width:140px; height:4px; background:#111827; border-radius:99px;"></div>

    <div style="background:rgba(255,255,255,0.75); border-left:5px solid #111827; padding:16px 22px; margin:40px auto; font-size:14px; text-align:center; max-width:420px;">
      <strong>📞 CONTACT PERSON</strong><br><br>
      <span style="font-family:'Comic Sans MS','Segoe Print',cursive;">
        Raihan – 08112633520<br>
        Dhisya – 087817900360
      </span>
    </div>

    <p style="margin:40px 0 12px;font-weight:600;font-size:16px;">
      Ditunggu kehadirannya 😄🔥
    </p> 

    <p style="margin:0;font-size:13px;font-weight:bold;">
      Panitia Try Out Superman – PSW 2026
    </p> 

  </div> 
</div> 
</body> 
</html>
`;
}

function generateAdminInviteTemplate(email, username, password, invitedBy) {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Admin Invitation - PSW Email Sender</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Arial', sans-serif; background: linear-gradient(135deg, #667eea 0%, #8b9dc3 100%);">
  <table role="presentation" style="width: 100%; border-collapse: collapse; padding: 50px 20px;">
    <tr>
      <td align="center">
        <table role="presentation" style="width: 600px; max-width: 100%; background-color: #ffffff; border-radius: 16px; box-shadow: 0 12px 48px rgba(0, 0, 0, 0.1); overflow: hidden;">
          <tr>
            <td style="background: linear-gradient(135deg, #667eea 0%, #8b9dc3 100%); padding: 45px 35px; text-align: center;">
              <table role="presentation" style="width: 100%;">
                <tr>
                  <td style="text-align: center;">
                    <div style="width: 72px; height: 72px; background: rgba(255, 255, 255, 0.2); backdrop-filter: blur(10px); border-radius: 16px; margin: 0 auto 20px; display: inline-flex; align-items: center; justify-content: center; border: 1px solid rgba(255, 255, 255, 0.3);">
                      <span style="font-size: 38px;">🛡️</span>
                    </div>
                    <h1 style="margin: 0 0 6px; color: #ffffff; font-size: 28px; font-weight: 700; letter-spacing: -0.3px;">Admin Invitation</h1>
                    <p style="margin: 0; color: rgba(255, 255, 255, 0.9); font-size: 14px; font-weight: 500;">PSW Email Sender System</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding: 45px 35px;">
              <h2 style="margin: 0 0 10px; color: #2d3748; font-size: 22px; font-weight: 600; letter-spacing: -0.2px;">
                ✨ Welcome Aboard!
              </h2>
              <p style="margin: 0 0 32px; color: #718096; font-size: 14px; line-height: 1.7;">
                You've been invited by <strong style="color: #2d3748;">${invitedBy}</strong> to become an administrator of the PSW Email Sender system.
              </p>
              <div style="background: linear-gradient(135deg, #667eea 0%, #8b9dc3 100%); border-radius: 12px; padding: 28px; margin: 0 0 28px; box-shadow: 0 6px 20px rgba(102, 126, 234, 0.18);">
                <p style="margin: 0 0 18px; color: rgba(255, 255, 255, 0.95); font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px;">
                  🔑 Your Login Credentials
                </p>
                <div style="background: rgba(255, 255, 255, 0.2); backdrop-filter: blur(10px); border-radius: 10px; padding: 20px; border: 1px solid rgba(255, 255, 255, 0.3);">
                  <table role="presentation" style="width: 100%; border-collapse: collapse;">
                    <tr>
                      <td style="padding: 7px 0; color: rgba(255, 255, 255, 0.85); font-size: 12px; font-weight: 600; width: 90px;">
                        📧 Email
                      </td>
                      <td style="padding: 7px 0; color: #ffffff; font-size: 13px; font-weight: 600;">${email}</td>
                    </tr>
                    <tr>
                      <td style="padding: 7px 0; color: rgba(255, 255, 255, 0.85); font-size: 12px; font-weight: 600;">
                        👤 Username
                      </td>
                      <td style="padding: 7px 0;">
                        <code style="background-color: rgba(255, 255, 255, 0.25); color: #ffffff; padding: 5px 10px; border-radius: 6px; font-size: 13px; font-weight: 600; font-family: 'Courier New', Courier, monospace; border: 1px solid rgba(255, 255, 255, 0.35);">${username}</code>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding: 7px 0; color: rgba(255, 255, 255, 0.85); font-size: 12px; font-weight: 600;">
                        🔒 Password
                      </td>
                      <td style="padding: 7px 0;">
                        <code style="background-color: rgba(255, 255, 255, 0.25); color: #ffffff; padding: 5px 10px; border-radius: 6px; font-size: 13px; font-weight: 600; font-family: 'Courier New', Courier, monospace; border: 1px solid rgba(255, 255, 255, 0.35);">${password}</code>
                      </td>
                    </tr>
                  </table>
                </div>
              </div>
              <table role="presentation" style="width: 100%; border-collapse: collapse; margin: 0 0 28px;">
                <tr>
                  <td style="background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%); border-radius: 10px; padding: 16px; text-align: center;">
                    <p style="margin: 0; color: #78350f; font-size: 13px; font-weight: 600; line-height: 1.6;">
                      🛡️ Please change your password after first login for security
                    </p>
                  </td>
                </tr>
              </table>
              <table role="presentation" style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td align="center">
                    <a href="http://localhost:3000/login" style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #8b9dc3 100%); color: #ffffff; text-decoration: none; padding: 14px 36px; border-radius: 10px; font-size: 14px; font-weight: 600; text-align: center; box-shadow: 0 4px 12px rgba(102, 126, 234, 0.25);">
                      🚀 Login to Dashboard
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="background: linear-gradient(135deg, #f7fafc 0%, #edf2f7 100%); padding: 28px 35px; text-align: center;">
              <p style="margin: 0 0 3px; color: #2d3748; font-size: 14px; font-weight: 700;">
                📧 PSW Email Sender
              </p>
              <p style="margin: 0 0 12px; color: #718096; font-size: 12px; font-weight: 500;">Padmanaba Social Week 2026</p>
              <p style="margin: 0; color: #a0aec0; font-size: 11px;">© 2026 SMAN 3 Yogyakarta</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({ success: false, error: "No token provided" });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, error: "Invalid token" });
  }
}

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "login.html"));
});

app.get("/login", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "login.html"));
});

app.get("/dashboard", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "dashboard.html"));
});

app.post("/api/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    const admin = await Admin.findOne({ username });
    if (!admin) {
      return res
        .status(401)
        .json({ success: false, error: "Invalid credentials" });
    }

    if (!admin.isActive) {
      return res
        .status(403)
        .json({ success: false, error: "Account not activated" });
    }

    const isValidPassword = await bcrypt.compare(password, admin.password);
    if (!isValidPassword) {
      return res
        .status(401)
        .json({ success: false, error: "Invalid credentials" });
    }

    const token = jwt.sign(
      { id: admin._id, username: admin.username, email: admin.email },
      JWT_SECRET,
      { expiresIn: "24h" },
    );

    res.json({
      success: true,
      token,
      admin: {
        username: admin.username,
        email: admin.email,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: "Server error" });
  }
});

app.post("/api/add-admin", authMiddleware, async (req, res) => {
  try {
    const { email, username, password } = req.body;

    if (!email || !username || !password) {
      return res
        .status(400)
        .json({ success: false, error: "All fields required" });
    }

    const existingAdmin = await Admin.findOne({
      $or: [{ email }, { username }],
    });
    if (existingAdmin) {
      return res
        .status(400)
        .json({ success: false, error: "Email or username already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await Admin.create({
      email,
      username,
      password: hashedPassword,
      isActive: true,
      createdBy: req.user.username,
    });

    const emailTransporter = createTransporter(
      process.env.EMAIL_USER,
      process.env.EMAIL_PASSWORD,
    );

    if (emailTransporter) {
      await emailTransporter.sendMail({
        from: `"PSW Admin System" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: "🎉 Admin Invitation - PSW Email Sender",
        html: generateAdminInviteTemplate(
          email,
          username,
          password,
          req.user.username,
        ),
      });
    }

    res.json({ success: true, admin: { email, username } });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: "Server error" });
  }
});

app.get("/api/admins", authMiddleware, async (req, res) => {
  try {
    const admins = await Admin.find({}, { password: 0 }).sort({
      createdAt: -1,
    });
    res.json({ success: true, admins });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: "Server error" });
  }
});

app.delete("/api/admins/:id", authMiddleware, async (req, res) => {
  try {
    const admin = await Admin.findById(req.params.id);

    if (admin.username === "psw2026") {
      return res
        .status(403)
        .json({ success: false, error: "Cannot delete default admin" });
    }

    await Admin.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: "Server error" });
  }
});

app.get("/api/recipients", authMiddleware, async (req, res) => {
  try {
    const recipients = await Recipient.find({ createdBy: req.user.username })
      .select("-token")
      .sort({ createdAt: -1 });

    res.json({ success: true, recipients });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: "Server error" });
  }
});

app.post("/api/recipients", authMiddleware, async (req, res) => {
  try {
    const { name, email, kelas } = req.body;

    const recipient = await Recipient.create({
      name,
      email,
      kelas: kelas || "",
      createdBy: req.user.username,
    });

    res.json({ success: true, recipient });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: "Server error" });
  }
});

app.delete("/api/recipients/:id", authMiddleware, async (req, res) => {
  try {
    await Recipient.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: "Server error" });
  }
});

app.post(
  "/api/parse-excel",
  authMiddleware,
  upload.single("file"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res
          .status(400)
          .json({ success: false, error: "No file uploaded" });
      }

      console.log("File received:", req.file.originalname);

      const workbook = xlsx.read(req.file.buffer, { type: "buffer" });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];

      const jsonData = xlsx.utils.sheet_to_json(sheet, {
        header: ["name", "email", "kelas"],
        range: 1,
        defval: "",
      });

      console.log("Raw parsed data:", jsonData);

      const parsedData = [];

      for (const row of jsonData) {
        if (row.name && row.email) {
          const cleanData = {
            name: String(row.name).trim(),
            email: String(row.email).trim().toLowerCase(),
            kelas: row.kelas ? String(row.kelas).trim() : "",
          };

          if (cleanData.email.includes("@")) parsedData.push(cleanData);
        }
      }

      console.log("Cleaned data:", parsedData);
      if (parsedData.length === 0) {
        return res.status(400).json({
          success: false,
          error: "No valid data found. Format: Column A=Name, B=Email, C=Kelas",
        });
      }

      return res.json({
        success: true,
        data: parsedData,
        count: parsedData.length,
      });
    } catch (error) {
      console.error("Excel parse error:", error);
      res.status(500).json({
        success: false,
        error: "Failed to parse Excel file: " + error.message,
      });
    }
  },
);

app.post("/api/send-bulk-emails", authMiddleware, async (req, res) => {
  try {
    const { recipients } = req.body;

    if (!Array.isArray(recipients) || recipients.length === 0) {
      return res
        .status(400)
        .json({ success: false, error: "Invalid recipients data" });
    }

    const emailTransporter = createTransporter(
      process.env.EMAIL_USER,
      process.env.EMAIL_PASSWORD,
    );

    if (!emailTransporter) {
      return res
        .status(500)
        .json({ success: false, error: "Email service not configured" });
    }

    const results = [];
    for (const recipient of recipients) {
      try {
        await emailTransporter.sendMail({
          from: `"Padmanaba Social Week 2026" <${process.env.EMAIL_USER}>`,
          to: recipient.email,
          subject: "Invitation - Try Out Superman 2026",
          html: generateEmailTemplate(recipient.name, recipient.kelas),
        });

        await Recipient.updateOne(
          { _id: recipient._id },
          { emailSent: true, sentAt: new Date() },
        );

        results.push({ email: recipient.email, success: true });
        console.log(`✓ Email sent to: ${recipient.email}`);
      } catch (error) {
        console.error(`✗ Failed to send to ${recipient.email}:`, error.message);
        results.push({
          email: recipient.email,
          success: false,
          error: error.message,
        });
      }

      await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    res.json({ success: true, results });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: "Server error" });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Admin - username: psw2026, password: 270708`);
});
