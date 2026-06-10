var currentUser;
var phuongThucThanhToan = "cod";
var soTienGiam = 0;
var tongTienGoc = 0;
var db_cart_products = []; // Lưu thông tin sản phẩm lấy từ DB

// Danh sách voucher mẫu
var danhSachVoucher = [
  { ma: "GIAM10", loai: "phan_tram", giatri: 10, mota: "Giảm 10%" },
  { ma: "GIAM50K", loai: "so_tien", giatri: 50000, mota: "Giảm 50.000₫" },
  { ma: "SALE20", loai: "phan_tram", giatri: 20, mota: "Giảm 20%" },
];

window.onload = async function () {
  khoiTao();
  autocomplete(document.getElementById("search-box"), list_products);
  var tags = ["Samsung", "iPhone", "Huawei", "Oppo", "Mobi"];
  for (var t of tags) addTags(t, "index.html?search=" + t);

  currentUser = getCurrentUser();

  if (!currentUser) {
    alert("Bạn chưa đăng nhập!");
    window.location.href = "giohang.html";
    return;
  }
  if (!currentUser.products || currentUser.products.length === 0) {
    alert("Giỏ hàng trống!");
    window.location.href = "giohang.html";
    return;
  }

  // Điền sẵn thông tin user vào form
  document.getElementById("tt_hoten").value =
    (currentUser.ho || "") + " " + (currentUser.ten || "");
  document.getElementById("tt_sdt").value = currentUser.dienthoai || "";
  document.getElementById("tt_diachi").value = currentUser.diachi || "";

  // Load sản phẩm từ DB rồi mới render
  await loadSanPhamTuDB();
  renderDanhSachSanPham();
};

// ===== LẤY THÔNG TIN SẢN PHẨM TỪ DATABASE =====
async function loadSanPhamTuDB() {
  try {
    const res = await fetch("/api/sanpham");
    db_cart_products = await res.json();
  } catch (e) {
    console.error("Lỗi load sản phẩm từ DB:", e);
    // Fallback về list_products cũ nếu API lỗi
    db_cart_products = list_products.map(function (p) {
      return {
        idsp: p.masp,
        masp: p.masp,
        tensp: p.name,
        gia: stringToNum(p.price),
        hinhanh: p.img,
        so_luong_ton: p.soLuongTon || 0,
        khuyen_mai_ten: p.promo ? p.promo.name : "",
        khuyen_mai_giatri: p.promo ? stringToNum(p.promo.value) : 0,
      };
    });
  }
}

// Tìm sản phẩm trong db_cart_products theo masp
function timSpTrongDB(masp) {
  return (
    db_cart_products.find(function (p) {
      return p.masp == masp || p.idsp == masp;
    }) || null
  );
}

// Tính đơn giá có xét khuyến mãi
function layDonGia(sp) {
  if (sp.khuyen_mai_ten === "giareonline" && sp.khuyen_mai_giatri) {
    return Number(sp.khuyen_mai_giatri);
  }
  return Number(sp.gia);
}

function renderDanhSachSanPham() {
  var div = document.getElementById("tt_danhsachsp");
  var s = "";
  tongTienGoc = 0;

  for (var i = 0; i < currentUser.products.length; i++) {
    var masp = currentUser.products[i].ma;
    var soluong = currentUser.products[i].soluong;

    // Ưu tiên lấy từ DB, fallback về list_products
    var p = timSpTrongDB(masp);
    if (!p) {
      // Fallback: tìm trong list_products cũ
      var pOld = timKiemTheoMa(list_products, masp);
      if (pOld) {
        p = {
          tensp: pOld.name,
          gia: stringToNum(pOld.price),
          hinhanh: pOld.img,
          khuyen_mai_ten: pOld.promo ? pOld.promo.name : "",
          khuyen_mai_giatri: pOld.promo ? stringToNum(pOld.promo.value) : 0,
        };
      }
    }

    if (!p) continue; // Bỏ qua nếu không tìm thấy

    var donGia = layDonGia(p);
    var thanhTien = donGia * soluong;
    tongTienGoc += thanhTien;

    s += `<div class="sp-item">
      <img src="${p.hinhanh || p.img || ""}" alt="${p.tensp || p.name}">
      <div class="sp-item-info">
        <p>${p.tensp || p.name}</p>
        <small>Số lượng: ${soluong}</small>
      </div>
      <div class="sp-item-gia">${numToString(thanhTien)} ₫</div>
    </div>`;
  }

  if (!s) {
    s = `<p style="color:#888; text-align:center; padding:20px;">
      Không tải được thông tin sản phẩm.
    </p>`;
  }

  div.innerHTML = s;
  capNhatTongTien();
}

function capNhatTongTien() {
  var tongSauGiam = tongTienGoc - soTienGiam;
  if (tongSauGiam < 0) tongSauGiam = 0;

  document.getElementById("tt_tamtinh").innerHTML =
    numToString(tongTienGoc) + " ₫";
  document.getElementById("tt_giamgia").innerHTML =
    "- " + numToString(soTienGiam) + " ₫";
  document.getElementById("tt_tongcong").innerHTML =
    numToString(tongSauGiam) + " ₫";

  if (phuongThucThanhToan === "qr") taoQRThanhToan();
}

// Thông tin tài khoản MB Bank
var MB_BANK = "970422";
var MB_ACCOUNT = "7778919102006";
var MB_NAME = "VU DUY NHAT";

function chonPhuongThuc(el, loai) {
  var all = document.querySelectorAll(".payment-method");
  all.forEach(function (e) {
    e.classList.remove("selected");
  });
  el.classList.add("selected");
  phuongThucThanhToan = loai;

  document.getElementById("infoChuyenKhoan").style.display = "none";
  document.getElementById("infoQR").style.display = "none";

  if (loai === "chuyenkhoan")
    document.getElementById("infoChuyenKhoan").style.display = "block";
  if (loai === "qr") {
    document.getElementById("infoQR").style.display = "block";
    taoQRThanhToan();
  }
}

function taoQRThanhToan() {
  var tongSauGiam = tongTienGoc - soTienGiam;
  if (tongSauGiam < 0) tongSauGiam = 0;

  var noiDung = encodeURIComponent("Thanh toan don hang SmartPhone Store");
  var qrUrl =
    "https://img.vietqr.io/image/" +
    MB_BANK +
    "-" +
    MB_ACCOUNT +
    "-compact2.png?amount=" +
    tongSauGiam +
    "&addInfo=" +
    noiDung +
    "&accountName=" +
    encodeURIComponent(MB_NAME);

  document.getElementById("qrImage").src = qrUrl;
  document.getElementById("qrSoTien").innerHTML =
    "Số tiền: " + numToString(tongSauGiam) + " ₫";
}

function apDungVoucher() {
  var ma = document.getElementById("tt_voucher").value.trim().toUpperCase();
  var msg = document.getElementById("tt_voucher_msg");
  var voucher = danhSachVoucher.find(function (v) {
    return v.ma === ma;
  });

  if (!voucher) {
    msg.style.color = "red";
    msg.innerHTML = "❌ Mã giảm giá không hợp lệ!";
    soTienGiam = 0;
  } else {
    if (voucher.loai === "phan_tram") {
      soTienGiam = Math.round((tongTienGoc * voucher.giatri) / 100);
    } else {
      soTienGiam = voucher.giatri;
    }
    msg.style.color = "green";
    msg.innerHTML = "✅ Áp dụng thành công: " + voucher.mota;
  }
  capNhatTongTien();
}
async function xacNhanDatHang() {
  var hoten = document.getElementById("tt_hoten").value.trim();
  var sdt = document.getElementById("tt_sdt").value.trim();
  var diachi = document.getElementById("tt_diachi").value.trim();
  var ghichu = document.getElementById("tt_ghichu").value.trim();

  if (!hoten) {
    alert("Vui lòng nhập họ và tên!");
    return;
  }
  if (!sdt) {
    alert("Vui lòng nhập số điện thoại!");
    return;
  }
  if (!diachi) {
    alert("Vui lòng nhập địa chỉ giao hàng!");
    return;
  }
  if (!window.confirm("Xác nhận đặt hàng?")) return;

  // Chuẩn bị danh sách sản phẩm
  var danhSachSp = [];
  for (var item of currentUser.products) {
    var sp = timSpTrongDB(item.ma);
    if (!sp) continue;
    danhSachSp.push({
      idsp: sp.idsp,
      tensp: sp.tensp,
      hinhanh: sp.hinhanh || null,
      soluong: item.soluong,
      gia: layDonGia(sp),
    });
  }

  if (!danhSachSp.length) {
    alert("Không có sản phẩm hợp lệ!");
    return;
  }

  // Map phương thức thanh toán
  var mapPhuongThuc = { cod: 1, chuyenkhoan: 2, qr: 3 };
  var tongSauGiam = tongTienGoc - soTienGiam;
  if (tongSauGiam < 0) tongSauGiam = 0;

  var dataGui = {
    idnd: currentUser.idnd || null,
    hoten: hoten,
    diachi: diachi,
    dienthoai: sdt,
    email: currentUser.email || null,
    phuongthuc: mapPhuongThuc[phuongThucThanhToan] || 1,
    tongtien: tongSauGiam,
    sanpham: danhSachSp,
  };

  try {
    const res = await fetch("/api/donhang", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dataGui),
    });

    const result = await res.json();

    if (!res.ok) {
      alert(result.message || "Đặt hàng thất bại!");
      return;
    }

    // Xóa giỏ hàng
    currentUser.products = [];
    setCurrentUser(currentUser);
    updateListUser(currentUser);

    window.location.href = "dathangthanhcong.html";
  } catch (e) {
    alert("Lỗi kết nối server: " + e.message);
  }
}
