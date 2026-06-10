var currentUser;
var tongTienTatCaDonHang = 0;
var tongSanPhamTatCaDonHang = 0;

window.onload = function () {
  khoiTao();
  autocomplete(document.getElementById("search-box"), list_products);
  var tags = ["Samsung", "iPhone", "Huawei", "Oppo", "Mobi"];
  for (var t of tags) addTags(t, "index.html?search=" + t);

  currentUser = getCurrentUser();

  if (currentUser) {
    taiThongTinUser();
    addTatCaDonHang(currentUser);
    batDauAutoRefresh();
  } else {
    document.getElementsByClassName("infoUser")[0].innerHTML = `
      <h2 style="color:red; text-align:center; padding:50px;">
        Bạn chưa đăng nhập !!
      </h2>`;
  }
};

// Tải thông tin user từ DB
async function taiThongTinUser() {
  try {
    const res = await fetch("/api/taikhoan/" + currentUser.idnd);
    const data = await res.json();
    if (!res.ok) {
      addInfoUser(currentUser);
      return;
    }
    // Cập nhật currentUser với dữ liệu mới nhất từ DB
    currentUser = Object.assign(currentUser, data);
    setCurrentUser(currentUser);
    addInfoUser(currentUser);
  } catch (e) {
    addInfoUser(currentUser);
  }
}

// Hiển thị thông tin người dùng
function addInfoUser(user) {
  if (!user) return;

  var ngaySinhVal = user.ngaysinh
    ? new Date(user.ngaysinh).toISOString().split("T")[0]
    : "";

  document.getElementsByClassName("infoUser")[0].innerHTML = `
    <hr>
    <table>
      <tr><th colspan="3">THÔNG TIN KHÁCH HÀNG</th></tr>
      <tr>
        <td>Tài khoản:</td>
        <td><input type="text" value="${user.username}" readonly></td>
        <td></td>
      </tr>
      <tr>
        <td>Họ tên:</td>
        <td><input type="text" id="inp_tennd" value="${user.tennd || ""}" readonly></td>
        <td><i class="fa fa-pencil" onclick="toggleEdit('tennd')"></i></td>
      </tr>
      <tr>
        <td>Email:</td>
        <td><input type="text" value="${user.email}" readonly></td>
        <td></td>
      </tr>
      <tr>
        <td>Số điện thoại:</td>
        <td><input type="text" id="inp_dienthoai" value="${user.dienthoai || ""}" readonly></td>
        <td><i class="fa fa-pencil" onclick="toggleEdit('dienthoai')"></i></td>
      </tr>
      <tr>
        <td>Địa chỉ:</td>
        <td><input type="text" id="inp_diachi" value="${user.diachi || ""}" readonly></td>
        <td><i class="fa fa-pencil" onclick="toggleEdit('diachi')"></i></td>
      </tr>
      <tr>
        <td>Ngày sinh:</td>
        <td><input type="date" id="inp_ngaysinh" value="${ngaySinhVal}" readonly></td>
        <td><i class="fa fa-pencil" onclick="toggleEdit('ngaysinh')"></i></td>
      </tr>
      <tr>
        <td>Giới tính:</td>
        <td>
          <select id="inp_gioitinh" disabled>
            <option value="">-- Chọn --</option>
            <option value="Nam" ${user.gioitinh === "Nam" ? "selected" : ""}>Nam</option>
            <option value="Nữ" ${user.gioitinh === "Nữ" ? "selected" : ""}>Nữ</option>
          </select>
        </td>
        <td><i class="fa fa-pencil" onclick="toggleEdit('gioitinh')"></i></td>
      </tr>
      <tr>
        <td colspan="3" style="padding:10px 0;">
          <button onclick="luuThongTin()" 
            style="background:#28c76f; color:#fff; border:none; padding:10px 25px; 
                   border-radius:6px; cursor:pointer; font-weight:600; display:none;"
            id="btnLuuThongTin">
            <i class="fa fa-save"></i> Lưu thay đổi
          </button>
        </td>
      </tr>
      <tr><td colspan="3" style="padding:5px; border-top:2px solid #ccc;"></td></tr>

      <!-- ĐỔI MẬT KHẨU -->
      <tr>
        <td colspan="3">
          <i class="fa fa-pencil" onclick="openChangePass()" style="cursor:pointer;">
            Đổi mật khẩu
          </i>
        </td>
      </tr>
      <tr>
        <td colspan="3" id="khungDoiMatKhau">
          <table>
            <tr>
              <td>Mật khẩu cũ:</td>
              <td><input type="password" id="mk_cu"></td>
            </tr>
            <tr>
              <td>Mật khẩu mới:</td>
              <td><input type="password" id="mk_moi"></td>
            </tr>
            <tr>
              <td>Xác nhận:</td>
              <td><input type="password" id="mk_xacnhan"></td>
            </tr>
            <tr>
              <td></td>
              <td><button onclick="changePass()">Đồng ý</button></td>
            </tr>
          </table>
        </td>
      </tr>

      <tr><td colspan="3" style="padding:5px; border-top:2px solid #ccc;"></td></tr>
      <tr>
        <td>Tổng tiền đã mua:</td>
        <td><input type="text" value="${numToString(tongTienTatCaDonHang)}₫" readonly></td>
        <td></td>
      </tr>
      <tr>
        <td>Số SP đã mua:</td>
        <td><input type="text" value="${tongSanPhamTatCaDonHang}" readonly></td>
        <td></td>
      </tr>
    </table>`;
}

// Toggle chỉnh sửa field
function toggleEdit(field) {
  var inp = document.getElementById("inp_" + field);
  if (!inp) return;

  if (field === "gioitinh") {
    inp.disabled = !inp.disabled;
  } else {
    inp.readOnly = !inp.readOnly;
    if (!inp.readOnly) inp.focus();
  }

  // Hiện nút lưu
  document.getElementById("btnLuuThongTin").style.display = "inline-block";
}

// Lưu thông tin lên DB
async function luuThongTin() {
  var data = {
    tennd: document.getElementById("inp_tennd").value.trim(),
    dienthoai: document.getElementById("inp_dienthoai").value.trim(),
    diachi: document.getElementById("inp_diachi").value.trim(),
    ngaysinh: document.getElementById("inp_ngaysinh").value || null,
    gioitinh: document.getElementById("inp_gioitinh").value || null,
  };

  try {
    const res = await fetch("/api/taikhoan/" + currentUser.idnd, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    if (!res.ok) {
      alert(result.message);
      return;
    }

    // Cập nhật localStorage
    currentUser = Object.assign(currentUser, data);
    setCurrentUser(currentUser);

    alert("✅ " + result.message);
    document.getElementById("btnLuuThongTin").style.display = "none";

    // Readonly lại các field
    ["tennd", "dienthoai", "diachi", "ngaysinh"].forEach((f) => {
      var el = document.getElementById("inp_" + f);
      if (el) el.readOnly = true;
    });
    document.getElementById("inp_gioitinh").disabled = true;
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

// Đổi mật khẩu
function openChangePass() {
  var khung = document.getElementById("khungDoiMatKhau");
  khung.classList.toggle("active");
}

async function changePass() {
  var cu = document.getElementById("mk_cu").value;
  var moi = document.getElementById("mk_moi").value;
  var xacnhan = document.getElementById("mk_xacnhan").value;

  if (!cu) {
    alert("Nhập mật khẩu cũ!");
    return;
  }
  if (!moi || moi.length < 6) {
    alert("Mật khẩu mới ít nhất 6 ký tự!");
    return;
  }
  if (moi !== xacnhan) {
    alert("Mật khẩu xác nhận không khớp!");
    return;
  }

  try {
    const res = await fetch(
      "/api/taikhoan/" + currentUser.idnd + "/doiMatKhau",
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ matkhau_cu: cu, matkhau_moi: moi }),
      },
    );
    const result = await res.json();
    if (!res.ok) {
      alert(result.message);
      return;
    }
    alert("✅ " + result.message);
    openChangePass();
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}
async function addTatCaDonHang(user) {
  var div = document.getElementsByClassName("listDonHang")[0];

  if (!user || !user.idnd) {
    div.innerHTML = `<h3 style="padding:50px; color:green; font-size:1.5em; text-align:center">
      Xin chào ${user ? user.username : ""}. Bạn chưa có đơn hàng nào.
    </h3>`;
    return;
  }

  try {
    const res = await fetch("/api/donhang/user/" + user.idnd);
    const listDH = await res.json();

    if (!listDH.length) {
      div.innerHTML = `<h3 style="padding:50px; color:green; font-size:1.5em; text-align:center">
        Xin chào ${user.username}. Bạn chưa có đơn hàng nào.
      </h3>`;
      return;
    }

    var trangThaiText = {
      0: { text: "Chờ xử lý", mau: "#ff9f43" },
      1: { text: "Đã thanh toán", mau: "#28c76f" },
      2: { text: "Đang giao", mau: "#74b9ff" },
      3: { text: "Hoàn thành", mau: "#28c76f" },
      4: { text: "Đã hủy", mau: "#ea5455" },
    };

    var html = "";
    var tongTienTatCa = 0;
    var tongSPTatCa = 0;

    for (var dh of listDH) {
      var tt = trangThaiText[dh.trangthai] || {
        text: "Không rõ",
        mau: "#64748b",
      };
      var ngayGio = new Date(dh.ngaytao).toLocaleString("vi-VN");
      var tongTienDon = Number(dh.tongtien);

      if (dh.trangthai !== 4) {
        tongTienTatCa += tongTienDon;
      }

      var spRows = "";
      if (dh.chitiet && dh.chitiet.length) {
        dh.chitiet.forEach(function (ct, idx) {
          tongSPTatCa += ct.soluong;
          spRows += `<tr>
            <td>${idx + 1}</td>
            <td class="noPadding">
              <a>${ct.ten_sp}
                <img src="${ct.hinh_anh || ""}">
              </a>
            </td>
            <td class="alignRight">${numToString(ct.gia)} ₫</td>
            <td class="soluong">${ct.soluong}</td>
            <td class="alignRight">${numToString(ct.gia * ct.soluong)} ₫</td>
          </tr>`;
        });
      }

      html += `
        <table class="listSanPham">
          <tr>
            <th colspan="5">
              <h3 style="text-align:center;">
                Đơn hàng #${dh.id_donhang} — ${ngayGio}
                <span style="background:${tt.mau}; color:#fff; padding:3px 10px;
                  border-radius:20px; font-size:13px; margin-left:10px;">
                  ${tt.text}
                </span>
              </h3>
            </th>
          </tr>
          <tr>
            <th>STT</th>
            <th>Sản phẩm</th>
            <th>Đơn giá</th>
            <th>Số lượng</th>
            <th>Thành tiền</th>
          </tr>
          ${spRows}
          <tr style="font-weight:bold; text-align:center; height:4em;">
            <td colspan="4">TỔNG TIỀN:</td>
            <td class="alignRight">${numToString(tongTienDon)} ₫</td>
          </tr>
        </table>
        <hr>`;
    }

    div.innerHTML = html;

    // Cập nhật tổng tiền và số SP đã mua
    tongTienTatCaDonHang = tongTienTatCa;
    tongSanPhamTatCaDonHang = tongSPTatCa;

    // Vẽ lại thông tin user với số liệu mới
    addInfoUser(user);
  } catch (e) {
    console.error("Lỗi tải đơn hàng:", e);
    div.innerHTML = `<p style="color:red; text-align:center; padding:20px;">
      Lỗi tải đơn hàng: ${e.message}
    </p>`;
  }
}

function addDonHang(dh) {
  var div = document.getElementsByClassName("listDonHang")[0];
  var s = `
    <table class="listSanPham">
      <tr>
        <th colspan="6">
          <h3 style="text-align:center;">
            Đơn hàng ngày: ${new Date(dh.ngaymua).toLocaleString()}
          </h3>
        </th>
      </tr>
      <tr>
        <th>STT</th><th>Sản phẩm</th><th>Giá</th>
        <th>Số lượng</th><th>Thành tiền</th><th>Thời gian</th>
      </tr>`;

  var totalPrice = 0;
  for (var i = 0; i < dh.sp.length; i++) {
    var p = timKiemTheoMa(list_products, dh.sp[i].ma);
    if (!p) continue;
    var price = p.promo.name == "giareonline" ? p.promo.value : p.price;
    var thanhtien = stringToNum(price) * dh.sp[i].soluong;
    var thoigian = new Date(dh.sp[i].date).toLocaleString();

    s += `
      <tr>
        <td>${i + 1}</td>
        <td class="noPadding imgHide">
          <a target="_blank" href="chitietsanpham.html?${p.name.split(" ").join("-")}">
            ${p.name}<img src="${p.img}">
          </a>
        </td>
        <td class="alignRight">${price} ₫</td>
        <td class="soluong">${dh.sp[i].soluong}</td>
        <td class="alignRight">${numToString(thanhtien)} ₫</td>
        <td style="text-align:center">${thoigian}</td>
      </tr>`;

    totalPrice += thanhtien;
    tongSanPhamTatCaDonHang += dh.sp[i].soluong;
  }
  tongTienTatCaDonHang += totalPrice;

  s += `
      <tr style="font-weight:bold; text-align:center; height:4em;">
        <td colspan="4">TỔNG TIỀN:</td>
        <td class="alignRight">${numToString(totalPrice)} ₫</td>
        <td>${dh.tinhTrang}</td>
      </tr>
    </table><hr>`;

  div.innerHTML += s;
}

// Tự động cập nhật trạng thái đơn hàng mỗi 30 giây
var autoRefreshInterval = null;

function batDauAutoRefresh() {
  if (autoRefreshInterval) return;
  autoRefreshInterval = setInterval(async function () {
    if (currentUser && currentUser.idnd) {
      await addTatCaDonHang(currentUser);
    }
  }, 30000); // 30 giây
}

function dungAutoRefresh() {
  if (autoRefreshInterval) {
    clearInterval(autoRefreshInterval);
    autoRefreshInterval = null;
  }
}

// Dừng khi rời trang
window.addEventListener("beforeunload", dungAutoRefresh);
