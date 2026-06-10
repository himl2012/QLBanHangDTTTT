const http = require("http");
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const crypto = require("crypto");

// 🔥 CÁC THƯ VIỆN BẮT BUỘC
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const nodemailer = require("nodemailer");
const multer = require("multer");

// Nạp cấu hình từ file .env
require("dotenv").config({
  path: path.join(__dirname, ".env"),
});

// Lấy bộ kết nối database
const { getPool } = require("./db");

// Khởi tạo Express app
const apiApp = express();
apiApp.use(cors());
apiApp.use(express.json({ limit: "50mb" }));
apiApp.use(express.urlencoded({ limit: "50mb", extended: true }));
apiApp.use((req, res, next) => {
  console.log(`[API] ${req.method} ${req.url}`);
  next();
});

// ===== MULTER - UPLOAD ẢNH =====
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, "DoAn_Web1-master", "uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    var ext = path.extname(file.originalname).toLowerCase() || ".jpg";
    // Chỉ dùng timestamp + extension, bỏ hoàn toàn tên gốc
    const tenFile = Date.now() + ext;
    cb(null, tenFile);
  },
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: function (req, file, cb) {
    if (!file.mimetype.startsWith("image/")) {
      return cb(new Error("Chỉ chấp nhận file ảnh!"));
    }
    cb(null, true);
  },
});

// API upload ảnh
apiApp.post("/api/upload", upload.single("hinhanh"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "Không có file nào được upload!" });
  }
  const duongDan = "/uploads/" + req.file.filename;
  res.json({ message: "Upload thành công!", duongDan: duongDan });
});

// Cấu hình mail
const bo_gui_mail = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// 1. API ĐẶC BIỆT: Kiểm tra kết nối trực tiếp với HeidiSQL (MySQL)
apiApp.get("/api/db/ping", async (req, res) => {
  try {
    const pool = getPool();
    await pool.query("SELECT 1"); // Chạy lệnh test siêu nhẹ
    res.json({
      ok: true,
      message: "Kết nối đến Database HeidiSQL thành công 100%!",
      database: process.env.DB_NAME,
    });
  } catch (error) {
    console.error("Lỗi kết nối DB:", error.message);
    res.status(500).json({
      ok: false,
      message: "Thất bại! Backend không thể kết nối đến Database.",
      error: error.message,
    });
  }
});

// 2. API Lấy sản phẩm và Banner cho trang chủ từ HeidiSQL
apiApp.get("/api/trang-chu", async (req, res) => {
  try {
    const pool = getPool();
    const [sanPham] = await pool.query(
      "SELECT * FROM sanpham WHERE trangthai = 1",
    );
    const [banner] = await pool.query(
      "SELECT * FROM banner WHERE trangthai = 1 ORDER BY thu_tu ASC",
    );
    res.json({ sanPham, banner });
  } catch (error) {
    res.status(500).json({
      message: "Lỗi kết nối cơ sở dữ liệu khi lấy dữ liệu trang chủ!",
      error: error.message,
    });
  }
});

// 3. API Đăng ký tài khoản (Gửi mail xác minh chứa link tạo mật khẩu)
apiApp.post("/api/auth/dang-ky", async (req, res) => {
  const { username, email, tennd, dienthoai, diachi, ngaysinh, gioitinh } =
    req.body;
  try {
    const pool = getPool();
    const [userCu] = await pool.query(
      "SELECT * FROM nguoidung WHERE username = ? OR email = ?",
      [username, email],
    );
    if (userCu.length > 0) {
      return res
        .status(400)
        .json({ message: "Tên đăng nhập hoặc Email này đã tồn tại!" });
    }

    const token = crypto.randomBytes(32).toString("hex");
    const hanToken = new Date(Date.now() + 15 * 60 * 1000); // Token hết hạn sau 15 phút

    await pool.query(
      `INSERT INTO nguoidung (username, email, tennd, dienthoai, diachi, ngaysinh, gioitinh, ma_xac_minh, han_ma_xac_minh, phanquyen, da_xac_minh) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0)`,
      [
        username,
        email,
        tennd,
        dienthoai,
        diachi,
        ngaysinh || null,
        gioitinh || null,
        token,
        hanToken,
      ],
    );

    // Đường dẫn trỏ về giao diện thiết lập mật khẩu của bạn
    const linkKichHoat = `http://localhost:${process.env.PORT || 8000}/thietlapmatkhau.html?token=${token}`;

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: "Kích hoạt tài khoản - Web Bán Điện Thoại",
      html: `
        <h3>Xin chào ${tennd},</h3>
        <p>Vui lòng nhấn vào nút bên dưới để tạo mật khẩu và kích hoạt tài khoản của bạn:</p>
        <a href="${linkKichHoat}" style="padding: 10px 20px; background-color: #28a745; color: white; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">Tạo Mật Khẩu & Kích Hoạt</a>
      `,
    };

    await bo_gui_mail.sendMail(mailOptions);
    res.json({
      message:
        "Đăng ký thành công! Vui lòng kiểm tra Email để cài đặt mật khẩu.",
    });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ message: "Lỗi hệ thống Backend không thể đăng ký." });
  }
});

// 4. API Thiết lập mật khẩu mới (Mã hóa Bcrypt bảo mật)
apiApp.post("/api/auth/thiet-lap-mat-khau", async (req, res) => {
  const { token, mat_khau_moi } = req.body;
  try {
    const pool = getPool();
    const [users] = await pool.query(
      "SELECT * FROM nguoidung WHERE ma_xac_minh = ? AND han_ma_xac_minh > NOW()",
      [token],
    );
    if (users.length === 0) {
      return res
        .status(400)
        .json({ message: "Mã xác nhận sai hoặc đường dẫn đã hết hiệu lực!" });
    }

    const user = users[0];
    const salt = await bcrypt.genSalt(10);
    const passwordMaHoa = await bcrypt.hash(mat_khau_moi, salt);

    await pool.query(
      "UPDATE nguoidung SET password = ?, da_xac_minh = 1, ma_xac_minh = NULL, han_ma_xac_minh = NULL WHERE idnd = ?",
      [passwordMaHoa, user.idnd],
    );
    res.json({
      message: "Đặt mật khẩu thành công! Bạn có thể tiến hành đăng nhập.",
    });
  } catch (error) {
    res.status(500).json({ message: "Lỗi hệ thống khi thiết lập mật khẩu." });
  }
});
// ========================================================
// 🏭 API QUẢN LÝ HÃNG
// ========================================================

// Lấy danh sách tất cả hãng
apiApp.get("/api/hang", async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query("SELECT * FROM hang ORDER BY ten_hang ASC");
    res.json(rows);
  } catch (e) {
    res
      .status(500)
      .json({ message: "Lỗi lấy danh sách hãng", error: e.message });
  }
});

// Thêm hãng mới
apiApp.post("/api/hang", async (req, res) => {
  const { ten_hang, logo, nuoc_xuat_xu, nam_thanh_lap, website, mo_ta } =
    req.body;
  if (!ten_hang)
    return res.status(400).json({ message: "Tên hãng không được trống!" });
  try {
    const pool = getPool();
    // Kiểm tra trùng tên
    const [check] = await pool.query(
      "SELECT id_hang FROM hang WHERE ten_hang = ?",
      [ten_hang],
    );
    if (check.length > 0)
      return res.status(400).json({ message: "Hãng này đã tồn tại!" });

    const [result] = await pool.query(
      "INSERT INTO hang (ten_hang, logo, nuoc_xuat_xu, nam_thanh_lap, website, mo_ta) VALUES (?,?,?,?,?,?)",
      [
        ten_hang,
        logo || null,
        nuoc_xuat_xu || null,
        nam_thanh_lap || null,
        website || null,
        mo_ta || null,
      ],
    );
    res.json({ message: "Thêm hãng thành công!", id_hang: result.insertId });
  } catch (e) {
    res.status(500).json({ message: "Lỗi thêm hãng", error: e.message });
  }
});

// Sửa hãng
apiApp.put("/api/hang/:id", async (req, res) => {
  const {
    ten_hang,
    logo,
    nuoc_xuat_xu,
    nam_thanh_lap,
    website,
    mo_ta,
    trang_thai,
  } = req.body;
  try {
    const pool = getPool();
    await pool.query(
      "UPDATE hang SET ten_hang=?, logo=?, nuoc_xuat_xu=?, nam_thanh_lap=?, website=?, mo_ta=?, trang_thai=? WHERE id_hang=?",
      [
        ten_hang,
        logo || null,
        nuoc_xuat_xu || null,
        nam_thanh_lap || null,
        website || null,
        mo_ta || null,
        trang_thai ?? 1,
        req.params.id,
      ],
    );
    res.json({ message: "Cập nhật hãng thành công!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi sửa hãng", error: e.message });
  }
});

// Xóa hãng
apiApp.delete("/api/hang/:id", async (req, res) => {
  try {
    const pool = getPool();
    await pool.query("DELETE FROM hang WHERE id_hang = ?", [req.params.id]);
    res.json({ message: "Xóa hãng thành công!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi xóa hãng", error: e.message });
  }
});
// ========================================================
// 📱 API MODEL ĐIỆN THOẠI
// ========================================================

// Lấy danh sách tất cả model
apiApp.get("/api/model", async (req, res) => {
  try {
    const pool = getPool();
    const hang = req.query.hang; // lấy ?hang=Apple nếu có

    let query = `
      SELECT m.*, h.ten_hang as ten_hang_lk, n.ten as ten_ncc
      FROM model_dienthoai m
      LEFT JOIN hang h ON m.id_hang = h.id_hang
      LEFT JOIN nhacungcap n ON m.id_ncc = n.id_ncc
    `;
    const params = [];

    if (hang) {
      query += " WHERE m.ten_hang = ?";
      params.push(hang);
    }

    query += " ORDER BY m.ten_model ASC";

    const [rows] = await pool.query(query, params);
    res.json(rows);
  } catch (e) {
    res
      .status(500)
      .json({ message: "Lỗi lấy danh sách model", error: e.message });
  }
});

// Lấy 1 model theo id
apiApp.get("/api/model/:id", async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      "SELECT * FROM model_dienthoai WHERE id_model = ?",
      [req.params.id],
    );
    if (rows.length === 0)
      return res.status(404).json({ message: "Không tìm thấy model!" });
    res.json(rows[0]);
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

// Thêm model mới
apiApp.post("/api/model", async (req, res) => {
  const {
    id_hang,
    ten_hang,
    ten_model,
    kich_thuoc,
    cong_nghe_mh,
    cam_sau,
    cam_truoc,
    chipset,
    bo_nho,
    pin,
    he_dieu_hanh,
    do_phan_giai,
    tinh_nang_mh,
    gia_nhap,
    gia_ban,
    so_luong_nhap,
    nguoi_nhap,
    id_ncc,
    ngay_nhap,
    ghi_chu,
  } = req.body;

  if (!id_hang || !ten_model)
    return res
      .status(400)
      .json({ message: "Vui lòng nhập đầy đủ hãng và tên model!" });

  try {
    const pool = getPool();
    const [result] = await pool.query(
      `
      INSERT INTO model_dienthoai 
      (id_hang, ten_hang, ten_model, kich_thuoc, cong_nghe_mh, cam_sau, cam_truoc,
       chipset, bo_nho, pin, he_dieu_hanh, do_phan_giai, tinh_nang_mh,
       gia_nhap, gia_ban, so_luong_nhap, nguoi_nhap, id_ncc, ngay_nhap, ghi_chu)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `,
      [
        id_hang,
        ten_hang,
        ten_model,
        kich_thuoc || null,
        cong_nghe_mh || null,
        cam_sau || null,
        cam_truoc || null,
        chipset || null,
        bo_nho || null,
        pin || null,
        he_dieu_hanh || null,
        do_phan_giai || null,
        tinh_nang_mh || null,
        gia_nhap || null,
        gia_ban || null,
        so_luong_nhap || 0,
        nguoi_nhap || null,
        id_ncc || null,
        ngay_nhap || null,
        ghi_chu || null,
      ],
    );

    // Lưu lịch sử nhập kho
    if (so_luong_nhap > 0) {
      const [ncc] = id_ncc
        ? await pool.query("SELECT ten FROM nhacungcap WHERE id_ncc = ?", [
            id_ncc,
          ])
        : [[]];
      await pool.query(
        `
        INSERT INTO lichsu_nhapkho (id_model, ten_model, so_luong, gia_nhap, nguoi_nhap, id_ncc, ten_ncc, ngay_nhap, ghi_chu)
        VALUES (?,?,?,?,?,?,?,?,?)
      `,
        [
          result.insertId,
          ten_model,
          so_luong_nhap,
          gia_nhap || 0,
          nguoi_nhap || null,
          id_ncc || null,
          ncc[0]?.ten || null,
          ngay_nhap || null,
          ghi_chu || null,
        ],
      );
    }

    res.json({ message: "Thêm model thành công!", id_model: result.insertId });
  } catch (e) {
    res.status(500).json({ message: "Lỗi thêm model", error: e.message });
  }
});

// Sửa model
apiApp.put("/api/model/:id", async (req, res) => {
  const {
    id_hang,
    ten_hang,
    ten_model,
    kich_thuoc,
    cong_nghe_mh,
    cam_sau,
    cam_truoc,
    chipset,
    bo_nho,
    pin,
    he_dieu_hanh,
    do_phan_giai,
    tinh_nang_mh,
    gia_nhap,
    gia_ban,
    trang_thai,
  } = req.body;
  try {
    const pool = getPool();
    await pool.query(
      `
      UPDATE model_dienthoai SET
      id_hang=?, ten_hang=?, ten_model=?,
      kich_thuoc=?, cong_nghe_mh=?, cam_sau=?, cam_truoc=?,
      chipset=?, bo_nho=?, pin=?, he_dieu_hanh=?, do_phan_giai=?, tinh_nang_mh=?,
      gia_nhap=?, gia_ban=?, trang_thai=?
      WHERE id_model=?
    `,
      [
        id_hang,
        ten_hang,
        ten_model,
        kich_thuoc || null,
        cong_nghe_mh || null,
        cam_sau || null,
        cam_truoc || null,
        chipset || null,
        bo_nho || null,
        pin || null,
        he_dieu_hanh || null,
        do_phan_giai || null,
        tinh_nang_mh || null,
        gia_nhap || null,
        gia_ban || null,
        trang_thai ?? 1,
        req.params.id,
      ],
    );
    res.json({ message: "Cập nhật model thành công!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi sửa model", error: e.message });
  }
});

// Xóa model
apiApp.delete("/api/model/:id", async (req, res) => {
  try {
    const pool = getPool();
    await pool.query("DELETE FROM model_dienthoai WHERE id_model = ?", [
      req.params.id,
    ]);
    res.json({ message: "Xóa model thành công!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi xóa model", error: e.message });
  }
});

// Lấy lịch sử nhập kho theo model
apiApp.get("/api/model/:id/lichsu", async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      "SELECT * FROM lichsu_nhapkho WHERE id_model = ? ORDER BY ngay_nhap DESC",
      [req.params.id],
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: "Lỗi lấy lịch sử", error: e.message });
  }
});

// Nhập thêm kho cho model đã có
apiApp.post("/api/model/:id/nhapkho", async (req, res) => {
  const { so_luong, gia_nhap, nguoi_nhap, id_ncc, ngay_nhap, ghi_chu } =
    req.body;
  if (!so_luong || so_luong <= 0)
    return res.status(400).json({ message: "Số lượng không hợp lệ!" });
  try {
    const pool = getPool();
    const [model] = await pool.query(
      "SELECT * FROM model_dienthoai WHERE id_model = ?",
      [req.params.id],
    );
    if (model.length === 0)
      return res.status(404).json({ message: "Không tìm thấy model!" });

    // Cộng thêm số lượng
    await pool.query(
      "UPDATE model_dienthoai SET so_luong_nhap = so_luong_nhap + ? WHERE id_model = ?",
      [so_luong, req.params.id],
    );

    // Lưu lịch sử
    const [ncc] = id_ncc
      ? await pool.query("SELECT ten FROM nhacungcap WHERE id_ncc = ?", [
          id_ncc,
        ])
      : [[]];
    await pool.query(
      `
      INSERT INTO lichsu_nhapkho (id_model, ten_model, so_luong, gia_nhap, nguoi_nhap, id_ncc, ten_ncc, ngay_nhap, ghi_chu)
      VALUES (?,?,?,?,?,?,?,?,?)
    `,
      [
        req.params.id,
        model[0].ten_model,
        so_luong,
        gia_nhap || 0,
        nguoi_nhap || null,
        id_ncc || null,
        ncc[0]?.ten || null,
        ngay_nhap || null,
        ghi_chu || null,
      ],
    );

    res.json({ message: "Nhập kho thành công!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi nhập kho", error: e.message });
  }
});
// ========================================================
// 🛍️ API SẢN PHẨM
// ========================================================

// Lấy danh sách tất cả sản phẩm
apiApp.get("/api/sanpham", async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(`
      SELECT s.*, h.ten_hang as ten_hang_lk
      FROM sanpham s
      LEFT JOIN hang h ON s.id_hang = h.id_hang
      ORDER BY s.ngay_tao DESC
    `);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: "Lỗi lấy sản phẩm", error: e.message });
  }
});

// Tự động tạo mã sản phẩm - PHẢI TRƯỚC /:id
apiApp.get("/api/sanpham/mauto/:ten_hang", async (req, res) => {
  try {
    const pool = getPool();
    const prefix = req.params.ten_hang.substring(0, 3).toUpperCase();
    const [rows] = await pool.query(
      "SELECT COUNT(*) as dem FROM sanpham WHERE id_hang = (SELECT id_hang FROM hang WHERE ten_hang = ? LIMIT 1)",
      [req.params.ten_hang],
    );
    const ma = prefix + rows[0].dem;
    res.json({ masp: ma });
  } catch (e) {
    res.status(500).json({ message: "Lỗi tạo mã", error: e.message });
  }
});

// Lấy 1 sản phẩm theo id - SAU mauto
apiApp.get("/api/sanpham/:id", async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query("SELECT * FROM sanpham WHERE idsp = ?", [
      req.params.id,
    ]);
    if (rows.length === 0)
      return res.status(404).json({ message: "Không tìm thấy sản phẩm!" });
    res.json(rows[0]);
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});
// Thêm sản phẩm mới
apiApp.post("/api/sanpham", async (req, res) => {
  const {
    masp,
    tensp,
    id_hang,
    ten_hang,
    id_model,
    hinhanh,
    gia,
    khuyen_mai_ten,
    khuyen_mai_giatri,
    so_sao,
    so_danh_gia,
    so_luong_ton,
    kich_thuoc,
    cong_nghe_mh,
    cam_sau,
    cam_truoc,
    chipset,
    bo_nho,
    pin,
    he_dieu_hanh,
    do_phan_giai,
    tinh_nang_mh,
  } = req.body;

  if (!masp || !tensp || !id_hang)
    return res
      .status(400)
      .json({ message: "Vui lòng nhập đầy đủ mã, tên và hãng!" });

  try {
    const pool = getPool();

    // Kiểm tra trùng mã
    const [check] = await pool.query(
      "SELECT idsp FROM sanpham WHERE masp = ?",
      [masp],
    );
    if (check.length > 0)
      return res.status(400).json({ message: "Mã sản phẩm đã tồn tại!" });

    const [result] = await pool.query(
      `
      INSERT INTO sanpham 
      (masp, tensp, id_hang, ten_hang, id_model, hinhanh, gia,
       khuyen_mai_ten, khuyen_mai_giatri, so_sao, so_danh_gia, so_luong_ton,
       kich_thuoc, cong_nghe_mh, cam_sau, cam_truoc, chipset, bo_nho, 
       pin, he_dieu_hanh, do_phan_giai, tinh_nang_mh)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `,
      [
        masp,
        tensp,
        id_hang,
        ten_hang,
        id_model || null,
        hinhanh || null,
        gia || 0,
        khuyen_mai_ten || null,
        khuyen_mai_giatri || null,
        so_sao || 0,
        so_danh_gia || 0,
        so_luong_ton || 0,
        kich_thuoc || null,
        cong_nghe_mh || null,
        cam_sau || null,
        cam_truoc || null,
        chipset || null,
        bo_nho || null,
        pin || null,
        he_dieu_hanh || null,
        do_phan_giai || null,
        tinh_nang_mh || null,
      ],
    );

    res.json({ message: "Thêm sản phẩm thành công!", idsp: result.insertId });
  } catch (e) {
    res.status(500).json({ message: "Lỗi thêm sản phẩm", error: e.message });
  }
});

// Sửa sản phẩm
apiApp.put("/api/sanpham/:id", async (req, res) => {
  const {
    masp,
    tensp,
    id_hang,
    ten_hang,
    id_model,
    hinhanh,
    gia,
    khuyen_mai_ten,
    khuyen_mai_giatri,
    so_sao,
    so_danh_gia,
    so_luong_ton,
    kich_thuoc,
    cong_nghe_mh,
    cam_sau,
    cam_truoc,
    chipset,
    bo_nho,
    pin,
    he_dieu_hanh,
    do_phan_giai,
    tinh_nang_mh,
    trang_thai,
  } = req.body;

  try {
    const pool = getPool();
    await pool.query(
      `
      UPDATE sanpham SET
      masp=?, tensp=?, id_hang=?, ten_hang=?, id_model=?,
      hinhanh=?, gia=?, khuyen_mai_ten=?, khuyen_mai_giatri=?,
      so_sao=?, so_danh_gia=?, so_luong_ton=?,
      kich_thuoc=?, cong_nghe_mh=?, cam_sau=?, cam_truoc=?,
      chipset=?, bo_nho=?, pin=?, he_dieu_hanh=?, 
      do_phan_giai=?, tinh_nang_mh=?, trang_thai=?
      WHERE idsp=?
    `,
      [
        masp,
        tensp,
        id_hang,
        ten_hang,
        id_model || null,
        hinhanh || null,
        gia || 0,
        khuyen_mai_ten || null,
        khuyen_mai_giatri || null,
        so_sao || 0,
        so_danh_gia || 0,
        so_luong_ton || 0,
        kich_thuoc || null,
        cong_nghe_mh || null,
        cam_sau || null,
        cam_truoc || null,
        chipset || null,
        bo_nho || null,
        pin || null,
        he_dieu_hanh || null,
        do_phan_giai || null,
        tinh_nang_mh || null,
        trang_thai ?? 1,
        req.params.id,
      ],
    );
    res.json({ message: "Cập nhật sản phẩm thành công!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi sửa sản phẩm", error: e.message });
  }
});

// Xóa sản phẩm
apiApp.delete("/api/sanpham/:id", async (req, res) => {
  try {
    const pool = getPool();
    await pool.query("DELETE FROM sanpham WHERE idsp = ?", [req.params.id]);
    res.json({ message: "Xóa sản phẩm thành công!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi xóa sản phẩm", error: e.message });
  }
});

// Nhập kho sản phẩm
apiApp.put("/api/sanpham/:id/nhapkho", async (req, res) => {
  const { so_luong } = req.body;
  if (!so_luong || so_luong <= 0)
    return res.status(400).json({ message: "Số lượng không hợp lệ!" });
  try {
    const pool = getPool();
    await pool.query(
      "UPDATE sanpham SET so_luong_ton = so_luong_ton + ? WHERE idsp = ?",
      [so_luong, req.params.id],
    );
    res.json({ message: "Nhập kho thành công!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi nhập kho", error: e.message });
  }
});

// Tự động tạo mã sản phẩm
apiApp.get("/api/sanpham/mauto/:ten_hang", async (req, res) => {
  try {
    const pool = getPool();
    const prefix = req.params.ten_hang.substring(0, 3).toUpperCase();
    const [rows] = await pool.query(
      "SELECT COUNT(*) as dem FROM sanpham WHERE id_hang = (SELECT id_hang FROM hang WHERE ten_hang = ? LIMIT 1)",
      [req.params.ten_hang],
    );
    const ma = prefix + rows[0].dem;
    res.json({ masp: ma });
  } catch (e) {
    res.status(500).json({ message: "Lỗi tạo mã", error: e.message });
  }
});
// ========================================================
// 🌐 BỘ KHUNG ĐỌC FILE HTML/CSS/JS GỐC CỦA BẠN (ĐÃ TỐI ƯU)
// ========================================================
const siteDir = path.join(__dirname, "DoAn_Web1-master");
const args = process.argv.slice(2);
const shouldOpenBrowser = args.includes("--open");

const mimeTypes = {
  ".css": "text/css; charset=utf-8",
  ".gif": "image/gif",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
};

function send(res, statusCode, headers, body) {
  res.writeHead(statusCode, headers);
  res.end(body);
}

function getPortFromArgs() {
  const portArgIndex = args.indexOf("--port");
  if (portArgIndex === -1) return null;
  const rawPort = Number(args[portArgIndex + 1]);
  if (!Number.isInteger(rawPort) || rawPort <= 0) {
    console.error("Invalid value for --port.");
    process.exit(1);
  }
  return rawPort;
}

function getFilePath(urlPath) {
  const cleanPath = decodeURIComponent(urlPath.split("?")[0]);
  const normalized = path.normalize(cleanPath).replace(/^(\.\.[/\\])+/, "");
  const relativePath =
    normalized === path.sep ? "" : normalized.replace(/^[/\\]/, "");
  let filePath = path.join(siteDir, relativePath);

  if (!filePath.startsWith(siteDir)) return null;
  if (!path.extname(filePath)) filePath = path.join(filePath, "index.html");
  return filePath;
}

function tryOpenBrowser(targetUrl) {
  let command, browserArgs;
  if (process.platform === "win32") {
    command = "cmd";
    browserArgs = ["/c", "start", "", targetUrl];
  } else if (process.platform === "darwin") {
    command = "open";
    browserArgs = [targetUrl];
  } else {
    command = "xdg-open";
    browserArgs = [targetUrl];
  }
  const child = spawn(command, browserArgs, {
    detached: true,
    stdio: "ignore",
  });
  child.unref();
}

function createServer() {
  return http.createServer((req, res) => {
    // ⭐ Forward TẤT CẢ /api sang Express (bao gồm cả /api/upload)
    if (req.url.startsWith("/api")) {
      return apiApp(req, res);
    }

    // Serve file ảnh từ thư mục uploads
    if (req.url.startsWith("/uploads/")) {
      const filePath = path.join(__dirname, "DoAn_Web1-master", req.url);
      fs.stat(filePath, (err, stats) => {
        if (err || !stats.isFile()) {
          send(res, 404, { "Content-Type": "text/plain" }, "404 Not Found");
          return;
        }
        const ext = path.extname(filePath).toLowerCase();
        const contentType = mimeTypes[ext] || "application/octet-stream";
        res.writeHead(200, { "Content-Type": contentType });
        fs.createReadStream(filePath).pipe(res);
      });
      return;
    }

    // File HTML/CSS/JS như bình thường
    const requestPath = req.url === "/" ? "/index.html" : req.url;
    const filePath = getFilePath(requestPath);

    if (!filePath) {
      send(
        res,
        403,
        { "Content-Type": "text/plain; charset=utf-8" },
        "403 Forbidden",
      );
      return;
    }

    fs.stat(filePath, (statErr, stats) => {
      if (statErr || !stats.isFile()) {
        send(
          res,
          404,
          { "Content-Type": "text/plain; charset=utf-8" },
          "404 Not Found",
        );
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      const contentType = mimeTypes[ext] || "application/octet-stream";
      const stream = fs.createReadStream(filePath);
      res.writeHead(200, { "Content-Type": contentType });
      stream.pipe(res);
      stream.on("error", () => {
        if (!res.headersSent) {
          send(
            res,
            500,
            { "Content-Type": "text/plain; charset=utf-8" },
            "500 Internal Server Error",
          );
        } else {
          res.destroy();
        }
      });
    });
  });
}

function startServer(port) {
  const server = createServer();
  server.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
      startServer(port + 1);
      return;
    }
    console.error("Failed to start server:", error.message);
    process.exit(1);
  });

  server.listen(port, () => {
    const url = `http://localhost:${port}`;
    console.log(`[Server Tổng] Đang chạy thành công!`);
    console.log(`Giao diện & API dùng chung URL: ${url}`);
    console.log(`Nhấn Ctrl+C để dừng hệ thống.`);
    if (shouldOpenBrowser) tryOpenBrowser(url);
  });
}

if (!fs.existsSync(siteDir)) {
  console.error(`Site directory not found: ${siteDir}`);
  process.exit(1);
}

const defaultPort = getPortFromArgs() || Number(process.env.PORT) || 8000;
startServer(defaultPort);

// ========================================================
// 👤 API KHÁCH HÀNG
// ========================================================

// Lấy danh sách khách hàng (chỉ lấy phanquyen = 1)
apiApp.get("/api/nguoidung", async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(`
      SELECT idnd, tennd, username, email, dienthoai, diachi, 
             ngaysinh, gioitinh, ngaydangky, phanquyen, da_xac_minh
      FROM nguoidung 
      WHERE phanquyen = 1
      ORDER BY ngaydangky DESC
    `);
    res.json(rows);
  } catch (e) {
    res
      .status(500)
      .json({ message: "Lỗi lấy danh sách khách hàng", error: e.message });
  }
});

// Khóa/Mở tài khoản
apiApp.put("/api/nguoidung/:id/khoataikhoan", async (req, res) => {
  const { trang_thai } = req.body;
  try {
    const pool = getPool();
    await pool.query("UPDATE nguoidung SET da_xac_minh = ? WHERE idnd = ?", [
      trang_thai,
      req.params.id,
    ]);
    res.json({
      message:
        trang_thai == 1 ? "Mở khóa thành công!" : "Khóa tài khoản thành công!",
    });
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

// Xóa khách hàng
apiApp.delete("/api/nguoidung/:id", async (req, res) => {
  try {
    const pool = getPool();
    await pool.query("DELETE FROM nguoidung WHERE idnd = ?", [req.params.id]);
    res.json({ message: "Xóa tài khoản thành công!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi xóa tài khoản", error: e.message });
  }
});

// Gửi lại link reset mật khẩu
apiApp.post("/api/nguoidung/:id/resetmatkhau", async (req, res) => {
  try {
    const pool = getPool();
    const [users] = await pool.query("SELECT * FROM nguoidung WHERE idnd = ?", [
      req.params.id,
    ]);
    if (users.length === 0)
      return res.status(404).json({ message: "Không tìm thấy người dùng!" });

    const user = users[0];
    const token = crypto.randomBytes(32).toString("hex");
    const hanToken = new Date(Date.now() + 15 * 60 * 1000);

    await pool.query(
      "UPDATE nguoidung SET ma_xac_minh = ?, han_ma_xac_minh = ? WHERE idnd = ?",
      [token, hanToken, user.idnd],
    );

    const linkReset = `http://localhost:${process.env.PORT || 8000}/thietlapmatkhau.html?token=${token}`;
    await bo_gui_mail.sendMail({
      from: process.env.EMAIL_USER,
      to: user.email,
      subject: "Reset mật khẩu - SmartPhone Store",
      html: `
        <h3>Xin chào ${user.tennd},</h3>
        <p>Admin đã gửi yêu cầu reset mật khẩu cho bạn.</p>
        <a href="${linkReset}" style="padding:10px 20px; background:#e74c3c; color:white; text-decoration:none; border-radius:5px;">
          Đặt lại mật khẩu
        </a>
        <p>Link hết hạn sau 15 phút.</p>
      `,
    });

    res.json({ message: "Đã gửi email reset mật khẩu đến " + user.email });
  } catch (e) {
    res.status(500).json({ message: "Lỗi gửi mail", error: e.message });
  }
});

// ========================================================
// 🔐 API ĐĂNG NHẬP
// ========================================================
apiApp.post("/api/auth/dang-nhap", async (req, res) => {
  const { username, pass } = req.body;
  try {
    const pool = getPool();

    // Kiểm tra admin
    if (username === "admin" && pass === "123456") {
      return res.json({ loai: "admin" });
    }

    // Tìm user trong DB
    const [users] = await pool.query(
      "SELECT * FROM nguoidung WHERE username = ?",
      [username],
    );

    if (users.length === 0) {
      return res.status(401).json({ message: "Tên đăng nhập không tồn tại!" });
    }

    const user = users[0];

    // Kiểm tra tài khoản đã xác minh chưa
    if (!user.da_xac_minh) {
      return res.status(401).json({
        message: "Tài khoản chưa được kích hoạt! Vui lòng kiểm tra email.",
      });
    }

    // Kiểm tra tài khoản bị khóa
    if (user.da_xac_minh === 0) {
      return res.status(401).json({ message: "Tài khoản đang bị khóa!" });
    }

    // So sánh mật khẩu Bcrypt
    const hopLe = await bcrypt.compare(pass, user.password);
    if (!hopLe) {
      return res.status(401).json({ message: "Mật khẩu không đúng!" });
    }

    // Trả về thông tin user (không trả password)
    res.json({
      loai: "user",
      user: {
        idnd: user.idnd,
        username: user.username,
        tennd: user.tennd,
        email: user.email,
        dienthoai: user.dienthoai,
        diachi: user.diachi,
      },
    });
  } catch (e) {
    res.status(500).json({ message: "Lỗi hệ thống!", error: e.message });
  }
});

// ========================================================
// 👤 API THÔNG TIN NGƯỜI DÙNG
// ========================================================

// Lấy thông tin cá nhân
apiApp.get("/api/taikhoan/:id", async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT idnd, tennd, username, email, dienthoai, 
              diachi, ngaysinh, gioitinh, ngaydangky
       FROM nguoidung WHERE idnd = ?`,
      [req.params.id],
    );
    if (rows.length === 0)
      return res.status(404).json({ message: "Không tìm thấy!" });
    res.json(rows[0]);
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

// Cập nhật thông tin cá nhân
apiApp.put("/api/taikhoan/:id", async (req, res) => {
  const { tennd, dienthoai, diachi, ngaysinh, gioitinh } = req.body;
  try {
    const pool = getPool();
    await pool.query(
      `UPDATE nguoidung SET tennd=?, dienthoai=?, diachi=?, 
              ngaysinh=?, gioitinh=? WHERE idnd=?`,
      [
        tennd,
        dienthoai || null,
        diachi || null,
        ngaysinh || null,
        gioitinh || null,
        req.params.id,
      ],
    );
    res.json({ message: "Cập nhật thành công!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

// Đổi mật khẩu
apiApp.put("/api/taikhoan/:id/doiMatKhau", async (req, res) => {
  const { matkhau_cu, matkhau_moi } = req.body;
  try {
    const pool = getPool();
    const [rows] = await pool.query("SELECT * FROM nguoidung WHERE idnd = ?", [
      req.params.id,
    ]);
    if (rows.length === 0)
      return res.status(404).json({ message: "Không tìm thấy!" });

    const hopLe = await bcrypt.compare(matkhau_cu, rows[0].password);
    if (!hopLe)
      return res.status(400).json({ message: "Mật khẩu cũ không đúng!" });

    const salt = await bcrypt.genSalt(10);
    const matkhauMaHoa = await bcrypt.hash(matkhau_moi, salt);
    await pool.query("UPDATE nguoidung SET password=? WHERE idnd=?", [
      matkhauMaHoa,
      req.params.id,
    ]);
    res.json({ message: "Đổi mật khẩu thành công!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});
// ========================================================
// 🛒 API ĐƠN HÀNG
// ========================================================

// Lấy tất cả đơn hàng
apiApp.get("/api/donhang", async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(`
      SELECT d.*, n.tennd, n.username, n.email, n.dienthoai
      FROM donhang d
      LEFT JOIN nguoidung n ON d.idnd = n.idnd
      ORDER BY d.ngaytao DESC
    `);

    // Lấy chi tiết từng đơn
    for (var d of rows) {
      const [chitiet] = await pool.query(
        `
        SELECT * FROM donhang_chitiet WHERE id_donhang = ?
      `,
        [d.id_donhang],
      );
      d.chitiet = chitiet;
    }

    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: "Lỗi lấy đơn hàng", error: e.message });
  }
});

// Lấy đơn hàng theo user
apiApp.get("/api/donhang/user/:idnd", async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      `
      SELECT * FROM donhang WHERE idnd = ? ORDER BY ngaytao DESC
    `,
      [req.params.idnd],
    );

    for (var d of rows) {
      const [chitiet] = await pool.query(
        `
        SELECT * FROM donhang_chitiet WHERE id_donhang = ?
      `,
        [d.id_donhang],
      );
      d.chitiet = chitiet;
    }

    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

// Tạo đơn hàng mới
apiApp.post("/api/donhang", async (req, res) => {
  const {
    idnd,
    hoten,
    diachi,
    dienthoai,
    email,
    phuongthuc,
    tongtien,
    sanpham,
  } = req.body;

  if (!hoten || !diachi || !dienthoai || !sanpham || !sanpham.length)
    return res.status(400).json({ message: "Thiếu thông tin đơn hàng!" });

  try {
    const pool = getPool();

    // Tạo đơn hàng
    const [result] = await pool.query(
      `
      INSERT INTO donhang (idnd, hoten, diachi, dienthoai, email, phuongthuc, tongtien, trangthai)
      VALUES (?, ?, ?, ?, ?, ?, ?, 0)
    `,
      [
        idnd || null,
        hoten,
        diachi,
        dienthoai,
        email || null,
        phuongthuc || 1,
        tongtien || 0,
      ],
    );

    var idDonHang = result.insertId;

    // Thêm chi tiết đơn hàng + trừ tồn kho
    for (var sp of sanpham) {
      await pool.query(
        `
        INSERT INTO donhang_chitiet (id_donhang, idsp, ten_sp, hinh_anh, soluong, gia)
        VALUES (?, ?, ?, ?, ?, ?)
      `,
        [idDonHang, sp.idsp, sp.tensp, sp.hinhanh || null, sp.soluong, sp.gia],
      );

      // Trừ tồn kho
      await pool.query(
        `
        UPDATE sanpham SET so_luong_ton = GREATEST(0, so_luong_ton - ?) WHERE idsp = ?
      `,
        [sp.soluong, sp.idsp],
      );
    }

    // Gửi email xác nhận
    try {
      var spList = sanpham
        .map(function (sp) {
          return `<tr>
          <td style="padding:8px; border:1px solid #ddd;">${sp.tensp}</td>
          <td style="padding:8px; border:1px solid #ddd; text-align:center;">${sp.soluong}</td>
          <td style="padding:8px; border:1px solid #ddd; text-align:right;">
            ${sp.gia.toLocaleString()}₫
          </td>
          <td style="padding:8px; border:1px solid #ddd; text-align:right;">
            ${(sp.gia * sp.soluong).toLocaleString()}₫
          </td>
        </tr>`;
        })
        .join("");

      var mapPhuongThuc = {
        1: "Tiền mặt (COD)",
        2: "Chuyển khoản",
        3: "QR Code",
      };

      await bo_gui_mail.sendMail({
        from: process.env.EMAIL_USER,
        to: email,
        subject: `✅ Xác nhận đơn hàng #${idDonHang} - SmartPhone Store`,
        html: `
          <div style="font-family:Arial,sans-serif; max-width:600px; margin:auto;">
            <div style="background:#e74c3c; padding:20px; text-align:center;">
              <h1 style="color:#fff; margin:0;">📱 SmartPhone Store</h1>
            </div>

            <div style="padding:30px; background:#f9f9f9;">
              <h2 style="color:#333;">Xin chào ${hoten}!</h2>
              <p style="color:#555;">
                Đơn hàng <strong>#${idDonHang}</strong> của bạn đã được đặt thành công.
                Chúng tôi sẽ liên hệ xác nhận trong thời gian sớm nhất.
              </p>

              <div style="background:#fff; border-radius:8px; padding:20px; margin:20px 0;
                border:1px solid #ddd;">
                <h3 style="color:#e74c3c; margin-top:0;">📋 Thông tin đơn hàng</h3>
                <table style="width:100%; border-collapse:collapse;">
                  <tr>
                    <td style="padding:8px; color:#666;">Mã đơn:</td>
                    <td style="padding:8px; font-weight:bold;">#${idDonHang}</td>
                  </tr>
                  <tr style="background:#f5f5f5;">
                    <td style="padding:8px; color:#666;">Họ tên:</td>
                    <td style="padding:8px;">${hoten}</td>
                  </tr>
                  <tr>
                    <td style="padding:8px; color:#666;">SĐT:</td>
                    <td style="padding:8px;">${dienthoai}</td>
                  </tr>
                  <tr style="background:#f5f5f5;">
                    <td style="padding:8px; color:#666;">Địa chỉ:</td>
                    <td style="padding:8px;">${diachi}</td>
                  </tr>
                  <tr>
                    <td style="padding:8px; color:#666;">Thanh toán:</td>
                    <td style="padding:8px;">${mapPhuongThuc[phuongthuc] || "COD"}</td>
                  </tr>
                </table>
              </div>

              <div style="background:#fff; border-radius:8px; padding:20px; margin:20px 0;
                border:1px solid #ddd;">
                <h3 style="color:#e74c3c; margin-top:0;">🛍️ Sản phẩm đã đặt</h3>
                <table style="width:100%; border-collapse:collapse;">
                  <thead>
                    <tr style="background:#e74c3c; color:#fff;">
                      <th style="padding:8px; text-align:left;">Sản phẩm</th>
                      <th style="padding:8px; text-align:center;">SL</th>
                      <th style="padding:8px; text-align:right;">Đơn giá</th>
                      <th style="padding:8px; text-align:right;">Thành tiền</th>
                    </tr>
                  </thead>
                  <tbody>${spList}</tbody>
                  <tfoot>
                    <tr style="background:#f5f5f5; font-weight:bold;">
                      <td colspan="3" style="padding:10px; text-align:right;">TỔNG CỘNG:</td>
                      <td style="padding:10px; text-align:right; color:#e74c3c; font-size:16px;">
                        ${Number(tongtien).toLocaleString()}₫
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <p style="color:#555; text-align:center;">
                Cảm ơn bạn đã mua hàng tại <strong>SmartPhone Store</strong>!<br>
                Mọi thắc mắc liên hệ hotline: <strong>0978632743</strong>
              </p>
            </div>

            <div style="background:#333; padding:15px; text-align:center;">
              <p style="color:#999; margin:0; font-size:12px;">
                © 2026 SmartPhone Store. All rights reserved.
              </p>
            </div>
          </div>
        `,
      });
    } catch (mailErr) {
      console.error("Lỗi gửi email xác nhận:", mailErr.message);
    }

    res.json({ message: "Đặt hàng thành công!", id_donhang: idDonHang });
  } catch (e) {
    res.status(500).json({ message: "Lỗi đặt hàng", error: e.message });
  }
});

apiApp.put("/api/donhang/:id/trangthai", async (req, res) => {
  const { trangthai } = req.body;
  try {
    const pool = getPool();

    // Lấy thông tin đơn hàng + khách
    const [rows] = await pool.query(
      `
      SELECT d.*, n.email, n.tennd
      FROM donhang d
      LEFT JOIN nguoidung n ON d.idnd = n.idnd
      WHERE d.id_donhang = ?
    `,
      [req.params.id],
    );

    if (rows.length === 0)
      return res.status(404).json({ message: "Không tìm thấy đơn hàng!" });

    var donHang = rows[0];

    // Cập nhật trạng thái
    await pool.query("UPDATE donhang SET trangthai = ? WHERE id_donhang = ?", [
      trangthai,
      req.params.id,
    ]);

    // Map trạng thái
    var mapTrangThai = {
      0: "Chờ xử lý",
      1: "Đã thanh toán",
      2: "Đang giao hàng",
      3: "Hoàn thành",
      4: "Đã hủy",
    };

    var mapMau = {
      0: "#ff9f43",
      1: "#28c76f",
      2: "#74b9ff",
      3: "#28c76f",
      4: "#ea5455",
    };

    var tenTrangThai = mapTrangThai[trangthai] || "Cập nhật";
    var mauTrangThai = mapMau[trangthai] || "#64748b";

    // Gửi email thông báo cho khách
    if (donHang.email) {
      try {
        await bo_gui_mail.sendMail({
          from: process.env.EMAIL_USER,
          to: donHang.email,
          subject: `📦 Cập nhật đơn hàng #${req.params.id} - SmartPhone Store`,
          html: `
            <div style="font-family:Arial,sans-serif; max-width:600px; margin:auto;">
              <div style="background:#e74c3c; padding:20px; text-align:center;">
                <h1 style="color:#fff; margin:0;">📱 SmartPhone Store</h1>
              </div>
              <div style="padding:30px; background:#f9f9f9;">
                <h2 style="color:#333;">Xin chào ${donHang.tennd || donHang.hoten}!</h2>
                <p style="color:#555;">
                  Đơn hàng <strong>#${req.params.id}</strong> của bạn vừa được cập nhật trạng thái.
                </p>
                <div style="text-align:center; margin:30px 0;">
                  <span style="background:${mauTrangThai}; color:#fff; 
                    padding:12px 30px; border-radius:30px; font-size:18px; font-weight:bold;">
                    ${tenTrangThai}
                  </span>
                </div>
                <div style="background:#fff; border-radius:8px; padding:20px; border:1px solid #ddd;">
                  <table style="width:100%;">
                    <tr>
                      <td style="padding:8px; color:#666;">Mã đơn:</td>
                      <td style="padding:8px; font-weight:bold;">#${req.params.id}</td>
                    </tr>
                    <tr style="background:#f5f5f5;">
                      <td style="padding:8px; color:#666;">Địa chỉ giao:</td>
                      <td style="padding:8px;">${donHang.diachi}</td>
                    </tr>
                    <tr>
                      <td style="padding:8px; color:#666;">Tổng tiền:</td>
                      <td style="padding:8px; color:#e74c3c; font-weight:bold;">
                        ${Number(donHang.tongtien).toLocaleString()}₫
                      </td>
                    </tr>
                  </table>
                </div>
                <p style="color:#555; text-align:center; margin-top:20px;">
                  Mọi thắc mắc liên hệ hotline: <strong>0978632743</strong>
                </p>
              </div>
              <div style="background:#333; padding:15px; text-align:center;">
                <p style="color:#999; margin:0; font-size:12px;">
                  © 2026 SmartPhone Store. All rights reserved.
                </p>
              </div>
            </div>
          `,
        });
      } catch (mailErr) {
        console.error("Lỗi gửi email:", mailErr.message);
      }
    }

    res.json({ message: "Cập nhật trạng thái thành công!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});
// ========================================================
// 🖼️ API BANNER
// ========================================================

// Lấy tất cả banner
apiApp.get("/api/banner", async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query("SELECT * FROM banner ORDER BY thu_tu ASC");
    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: "Lỗi lấy banner", error: e.message });
  }
});

// Thêm banner mới
apiApp.post("/api/banner", async (req, res) => {
  const { ten_banner, hinhanh, duong_dan_link, thu_tu, trangthai } = req.body;
  if (!ten_banner || !hinhanh)
    return res.status(400).json({ message: "Vui lòng nhập đầy đủ!" });
  try {
    const pool = getPool();
    const [result] = await pool.query(
      `INSERT INTO banner (ten_banner, hinhanh, duong_dan_link, thu_tu, trangthai)
       VALUES (?, ?, ?, ?, ?)`,
      [
        ten_banner,
        hinhanh,
        duong_dan_link || null,
        thu_tu || 0,
        trangthai ?? 1,
      ],
    );
    res.json({
      message: "Thêm banner thành công!",
      id_banner: result.insertId,
    });
  } catch (e) {
    res.status(500).json({ message: "Lỗi thêm banner", error: e.message });
  }
});

// Sửa banner
apiApp.put("/api/banner/:id", async (req, res) => {
  const { ten_banner, hinhanh, duong_dan_link, thu_tu, trangthai } = req.body;
  try {
    const pool = getPool();
    await pool.query(
      `UPDATE banner SET ten_banner=?, hinhanh=?, duong_dan_link=?, 
       thu_tu=?, trangthai=? WHERE id_banner=?`,
      [
        ten_banner,
        hinhanh,
        duong_dan_link || null,
        thu_tu || 0,
        trangthai ?? 1,
        req.params.id,
      ],
    );
    res.json({ message: "Cập nhật banner thành công!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi sửa banner", error: e.message });
  }
});

// Xóa banner
apiApp.delete("/api/banner/:id", async (req, res) => {
  try {
    const pool = getPool();
    await pool.query("DELETE FROM banner WHERE id_banner = ?", [req.params.id]);
    res.json({ message: "Xóa banner thành công!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi xóa banner", error: e.message });
  }
});

// Lấy danh sách bài viết (lọc theo danh_muc)
// ← Route này phải đứng TRƯỚC /:id
apiApp.get("/api/tintuc", async (req, res) => {
  try {
    const pool = getPool();
    const danhMuc = req.query.danhmuc || "tintuc";
    const isAdmin = req.query.admin === "1";

    const [rows] = await pool.query(
      `SELECT id, tieu_de, mo_ta, hinh_anh, tac_gia, danh_muc, trang_thai, ngay_tao 
       FROM tintuc 
       WHERE danh_muc = ? ${isAdmin ? "" : "AND trang_thai = 1"}
       ORDER BY ngay_tao DESC`,
      [danhMuc],
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

// ← Route này đứng SAU
apiApp.get("/api/tintuc/:id", async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query("SELECT * FROM tintuc WHERE id = ?", [
      req.params.id,
    ]);
    if (rows.length === 0)
      return res.status(404).json({ message: "Không tìm thấy!" });
    res.json(rows[0]);
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

// Sửa bài viết (Admin)
apiApp.put("/api/tintuc/:id", async (req, res) => {
  const { tieu_de, mo_ta, noi_dung, hinh_anh, danh_muc, tac_gia, trang_thai } =
    req.body;
  try {
    const pool = getPool();
    await pool.query(
      `UPDATE tintuc SET tieu_de=?, mo_ta=?, noi_dung=?, 
       hinh_anh=?, danh_muc=?, tac_gia=?, trang_thai=? 
       WHERE id=?`,
      [
        tieu_de,
        mo_ta || null,
        noi_dung || null,
        hinh_anh || null,
        danh_muc || "tintuc",
        tac_gia || null,
        trang_thai ?? 1,
        req.params.id,
      ],
    );
    res.json({ message: "Cập nhật thành công!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

// Xóa bài viết (Admin)
apiApp.delete("/api/tintuc/:id", async (req, res) => {
  try {
    const pool = getPool();
    await pool.query("DELETE FROM tintuc WHERE id=?", [req.params.id]);
    res.json({ message: "Xóa thành công!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

// ==================== BẢO HÀNH NỘI DUNG ====================
apiApp.get("/api/baohanh", async (req, res) => {
  try {
    const pool = getPool();
    const isAdmin = req.query.admin === "1";
    const [rows] = await pool.query(
      `SELECT id, tieu_de, mo_ta, thoi_han, dieu_kien, ap_dung, hinh_anh, trang_thai, ngay_tao
       FROM baohanh_noidung
       ${isAdmin ? "" : "WHERE trang_thai = 1"}
       ORDER BY ngay_tao DESC`,
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

apiApp.get("/api/baohanh/:id", async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      "SELECT * FROM baohanh_noidung WHERE id = ?",
      [req.params.id],
    );
    if (rows.length === 0)
      return res.status(404).json({ message: "Không tìm thấy!" });
    res.json(rows[0]);
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

apiApp.post("/api/baohanh", async (req, res) => {
  const {
    tieu_de,
    mo_ta,
    noi_dung,
    thoi_han,
    dieu_kien,
    ap_dung,
    hinh_anh,
    trang_thai,
  } = req.body;
  try {
    const pool = getPool();
    await pool.query(
      `INSERT INTO baohanh_noidung 
       (tieu_de, mo_ta, noi_dung, thoi_han, dieu_kien, ap_dung, hinh_anh, trang_thai)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        tieu_de,
        mo_ta || null,
        noi_dung || null,
        thoi_han || null,
        dieu_kien || null,
        ap_dung || null,
        hinh_anh || null,
        trang_thai ?? 1,
      ],
    );
    res.json({ message: "Thêm chính sách bảo hành thành công!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

apiApp.put("/api/baohanh/:id", async (req, res) => {
  const {
    tieu_de,
    mo_ta,
    noi_dung,
    thoi_han,
    dieu_kien,
    ap_dung,
    hinh_anh,
    trang_thai,
  } = req.body;
  try {
    const pool = getPool();
    await pool.query(
      `UPDATE baohanh_noidung SET tieu_de=?, mo_ta=?, noi_dung=?,
       thoi_han=?, dieu_kien=?, ap_dung=?, hinh_anh=?, trang_thai=?
       WHERE id=?`,
      [
        tieu_de,
        mo_ta || null,
        noi_dung || null,
        thoi_han || null,
        dieu_kien || null,
        ap_dung || null,
        hinh_anh || null,
        trang_thai ?? 1,
        req.params.id,
      ],
    );
    res.json({ message: "Cập nhật thành công!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

apiApp.delete("/api/baohanh/:id", async (req, res) => {
  try {
    const pool = getPool();
    await pool.query("DELETE FROM baohanh_noidung WHERE id=?", [req.params.id]);
    res.json({ message: "Xóa thành công!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

// ==================== TUYỂN DỤNG ====================
apiApp.get("/api/tuyendung", async (req, res) => {
  try {
    const pool = getPool();
    const isAdmin = req.query.admin === "1";
    const [rows] = await pool.query(
      `SELECT id, vi_tri, phong_ban, muc_luong, dia_diem, 
              so_luong, han_nop, trang_thai, ngay_tao
       FROM tuyendung
       ${isAdmin ? "" : "WHERE trang_thai = 1"}
       ORDER BY ngay_tao DESC`,
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

apiApp.get("/api/tuyendung/:id", async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query("SELECT * FROM tuyendung WHERE id = ?", [
      req.params.id,
    ]);
    if (rows.length === 0)
      return res.status(404).json({ message: "Không tìm thấy!" });
    res.json(rows[0]);
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

apiApp.post("/api/tuyendung", async (req, res) => {
  const {
    vi_tri,
    phong_ban,
    mo_ta,
    yeu_cau,
    quyen_loi,
    muc_luong,
    dia_diem,
    so_luong,
    han_nop,
    trang_thai,
  } = req.body;
  try {
    const pool = getPool();
    await pool.query(
      `INSERT INTO tuyendung 
       (vi_tri, phong_ban, mo_ta, yeu_cau, quyen_loi, 
        muc_luong, dia_diem, so_luong, han_nop, trang_thai)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        vi_tri,
        phong_ban || null,
        mo_ta || null,
        yeu_cau || null,
        quyen_loi || null,
        muc_luong || null,
        dia_diem || null,
        so_luong || 1,
        han_nop || null,
        trang_thai ?? 1,
      ],
    );
    res.json({ message: "Thêm tin tuyển dụng thành công!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

apiApp.put("/api/tuyendung/:id", async (req, res) => {
  const {
    vi_tri,
    phong_ban,
    mo_ta,
    yeu_cau,
    quyen_loi,
    muc_luong,
    dia_diem,
    so_luong,
    han_nop,
    trang_thai,
  } = req.body;
  try {
    const pool = getPool();
    await pool.query(
      `UPDATE tuyendung SET vi_tri=?, phong_ban=?, mo_ta=?,
       yeu_cau=?, quyen_loi=?, muc_luong=?, dia_diem=?,
       so_luong=?, han_nop=?, trang_thai=?
       WHERE id=?`,
      [
        vi_tri,
        phong_ban || null,
        mo_ta || null,
        yeu_cau || null,
        quyen_loi || null,
        muc_luong || null,
        dia_diem || null,
        so_luong || 1,
        han_nop || null,
        trang_thai ?? 1,
        req.params.id,
      ],
    );
    res.json({ message: "Cập nhật thành công!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

apiApp.delete("/api/tuyendung/:id", async (req, res) => {
  try {
    const pool = getPool();
    await pool.query("DELETE FROM tuyendung WHERE id=?", [req.params.id]);
    res.json({ message: "Xóa thành công!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});
// ==================== LIÊN HỆ ====================
// Khách hàng gửi liên hệ
apiApp.post("/api/lienhe", async (req, res) => {
  const { ho_ten, sdt, email, tieu_de, noi_dung } = req.body;
  if (!ho_ten || !email || !noi_dung)
    return res.status(400).json({ message: "Vui lòng điền đầy đủ thông tin!" });
  try {
    const pool = getPool();
    await pool.query(
      `INSERT INTO lienhe (ho_ten, sdt, email, tieu_de, noi_dung)
       VALUES (?, ?, ?, ?, ?)`,
      [ho_ten, sdt || null, email, tieu_de || null, noi_dung],
    );
    res.json({
      message: "Gửi liên hệ thành công! Chúng tôi sẽ phản hồi sớm nhất.",
    });
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

// Admin lấy danh sách liên hệ
apiApp.get("/api/lienhe", async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      "SELECT * FROM lienhe ORDER BY ngay_gui DESC",
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

// Admin đánh dấu đã đọc
apiApp.put("/api/lienhe/:id/dadoc", async (req, res) => {
  try {
    const pool = getPool();
    await pool.query("UPDATE lienhe SET da_doc = 1 WHERE id = ?", [
      req.params.id,
    ]);
    res.json({ message: "Đã đánh dấu đọc!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

// Admin xóa liên hệ
apiApp.delete("/api/lienhe/:id", async (req, res) => {
  try {
    const pool = getPool();
    await pool.query("DELETE FROM lienhe WHERE id = ?", [req.params.id]);
    res.json({ message: "Xóa thành công!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

// ========================================================
// 📄 API NỘI DUNG TRANG (Giới thiệu, Liên hệ công ty)
// ========================================================

// Lấy nội dung trang
apiApp.get("/api/noidung/:ten_trang", async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      "SELECT * FROM noidung_trang WHERE ten_trang = ?",
      [req.params.ten_trang],
    );
    if (rows.length === 0)
      return res.status(404).json({ message: "Không tìm thấy!" });
    res.json(rows[0]);
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

// Cập nhật nội dung trang
apiApp.put("/api/noidung/:ten_trang", async (req, res) => {
  const { noi_dung } = req.body;
  try {
    const pool = getPool();
    await pool.query(
      `INSERT INTO noidung_trang (ten_trang, noi_dung) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE noi_dung = ?, cap_nhat = NOW()`,
      [req.params.ten_trang, noi_dung, noi_dung],
    );
    res.json({ message: "Cập nhật thành công!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

// ==================== PHỤ KIỆN KÈM THEO ====================
apiApp.get("/api/phukien", async (req, res) => {
  try {
    const pool = getPool();
    const isAdmin = req.query.admin === "1";
    const [rows] = await pool.query(
      `SELECT * FROM phu_kien_kem
       ${isAdmin ? "" : "WHERE trang_thai = 1"}
       ORDER BY ten_hang ASC`,
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

apiApp.get("/api/phukien/:hang", async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      "SELECT * FROM phu_kien_kem WHERE ten_hang = ? AND trang_thai = 1",
      [req.params.hang],
    );
    if (rows.length === 0)
      return res.status(404).json({ message: "Không tìm thấy!" });
    res.json(rows[0]);
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

apiApp.post("/api/phukien", async (req, res) => {
  const { ten_hang, danh_sach, trang_thai } = req.body;
  try {
    const pool = getPool();

    // Kiểm tra hãng đã có chưa
    const [check] = await pool.query(
      "SELECT id FROM phu_kien_kem WHERE ten_hang = ?",
      [ten_hang],
    );
    if (check.length > 0)
      return res.status(400).json({ message: "Hãng này đã có phụ kiện!" });

    await pool.query(
      "INSERT INTO phu_kien_kem (ten_hang, danh_sach, trang_thai) VALUES (?, ?, ?)",
      [ten_hang, danh_sach, trang_thai ?? 1],
    );
    res.json({ message: "Thêm phụ kiện thành công!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

apiApp.put("/api/phukien/:id", async (req, res) => {
  const { ten_hang, danh_sach, trang_thai } = req.body;
  try {
    const pool = getPool();
    await pool.query(
      "UPDATE phu_kien_kem SET ten_hang=?, danh_sach=?, trang_thai=? WHERE id=?",
      [ten_hang, danh_sach, trang_thai ?? 1, req.params.id],
    );
    res.json({ message: "Cập nhật thành công!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

apiApp.delete("/api/phukien/:id", async (req, res) => {
  try {
    const pool = getPool();
    await pool.query("DELETE FROM phu_kien_kem WHERE id=?", [req.params.id]);
    res.json({ message: "Xóa thành công!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

// ==================== KHUYẾN MÃI ====================
apiApp.get("/api/khuyenmai", async (req, res) => {
  try {
    const pool = getPool();
    const isAdmin = req.query.admin === "1";
    const hang = req.query.hang || null;

    var whereArr = [];
    var params = [];

    if (!isAdmin) {
      whereArr.push("trang_thai = 1");
      // Chỉ lấy KM còn hạn
      whereArr.push("(ngay_ket_thuc IS NULL OR ngay_ket_thuc >= CURDATE())");
      whereArr.push("(ngay_bat_dau IS NULL OR ngay_bat_dau <= CURDATE())");
    }

    if (hang) {
      whereArr.push("ten_hang = ?");
      params.push(hang);
    }

    var where = whereArr.length ? "WHERE " + whereArr.join(" AND ") : "";

    const [rows] = await pool.query(
      `SELECT * FROM khuyen_mai ${where} ORDER BY ngay_tao DESC`,
      params,
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

apiApp.get("/api/khuyenmai/:id", async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query("SELECT * FROM khuyen_mai WHERE id = ?", [
      req.params.id,
    ]);
    if (rows.length === 0)
      return res.status(404).json({ message: "Không tìm thấy!" });
    res.json(rows[0]);
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

apiApp.post("/api/khuyenmai", async (req, res) => {
  const {
    ten_hang,
    loai_km,
    gia_tri,
    mo_ta,
    ngay_bat_dau,
    ngay_ket_thuc,
    trang_thai,
  } = req.body;
  try {
    const pool = getPool();
    await pool.query(
      `INSERT INTO khuyen_mai 
       (ten_hang, loai_km, gia_tri, mo_ta, ngay_bat_dau, ngay_ket_thuc, trang_thai)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        ten_hang,
        loai_km,
        gia_tri || null,
        mo_ta || null,
        ngay_bat_dau || null,
        ngay_ket_thuc || null,
        trang_thai ?? 1,
      ],
    );
    res.json({ message: "Thêm khuyến mãi thành công!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

apiApp.put("/api/khuyenmai/:id", async (req, res) => {
  const {
    ten_hang,
    loai_km,
    gia_tri,
    mo_ta,
    ngay_bat_dau,
    ngay_ket_thuc,
    trang_thai,
  } = req.body;
  try {
    const pool = getPool();
    await pool.query(
      `UPDATE khuyen_mai SET ten_hang=?, loai_km=?, gia_tri=?,
       mo_ta=?, ngay_bat_dau=?, ngay_ket_thuc=?, trang_thai=?
       WHERE id=?`,
      [
        ten_hang,
        loai_km,
        gia_tri || null,
        mo_ta || null,
        ngay_bat_dau || null,
        ngay_ket_thuc || null,
        trang_thai ?? 1,
        req.params.id,
      ],
    );
    res.json({ message: "Cập nhật thành công!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

apiApp.delete("/api/khuyenmai/:id", async (req, res) => {
  try {
    const pool = getPool();
    await pool.query("DELETE FROM khuyen_mai WHERE id=?", [req.params.id]);
    res.json({ message: "Xóa thành công!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

// ==================== THÔNG TIN CÔNG TY ====================
apiApp.get("/api/thongtincty", async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query("SELECT * FROM thongtin_cty LIMIT 1");
    if (rows.length === 0)
      return res.status(404).json({ message: "Chưa có thông tin!" });
    res.json(rows[0]);
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});

apiApp.put("/api/thongtincty", async (req, res) => {
  const {
    ten_cty,
    dia_chi,
    telephone,
    hotline,
    email,
    website,
    ma_so_thue,
    so_tk,
    ngan_hang,
    google_maps,
    mo_ta,
  } = req.body;
  try {
    const pool = getPool();
    const [check] = await pool.query("SELECT id FROM thongtin_cty LIMIT 1");

    if (check.length === 0) {
      // Chưa có → INSERT
      await pool.query(
        `INSERT INTO thongtin_cty 
         (ten_cty, dia_chi, telephone, hotline, email, website,
          ma_so_thue, so_tk, ngan_hang, google_maps, mo_ta)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          ten_cty,
          dia_chi,
          telephone,
          hotline,
          email,
          website,
          ma_so_thue,
          so_tk,
          ngan_hang,
          google_maps || null,
          mo_ta || null,
        ],
      );
    } else {
      // Đã có → UPDATE
      await pool.query(
        `UPDATE thongtin_cty SET ten_cty=?, dia_chi=?, telephone=?,
         hotline=?, email=?, website=?, ma_so_thue=?, so_tk=?,
         ngan_hang=?, google_maps=?, mo_ta=?
         WHERE id=?`,
        [
          ten_cty,
          dia_chi,
          telephone,
          hotline,
          email,
          website,
          ma_so_thue,
          so_tk,
          ngan_hang,
          google_maps || null,
          mo_ta || null,
          check[0].id,
        ],
      );
    }
    res.json({ message: "Cập nhật thông tin công ty thành công!" });
  } catch (e) {
    res.status(500).json({ message: "Lỗi", error: e.message });
  }
});
