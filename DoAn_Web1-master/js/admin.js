var TONGTIEN = 0;

window.onload = function () {
  // get data từ localstorage
  list_products = getListProducts() || list_products;
  adminInfo = getListAdmin() || adminInfo;

  addEventChangeTab();

  if (window.localStorage.getItem("admin")) {
    addTableProducts();
    capNhatFilterHang(); // gọi sau addTableProducts()
    addTableKhachHang();
    addThongKe();

    openTab("Trang Chủ");
  } else {
    document.body.innerHTML = `<h1 style="color:red; with:100%; text-align:center; margin: 50px;"> Truy cập bị từ chối.. </h1>`;
  }
};

function logOutAdmin() {
  window.localStorage.removeItem("admin");
}

function getListRandomColor(length) {
  let result = [];
  for (let i = length; i--; ) {
    result.push(getRandomColor());
  }
  return result;
}

function addChart(id, chartOption) {
  var ctx = document.getElementById(id).getContext("2d");
  var chart = new Chart(ctx, chartOption);
}

function createChartConfig(
  title = "Title",
  charType = "bar",
  labels = ["nothing"],
  data = [2],
  colors = ["red"],
) {
  return {
    type: charType,
    data: {
      labels: labels,
      datasets: [
        {
          label: title,
          data: data,
          backgroundColor: colors,
          borderColor: colors,
          // borderWidth: 2
        },
      ],
    },
    options: {
      title: {
        fontColor: "#fff",
        fontSize: 25,
        display: true,
        text: title,
      },
      scales: {
        yAxes: [
          {
            ticks: {
              beginAtZero: true,
            },
          },
        ],
      },
    },
  };
}
addThongKe = function () {
  clearCharts();
  var danhSachDonHang = getListDonHang(true);

  // ===== THỐNG KÊ THEO HÃNG =====
  var thongKeHang = {};
  danhSachDonHang.forEach((donHang) => {
    if (normalizeStatusText(donHang.tinhTrang).includes("huy")) return;
    donHang.sp.forEach((sp) => {
      let tenHang = sp.sanPham.company;
      let soLuong = sp.soLuong;
      let donGia = stringToNum(sp.sanPham.price);
      if (!thongKeHang[tenHang])
        thongKeHang[tenHang] = { soLuongBanRa: 0, doanhThu: 0 };
      thongKeHang[tenHang].soLuongBanRa += soLuong;
      thongKeHang[tenHang].doanhThu += soLuong * donGia;
    });
  });

  // ===== THỐNG KÊ THEO THÁNG =====
  var thongKeThang = {};
  var tenThang = [
    "T1",
    "T2",
    "T3",
    "T4",
    "T5",
    "T6",
    "T7",
    "T8",
    "T9",
    "T10",
    "T11",
    "T12",
  ];
  tenThang.forEach((t) => {
    thongKeThang[t] = 0;
  });

  danhSachDonHang.forEach((donHang) => {
    if (normalizeStatusText(donHang.tinhTrang).includes("huy")) return;
    var thang = "T" + (new Date(donHang.ngaygio).getMonth() + 1);
    var tongTien = 0;
    donHang.sp.forEach((sp) => {
      tongTien += sp.soLuong * stringToNum(sp.sanPham.price);
    });
    thongKeThang[thang] += tongTien;
  });

  var labels = Object.keys(thongKeHang);
  var values = Object.values(thongKeHang);
  var colors = getListRandomColor(labels.length || 1);

  var THANG_COLORS = [
    "#FF6384",
    "#FF9F40",
    "#FFCD56",
    "#4BC0C0",
    "#36A2EB",
    "#9966FF",
    "#FF6384",
    "#00C49F",
    "#FFBB28",
    "#0088FE",
    "#a29bfe",
    "#fd79a8",
  ];

  var theme = getThemeChartColors();

  // Biểu đồ 1: Doanh thu theo tháng (bar nhiều màu)
  addChart("myChart1", {
    type: "bar",
    data: {
      labels: tenThang,
      datasets: [
        {
          label: "Doanh thu (₫)",
          data: tenThang.map((t) => thongKeThang[t]),
          backgroundColor: THANG_COLORS,
          borderColor: THANG_COLORS,
          borderWidth: 2,
          borderRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      title: {
        display: true,
        text: "📅 Doanh thu theo tháng",
        fontColor: theme.title,
        fontSize: 18,
      },
      legend: { display: false },
      scales: {
        yAxes: [
          {
            ticks: {
              beginAtZero: true,
              fontColor: theme.ticks,
              callback: function (value) {
                if (value >= 1000000) return (value / 1000000).toFixed(0) + "M";
                if (value >= 1000) return (value / 1000).toFixed(0) + "K";
                return value;
              },
            },
            gridLines: { color: theme.grid },
          },
        ],
        xAxes: [
          {
            ticks: { fontColor: theme.ticks },
            gridLines: { color: theme.grid },
          },
        ],
      },
    },
  });

  // Biểu đồ 2: Số lượng bán ra theo hãng (bar ngang)
  addChart("myChart2", {
    type: "horizontalBar",
    data: {
      labels: labels,
      datasets: [
        {
          label: "Số lượng bán ra",
          data: values.map((v) => v.soLuongBanRa),
          backgroundColor: colors,
          borderColor: colors,
          borderWidth: 2,
          borderRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      title: {
        display: true,
        text: "📦 Số lượng bán ra theo hãng",
        fontColor: theme.title,
        fontSize: 18,
      },
      legend: { display: false },
      scales: {
        xAxes: [
          {
            ticks: { beginAtZero: true, fontColor: theme.ticks },
            gridLines: { color: theme.grid },
          },
        ],
        yAxes: [
          {
            ticks: { fontColor: theme.ticks },
            gridLines: { color: theme.grid },
          },
        ],
      },
    },
  });

  // Biểu đồ 3: Doanh thu theo hãng (doughnut)
  addChart("myChart3", {
    type: "doughnut",
    data: {
      labels: labels,
      datasets: [
        {
          data: values.map((v) => v.doanhThu),
          backgroundColor: colors,
          borderColor: "#1e293b",
          borderWidth: 3,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      title: {
        display: true,
        text: "💰 Tỉ trọng doanh thu theo hãng",
        fontColor: theme.title,
        fontSize: 18,
      },
      legend: { labels: { fontColor: theme.ticks, fontSize: 12 } },
      cutoutPercentage: 65,
    },
  });

  // Biểu đồ 4: Top hãng doanh thu (bar dọc nhiều màu)
  addChart("myChart4", {
    type: "bar",
    data: {
      labels: labels,
      datasets: [
        {
          label: "Doanh thu (₫)",
          data: values.map((v) => v.doanhThu),
          backgroundColor: colors,
          borderColor: colors,
          borderWidth: 2,
          borderRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      title: {
        display: true,
        text: "🏆 Doanh thu theo hãng",
        fontColor: theme.title,
        fontSize: 18,
      },
      legend: { display: false },
      scales: {
        yAxes: [
          {
            ticks: {
              beginAtZero: true,
              fontColor: theme.ticks,
              callback: function (value) {
                if (value >= 1000000) return (value / 1000000).toFixed(0) + "M";
                if (value >= 1000) return (value / 1000).toFixed(0) + "K";
                return value;
              },
            },
            gridLines: { color: theme.grid },
          },
        ],
        xAxes: [
          {
            ticks: { fontColor: theme.ticks },
            gridLines: { color: theme.grid },
          },
        ],
      },
    },
  });
};

// ======================= Các Tab =========================
function addEventChangeTab() {
  var sidebar = document.getElementsByClassName("sidebar")[0];
  var list_a = sidebar.getElementsByTagName("a");
  for (var a of list_a) {
    if (!a.onclick) {
      a.addEventListener("click", function () {
        turnOff_Active();
        this.classList.add("active");
        // Thay thế đoạn var tab cũ bằng dòng này:
        var tab = this.innerText.trim();
        openTab(tab);
      });
    }
  }
}

function turnOff_Active() {
  var sidebar = document.getElementsByClassName("sidebar")[0];
  var list_a = sidebar.getElementsByTagName("a");
  for (var a of list_a) {
    a.classList.remove("active");
  }
}

function openTab(nameTab) {
  var main = document.getElementsByClassName("main")[0].children;
  for (var e of main) {
    e.style.display = "none";
  }
  var _lh = document.querySelector(".lienhe-admin");
  var _gt = document.querySelector(".gioithieu-admin");
  if (_lh) _lh.style.display = "none";
  if (_gt) _gt.style.display = "none";

  switch (nameTab) {
    case "Trang Chủ":
      document.getElementsByClassName("home")[0].style.display = "block";
      break;
    case "Sản Phẩm":
      document.getElementsByClassName("sanpham")[0].style.display = "block";
      break;
    case "Đơn Hàng":
      document.getElementsByClassName("donhang")[0].style.display = "block";
      addTableDonHang();
      break;
    case "Khách Hàng":
      document.getElementsByClassName("khachhang")[0].style.display = "block";
      addTableKhachHang();
      break;
    case "Banner":
      document.getElementsByClassName("banner")[0].style.display = "block";
      addTableBanners();
      break;
    case "Quản Lý Hãng":
      document.getElementsByClassName("quanlyhand")[0].style.display = "block";
      taiDanhSachHang();
      break;
    case "Model Điện Thoại":
      document.getElementsByClassName("modeldienthoan")[0].style.display =
        "block";
      taiBoSelectModel();
      taiDanhSachModel();
      break;
    case "Lien He":
      document.querySelector(".lienhe-admin").style.display = "block";
      taiLienHe();
      taiThongTinCongTy();
      break;
    case "Gioi Thieu":
      document.querySelector(".gioithieu-admin").style.display = "block";
      taiGioiThieu();
      break;
  }
}

function addTableProducts() {
  var tc = document
    .getElementsByClassName("sanpham")[0]
    .getElementsByClassName("table-content")[0];
  var s = `<table class="table-outline hideImg">`;

  for (var i = 0; i < list_products.length; i++) {
    var p = list_products[i];
    var tonKhoBadge =
      p.soLuongTon == null || p.soLuongTon === undefined
        ? '<span style="color:#64748b">--</span>'
        : '<span style="background:' +
          (p.soLuongTon == 0
            ? "#ea5455"
            : p.soLuongTon <= 10
              ? "#ff9f43"
              : "#28c76f") +
          ';color:#fff;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:600;">' +
          (p.soLuongTon == 0 ? "Hết hàng" : p.soLuongTon) +
          "</span>";

    s +=
      `<tr>
            <td style="width: 5%">` +
      (i + 1) +
      `</td>
            <td style="width: 10%">` +
      p.masp +
      `</td>
            <td style="width: 35%">
                <a title="Xem chi tiết" target="_blank" href="chitietsanpham.html?` +
      p.name.split(" ").join("-") +
      `">` +
      p.name +
      `</a>
                <img src="` +
      p.img +
      `"></img>
            </td>
            <td style="width: 15%">` +
      p.price +
      `</td>
            <td style="width: 10%">` +
      promoToStringValue(p.promo) +
      `</td>
            <td style="width: 10%; text-align:center;">` +
      tonKhoBadge +
      `</td>
            <td style="width: 15%">
                <i class="fa fa-archive" onclick="nhapKho('` +
      p.masp +
      `')" title="Nhập kho" style="color:#ff9f43; cursor:pointer; font-size:16px; margin-right:6px;"></i>
                <div class="tooltip">
                    <i class="fa fa-wrench" onclick="addKhungSuaSanPham('` +
      p.masp +
      `')"></i>
                    <span class="tooltiptext">Sửa</span>
                </div>
                <div class="tooltip">
                    <i class="fa fa-trash" onclick="xoaSanPham('` +
      p.masp +
      `', '` +
      p.name +
      `')"></i>
                    <span class="tooltiptext">Xóa</span>
                </div>
            </td>
        </tr>`;
  }

  s += `</table>`;
  tc.innerHTML = s;
}
// Tìm kiếm
function timKiemSanPham(inp) {
  var kieuTim = document.getElementsByName("kieuTimSanPham")[0].value;
  var text = inp.value;

  // Lọc
  var vitriKieuTim = { ma: 1, ten: 2 }; // mảng lưu vị trí cột

  var listTr_table = document
    .getElementsByClassName("sanpham")[0]
    .getElementsByClassName("table-content")[0]
    .getElementsByTagName("tr");
  for (var tr of listTr_table) {
    var td = tr
      .getElementsByTagName("td")
      [vitriKieuTim[kieuTim]].innerHTML.toLowerCase();

    if (td.indexOf(text.toLowerCase()) < 0) {
      tr.style.display = "none";
    } else {
      tr.style.display = "";
    }
  }
}

function layThongTinSanPhamTuTable(id) {
  var khung = document.getElementById(id);
  var tr = khung.getElementsByTagName("tr");

  var masp = tr[1]
    .getElementsByTagName("td")[1]
    .getElementsByTagName("input")[0].value;
  var name = tr[2]
    .getElementsByTagName("td")[1]
    .getElementsByTagName("input")[0].value;
  var company = tr[3]
    .getElementsByTagName("td")[1]
    .getElementsByTagName("select")[0].value;
  var img = tr[4]
    .getElementsByTagName("td")[1]
    .getElementsByTagName("img")[0].src;
  var price = tr[5]
    .getElementsByTagName("td")[1]
    .getElementsByTagName("input")[0].value;
  var soLuongTon = tr[6]
    .getElementsByTagName("td")[1]
    .getElementsByTagName("input")[0].value; // DÒNG MỚI
  var star = tr[7]
    .getElementsByTagName("td")[1]
    .getElementsByTagName("input")[0].value; // +1
  var rateCount = tr[8]
    .getElementsByTagName("td")[1]
    .getElementsByTagName("input")[0].value; // +1
  var promoName = tr[9]
    .getElementsByTagName("td")[1]
    .getElementsByTagName("select")[0].value; // +1
  var promoValue = tr[10]
    .getElementsByTagName("td")[1]
    .getElementsByTagName("input")[0].value; // +1

  var screen = tr[12]
    .getElementsByTagName("td")[1]
    .getElementsByTagName("input")[0].value; // +1
  var os = tr[13]
    .getElementsByTagName("td")[1]
    .getElementsByTagName("input")[0].value; // +1
  var camara = tr[14]
    .getElementsByTagName("td")[1]
    .getElementsByTagName("input")[0].value; // +1
  var camaraFront = tr[15]
    .getElementsByTagName("td")[1]
    .getElementsByTagName("input")[0].value; // +1
  var cpu = tr[16]
    .getElementsByTagName("td")[1]
    .getElementsByTagName("input")[0].value; // +1
  var ram = tr[17]
    .getElementsByTagName("td")[1]
    .getElementsByTagName("input")[0].value; // +1
  var rom = tr[18]
    .getElementsByTagName("td")[1]
    .getElementsByTagName("input")[0].value; // +1
  var microUSB = tr[19]
    .getElementsByTagName("td")[1]
    .getElementsByTagName("input")[0].value; // +1
  var battery = tr[20]
    .getElementsByTagName("td")[1]
    .getElementsByTagName("input")[0].value; // +1

  if (isNaN(price)) {
    alert("Giá phải là số nguyên");
    return false;
  }
  if (isNaN(star)) {
    alert("Số sao phải là số nguyên");
    return false;
  }
  if (isNaN(rateCount)) {
    alert("Số đánh giá phải là số nguyên");
    return false;
  }

  try {
    return {
      name: name,
      company: company,
      img: previewSrc,
      price: numToString(Number.parseInt(price, 10)),
      star: Number.parseInt(star, 10),
      rateCount: Number.parseInt(rateCount, 10),
      promo: { name: promoName, value: promoValue },
      detail: {
        screen: screen,
        os: os,
        camara: camara,
        camaraFront: camaraFront,
        cpu: cpu,
        ram: ram,
        rom: rom,
        microUSB: microUSB,
        battery: battery,
      },
      masp: masp,
      soLuongTon: parseInt(soLuongTon) || 0, // THÊM DÒNG NÀY
    };
  } catch (e) {
    alert("Lỗi: " + e.toString());
    return false;
  }
}

function themSanPham() {
  var newSp = layThongTinSanPhamTuTable("khungThemSanPham");
  if (!newSp) return;

  for (var p of list_products) {
    if (p.masp == newSp.masp) {
      alert("Mã sản phẩm bị trùng !!");
      return false;
    }

    if (p.name == newSp.name) {
      alert("Tên sản phẩm bị trùng !!");
      return false;
    }
  }
  // Them san pham vao list_products
  list_products.push(newSp);

  // Lưu vào localstorage
  setListProducts(list_products);

  // Vẽ lại table
  addTableProducts();

  alert('Thêm sản phẩm "' + newSp.name + '" thành công.');
  document.getElementById("khungThemSanPham").style.transform = "scale(0)";
}
function autoMaSanPham(company) {
  // hàm tự tạo mã cho sản phẩm mới
  if (!company) company = document.getElementsByName("chonCompany")[0].value;
  var index = 0;
  for (var i = 0; i < list_products.length; i++) {
    if (list_products[i].company == company) {
      index++;
    }
  }
  document.getElementById("maspThem").value = company.substring(0, 3) + index;
}

// Xóa
function xoaSanPham(masp, tensp) {
  if (window.confirm("Bạn có chắc muốn xóa " + tensp)) {
    // Xóa
    for (var i = 0; i < list_products.length; i++) {
      if (list_products[i].masp == masp) {
        list_products.splice(i, 1);
      }
    }

    // Lưu vào localstorage
    setListProducts(list_products);

    // Vẽ lại table
    addTableProducts();
  }
}

// Sửa
function suaSanPham(masp) {
  var sp = layThongTinSanPhamTuTable("khungSuaSanPham");
  if (!sp) return;

  for (var p of list_products) {
    if (p.masp == masp && p.masp != sp.masp) {
      alert("Mã sản phẩm bị trùng !!");
      return false;
    }

    if (p.name == sp.name && p.masp != sp.masp) {
      alert("Tên sản phẩm bị trùng !!");
      return false;
    }
  }
  // Sửa
  for (var i = 0; i < list_products.length; i++) {
    if (list_products[i].masp == masp) {
      list_products[i] = sp;
    }
  }

  // Lưu vào localstorage
  setListProducts(list_products);

  // Vẽ lại table
  addTableProducts();

  alert("Sửa " + sp.name + " thành công");

  document.getElementById("khungSuaSanPham").style.transform = "scale(0)";
}

function addKhungSuaSanPham(masp) {
  var sp;
  for (var p of list_products) {
    if (p.masp == masp) {
      sp = p;
    }
  }

  var s =
    `<span class="close" onclick="this.parentElement.style.transform = 'scale(0)';">&times;</span>
    <table class="overlayTable table-outline table-content table-header">
        <tr>
            <th colspan="2">` +
    sp.name +
    `</th>
        </tr>
        <tr>
            <td>Mã sản phẩm:</td>
            <td><input type="text" value="` +
    sp.masp +
    `"></td>
        </tr>
        <tr>
            <td>Tên sẩn phẩm:</td>
            <td><input type="text" value="` +
    sp.name +
    `"></td>
        </tr>
        <tr>
            <td>Hãng:</td>
            <td>
                <select>`;

  var company = [
    "Apple",
    "Samsung",
    "Oppo",
    "Nokia",
    "Huawei",
    "Xiaomi",
    "Realme",
    "Vivo",
    "Philips",
    "Mobell",
    "Mobiistar",
    "Itel",
    "Coolpad",
    "HTC",
    "Motorola",
  ];
  for (var c of company) {
    if (sp.company == c)
      s += `<option value="` + c + `" selected>` + c + `</option>`;
    else s += `<option value="` + c + `">` + c + `</option>`;
  }

  s +=
    `
                </select>
            </td>
        </tr>
        <tr>
            <td>Hình:</td>
            <td>
                <img class="hinhDaiDien" id="anhDaiDienSanPhamSua" src="` +
    sp.img +
    `">
                <input type="file" accept="image/*" onchange="capNhatAnhSanPham(this.files, 'anhDaiDienSanPhamSua')">
            </td>
        </tr>
        <tr>
            <td>Giá tiền (số nguyên):</td>
            <td><input type="text" value="` +
    stringToNum(sp.price) +
    `"></td>
        </tr>
        <tr>
            <td>Số sao (số nguyên 0->5):</td>
            <td><input type="text" value="` +
    sp.star +
    `"></td>
        </tr>
        <tr>
            <td>Đánh giá (số nguyên):</td>
            <td><input type="text" value="` +
    sp.rateCount +
    `"></td>
        </tr>
        <tr>
            <td>Khuyến mãi:</td>
            <td>
                <select>
                    <option value="">Không</option>
                    <option value="tragop" ` +
    (sp.promo.name == "tragop" ? "selected" : "") +
    `>Trả góp</option>
                    <option value="giamgia" ` +
    (sp.promo.name == "giamgia" ? "selected" : "") +
    `>Giảm giá</option>
                    <option value="giareonline" ` +
    (sp.promo.name == "giareonline" ? "selected" : "") +
    `>Giá rẻ online</option>
                    <option value="moiramat" ` +
    (sp.promo.name == "moiramat" ? "selected" : "") +
    `>Mới ra mắt</option>
                </select>
            </td>
        </tr>
        <tr>
            <td>Giá trị khuyến mãi:</td>
            <td><input type="text" value="` +
    sp.promo.value +
    `"></td>
        </tr>
        <tr>
            <th colspan="2">Thông số kĩ thuật</th>
        </tr>
        <tr>
            <td>Màn hình:</td>
            <td><input type="text" value="` +
    sp.detail.screen +
    `"></td>
        </tr>
        <tr>
            <td>Hệ điều hành:</td>
            <td><input type="text" value="` +
    sp.detail.os +
    `"></td>
        </tr>
        <tr>
            <td>Camara sau:</td>
            <td><input type="text" value="` +
    sp.detail.camara +
    `"></td>
        </tr>
        <tr>
            <td>Camara trước:</td>
            <td><input type="text" value="` +
    sp.detail.camaraFront +
    `"></td>
        </tr>
        <tr>
            <td>CPU:</td>
            <td><input type="text" value="` +
    sp.detail.cpu +
    `"></td>
        </tr>
        <tr>
            <td>RAM:</td>
            <td><input type="text" value="` +
    sp.detail.ram +
    `"></td>
        </tr>
        <tr>
            <td>Bộ nhớ trong:</td>
            <td><input type="text" value="` +
    sp.detail.rom +
    `"></td>
        </tr>
        <tr>
            <td>Thẻ nhớ:</td>
            <td><input type="text" value="` +
    sp.detail.microUSB +
    `"></td>
        </tr>
        <tr>
            <td>Dung lượng Pin:</td>
            <td><input type="text" value="` +
    sp.detail.battery +
    `"></td>
        </tr>
        <tr>
            <td colspan="2"  class="table-footer"> <button onclick="suaSanPham('` +
    sp.masp +
    `')">SỬA</button> </td>
        </tr>
    </table>`;
  var khung = document.getElementById("khungSuaSanPham");
  khung.innerHTML = s;
  khung.style.transform = "scale(1)";
}

// Cập nhật ảnh sản phẩm
function capNhatAnhSanPham(files, id) {
  // var url = '';
  // if(files.length) url = window.URL.createObjectURL(files[0]);

  // document.getElementById(id).src = url;

  const reader = new FileReader();
  reader.addEventListener(
    "load",
    function () {
      // convert image file to base64 string
      previewSrc = reader.result;
      document.getElementById(id).src = previewSrc;
    },
    false,
  );

  if (files[0]) {
    reader.readAsDataURL(files[0]);
  }
}

// Sắp Xếp sản phẩm
function sortProductsTable(loai) {
  var list = document
    .getElementsByClassName("sanpham")[0]
    .getElementsByClassName("table-content")[0];
  var tr = list.getElementsByTagName("tr");

  quickSort(tr, 0, tr.length - 1, loai, getValueOfTypeInTable_SanPham); // type cho phép lựa chọn sort theo mã hoặc tên hoặc giá ...
  decrease = !decrease;
}

// Lấy giá trị của loại(cột) dữ liệu nào đó trong bảng
function getValueOfTypeInTable_SanPham(tr, loai) {
  var td = tr.getElementsByTagName("td");
  switch (loai) {
    case "stt":
      return Number(td[0].innerHTML);
    case "masp":
      return td[1].innerHTML.toLowerCase();
    case "ten":
      return td[2].innerHTML.toLowerCase();
    case "gia":
      return stringToNum(td[3].innerHTML);
    case "khuyenmai":
      return td[4].innerHTML.toLowerCase();
  }
  return false;
}

// ========================= Đơn Hàng ===========================
// Vẽ bảng
function addTableDonHang() {
  var tc = document
    .getElementsByClassName("donhang")[0]
    .getElementsByClassName("table-content")[0];
  var s = `<table class="table-outline hideImg">`;

  var listDH = getListDonHang();

  TONGTIEN = 0;
  for (var i = 0; i < listDH.length; i++) {
    var d = listDH[i];
    s +=
      `<tr>
            <td style="width: 5%">` +
      (i + 1) +
      `</td>
            <td style="width: 13%">` +
      d.ma +
      `</td>
            <td style="width: 7%">` +
      d.khach +
      `</td>
            <td style="width: 20%">` +
      d.sp +
      `</td>
            <td style="width: 15%">` +
      d.tongtien +
      `</td>
            <td style="width: 10%">` +
      d.ngaygio +
      `</td>
           <td style="width: 10%">` +
      badgeTrangThai(d.tinhTrang) +
      `</td>
            <td style="width: 10%">
                <i class="fa fa-eye" onclick="xemChiTietDonHang('` +
      d.ma +
      `')" style="color:#74b9ff; cursor:pointer; margin-right:8px;"></i>
                <i class="fa fa-print" onclick="inHoaDon('` +
      d.ma +
      `')" style="color:#28c76f; cursor:pointer; margin-right:8px;"></i>
                <i class="fa fa-check" onclick="duyet('` +
      d.ma +
      `', true)" style="cursor:pointer; margin-right:8px;"></i>
                <i class="fa fa-remove" onclick="duyet('` +
      d.ma +
      `', false)" style="cursor:pointer;"></i>
            </td>
        </tr>`;
    TONGTIEN += stringToNum(d.tongtien);
  }

  s += `</table>`;
  // Thêm dòng tổng tiền bên dưới bảng
  s += `<div style="
  text-align: right;
  padding: 15px 20px;
  margin-top: 10px;
  background: #1e293b;
  border-radius: 8px;
  font-size: 16px;
  color: #fff;
">
  Tổng doanh thu: 
  <strong style="color: #28c76f; font-size: 20px;">
    ${numToString(TONGTIEN)}
  </strong>
</div>`;
  tc.innerHTML = s;
}

function badgeTrangThai(trangThai) {
  var mau = "#64748b"; // mặc định xám
  if (normalizeStatusText(trangThai).includes("cho xu ly")) mau = "#ff9f43"; // cam
  if (normalizeStatusText(trangThai).includes("giao hang")) mau = "#28c76f"; // xanh
  if (normalizeStatusText(trangThai).includes("huy")) mau = "#ea5455"; // đỏ

  return `<span style="
    background: ${mau};
    color: #fff;
    padding: 4px 10px;
    border-radius: 20px;
    font-size: 12px;
    font-weight: 600;
    white-space: nowrap;
  ">${trangThai}</span>`;
}
function getListDonHang(traVeDanhSachSanPham = false) {
  var u = getListUser();
  var result = [];
  for (var i = 0; i < u.length; i++) {
    for (var j = 0; j < u[i].donhang.length; j++) {
      // Tổng tiền
      var tongtien = 0;
      for (var s of u[i].donhang[j].sp) {
        var timsp = timKiemTheoMa(list_products, s.ma);
        if (!timsp) continue; // ← THÊM
        if (timsp.promo && timsp.promo.name == "giareonline")
          tongtien += stringToNum(timsp.promo.value);
        else tongtien += stringToNum(timsp.price);
      }

      // Ngày giờ
      var x = new Date(u[i].donhang[j].ngaymua).toLocaleString();

      // Các sản phẩm - dạng html
      var sps = "";
      for (var s of u[i].donhang[j].sp) {
        var timsp = timKiemTheoMa(list_products, s.ma);
        if (!timsp) continue; // ← THÊM
        sps +=
          `<p style="text-align: right">` +
          (timsp.name + " [" + s.soluong + "]") +
          `</p>`;
      }

      // Các sản phẩm - dạng mảng
      var danhSachSanPham = [];
      for (var s of u[i].donhang[j].sp) {
        var timsp = timKiemTheoMa(list_products, s.ma);
        if (!timsp) continue; // ← THÊM
        danhSachSanPham.push({
          sanPham: timsp,
          soLuong: s.soluong,
        });
      }

      // Lưu vào result
      result.push({
        ma: u[i].donhang[j].ngaymua.toString(),
        khach: u[i].username,
        sp: traVeDanhSachSanPham ? danhSachSanPham : sps,
        tongtien: numToString(tongtien),
        ngaygio: x,
        tinhTrang: u[i].donhang[j].tinhTrang,
      });
    }
  }
  return result;
}
// Duyệt
function duyet(maDonHang, duyetDon) {
  var u = getListUser();
  for (var i = 0; i < u.length; i++) {
    for (var j = 0; j < u[i].donhang.length; j++) {
      if (u[i].donhang[j].ngaymua == maDonHang) {
        if (duyetDon) {
          if (u[i].donhang[j].tinhTrang == "Đang chờ xử lý") {
            u[i].donhang[j].tinhTrang = "Đã giao hàng";
          } else if (u[i].donhang[j].tinhTrang == "Đã hủy") {
            alert("Không thể duyệt đơn đã hủy !");
            return;
          }
        } else {
          if (u[i].donhang[j].tinhTrang == "Đang chờ xử lý") {
            if (
              window.confirm(
                "Bạn có chắc muốn hủy đơn hàng này. Hành động này sẽ không thể khôi phục lại !",
              )
            )
              u[i].donhang[j].tinhTrang = "Đã hủy";
          } else if (u[i].donhang[j].tinhTrang == "Đã giao hàng") {
            alert("Không thể hủy đơn hàng đã giao !");
            return;
          }
        }
        break;
      }
    }
  }

  // lưu lại
  setListUser(u);

  // vẽ lại
  addTableDonHang();
}

function locDonHangTheoKhoangNgay() {
  var from = document.getElementById("fromDate").valueAsDate;
  var to = document.getElementById("toDate").valueAsDate;

  var listTr_table = document
    .getElementsByClassName("donhang")[0]
    .getElementsByClassName("table-content")[0]
    .getElementsByTagName("tr");
  for (var tr of listTr_table) {
    var td = tr.getElementsByTagName("td")[5].innerHTML;
    var d = new Date(td);

    if (d >= from && d <= to) {
      tr.style.display = "";
    } else {
      tr.style.display = "none";
    }
  }
}

function timKiemDonHang(inp) {
  var kieuTim = document.getElementsByName("kieuTimDonHang")[0].value;
  var text = inp.value;

  // Lọc
  var vitriKieuTim = { ma: 1, khachhang: 2, trangThai: 6 };

  var listTr_table = document
    .getElementsByClassName("donhang")[0]
    .getElementsByClassName("table-content")[0]
    .getElementsByTagName("tr");
  for (var tr of listTr_table) {
    var td = tr
      .getElementsByTagName("td")
      [vitriKieuTim[kieuTim]].innerHTML.toLowerCase();

    if (td.indexOf(text.toLowerCase()) < 0) {
      tr.style.display = "none";
    } else {
      tr.style.display = "";
    }
  }
}

// Sắp xếp
function sortDonHangTable(loai) {
  var list = document
    .getElementsByClassName("donhang")[0]
    .getElementsByClassName("table-content")[0];
  var tr = list.getElementsByTagName("tr");

  quickSort(tr, 0, tr.length - 1, loai, getValueOfTypeInTable_DonHang);
  decrease = !decrease;
}

// Lấy giá trị của loại(cột) dữ liệu nào đó trong bảng
function getValueOfTypeInTable_DonHang(tr, loai) {
  var td = tr.getElementsByTagName("td");
  switch (loai) {
    case "stt":
      return Number(td[0].innerHTML);
    case "ma":
      return new Date(td[1].innerHTML); // chuyển về dạng ngày để so sánh ngày
    case "khach":
      return td[2].innerHTML.toLowerCase(); // lấy tên khách
    case "sanpham":
      return td[3].children.length; // lấy số lượng hàng trong đơn này, length ở đây là số lượng <p>
    case "tongtien":
      return stringToNum(td[4].innerHTML); // trả về dạng giá tiền
    case "ngaygio":
      return new Date(td[5].innerHTML); // chuyển về ngày
    case "trangthai":
      return td[6].innerHTML.toLowerCase(); //
  }
  return false;
}

// ====================== Khách Hàng =============================
// Vẽ bảng
function addTableKhachHang() {
  var tc = document
    .getElementsByClassName("khachhang")[0]
    .getElementsByClassName("table-content")[0];
  var s = `<table class="table-outline hideImg">`;

  var listUser = getListUser();

  for (var i = 0; i < listUser.length; i++) {
    var u = listUser[i];
    s +=
      `<tr>
            <td style="width: 5%">` +
      (i + 1) +
      `</td>
            <td style="width: 15%">` +
      u.ho +
      " " +
      u.ten +
      `</td>
            <td style="width: 20%">` +
      u.email +
      `</td>
            <td style="width: 20%">` +
      u.username +
      `</td>
            <td style="width: 10%">` +
      u.pass +
      `</td>
            <td style="width: 10%">
                <div class="tooltip">
                    <i class="fa fa-history" onclick="xemLichSuMuaHang('` +
      u.username +
      `')" style="color:#a29bfe; cursor:pointer; margin-right:8px; font-size:16px;"></i>
                <div class="tooltip">
                    <label class="switch">
                        <input type="checkbox" ` +
      (u.off ? "" : "checked") +
      ` onclick="voHieuHoaNguoiDung(this, '` +
      u.username +
      `')">
                        <span class="slider round"></span>
                    </label>
                    <span class="tooltiptext">` +
      (u.off ? "Mở" : "Khóa") +
      `</span>
                </div>
                <div class="tooltip">
                    <i class="fa fa-remove" onclick="xoaNguoiDung('` +
      u.username +
      `')"></i>
                    <span class="tooltiptext">Xóa</span>
                </div>
            </td>
        </tr>`;
  }

  s += `</table>`;
  tc.innerHTML = s;
}

// Tìm kiếm
function timKiemNguoiDung(inp) {
  var kieuTim = document.getElementsByName("kieuTimKhachHang")[0].value;
  var text = inp.value;

  // Lọc
  var vitriKieuTim = { ten: 1, email: 2, taikhoan: 3 };

  var listTr_table = document
    .getElementsByClassName("khachhang")[0]
    .getElementsByClassName("table-content")[0]
    .getElementsByTagName("tr");
  for (var tr of listTr_table) {
    var td = tr
      .getElementsByTagName("td")
      [vitriKieuTim[kieuTim]].innerHTML.toLowerCase();

    if (td.indexOf(text.toLowerCase()) < 0) {
      tr.style.display = "none";
    } else {
      tr.style.display = "";
    }
  }
}

function openThemNguoiDung() {
  // tạo overlay form thêm người dùng nếu chưa có
  var existing = document.getElementById("overlayThemNguoiDung");
  if (existing) {
    existing.style.transform = "scale(1)";
    return;
  }

  var html = `
    <div id="overlayThemNguoiDung" class="overlay" style="transform: scale(0); transform-origin: center;">
      <span class="close" onclick="document.getElementById('overlayThemNguoiDung').style.transform='scale(0)';">&times;</span>
      <table class="overlayTable table-outline table-content table-header">
        <tr><th colspan="2">Thêm người dùng (Khách hàng)</th></tr>
        <tr><td>Họ:</td><td><input type="text" id="nd_ho" /></td></tr>
        <tr><td>Tên:</td><td><input type="text" id="nd_ten" /></td></tr>
        <tr><td>Điện thoại:</td><td><input type="text" id="nd_dienthoai" /></td></tr>
        <tr><td>Địa chỉ:</td><td><input type="text" id="nd_diachi" /></td></tr>
        <tr><td>Ngày sinh:</td><td><input type="date" id="nd_ngaysinh" /></td></tr>
        <tr><td>Giới tính:</td><td><select id="nd_gioitinh">
          <option value="">Không xác định</option>
          <option value="Nam">Nam</option>
          <option value="Nữ">Nữ</option>
        </select></td></tr>
        <tr><td>Email:</td><td><input type="email" id="nd_email" /></td></tr>
        <tr><td>Tài khoản (username):</td><td><input type="text" id="nd_username" /></td></tr>
        <tr><td>Mật khẩu tạm:</td><td><input type="password" id="nd_pass" /></td></tr>
        <tr><td colspan="2" class="table-footer">
          <button type="button" onclick="themNguoiDung()">LƯU</button>
          <button type="button" style="margin-left:10px; background:#ea5455" onclick="document.getElementById('overlayThemNguoiDung').style.transform='scale(0)';">HỦY</button>
        </td></tr>
      </table>
    </div>
  `;

  // chèn dưới cùng vào admin-shell
  var parent = document.querySelector(".content-area") || document.body;
  var div = document.createElement("div");
  div.innerHTML = html;
  parent.appendChild(div.firstElementChild);
  div.firstElementChild.style.transform = "scale(1)";
}

// Thêm người dùng vào database (MySQL) qua API server.js
async function themNguoiDung() {
  try {
    var ho = document.getElementById("nd_ho").value.trim();
    var ten = document.getElementById("nd_ten").value.trim();
    var dienthoai = document.getElementById("nd_dienthoai").value.trim();
    var diachi = document.getElementById("nd_diachi").value.trim();
    var ngaysinh = document.getElementById("nd_ngaysinh").value;
    var gioitinh = document.getElementById("nd_gioitinh").value;
    var email = document.getElementById("nd_email").value.trim();
    var username = document.getElementById("nd_username").value.trim();
    var pass = document.getElementById("nd_pass").value;

    if (!ho || !ten || !email || !username || !pass) {
      alert("Vui lòng nhập đầy đủ: Họ, Tên, Email, Username, Mật khẩu tạm.");
      return;
    }

    // API đăng ký trong server.js yêu cầu thêm token và xác minh, nhưng hiện tại admin muốn tạo ngay.
    // Ta vẫn dùng /api/auth/dang-ky (có thể tạo user và gửi mail kích hoạt).
    // Nếu DB của bạn có cột 'password' và luồng admin cần đặt pass luôn, cần chỉnh server.js.

    var res = await fetch("/api/auth/dang-ky", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username,
        email,
        tennd: ho + " " + ten,
        dienthoai: dienthoai || null,
        diachi: diachi || null,
        ngaysinh: ngaysinh || null,
        gioitinh: gioitinh || null,
      }),
    });

    var data = await res.json();
    if (!res.ok) {
      alert(data.message || "Thêm người dùng thất bại");
      return;
    }

    alert(data.message || "Thêm người dùng thành công!");
    document.getElementById("overlayThemNguoiDung").style.transform =
      "scale(0)";

    // Vì admin UI hiện tại vẫn render từ localStorage (ListUser). Bước tiếp theo cần đồng bộ DB->UI.
    // Hiện dự án chưa có API GET list nguoidung cho admin, nên chỉ đóng form và hiển thị thông báo.
  } catch (e) {
    console.error(e);
    alert("Lỗi khi thêm người dùng: " + e.message);
  }
}

// vô hiệu hóa người dùng (tạm dừng, không cho đăng nhập vào)
function voHieuHoaNguoiDung(inp, taikhoan) {
  var listUser = getListUser();
  for (var u of listUser) {
    if (u.username == taikhoan) {
      let value = !inp.checked;
      u.off = value;
      setListUser(listUser);

      setTimeout(
        () =>
          alert(
            `${value ? "Khoá" : "Mở khoá"} tải khoản ${u.username} thành công.`,
          ),
        500,
      );
      break;
    }
  }
  var span = inp.parentElement.nextElementSibling;
  span.innerHTML = inp.checked ? "Khóa" : "Mở";
}

// Xóa người dùng
function xoaNguoiDung(taikhoan) {
  if (
    window.confirm(
      "Xác nhận xóa " +
        taikhoan +
        "? \nMọi dữ liệu về " +
        taikhoan +
        " sẽ mất! Bao gồm cả những đơn hàng của " +
        taikhoan,
    )
  ) {
    var listuser = getListUser();
    for (var i = 0; i < listuser.length; i++) {
      if (listuser[i].username == taikhoan) {
        listuser.splice(i, 1); // xóa
        setListUser(listuser); // lưu thay đổi
        localStorage.removeItem("CurrentUser"); // đăng xuất khỏi tài khoản hiện tại (current user)
        addTableKhachHang(); // vẽ lại bảng khách hàng
        addTableDonHang(); // vẽ lại bảng đơn hàng
        return;
      }
    }
  }
}

// Sắp xếp
function sortKhachHangTable(loai) {
  var list = document
    .getElementsByClassName("khachhang")[0]
    .getElementsByClassName("table-content")[0];
  var tr = list.getElementsByTagName("tr");

  quickSort(tr, 0, tr.length - 1, loai, getValueOfTypeInTable_KhachHang);
  decrease = !decrease;
}

function getValueOfTypeInTable_KhachHang(tr, loai) {
  var td = tr.getElementsByTagName("td");
  switch (loai) {
    case "stt":
      return Number(td[0].innerHTML);
    case "hoten":
      return td[1].innerHTML.toLowerCase();
    case "email":
      return td[2].innerHTML.toLowerCase();
    case "taikhoan":
      return td[3].innerHTML.toLowerCase();
    case "matkhau":
      return td[4].innerHTML.toLowerCase();
  }
  return false;
}

// ================== Sort ====================
// https://github.com/HoangTran0410/First_html_css_js/blob/master/sketch.js
var decrease = true; // Sắp xếp giảm dần

// loại là tên cột, func là hàm giúp lấy giá trị từ cột loai
function quickSort(arr, left, right, loai, func) {
  var pivot, partitionIndex;

  if (left < right) {
    pivot = right;
    partitionIndex = partition(arr, pivot, left, right, loai, func);

    //sort left and right
    quickSort(arr, left, partitionIndex - 1, loai, func);
    quickSort(arr, partitionIndex + 1, right, loai, func);
  }
  return arr;
}

function partition(arr, pivot, left, right, loai, func) {
  var pivotValue = func(arr[pivot], loai),
    partitionIndex = left;

  for (var i = left; i < right; i++) {
    if (
      (decrease && func(arr[i], loai) > pivotValue) ||
      (!decrease && func(arr[i], loai) < pivotValue)
    ) {
      swap(arr, i, partitionIndex);
      partitionIndex++;
    }
  }
  swap(arr, right, partitionIndex);
  return partitionIndex;
}

function swap(arr, i, j) {
  var tempi = arr[i].cloneNode(true);
  var tempj = arr[j].cloneNode(true);
  arr[i].parentNode.replaceChild(tempj, arr[i]);
  arr[j].parentNode.replaceChild(tempi, arr[j]);
}

// ================= các hàm thêm ====================
// Chuyển khuyến mãi vễ dạng chuỗi tiếng việt
function promoToStringValue(pr) {
  switch (pr.name) {
    case "tragop":
      return "Góp " + pr.value + "%";
    case "giamgia":
      return "Giảm " + pr.value;
    case "giareonline":
      return "Online (" + pr.value + ")";
    case "moiramat":
      return "Mới";
  }
  return "";
}

function progress(percent, bg, width, height) {
  return (
    `<div class="progress" style="width: ` +
    width +
    `; height:` +
    height +
    `">
                <div class="progress-bar bg-info" style="width: ` +
    percent +
    `%; background-color:` +
    bg +
    `"></div>
            </div>`
  );
}

// for(var i = 0; i < list_products.length; i++) {
//     list_products[i].masp = list_products[i].company.substring(0, 3) + vitriCompany(list_products[i], i);
// }

// console.log(JSON.stringify(list_products));

var chartInstances = [];
var ADMIN_THEME_KEY = "adminTheme";
var TAB_TITLE_MAP = {
  "Trang Chủ": "Tổng quan hệ thống",
  "Sản Phẩm": "Quản lý sản phẩm",
  "Đơn Hàng": "Quản lý đơn hàng",
  "Khách Hàng": "Quản lý khách hàng",
};

function getAdminTheme() {
  return window.localStorage.getItem(ADMIN_THEME_KEY) || "dark";
}

function setAdminTheme(theme) {
  var isLight = theme === "light";
  document.body.classList.toggle("theme-light", isLight);
  document.body.classList.toggle("theme-dark", !isLight);

  var toggle = document.getElementById("themeToggle");
  var label = document.getElementById("themeLabel");
  var heroText = document.getElementById("heroThemeText");

  if (toggle) toggle.checked = isLight;
  if (label) label.textContent = isLight ? "Light mode" : "Dark mode";
  if (heroText) heroText.textContent = isLight ? "Light" : "Dark";
}

function applySavedTheme() {
  setAdminTheme(getAdminTheme());
}

function toggleAdminTheme() {
  var nextTheme = document.getElementById("themeToggle").checked
    ? "light"
    : "dark";
  window.localStorage.setItem(ADMIN_THEME_KEY, nextTheme);
  setAdminTheme(nextTheme);
  addThongKe();
}

function getThemeChartColors() {
  var light = document.body.classList.contains("theme-light");
  return {
    title: light ? "#142033" : "#ebf2ff",
    ticks: light ? "#405067" : "#c9d6eb",
    grid: light ? "rgba(20, 32, 51, 0.12)" : "rgba(235, 242, 255, 0.08)",
  };
}

function clearCharts() {
  while (chartInstances.length) {
    chartInstances.pop().destroy();
  }
}

function normalizeStatusText(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function renderAdminStats() {
  var stats = document.getElementById("adminStats");
  if (!stats) return;

  var listUser = getListUser();
  var listDonHang = getListDonHang();
  var activeUsers = listUser.filter((u) => !u.off).length;
  var choXuLy = listDonHang.filter((d) =>
    normalizeStatusText(d.tinhTrang).includes("cho xu ly"),
  ).length;
  var daGiao = listDonHang.filter((d) =>
    normalizeStatusText(d.tinhTrang).includes("giao hang"),
  ).length;

  stats.innerHTML = `
    <article class="stat-card">
      <p>San pham</p>
      <strong>${list_products.length}</strong>
      <span>So mat hang dang hien co</span>
    </article>
    <article class="stat-card">
      <p>Khach hang</p>
      <strong>${activeUsers}</strong>
      <span>Tai khoan dang hoat dong</span>
    </article>
    <article class="stat-card">
      <p>Don cho xu ly</p>
      <strong>${choXuLy}</strong>
      <span>Can admin kiem tra</span>
    </article>
    <article class="stat-card">
      <p>Da giao</p>
      <strong>${daGiao}</strong>
      <span>Don hang hoan tat</span>
    </article>
  `;
}

addChart = function (id, chartOption) {
  var ctx = document.getElementById(id).getContext("2d");
  var chart = new Chart(ctx, chartOption);
  chartInstances.push(chart);
};

createChartConfig = function (
  title = "Title",
  charType = "bar",
  labels = ["nothing"],
  data = [2],
  colors = ["red"],
) {
  var theme = getThemeChartColors();
  return {
    type: charType,
    data: {
      labels: labels,
      datasets: [
        {
          label: title,
          data: data,
          backgroundColor: colors,
          borderColor: colors,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      title: {
        fontColor: theme.title,
        fontSize: 25,
        display: true,
        text: title,
      },
      legend: {
        labels: {
          fontColor: theme.ticks,
        },
      },
      scales: {
        yAxes: [
          {
            ticks: {
              beginAtZero: true,
              fontColor: theme.ticks,
            },
            gridLines: {
              color: theme.grid,
            },
          },
        ],
        xAxes: [
          {
            ticks: {
              fontColor: theme.ticks,
            },
            gridLines: {
              color: theme.grid,
            },
          },
        ],
      },
    },
  };
};

addThongKe = function () {
  clearCharts();
  var danhSachDonHang = getListDonHang(true);
  var thongKeHang = {};

  danhSachDonHang.forEach((donHang) => {
    if (normalizeStatusText(donHang.tinhTrang).includes("huy")) return;

    donHang.sp.forEach((sanPhamTrongDonHang) => {
      let tenHang = sanPhamTrongDonHang.sanPham.company;
      let soLuong = sanPhamTrongDonHang.soLuong;
      let donGia = stringToNum(sanPhamTrongDonHang.sanPham.price);
      let thanhTien = soLuong * donGia;

      if (!thongKeHang[tenHang]) {
        thongKeHang[tenHang] = {
          soLuongBanRa: 0,
          doanhThu: 0,
        };
      }

      thongKeHang[tenHang].soLuongBanRa += soLuong;
      thongKeHang[tenHang].doanhThu += thanhTien;
    });
  });

  let labels = Object.keys(thongKeHang);
  let values = Object.values(thongKeHang);
  let colors = getListRandomColor(labels.length || 1);

  addChart(
    "myChart1",
    createChartConfig(
      "So luong ban ra",
      "bar",
      labels,
      values.map((_) => _.soLuongBanRa),
      colors,
    ),
  );

  addChart(
    "myChart2",
    createChartConfig(
      "Doanh thu",
      "doughnut",
      labels,
      values.map((_) => _.doanhThu),
      colors,
    ),
  );

  addChart(
    "myChart3",
    createChartConfig(
      "Phan bo doanh thu",
      "pie",
      labels,
      values.map((_) => _.doanhThu),
      colors,
    ),
  );

  addChart(
    "myChart4",
    createChartConfig(
      "San luong theo hang",
      "line",
      labels,
      values.map((_) => _.soLuongBanRa),
      colors,
    ),
  );
};

openTab = function (nameTab) {
  var main = document.getElementsByClassName("main")[0].children;
  for (var e of main) {
    e.style.display = "none";
  }
  var _lh = document.querySelector(".lienhe-admin");
  var _gt = document.querySelector(".gioithieu-admin");
  if (_lh) _lh.style.display = "none";
  if (_gt) _gt.style.display = "none";

  switch (nameTab) {
    case "Trang Chủ":
      document.getElementsByClassName("home")[0].style.display = "block";
      break;
    case "Sản Phẩm":
      document.getElementsByClassName("sanpham")[0].style.display = "block";
      break;
    case "Đơn Hàng":
      document.getElementsByClassName("donhang")[0].style.display = "block";
      break;
    case "Khách Hàng":
      document.getElementsByClassName("khachhang")[0].style.display = "block";
      break;
    case "Banner":
      document.getElementsByClassName("banner")[0].style.display = "block";
      addTableBanners();
      break;
    case "Quản Lý Hãng":
      document.getElementsByClassName("quanlyhand")[0].style.display = "block";
      taiDanhSachHang();
      break;
    case "Model Điện Thoại":
      document.getElementsByClassName("modeldienthoan")[0].style.display =
        "block";
      break;
    case "Lien He":
      var _lhTab = document.querySelector(".lienhe-admin");
      if (_lhTab) {
        _lhTab.style.display = "block";
        taiLienHe();
        taiThongTinCongTy();
      }
      break;
    case "Gioi Thieu":
      var _gtTab = document.querySelector(".gioithieu-admin");
      if (_gtTab) {
        _gtTab.style.display = "block";
        taiGioiThieu();
      }
      break;
  }

  var title = document.getElementById("pageTitle");
  if (title) title.textContent = TAB_TITLE_MAP[nameTab] || "Admin panel";
};

window.onload = function () {
  list_products = getListProducts() || list_products;
  adminInfo = getListAdmin() || adminInfo;

  addEventChangeTab();

  if (window.localStorage.getItem("admin")) {
    applySavedTheme();
    addTableProducts();
    addTableDonHang();
    addTableKhachHang();
    addThongKe();
    renderAdminStats();
    // --- CHÈN THÊM 2 DÒNG NÀY ---
    capNhatSelectHangTrongSanPham();
    // Gán sự kiện lắng nghe: khi thay đổi hãng ở form sản phẩm thì tự động điền cấu hình
    var selectHangSp =
      document.getElementById("chonHangSanPham") ||
      document.querySelector(".sanpham select");
    if (selectHangSp) {
      selectHangSp.addEventListener("change", tuDongDienThongSo);
    }
    openTab("Trang Chủ");
  } else {
    document.body.innerHTML =
      '<h1 style="color:red; width:100%; text-align:center; margin:50px;">Truy cap bi tu choi..</h1>';
  }
};

var _oldThemSanPham = themSanPham;
themSanPham = function () {
  _oldThemSanPham();
  renderAdminStats();
};

var _oldXoaSanPham = xoaSanPham;
xoaSanPham = function (masp, tensp) {
  _oldXoaSanPham(masp, tensp);
  renderAdminStats();
};

var _oldDuyet = duyet;
duyet = function (maDonHang, duyetDon) {
  _oldDuyet(maDonHang, duyetDon);
  renderAdminStats();
  addThongKe();
};

var _oldXoaNguoiDung = xoaNguoiDung;
xoaNguoiDung = function (taikhoan) {
  _oldXoaNguoiDung(taikhoan);
  renderAdminStats();
};

var _oldVoHieuHoaNguoiDung = voHieuHoaNguoiDung;
voHieuHoaNguoiDung = function (inp, taikhoan) {
  _oldVoHieuHoaNguoiDung(inp, taikhoan);
  renderAdminStats();
};
// ========================== Quản Lý Banner ========================

// Lấy danh sách banner từ localStorage hoặc mặc định nếu chưa có
function getListBanners() {
  return JSON.parse(window.localStorage.getItem("listBanners")) || [];
}

function setListBanners(l) {
  window.localStorage.setItem("listBanners", JSON.stringify(l));
}
// Hàm vẽ bảng danh sách Banner trong Admin
function addTableBanners() {
  var tc = document
    .getElementsByClassName("banner")[0]
    .getElementsByClassName("table-content")[0];
  var s = `<table class="table-outline">
            <thead>
                <tr>
                    <th style="width: 5%">STT</th>
                    <th style="width: 15%">Hình ảnh</th>
                    <th style="width: 40%">Liên kết</th>
                    <th style="width: 20%">Ngày hết hạn</th>
                    <th style="width: 20%">Hành động</th>
                </tr>
            </thead>
            <tbody>`;

  var listBanner = JSON.parse(window.localStorage.getItem("listBanner")) || [];

  if (listBanner.length === 0) {
    s += `<tr><td colspan="5" style="text-align:center">Chưa có banner nào</td></tr>`;
  } else {
    var homNay = new Date().toISOString().split("T")[0]; // Lấy ngày hiện tại (YYYY-MM-DD)

    for (var i = 0; i < listBanner.length; i++) {
      var b = listBanner[i];
      // Nếu quá hạn thì hiển thị chữ màu đỏ để Admin biết đi gia hạn
      var styleNgay =
        b.ngayHetHan < homNay ? "color: #ea5455; font-weight: bold;" : "";
      var statusText = b.ngayHetHan < homNay ? " (Quá hạn)" : "";

      s += `<tr>
                <td style="text-align: center;">${i + 1}</td>
                <td style="text-align: center;"><img src="${b.img}" style="max-width:100px; max-height: 50px;"></td>
                <td>${b.link}</td>
                <td style="text-align: center; ${styleNgay}">${b.ngayHetHan}${statusText}</td>
                <td style="text-align: center; font-size: 16px;">
                    <i class="fa fa-pencil" title="Sửa / Gia hạn" onclick="suaBanner(${i})" style="cursor:pointer; color:#ff9f43; margin-right: 15px;"></i>
                    <i class="fa fa-trash" title="Xóa" onclick="xoaBanner(${i})" style="cursor:pointer; color:#ea5455;"></i>
                </td>
            </tr>`;
    }
  }

  s += `</tbody></table>`;
  tc.innerHTML = s;
}

// Hàm xử lý khi ấn nút Lưu (Dùng chung cho cả Thêm mới và Cập nhật/Gia hạn)
function themHoacSuaBanner() {
  var imgInput = document.getElementById("inputAnhBanner");
  var linkInput = document.getElementById("inputLinkBanner");
  var dateInput = document.getElementById("inputNgayHetHan");
  var editIndex = parseInt(document.getElementById("editBannerIndex").value);
  var link = document.getElementById("inputLinkBanner").value;
  // Thẻ select vẫn dùng .value để lấy ra chuỗi "index.html?company=Apple" khi khách chọn Apple

  if (!dateInput.value) {
    alert("Vui lòng chọn ngày hết hạn hiển thị!");
    return;
  }

  var listBanner = JSON.parse(window.localStorage.getItem("listBanner")) || [];

  // Định nghĩa hành động lưu dữ liệu
  var luuData = function (boxAnh) {
    var bannerData = {
      img: boxAnh,
      link: linkInput.value || "index.html",
      ngayHetHan: dateInput.value,
    };

    if (editIndex === -1) {
      // Trường hợp: THÊM MỚI
      listBanner.push(bannerData);
      alert("Thêm banner mới thành công!");
    } else {
      // Trường hợp: SỬA / GIA HẠN
      listBanner[editIndex] = bannerData;
      alert("Cập nhật thông tin và gia hạn banner thành công!");
    }

    window.localStorage.setItem("listBanner", JSON.stringify(listBanner));
    addTableBanners();
    huySuaBanner(); // Reset lại form về trạng thái Thêm mới
  };

  // Kiểm tra xem người dùng có upload ảnh mới hay không
  if (imgInput.files && imgInput.files[0]) {
    var reader = new FileReader();
    reader.onload = function (e) {
      luuData(e.target.result);
    };
    reader.readAsDataURL(imgInput.files[0]);
  } else {
    if (editIndex !== -1) {
      // Nếu đang sửa và không chọn ảnh mới, giữ lại ảnh cũ
      luuData(listBanner[editIndex].img);
    } else {
      alert("Vui lòng chọn hình ảnh cho banner mới!");
    }
  }
}

// Ấn nút chiếc bút chì: Đổ dữ liệu cũ lên Form để chỉnh sửa/gia hạn ngày
function suaBanner(index) {
  var listBanner = JSON.parse(window.localStorage.getItem("listBanner")) || [];
  var b = listBanner[index];

  document.getElementById("formBannerTitle").innerText = "Sửa & Gia Hạn Banner";
  document.getElementById("editBannerIndex").value = index;
  document.getElementById("inputLinkBanner").value = b.link;
  document.getElementById("inputNgayHetHan").value = b.ngayHetHan;

  // Hiển thị ảnh cũ bên dưới ô input file để biết đang sửa ảnh nào
  document.getElementById("previewAnhBanner").innerHTML =
    `<img src="${b.img}" style="max-width: 150px; border: 1px solid #ccc; margin-top:5px;">`;

  document.getElementById("btnHuySuaBanner").style.display = "inline-block";
  document.getElementById("btnLuuBanner").innerHTML =
    `<i class="fa fa-save"></i> Cập nhật`;
  document.getElementById("inputLinkBanner").value = b.link;

  // Gợi ý thêm: Đổi tiêu đề form thành "Sửa Banner" để khách biết họ đang sửa chứ không phải thêm mới
  document.getElementById("formBannerTitle").innerText = "Sửa Banner";
  document.getElementById("btnHuySuaBanner").style.display = "inline-block";
  document.getElementById("editBannerIndex").value = index;
}

// Reset form về trạng thái ban đầu (Thêm mới)
function huySuaBanner() {
  document.getElementById("formBannerTitle").innerText = "Thêm Banner Mới";
  document.getElementById("editBannerIndex").value = "-1";
  document.getElementById("inputAnhBanner").value = "";
  document.getElementById("inputLinkBanner").value = "index.html";
  document.getElementById("inputNgayHetHan").value = "";
  document.getElementById("previewAnhBanner").innerHTML = "";

  document.getElementById("btnHuySuaBanner").style.display = "none";
  document.getElementById("btnLuuBanner").innerHTML =
    `<i class="fa fa-plus"></i> Lưu Banner`;
}

// Hàm xóa Banner
function xoaBanner(index) {
  if (confirm("Bạn có chắc muốn xóa banner này?")) {
    var listBanner =
      JSON.parse(window.localStorage.getItem("listBanner")) || [];
    listBanner.splice(index, 1);
    window.localStorage.setItem("listBanner", JSON.stringify(listBanner));
    addTableBanners();
    huySuaBanner();
  }
}

// ========================== QUẢN LÝ HÃNG & THÔNG SỐ MẪU ========================

// 1. Lấy danh sách hãng kèm thông số kỹ thuật mẫu từ LocalStorage
function getListHangSpecs() {
  return (
    JSON.parse(window.localStorage.getItem("listHangSpecs")) || [
      // Dữ liệu mẫu ban đầu để bạn dễ hình dung
      {
        tenHang: "Apple",
        kichThuoc: "6.1 inch",
        congNghe: "OLED Super Retina XDR",
        camSau: "48MP + 12MP",
        camTruoc: "12MP",
        chipset: "Apple A16 Bionic",
        boNho: "128GB",
        pin: "3200 mAh",
        heDieuHanh: "iOS",
        doPhanGiai: "2556 x 1179 Pixels",
        tinhNang: "Dynamic Island, HDR10",
      },
    ]
  );
}

function setListHangSpecs(l) {
  window.localStorage.setItem("listHangSpecs", JSON.stringify(l));
}

// 2. Hàm vẽ bảng danh sách Hãng & Specs ở Tab Quản lý mới
function addTableHangSpecs() {
  var tc = document.querySelector(".hangspecs .table-content");
  if (!tc) return;

  var s = `<table class="table-outline">
                <thead>
                    <tr>
                        <th style="width: 5%">STT</th>
                        <th style="width: 15%">Tên Hãng</th>
                        <th style="width: 25%">Chipset Mẫu</th>
                        <th style="width: 20%">Hệ Điều Hành</th>
                        <th style="width: 20%">Bộ Nhớ Trong</th>
                        <th style="width: 15%">Hành Động</th>
                    </tr>
                </thead>
                <tbody>`;

  var list = getListHangSpecs();

  if (list.length === 0) {
    s += `<tr><td colspan="6" style="text-align:center">Chưa có hãng nào được định nghĩa thông số</td></tr>`;
  } else {
    for (var i = 0; i < list.length; i++) {
      var h = list[i];
      s += `<tr>
                    <td style="text-align: center;">${i + 1}</td>
                    <td style="font-weight: bold; text-align: center;">${h.tenHang}</td>
                    <td>${h.chipset}</td>
                    <td style="text-align: center;">${h.heDieuHanh}</td>
                    <td style="text-align: center;">${h.boNho}</td>
                    <td style="text-align: center; font-size: 16px;">
                        <i class="fa fa-pencil" title="Sửa thông số" onclick="suaHangSpecs(${i})" style="cursor:pointer; color:#ff9f43; margin-right: 15px;"></i>
                        <i class="fa fa-trash" title="Xóa" onclick="xoaHangSpecs(${i})" style="cursor:pointer; color:#ea5455;"></i>
                    </td>
                </tr>`;
    }
  }
  s += `</tbody></table>`;
  tc.innerHTML = s;
}

// 3. Hàm Lưu (Thêm mới hoặc Cập nhật thông số Hãng)
function luuHangSpecs() {
  var editIndex = parseInt(document.getElementById("editSpecsIndex").value, 10);

  var tenHang = document.getElementById("inputTenHangSpecs").value.trim();
  if (!tenHang) {
    alert("Vui lòng nhập tên Hãng!");
    return;
  }

  var specsData = {
    tenHang: tenHang,
    kichThuoc: document.getElementById("inputKichThuocSpecs").value.trim(),
    congNghe: document.getElementById("inputCongNgheSpecs").value.trim(),
    camSau: document.getElementById("inputCamSauSpecs").value.trim(),
    camTruoc: document.getElementById("inputCamTruocSpecs").value.trim(),
    chipset: document.getElementById("inputChipsetSpecs").value.trim(),
    boNho: document.getElementById("inputBoNhoSpecs").value.trim(),
    pin: document.getElementById("inputPinSpecs").value.trim(),
    heDieuHanh: document.getElementById("inputHdhSpecs").value.trim(),
    doPhanGiai: document.getElementById("inputDpgSpecs").value.trim(),
    tinhNang: document.getElementById("inputTinhNangSpecs").value.trim(),
  };

  var list = getListHangSpecs();

  if (editIndex === -1) {
    // Kiểm tra trùng tên hãng khi thêm mới
    var trung = list.some(
      (item) => item.tenHang.toLowerCase() === tenHang.toLowerCase(),
    );
    if (trung) {
      alert("Hãng này đã tồn tại cấu hình mẫu!");
      return;
    }
    list.push(specsData);
    alert("Thêm cấu hình hãng thành công!");
  } else {
    list[editIndex] = specsData;
    alert("Cập nhật cấu hình hãng thành công!");
  }

  setListHangSpecs(list);
  addTableHangSpecs();
  huySuaHangSpecs();
  capNhatSelectHangTrongSanPham(); // Đồng bộ ngay sang ô chọn ở form sản phẩm
}

function suaHangSpecs(index) {
  var list = getListHangSpecs();
  var h = list[index];

  document.getElementById("formSpecsTitle").innerText =
    "Sửa Thông Số Hãng: " + h.tenHang;
  document.getElementById("editSpecsIndex").value = index;

  document.getElementById("inputTenHangSpecs").value = h.tenHang;
  document.getElementById("inputKichThuocSpecs").value = h.kichThuoc;
  document.getElementById("inputCongNgheSpecs").value = h.congNghe;
  document.getElementById("inputCamSauSpecs").value = h.camSau;
  document.getElementById("inputCamTruocSpecs").value = h.camTruoc;
  document.getElementById("inputChipsetSpecs").value = h.chipset;
  document.getElementById("inputBoNhoSpecs").value = h.boNho;
  document.getElementById("inputPinSpecs").value = h.pin;
  document.getElementById("inputHdhSpecs").value = h.heDieuHanh;
  document.getElementById("inputDpgSpecs").value = h.doPhanGiai;
  document.getElementById("inputTinhNangSpecs").value = h.tinhNang;

  document.getElementById("btnHuySpecs").style.display = "inline-block";
  document.getElementById("btnLuuSpecs").innerHTML =
    `<i class="fa fa-save"></i> Cập nhật`;
}

function huySuaHangSpecs() {
  document.getElementById("formSpecsTitle").innerText =
    "Định Nghĩa Thông Số Hãng";
  document.getElementById("editSpecsIndex").value = "-1";

  // Reset toàn bộ input form cấu hình
  var inputs = document.querySelectorAll(".form-specs-container input");
  inputs.forEach((inp) => (inp.value = ""));

  document.getElementById("btnHuySpecs").style.display = "none";
  document.getElementById("btnLuuSpecs").innerHTML =
    `<i class="fa fa-plus"></i> Lưu Cấu Hình`;
}

function xoaHangSpecs(index) {
  if (confirm("Bạn có chắc muốn xóa hãng và bộ thông số mẫu này?")) {
    var list = getListHangSpecs();
    list.splice(index, 1);
    setListHangSpecs(list);
    addTableHangSpecs();
    huySuaHangSpecs();
    capNhatSelectHangTrongSanPham();
  }
}

// 4. Đồng bộ danh sách Hãng vào thẻ <select> của Form Thêm Sản Phẩm
function capNhatSelectHangTrongSanPham() {
  // Tìm thẻ select chọn Hãng ở form Thêm sản phẩm (Dựa vào ảnh 1 của bạn)
  // Giả sử thẻ select đó có id hoặc nằm trong form, ở đây ta bổ sung id cho nó dễ tìm
  var selectHangSp =
    document.getElementById("chonHangSanPham") ||
    document.querySelector(".sanpham select");
  if (!selectHangSp) return;

  var list = getListHangSpecs();
  var s = `<option value="">-- Chọn Hãng --</option>`;
  list.forEach((h) => {
    s += `<option value="${h.tenHang}">${h.tenHang}</option>`;
  });
  selectHangSp.innerHTML = s;
}
function tuDongDienThongSo() {
  var selectHang = document.querySelector(
    "#khungThemSanPham select[name='chonCompany']",
  );
  if (!selectHang) return;

  var tenHangDuocChon = selectHang.value;
  if (!tenHangDuocChon) return;

  var dsHang = JSON.parse(localStorage.getItem("DanhSachHangSpecs")) || [];
  var specsMatch = dsHang.find(function (h) {
    return h.tenHang === tenHangDuocChon;
  });

  if (!specsMatch) return;

  // Điền thẳng vào id — không cần đếm tr nữa
  document.getElementById("them_kichthuoc").value = specsMatch.kichThuoc || "";
  document.getElementById("them_congnghe").value = specsMatch.congNghe || "";
  document.getElementById("them_camsau").value = specsMatch.camSau || "";
  document.getElementById("them_camtruoc").value = specsMatch.camTruoc || "";
  document.getElementById("them_chipset").value = specsMatch.chipset || "";
  document.getElementById("them_bonho").value = specsMatch.boNho || "";
  document.getElementById("them_pin").value = specsMatch.pin || "";
  document.getElementById("them_hdh").value = specsMatch.hdh || "";
  document.getElementById("them_dpg").value = specsMatch.dpg || "";
  document.getElementById("them_tinhnang").value = specsMatch.tinhNangMh || "";
}
// Hàm kết xuất mảng thành bảng HTML đổ vào vùng chứa bên phải (.hangspecs .table-content)
function hienThiDanhSachHangSpecs() {
  const dsHang = JSON.parse(localStorage.getItem("DanhSachHangSpecs")) || [];
  const containerTable = document.querySelector(".hangspecs .table-content");

  if (!containerTable) return; // Đảm bảo không bị lỗi nếu cấu trúc HTML chưa khớp

  if (dsHang.length === 0) {
    containerTable.innerHTML = `<p style="color: #64748b; text-align: center; padding: 20px;">Chưa có cấu hình mẫu của hãng nào.</p>`;
    return;
  }
  let html = `
        <table style="width: 100%; border-collapse: collapse; color: #fff; text-align: left; min-width: 550px;">
            <thead>
                <tr style="background: #0f172a; border-bottom: 2px solid #334155;">
                    <th style="padding: 12px;">STT</th>
                    <th style="padding: 12px;">Tên Hãng</th>
                    <th style="padding: 12px;">Tên Model</th>
                    <th style="padding: 12px;">Chipset</th>
                    <th style="padding: 12px;">Bộ Nhớ</th>
                    <th style="padding: 12px;">Pin</th>
                    <th style="padding: 12px; text-align: center;">Hành động</th>
                </tr>
            </thead>
            <tbody>
    `;

  dsHang.forEach((hang, index) => {
    html += `
            <tr style="border-bottom: 1px solid #334155; transition: background 0.2s;" onmouseover="this.style.backgroundColor='#334155'" onmouseout="this.style.backgroundColor='transparent'">
                <td style="padding: 12px;">${index + 1}</td>
                <td style="padding: 12px; font-weight: bold; color: #ff9f43;">${hang.tenHang}</td>
                <td style="padding: 12px;">${hang.tenModel || "<i style='color:#64748b'>Chưa có</i>"}</td>
                <td style="padding: 12px;">${hang.chipset}</td>
                <td style="padding: 12px;">${hang.boNho}</td>
                <td style="padding: 12px;">${hang.pin}</td>
                <td style="padding: 12px; text-align: center;">
                    <button onclick="chuanBiSuaHangSpecs(${index})" style="background: #ff9f43; color: #fff; border: none; padding: 6px 10px; border-radius: 4px; cursor: pointer; margin-right: 5px;"><i class="fa fa-pencil"></i></button>
                    <button onclick="xoaHangSpecs(${index})" style="background: #ea5455; color: #fff; border: none; padding: 6px 10px; border-radius: 4px; cursor: pointer;"><i class="fa fa-trash"></i></button>
                </td>
            </tr>
        `;
  });

  html += `</tbody></table>`;
  containerTable.innerHTML = html;
}

function luuHangSpecs() {
  const tenHang = document.getElementById("inputTenHangSpecs").value.trim();
  const tenModel = document.getElementById("inputTenModelSpecs").value.trim();

  if (!tenHang) {
    alert("Vui lòng điền tên Hãng!");
    return;
  }
  if (!tenModel) {
    alert("Vui lòng điền tên Model!");
    return;
  }

  const dataForm = {
    tenHang: tenHang,
    tenModel: tenModel,
    kichThuoc: document.getElementById("inputKichThuocSpecs").value.trim(),
    congNghe: document.getElementById("inputCongNgheSpecs").value.trim(),
    camSau: document.getElementById("inputCamSauSpecs").value.trim(),
    camTruoc: document.getElementById("inputCamTruocSpecs").value.trim(),
    chipset: document.getElementById("inputChipsetSpecs").value.trim(),
    boNho: document.getElementById("inputBoNhoSpecs").value.trim(),
    pin: document.getElementById("inputPinSpecs").value.trim(),
    hdh: document.getElementById("inputHdhSpecs").value.trim(),
    dpg: document.getElementById("inputDpgSpecs").value.trim(),
    tinhNangMh: document.getElementById("inputTinhNangSpecs").value.trim(),
  };

  let dsHang = JSON.parse(localStorage.getItem("DanhSachHangSpecs")) || [];
  const editIndex = parseInt(document.getElementById("editSpecsIndex").value);

  if (editIndex === -1) {
    const checkTrung = dsHang.some(
      (h) => h.tenModel && h.tenModel.toLowerCase() === tenModel.toLowerCase(),
    );
    if (checkTrung) {
      alert("Model này đã tồn tại!");
      return;
    }
    dsHang.push(dataForm);
    alert("Thêm thành công!");
  } else {
    dsHang[editIndex] = dataForm;
    alert("Cập nhật thành công!");
  }

  localStorage.setItem("DanhSachHangSpecs", JSON.stringify(dsHang));
  clearFormHangSpecs();
  hienThiDanhSachHangSpecs();
}

function goiYModel(text) {
  var goiYDiv = document.getElementById("goiYModelList");
  if (!text || text.length < 1) {
    goiYDiv.style.display = "none";
    return;
  }

  var dsHang = JSON.parse(localStorage.getItem("DanhSachHangSpecs")) || [];
  var ketQua = dsHang.filter(function (h) {
    return h.tenModel && h.tenModel.toLowerCase().includes(text.toLowerCase());
  });

  if (ketQua.length === 0) {
    goiYDiv.style.display = "none";
    return;
  }

  var html = "";
  ketQua.forEach(function (h) {
    html += `<div onclick="chonModel('${h.tenModel}')" style="
      padding: 10px 15px;
      cursor: pointer;
      color: #fff;
      border-bottom: 1px solid #334155;
    " onmouseover="this.style.background='#334155'"
       onmouseout="this.style.background='transparent'">
      <strong style="color:#ff9f43">${h.tenHang}</strong> — ${h.tenModel}
    </div>`;
  });

  goiYDiv.innerHTML = html;
  goiYDiv.style.display = "block";
}

function chonModel(tenModel) {
  var dsHang = JSON.parse(localStorage.getItem("DanhSachHangSpecs")) || [];
  var specsMatch = dsHang.find(function (h) {
    return h.tenModel === tenModel;
  });
  if (!specsMatch) return;

  // Điền tên sản phẩm
  document.getElementById("them_tensp").value = tenModel;

  // Ẩn dropdown
  document.getElementById("goiYModelList").style.display = "none";

  // Điền hãng vào select
  var selectHang = document.querySelector(
    "#khungThemSanPham select[name='chonCompany']",
  );
  if (selectHang) {
    selectHang.value = specsMatch.tenHang;
    autoMaSanPham(specsMatch.tenHang);
  }

  // Điền thông số kỹ thuật
  document.getElementById("them_kichthuoc").value = specsMatch.kichThuoc || "";
  document.getElementById("them_congnghe").value = specsMatch.congNghe || "";
  document.getElementById("them_camsau").value = specsMatch.camSau || "";
  document.getElementById("them_camtruoc").value = specsMatch.camTruoc || "";
  document.getElementById("them_chipset").value = specsMatch.chipset || "";
  document.getElementById("them_bonho").value = specsMatch.boNho || "";
  document.getElementById("them_pin").value = specsMatch.pin || "";
  document.getElementById("them_hdh").value = specsMatch.hdh || "";
  document.getElementById("them_dpg").value = specsMatch.dpg || "";
  document.getElementById("them_tinhnang").value = specsMatch.tinhNangMh || "";
}

// Ẩn dropdown khi click ra ngoài
document.addEventListener("click", function (e) {
  var goiYDiv = document.getElementById("goiYModelList");
  if (goiYDiv && !goiYDiv.contains(e.target) && e.target.id !== "them_tensp") {
    goiYDiv.style.display = "none";
  }
});

// Đổ dữ liệu từ bảng ngược lại các ô input để tiến hành sửa hành trình
function chuanBiSuaHangSpecs(index) {
  const dsHang = JSON.parse(localStorage.getItem("DanhSachHangSpecs")) || [];
  const currentItem = dsHang[index];

  document.getElementById("formSpecsTitle").innerText =
    "Sửa Hãng: " + currentItem.tenHang;
  document.getElementById("editSpecsIndex").value = index;

  document.getElementById("inputTenHangSpecs").value = currentItem.tenHang;
  document.getElementById("inputKichThuocSpecs").value = currentItem.kichThuoc;
  document.getElementById("inputCongNgheSpecs").value = currentItem.congNghe;
  document.getElementById("inputCamSauSpecs").value = currentItem.camSau;
  document.getElementById("inputCamTruocSpecs").value = currentItem.camTruoc;
  document.getElementById("inputChipsetSpecs").value = currentItem.chipset;
  document.getElementById("inputBoNhoSpecs").value = currentItem.boNho;
  document.getElementById("inputPinSpecs").value = currentItem.pin;
  document.getElementById("inputHdhSpecs").value = currentItem.hdh;
  document.getElementById("inputDpgSpecs").value = currentItem.dpg;
  document.getElementById("inputTinhNangSpecs").value = currentItem.tinhNangMh;

  document.getElementById("btnLuuSpecs").innerHTML =
    `<i class="fa fa-save"></i> Cập Nhật`;
  document.getElementById("btnHuySpecs").style.display = "inline-block";
}

// Xóa cấu hình hãng
function xoaHangSpecs(index) {
  if (confirm("Bạn có chắc chắn muốn xóa thông số mẫu của hãng này không?")) {
    let dsHang = JSON.parse(localStorage.getItem("DanhSachHangSpecs")) || [];
    dsHang.splice(index, 1);
    localStorage.setItem("DanhSachHangSpecs", JSON.stringify(dsHang));
    hienThiDanhSachHangSpecs();
    huySuaHangSpecs();
  }
}

// Làm rỗng các ô điền thông tin form
function clearFormHangSpecs() {
  document.getElementById("editSpecsIndex").value = "-1";
  document.getElementById("formSpecsTitle").innerText =
    "Định Nghĩa Thông Số Hãng";
  document.getElementById("inputTenHangSpecs").value = "";
  document.getElementById("inputKichThuocSpecs").value = "";
  document.getElementById("inputCongNgheSpecs").value = "";
  document.getElementById("inputCamSauSpecs").value = "";
  document.getElementById("inputCamTruocSpecs").value = "";
  document.getElementById("inputChipsetSpecs").value = "";
  document.getElementById("inputBoNhoSpecs").value = "";
  document.getElementById("inputPinSpecs").value = "";
  document.getElementById("inputHdhSpecs").value = "";
  document.getElementById("inputDpgSpecs").value = "";
  document.getElementById("inputTinhNangSpecs").value = "";
}

function huySuaHangSpecs() {
  clearFormHangSpecs();
  document.getElementById("btnLuuSpecs").innerHTML =
    `<i class="fa fa-plus"></i> Lưu Cấu Hình`;
  document.getElementById("btnHuySpecs").style.display = "none";
}

function xemChiTietDonHang(maDonHang) {
  // Tìm đơn hàng
  var u = getListUser();
  var donHangInfo = null;
  var khachInfo = null;

  for (var i = 0; i < u.length; i++) {
    for (var j = 0; j < u[i].donhang.length; j++) {
      if (u[i].donhang[j].ngaymua == maDonHang) {
        donHangInfo = u[i].donhang[j];
        khachInfo = u[i];
        break;
      }
    }
    if (donHangInfo) break;
  }

  if (!donHangInfo) {
    alert("Không tìm thấy đơn hàng!");
    return;
  }
  // Tính tổng tiền + danh sách sản phẩm
  var tongTien = 0;
  var spHtml = "";
  for (var s of donHangInfo.sp) {
    var timsp = timKiemTheoMa(list_products, s.ma);
    if (!timsp) continue; // ← THÊM DÒNG NÀY
    var donGia = stringToNum(timsp.price);
    var thanhTien = donGia * s.soluong;
    tongTien += thanhTien;
    spHtml += `
      <tr>
        <td style="padding:10px; border-bottom:1px solid #334155;">
          <img src="${timsp.img}" style="width:50px;height:50px;object-fit:cover;border-radius:4px;">
        </td>
        <td style="padding:10px; border-bottom:1px solid #334155; color:#fff;">${timsp.name}</td>
        <td style="padding:10px; border-bottom:1px solid #334155; color:#fff; text-align:center;">${s.soluong}</td>
        <td style="padding:10px; border-bottom:1px solid #334155; color:#ff9f43; text-align:right;">${numToString(donGia)}</td>
        <td style="padding:10px; border-bottom:1px solid #334155; color:#28c76f; text-align:right;">${numToString(thanhTien)}</td>
      </tr>`;
  }

  var ngayGio = new Date(donHangInfo.ngaymua).toLocaleString();

  // Tạo popup
  var popup = document.getElementById("popupChiTietDonHang");
  if (!popup) {
    popup = document.createElement("div");
    popup.id = "popupChiTietDonHang";
    popup.style.cssText = `
      position:fixed; top:0; left:0; width:100%; height:100%;
      background:rgba(0,0,0,0.7); z-index:99999;
      display:flex; align-items:center; justify-content:center;
    `;
    document.body.appendChild(popup);
  }

  popup.innerHTML = `
    <div style="
      background:#1e293b; border-radius:12px; padding:30px;
      width:700px; max-width:95%; max-height:85vh;
      overflow-y:auto; position:relative; color:#fff;
    ">
      <span onclick="document.getElementById('popupChiTietDonHang').style.display='none'"
        style="position:absolute;top:15px;right:20px;font-size:24px;cursor:pointer;color:#64748b;">&times;</span>

      <h3 style="color:#ff9f43; margin-bottom:20px;">
        <i class="fa fa-file-text-o"></i> Chi Tiết Đơn Hàng
      </h3>

      <!-- Thông tin khách -->
      <div style="background:#0f172a; border-radius:8px; padding:15px; margin-bottom:20px;">
        <h4 style="color:#74b9ff; margin-bottom:10px;">Thông tin khách hàng</h4>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
          <p>👤 Họ tên: <strong>${khachInfo.ho || ""} ${khachInfo.ten || khachInfo.username}</strong></p>
          <p>📧 Email: <strong>${khachInfo.email || "Chưa có"}</strong></p>
          <p>📱 SĐT: <strong>${khachInfo.dienthoai || "Chưa có"}</strong></p>
          <p>📍 Địa chỉ: <strong>${khachInfo.diachi || "Chưa có"}</strong></p>
        </div>
      </div>

      <!-- Thông tin đơn -->
      <div style="background:#0f172a; border-radius:8px; padding:15px; margin-bottom:20px;">
        <h4 style="color:#74b9ff; margin-bottom:10px;">Thông tin đơn hàng</h4>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
          <p>🕐 Ngày đặt: <strong>${ngayGio}</strong></p>
          <p>📋 Trạng thái: ${badgeTrangThai(donHangInfo.tinhTrang)}</p>
        </div>
      </div>

      <!-- Danh sách sản phẩm -->
      <h4 style="color:#74b9ff; margin-bottom:10px;">Sản phẩm trong đơn</h4>
      <table style="width:100%; border-collapse:collapse;">
        <thead>
          <tr style="background:#0f172a;">
            <th style="padding:10px; color:#64748b;">Hình</th>
            <th style="padding:10px; color:#64748b;">Tên sản phẩm</th>
            <th style="padding:10px; color:#64748b; text-align:center;">SL</th>
            <th style="padding:10px; color:#64748b; text-align:right;">Đơn giá</th>
            <th style="padding:10px; color:#64748b; text-align:right;">Thành tiền</th>
          </tr>
        </thead>
        <tbody>${spHtml}</tbody>
      </table>

      <!-- Tổng tiền -->
      <div style="text-align:right; margin-top:15px; padding-top:15px; border-top:1px solid #334155;">
        <span style="font-size:18px;">Tổng cộng: </span>
        <strong style="color:#28c76f; font-size:22px;">${numToString(tongTien)}</strong>
      </div>
    </div>
  `;

  popup.style.display = "flex";
}

function xemLichSuMuaHang(username) {
  var u = getListUser();
  var khach = u.find(function (x) {
    return x.username === username;
  });
  if (!khach) return;

  var tongDonHang = khach.donhang.length;
  var tongSanPham = 0;
  var tongTienDaChi = 0;
  var donHuyCnt = 0;
  var donHoanThanh = 0;

  var lichSuHtml = "";

  khach.donhang.forEach(function (dh) {
    var tongTienDon = 0;
    var spHtml = "";

    dh.sp.forEach(function (s) {
      var timsp = timKiemTheoMa(list_products, s.ma);
      if (!timsp) return;
      var donGia = stringToNum(timsp.price);
      var thanhTien = donGia * s.soluong;
      tongTienDon += thanhTien;
      tongSanPham += s.soluong;
      spHtml += `<span style="
        background:#0f172a; padding:4px 8px; border-radius:4px;
        margin:3px; display:inline-block; font-size:12px; color:#cbd5e1;
      ">${timsp.name} x${s.soluong}</span>`;
    });

    if (normalizeStatusText(dh.tinhTrang).includes("huy")) donHuyCnt++;
    else if (normalizeStatusText(dh.tinhTrang).includes("giao")) {
      donHoanThanh++;
      tongTienDaChi += tongTienDon;
    }

    var ngayGio = new Date(dh.ngaymua).toLocaleString();

    lichSuHtml += `
      <div style="
        background:#0f172a; border-radius:8px; padding:15px;
        margin-bottom:10px; border-left:3px solid #475569;
      ">
        <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
          <span style="color:#64748b; font-size:12px;">🕐 ${ngayGio}</span>
          ${badgeTrangThai(dh.tinhTrang)}
        </div>
        <div style="margin-bottom:8px;">${spHtml}</div>
        <div style="text-align:right;">
          Tổng: <strong style="color:#ff9f43;">${numToString(tongTienDon)}</strong>
        </div>
      </div>`;
  });

  if (lichSuHtml === "") {
    lichSuHtml = `<p style="color:#64748b; text-align:center; padding:20px;">
      Khách hàng chưa có đơn hàng nào.
    </p>`;
  }

  // Tạo popup
  var popup = document.getElementById("popupLichSu");
  if (!popup) {
    popup = document.createElement("div");
    popup.id = "popupLichSu";
    popup.style.cssText = `
      position:fixed; top:0; left:0; width:100%; height:100%;
      background:rgba(0,0,0,0.7); z-index:99999;
      display:flex; align-items:center; justify-content:center;
    `;
    document.body.appendChild(popup);
  }

  popup.innerHTML = `
    <div style="
      background:#1e293b; border-radius:12px; padding:30px;
      width:650px; max-width:95%; max-height:85vh;
      overflow-y:auto; position:relative; color:#fff;
    ">
      <span onclick="document.getElementById('popupLichSu').style.display='none'"
        style="position:absolute;top:15px;right:20px;font-size:24px;cursor:pointer;color:#64748b;">&times;</span>

      <h3 style="color:#a29bfe; margin-bottom:5px;">
        <i class="fa fa-history"></i> Lịch Sử Mua Hàng
      </h3>
      <p style="color:#64748b; margin-bottom:20px;">
        Khách hàng: <strong style="color:#fff;">${khach.ho || ""} ${khach.ten || username}</strong>
        — @${username}
      </p>

      <!-- Thống kê nhanh -->
      <div style="
        display:grid; grid-template-columns:repeat(4,1fr);
        gap:10px; margin-bottom:20px;
      ">
        <div style="background:#0f172a; border-radius:8px; padding:12px; text-align:center;">
          <p style="color:#64748b; font-size:12px; margin-bottom:5px;">Tổng đơn</p>
          <strong style="font-size:22px; color:#74b9ff;">${tongDonHang}</strong>
        </div>
        <div style="background:#0f172a; border-radius:8px; padding:12px; text-align:center;">
          <p style="color:#64748b; font-size:12px; margin-bottom:5px;">Hoàn thành</p>
          <strong style="font-size:22px; color:#28c76f;">${donHoanThanh}</strong>
        </div>
        <div style="background:#0f172a; border-radius:8px; padding:12px; text-align:center;">
          <p style="color:#64748b; font-size:12px; margin-bottom:5px;">Đã hủy</p>
          <strong style="font-size:22px; color:#ea5455;">${donHuyCnt}</strong>
        </div>
        <div style="background:#0f172a; border-radius:8px; padding:12px; text-align:center;">
          <p style="color:#64748b; font-size:12px; margin-bottom:5px;">SP đã mua</p>
          <strong style="font-size:22px; color:#ff9f43;">${tongSanPham}</strong>
        </div>
      </div>

      <!-- Lịch sử đơn hàng -->
      <h4 style="color:#74b9ff; margin-bottom:10px;">Chi tiết từng đơn</h4>
      ${lichSuHtml}
    </div>
  `;

  popup.style.display = "flex";
}
function xuatExcelDonHang() {
  var u = getListUser();

  var rows = [];
  rows.push([
    "STT",
    "Mã đơn hàng",
    "Họ tên khách",
    "Username",
    "Email",
    "SĐT",
    "Địa chỉ",
    "Sản phẩm",
    "Số lượng",
    "Tổng tiền",
    "Ngày đặt",
    "Trạng thái",
  ]);

  var stt = 1;
  for (var i = 0; i < u.length; i++) {
    for (var j = 0; j < u[i].donhang.length; j++) {
      var dh = u[i].donhang[j];
      var tenSp = [];
      var soLuong = [];
      var tongTien = 0;

      for (var s of dh.sp) {
        var timsp = timKiemTheoMa(list_products, s.ma);
        if (!timsp) continue;
        tenSp.push(timsp.name);
        soLuong.push(s.soluong);
        tongTien += stringToNum(timsp.price) * s.soluong;
      }

      rows.push([
        stt++,
        dh.ngaymua,
        (u[i].ho || "") + " " + (u[i].ten || u[i].username),
        u[i].username,
        u[i].email || "",
        u[i].dienthoai || "",
        u[i].diachi || "",
        tenSp.join(" | "),
        soLuong.join(" | "),
        numToString(tongTien),
        new Date(dh.ngaymua).toLocaleString(),
        dh.tinhTrang,
      ]);
    }
  }

  // Xuất CSV
  var csvContent = rows
    .map(function (row) {
      return row
        .map(function (cell) {
          return '"' + String(cell).replace(/"/g, '""') + '"';
        })
        .join(",");
    })
    .join("\n");

  var BOM = "\uFEFF";
  var blob = new Blob([BOM + csvContent], { type: "text/csv;charset=utf-8;" });
  var url = URL.createObjectURL(blob);

  var a = document.createElement("a");
  a.href = url;
  a.download =
    "DonHang_" +
    new Date().toLocaleDateString("vi-VN").replace(/\//g, "-") +
    ".csv";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  alert("Xuất CSV thành công!");
}

function inHoaDon(maDonHang) {
  var u = getListUser();
  var donHangInfo = null;
  var khachInfo = null;

  for (var i = 0; i < u.length; i++) {
    for (var j = 0; j < u[i].donhang.length; j++) {
      if (u[i].donhang[j].ngaymua == maDonHang) {
        donHangInfo = u[i].donhang[j];
        khachInfo = u[i];
        break;
      }
    }
    if (donHangInfo) break;
  }

  if (!donHangInfo) {
    alert("Không tìm thấy đơn hàng!");
    return;
  }

  var tongTien = 0;
  var spRows = "";
  var stt = 1;

  for (var s of donHangInfo.sp) {
    var timsp = timKiemTheoMa(list_products, s.ma);
    if (!timsp) continue;
    var donGia = stringToNum(timsp.price);
    var thanhTien = donGia * s.soluong;
    tongTien += thanhTien;

    spRows += `
      <tr>
        <td style="padding:10px; border:1px solid #ddd; text-align:center;">${stt++}</td>
        <td style="padding:10px; border:1px solid #ddd;">${timsp.name}</td>
        <td style="padding:10px; border:1px solid #ddd; text-align:center;">${s.soluong}</td>
        <td style="padding:10px; border:1px solid #ddd; text-align:right;">${numToString(donGia)}</td>
        <td style="padding:10px; border:1px solid #ddd; text-align:right; color:#e74c3c; font-weight:bold;">${numToString(thanhTien)}</td>
      </tr>`;
  }

  var ngayGio = new Date(donHangInfo.ngaymua).toLocaleString();
  var maDon = new Date(donHangInfo.ngaymua).getTime();

  // Tạo cửa sổ in
  var win = window.open("", "_blank", "width=800,height=900");
  win.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Hóa Đơn #${maDon}</title>
      <style>
        * { margin:0; padding:0; box-sizing:border-box; }
        body { font-family: Arial, sans-serif; padding: 40px; color: #333; }

        .header { display:flex; justify-content:space-between; margin-bottom:30px; }
        .shop-info h1 { color:#e74c3c; font-size:24px; }
        .shop-info p { color:#666; font-size:13px; margin-top:4px; }
        .hoadon-info { text-align:right; }
        .hoadon-info h2 { color:#333; font-size:20px; }
        .hoadon-info p { color:#666; font-size:13px; margin-top:4px; }

        .divider { border:none; border-top:2px solid #e74c3c; margin:20px 0; }

        .info-grid { display:grid; grid-template-columns:1fr 1fr; gap:20px; margin-bottom:25px; }
        .info-box { background:#f8f9fa; padding:15px; border-radius:8px; }
        .info-box h3 { color:#e74c3c; font-size:13px; margin-bottom:10px; text-transform:uppercase; }
        .info-box p { font-size:13px; margin-bottom:5px; color:#555; }
        .info-box strong { color:#333; }

        table { width:100%; border-collapse:collapse; margin-bottom:20px; }
        thead tr { background:#e74c3c; color:#fff; }
        thead th { padding:12px 10px; text-align:left; font-size:13px; }
        tbody tr:nth-child(even) { background:#f8f9fa; }
        tbody tr:hover { background:#fff3f3; }

        .tong-tien { text-align:right; margin-bottom:30px; }
        .tong-tien table { width:300px; margin-left:auto; }
        .tong-tien td { padding:8px 10px; font-size:14px; border:1px solid #ddd; }
        .tong-tien .final { background:#e74c3c; color:#fff; font-size:16px; font-weight:bold; }

        .footer { text-align:center; color:#999; font-size:12px; margin-top:30px; padding-top:20px; border-top:1px solid #ddd; }

        .trang-thai { 
          display:inline-block; padding:4px 12px; border-radius:20px; 
          font-size:12px; font-weight:bold;
          background: ${
            donHangInfo.tinhTrang.includes("chờ")
              ? "#ff9f43"
              : donHangInfo.tinhTrang.includes("giao")
                ? "#28c76f"
                : "#ea5455"
          };
          color: white;
        }

        @media print {
          body { padding: 20px; }
          .no-print { display: none; }
        }
      </style>
    </head>
    <body>

      <!-- Header -->
      <div class="header">
        <div class="shop-info">
          <h1>📱 SmartPhone Store</h1>
          <p>Chuyên điện thoại chính hãng</p>
          <p>📍 Địa chỉ: 123 Đường ABC, TP.HCM</p>
          <p>📞 Hotline: 1800-xxxx</p>
        </div>
        <div class="hoadon-info">
          <h2>HÓA ĐƠN BÁN HÀNG</h2>
          <p>Mã đơn: <strong>#${maDon}</strong></p>
          <p>Ngày: <strong>${ngayGio}</strong></p>
          <p>Trạng thái: <span class="trang-thai">${donHangInfo.tinhTrang}</span></p>
        </div>
      </div>

      <hr class="divider">

      <!-- Thông tin -->
      <div class="info-grid">
        <div class="info-box">
          <h3>👤 Thông tin khách hàng</h3>
          <p>Họ tên: <strong>${khachInfo.ho || ""} ${khachInfo.ten || khachInfo.username}</strong></p>
          <p>Tài khoản: <strong>@${khachInfo.username}</strong></p>
          <p>Email: <strong>${khachInfo.email || "Chưa có"}</strong></p>
          <p>SĐT: <strong>${khachInfo.dienthoai || "Chưa có"}</strong></p>
        </div>
        <div class="info-box">
          <h3>📍 Địa chỉ giao hàng</h3>
          <p>${khachInfo.diachi || "Chưa cập nhật địa chỉ"}</p>
        </div>
      </div>

      <!-- Bảng sản phẩm -->
      <table>
        <thead>
          <tr>
            <th style="width:5%">STT</th>
            <th style="width:45%">Tên sản phẩm</th>
            <th style="width:10%; text-align:center;">SL</th>
            <th style="width:20%; text-align:right;">Đơn giá</th>
            <th style="width:20%; text-align:right;">Thành tiền</th>
          </tr>
        </thead>
        <tbody>${spRows}</tbody>
      </table>

      <!-- Tổng tiền -->
      <div class="tong-tien">
        <table>
          <tr>
            <td>Tạm tính:</td>
            <td style="text-align:right;">${numToString(tongTien)}</td>
          </tr>
          <tr>
            <td>Phí vận chuyển:</td>
            <td style="text-align:right;">Miễn phí</td>
          </tr>
          <tr class="final">
            <td>TỔNG CỘNG:</td>
            <td style="text-align:right;">${numToString(tongTien)}</td>
          </tr>
        </table>
      </div>

      <!-- Nút in -->
      <div style="text-align:center; margin-bottom:20px;" class="no-print">
        <button onclick="window.print()" style="
          padding:12px 30px; background:#e74c3c; color:#fff;
          border:none; border-radius:6px; font-size:16px;
          cursor:pointer; margin-right:10px;
        ">🖨️ In hóa đơn</button>
        <button onclick="window.close()" style="
          padding:12px 30px; background:#95a5a6; color:#fff;
          border:none; border-radius:6px; font-size:16px; cursor:pointer;
        ">✕ Đóng</button>
      </div>

      <!-- Footer -->
      <div class="footer">
        <p>Cảm ơn quý khách đã mua hàng tại SmartPhone Store!</p>
        <p>Mọi thắc mắc xin liên hệ hotline: 0978632743</p>
      </div>

    </body>
    </html>
  `);
  win.document.close();
}

// ==================== SUB TAB ====================
function moSubTab(idTab, btn) {
  // Ẩn tất cả sub tab
  document.getElementById("subSanPham").style.display = "none";
  document.getElementById("subBaoHanh").style.display = "none";
  document.getElementById("subDoiTra").style.display = "none";
  document.getElementById("subNhaCungCap").style.display = "none";

  // Hiện tab được chọn
  document.getElementById(idTab).style.display = "block";

  // Đổi màu nút
  var btns = document.querySelectorAll(".sub-tab-btn");
  btns.forEach(function (b) {
    b.style.background = "#2e3b52";
  });
  btn.style.background = "#ff9f43";

  // Load dữ liệu tương ứng
  if (idTab === "subBaoHanh") {
    capNhatSelectHangBaoHanh("bh_masp");
    hienThiBaoHanh();
  }
  if (idTab === "subDoiTra") {
    capNhatSelectHangBaoHanh("dt_masp");
    hienThiDoiTra();
  }
  if (idTab === "subNhaCungCap") {
    capNhatSelectHangNcc();
    hienThiNhaCungCap();
  }
}

// Điền danh sách sản phẩm vào select
function capNhatSelectSanPham(idSelect) {
  var sel = document.getElementById(idSelect);
  if (!sel) return;
  var s = `<option value="">-- Chọn sản phẩm --</option>`;
  list_products.forEach(function (p) {
    s += `<option value="${p.masp}">${p.name}</option>`;
  });
  sel.innerHTML = s;
}

function capNhatSelectHangNcc() {
  var sel = document.getElementById("ncc_hang");
  if (!sel) return;

  // Thử lấy từ cả 2 key
  var dsHang =
    JSON.parse(localStorage.getItem("DanhSachHangSpecs")) ||
    JSON.parse(localStorage.getItem("listHangSpecs")) ||
    [];

  // Nếu vẫn rỗng, lấy danh sách hãng từ list_products
  if (dsHang.length === 0) {
    var hangTuSanPham = [
      ...new Set(list_products.map((p) => p.company)),
    ].sort();
    var s = '<option value="">-- Chọn hãng --</option>';
    hangTuSanPham.forEach(function (h) {
      s += '<option value="' + h + '">' + h + "</option>";
    });
    sel.innerHTML = s;
    return;
  }

  var s = '<option value="">-- Chọn hãng --</option>';
  dsHang.forEach(function (h) {
    s += '<option value="' + h.tenHang + '">' + h.tenHang + "</option>";
  });
  sel.innerHTML = s;
}

// ==================== BẢO HÀNH ====================
function getListBaoHanh() {
  return JSON.parse(localStorage.getItem("listBaoHanh")) || [];
}
function setListBaoHanh(l) {
  localStorage.setItem("listBaoHanh", JSON.stringify(l));
}

function luuBaoHanh() {
  var masp = document.getElementById("bh_masp").value;
  var thoigian = document.getElementById("bh_thoigian").value;
  var donvi = document.getElementById("bh_donvi").value;
  var dieukien = document.getElementById("bh_dieukien").value;
  var ghichu = document.getElementById("bh_ghichu").value;
  var editIndex = parseInt(document.getElementById("editBaoHanhIndex").value);

  if (!masp) {
    alert("Vui lòng chọn sản phẩm!");
    return;
  }
  if (!thoigian) {
    alert("Vui lòng nhập thời gian bảo hành!");
    return;
  }

  var sp = timKiemTheoMa(list_products, masp);
  var data = {
    masp: masp, // giờ masp chứa tên hãng
    tensp: masp, // hiển thị tên hãng luôn
    thoigian: thoigian,
    donvi: donvi,
    dieukien: dieukien,
    ghichu: ghichu,
  };

  var list = getListBaoHanh();
  if (editIndex === -1) {
    list.push(data);
    alert("Thêm bảo hành thành công!");
  } else {
    list[editIndex] = data;
    alert("Cập nhật bảo hành thành công!");
  }

  setListBaoHanh(list);
  huyBaoHanh();
  hienThiBaoHanh();
}

function hienThiBaoHanh() {
  var list = getListBaoHanh();
  var tc = document.getElementById("tableBaoHanh");
  if (!tc) return;

  if (list.length === 0) {
    tc.innerHTML = `<p style="color:#64748b; text-align:center; padding:20px;">Chưa có chính sách bảo hành nào.</p>`;
    return;
  }

  var html = `<table style="width:100%; border-collapse:collapse; color:#fff;">
    <thead>
      <tr style="background:#0f172a;">
        <th style="padding:10px;">STT</th>
        <th style="padding:10px;">Sản phẩm</th>
        <th style="padding:10px; text-align:center;">Thời gian</th>
        <th style="padding:10px;">Điều kiện</th>
        <th style="padding:10px; text-align:center;">Hành động</th>
      </tr>
    </thead><tbody>`;

  list.forEach(function (item, index) {
    html += `<tr style="border-bottom:1px solid #334155;">
      <td style="padding:10px; text-align:center;">${index + 1}</td>
      <td style="padding:10px; color:#ff9f43; font-weight:bold;">${item.tensp}</td>
      <td style="padding:10px; text-align:center;">
        <span style="background:#28c76f; color:#fff; padding:4px 10px; border-radius:20px; font-size:13px;">
          ${item.thoigian} ${item.donvi}
        </span>
      </td>
      <td style="padding:10px; font-size:13px; color:#cbd5e1;">${item.dieukien || "Không có"}</td>
      <td style="padding:10px; text-align:center;">
        <i class="fa fa-pencil" onclick="suaBaoHanh(${index})" style="color:#ff9f43; cursor:pointer; margin-right:10px;"></i>
        <i class="fa fa-trash" onclick="xoaBaoHanh(${index})" style="color:#ea5455; cursor:pointer;"></i>
      </td>
    </tr>`;
  });

  html += `</tbody></table>`;
  tc.innerHTML = html;
}

function suaBaoHanh(index) {
  var list = getListBaoHanh();
  var item = list[index];
  document.getElementById("editBaoHanhIndex").value = index;
  document.getElementById("bh_masp").value = item.masp;
  document.getElementById("bh_thoigian").value = item.thoigian;
  document.getElementById("bh_donvi").value = item.donvi;
  document.getElementById("bh_dieukien").value = item.dieukien;
  document.getElementById("bh_ghichu").value = item.ghichu;
  document.getElementById("formBaoHanhTitle").innerText =
    "Sửa Bảo Hành: " + item.tensp;
  document.getElementById("btnHuyBaoHanh").style.display = "inline-block";
}

function xoaBaoHanh(index) {
  if (confirm("Xóa chính sách bảo hành này?")) {
    var list = getListBaoHanh();
    list.splice(index, 1);
    setListBaoHanh(list);
    hienThiBaoHanh();
  }
}

function huyBaoHanh() {
  document.getElementById("editBaoHanhIndex").value = "-1";
  document.getElementById("bh_masp").value = "";
  document.getElementById("bh_thoigian").value = "";
  document.getElementById("bh_dieukien").value = "";
  document.getElementById("bh_ghichu").value = "";
  document.getElementById("formBaoHanhTitle").innerText =
    "Thêm Chính Sách Bảo Hành";
  document.getElementById("btnHuyBaoHanh").style.display = "none";
}

// ==================== 1 ĐỔI 1 ====================
function getListDoiTra() {
  return JSON.parse(localStorage.getItem("listDoiTra")) || [];
}
function setListDoiTra(l) {
  localStorage.setItem("listDoiTra", JSON.stringify(l));
}

function luuDoiTra() {
  var masp = document.getElementById("dt_masp").value;
  var thoihan = document.getElementById("dt_thoihan").value;
  var phamvi = document.getElementById("dt_phamvi").value;
  var dieukien = document.getElementById("dt_dieukien").value;
  var editIndex = parseInt(document.getElementById("editDoiTraIndex").value);

  if (!masp) {
    alert("Vui lòng chọn sản phẩm!");
    return;
  }
  if (!thoihan) {
    alert("Vui lòng nhập thời hạn đổi!");
    return;
  }

  var sp = timKiemTheoMa(list_products, masp);
  var data = {
    masp: masp, // giờ masp chứa tên hãng
    tensp: masp, // hiển thị tên hãng luôn
    thoihan: thoihan,
    phamvi: phamvi,
    dieukien: dieukien,
  };

  var list = getListDoiTra();
  if (editIndex === -1) {
    list.push(data);
    alert("Thêm chính sách 1 đổi 1 thành công!");
  } else {
    list[editIndex] = data;
    alert("Cập nhật thành công!");
  }

  setListDoiTra(list);
  huyDoiTra();
  hienThiDoiTra();
}

function hienThiDoiTra() {
  var list = getListDoiTra();
  var tc = document.getElementById("tableDoiTra");
  if (!tc) return;

  if (list.length === 0) {
    tc.innerHTML = `<p style="color:#64748b; text-align:center; padding:20px;">Chưa có chính sách đổi trả nào.</p>`;
    return;
  }

  var html = `<table style="width:100%; border-collapse:collapse; color:#fff;">
    <thead>
      <tr style="background:#0f172a;">
        <th style="padding:10px;">STT</th>
        <th style="padding:10px;">Sản phẩm</th>
        <th style="padding:10px; text-align:center;">Thời hạn</th>
        <th style="padding:10px;">Phạm vi</th>
        <th style="padding:10px;">Điều kiện</th>
        <th style="padding:10px; text-align:center;">Hành động</th>
      </tr>
    </thead><tbody>`;

  list.forEach(function (item, index) {
    html += `<tr style="border-bottom:1px solid #334155;">
      <td style="padding:10px; text-align:center;">${index + 1}</td>
      <td style="padding:10px; color:#ff9f43; font-weight:bold;">${item.tensp}</td>
      <td style="padding:10px; text-align:center;">
        <span style="background:#74b9ff; color:#fff; padding:4px 10px; border-radius:20px; font-size:13px;">
          ${item.thoihan} ngày
        </span>
      </td>
      <td style="padding:10px; font-size:13px; color:#cbd5e1;">${item.phamvi}</td>
      <td style="padding:10px; font-size:13px; color:#cbd5e1;">${item.dieukien || "Không có"}</td>
      <td style="padding:10px; text-align:center;">
        <i class="fa fa-pencil" onclick="suaDoiTra(${index})" style="color:#ff9f43; cursor:pointer; margin-right:10px;"></i>
        <i class="fa fa-trash" onclick="xoaDoiTra(${index})" style="color:#ea5455; cursor:pointer;"></i>
      </td>
    </tr>`;
  });

  html += `</tbody></table>`;
  tc.innerHTML = html;
}

function suaDoiTra(index) {
  var list = getListDoiTra();
  var item = list[index];
  document.getElementById("editDoiTraIndex").value = index;
  document.getElementById("dt_masp").value = item.masp;
  document.getElementById("dt_thoihan").value = item.thoihan;
  document.getElementById("dt_phamvi").value = item.phamvi;
  document.getElementById("dt_dieukien").value = item.dieukien;
  document.getElementById("btnHuyDoiTra").style.display = "inline-block";
}

function xoaDoiTra(index) {
  if (confirm("Xóa chính sách 1 đổi 1 này?")) {
    var list = getListDoiTra();
    list.splice(index, 1);
    setListDoiTra(list);
    hienThiDoiTra();
  }
}

function huyDoiTra() {
  document.getElementById("editDoiTraIndex").value = "-1";
  document.getElementById("dt_masp").value = "";
  document.getElementById("dt_thoihan").value = "";
  document.getElementById("dt_dieukien").value = "";
  document.getElementById("btnHuyDoiTra").style.display = "none";
}

// ==================== NHÀ CUNG CẤP ====================
function getListNhaCungCap() {
  return JSON.parse(localStorage.getItem("listNhaCungCap")) || [];
}
function setListNhaCungCap(l) {
  localStorage.setItem("listNhaCungCap", JSON.stringify(l));
}

function luuNhaCungCap() {
  var ten = document.getElementById("ncc_ten").value.trim();
  var sdt = document.getElementById("ncc_sdt").value.trim();
  var email = document.getElementById("ncc_email").value.trim();
  var diachi = document.getElementById("ncc_diachi").value.trim();
  var hang = document.getElementById("ncc_hang").value;
  var gioihan = document.getElementById("ncc_gioihan").value;
  var editIndex = parseInt(document.getElementById("editNccIndex").value);

  if (!ten) {
    alert("Vui lòng nhập tên nhà cung cấp!");
    return;
  }
  if (!hang) {
    alert("Vui lòng chọn hãng!");
    return;
  }

  // Kiểm tra giới hạn sản phẩm
  if (gioihan) {
    var soSpHienTai = list_products.filter(function (p) {
      return p.company === hang;
    }).length;

    if (soSpHienTai >= parseInt(gioihan)) {
      alert(
        `⚠️ Hãng ${hang} đã có ${soSpHienTai} sản phẩm, đạt giới hạn ${gioihan}!`,
      );
    }
  }

  var data = {
    ten: ten,
    sdt: sdt,
    email: email,
    diachi: diachi,
    hang: hang,
    gioihan: gioihan,
  };

  var list = getListNhaCungCap();
  if (editIndex === -1) {
    list.push(data);
    alert("Thêm nhà cung cấp thành công!");
  } else {
    list[editIndex] = data;
    alert("Cập nhật thành công!");
  }

  setListNhaCungCap(list);
  huyNcc();
  hienThiNhaCungCap();
}

function hienThiNhaCungCap() {
  var list = getListNhaCungCap();
  var tc = document.getElementById("tableNhaCungCap");
  if (!tc) return;

  if (list.length === 0) {
    tc.innerHTML = `<p style="color:#64748b; text-align:center; padding:20px;">Chưa có nhà cung cấp nào.</p>`;
    return;
  }

  var html = `<table style="width:100%; border-collapse:collapse; color:#fff;">
    <thead>
      <tr style="background:#0f172a;">
        <th style="padding:10px;">STT</th>
        <th style="padding:10px;">Tên NCC</th>
        <th style="padding:10px;">Hãng</th>
        <th style="padding:10px; text-align:center;">SP hiện có</th>
        <th style="padding:10px; text-align:center;">Giới hạn</th>
        <th style="padding:10px; text-align:center;">Hành động</th>
      </tr>
    </thead><tbody>`;

  list.forEach(function (item, index) {
    var soSp = list_products.filter(function (p) {
      return p.company === item.hang;
    }).length;

    var percent = item.gioihan ? Math.round((soSp / item.gioihan) * 100) : 0;
    var mauProgress =
      percent >= 100 ? "#ea5455" : percent >= 70 ? "#ff9f43" : "#28c76f";

    html += `<tr style="border-bottom:1px solid #334155;">
      <td style="padding:10px; text-align:center;">${index + 1}</td>
      <td style="padding:10px;">
        <strong style="color:#fff;">${item.ten}</strong><br>
        <small style="color:#64748b;">📞 ${item.sdt || "N/A"} | ✉️ ${item.email || "N/A"}</small>
      </td>
      <td style="padding:10px; color:#ff9f43; font-weight:bold;">${item.hang}</td>
      <td style="padding:10px; text-align:center;">
        <strong style="color:#74b9ff;">${soSp}</strong>
      </td>
      <td style="padding:10px; text-align:center;">
        ${
          item.gioihan
            ? `
          <div style="background:#0f172a; border-radius:10px; height:8px; margin-bottom:4px;">
            <div style="background:${mauProgress}; width:${Math.min(percent, 100)}%; height:8px; border-radius:10px;"></div>
          </div>
          <small style="color:${mauProgress};">${soSp}/${item.gioihan}</small>
        `
            : '<span style="color:#64748b;">Không giới hạn</span>'
        }
      </td>
      <td style="padding:10px; text-align:center;">
        <i class="fa fa-pencil" onclick="suaNhaCungCap(${index})" style="color:#ff9f43; cursor:pointer; margin-right:10px;"></i>
        <i class="fa fa-trash" onclick="xoaNhaCungCap(${index})" style="color:#ea5455; cursor:pointer;"></i>
      </td>
    </tr>`;
  });

  html += `</tbody></table>`;
  tc.innerHTML = html;
}

function suaNhaCungCap(index) {
  var list = getListNhaCungCap();
  var item = list[index];
  document.getElementById("editNccIndex").value = index;
  document.getElementById("ncc_ten").value = item.ten;
  document.getElementById("ncc_sdt").value = item.sdt;
  document.getElementById("ncc_email").value = item.email;
  document.getElementById("ncc_diachi").value = item.diachi;
  document.getElementById("ncc_hang").value = item.hang;
  document.getElementById("ncc_gioihan").value = item.gioihan;
  document.getElementById("btnHuyNcc").style.display = "inline-block";
}

function xoaNhaCungCap(index) {
  if (confirm("Xóa nhà cung cấp này?")) {
    var list = getListNhaCungCap();
    list.splice(index, 1);
    setListNhaCungCap(list);
    hienThiNhaCungCap();
  }
}

function huyNcc() {
  document.getElementById("editNccIndex").value = "-1";
  document.getElementById("ncc_ten").value = "";
  document.getElementById("ncc_sdt").value = "";
  document.getElementById("ncc_email").value = "";
  document.getElementById("ncc_diachi").value = "";
  document.getElementById("ncc_hang").value = "";
  document.getElementById("ncc_gioihan").value = "";
  document.getElementById("btnHuyNcc").style.display = "none";
}

// Điền danh sách hãng vào filter
function capNhatFilterHang() {
  var sel = document.getElementById("filterHang");
  if (!sel) return;
  var danhSachHang = [...new Set(list_products.map((p) => p.company))].sort();
  var s = '<option value="">-- Tất cả hãng --</option>';
  danhSachHang.forEach(function (h) {
    s += '<option value="' + h + '">' + h + "</option>";
  });
  sel.innerHTML = s;
}

// Tìm kiếm nâng cao
function timKiemSanPham_Advanced() {
  var kieuTim = document.querySelector('select[name="kieuTimSanPham"]').value;
  var text = document
    .getElementById("inputTimSanPham")
    .value.toLowerCase()
    .trim();
  var hang = document.getElementById("filterHang").value;

  // Hiện/ẩn nút xóa
  document.getElementById("btnXoaTimKiem").style.display = text
    ? "block"
    : "none";

  var listTr = document
    .querySelector(".sanpham .table-content")
    .querySelectorAll("tr");
  var vitri = { ma: 1, ten: 2 };

  var demKetQua = 0;
  listTr.forEach(function (tr) {
    var tds = tr.getElementsByTagName("td");
    if (!tds.length) return;

    var tdTimKiem = tds[vitri[kieuTim]].innerText.toLowerCase();
    var tenHang = tds[2].innerText.toLowerCase(); // cột tên chứa tên sp

    // Lấy hãng từ list_products theo mã
    var ma = tds[1].innerText.trim();
    var sp = timKiemTheoMa(list_products, ma);
    var hangSp = sp ? sp.company : "";

    var khopText = text === "" || tdTimKiem.indexOf(text) >= 0;
    var khopHang = hang === "" || hangSp === hang;

    if (khopText && khopHang) {
      tr.style.display = "";
      demKetQua++;
    } else {
      tr.style.display = "none";
    }
  });

  // Hiển thị số kết quả
  capNhatSoKetQua(demKetQua);
}

function capNhatSoKetQua(so) {
  var el = document.getElementById("soKetQuaTimKiem");
  if (!el) return;
  el.innerHTML =
    so > 0
      ? '<span style="color:#28c76f;">Tìm thấy ' + so + " sản phẩm</span>"
      : '<span style="color:#ea5455;">Không tìm thấy sản phẩm nào</span>';
}

function xoaTimKiem() {
  document.getElementById("inputTimSanPham").value = "";
  document.getElementById("btnXoaTimKiem").style.display = "none";
  timKiemSanPham_Advanced();
}

function resetTimKiem() {
  document.getElementById("inputTimSanPham").value = "";
  document.getElementById("filterHang").value = "";
  document.querySelector('select[name="kieuTimSanPham"]').value = "ten";
  document.getElementById("btnXoaTimKiem").style.display = "none";
  var listTr = document
    .querySelector(".sanpham .table-content")
    .querySelectorAll("tr");
  listTr.forEach(function (tr) {
    tr.style.display = "";
  });
  capNhatSoKetQua(listTr.length);
}

function nhapKho(masp) {
  var sp = timKiemTheoMa(list_products, masp);
  if (!sp) return;
  var soLuongNhap = parseInt(
    window.prompt(
      'Nhập thêm bao nhiêu?\nSản phẩm: "' +
        sp.name +
        '"\nTồn hiện tại: ' +
        (sp.soLuongTon || 0),
    ),
  );
  if (isNaN(soLuongNhap) || soLuongNhap <= 0) return;
  sp.soLuongTon = (sp.soLuongTon || 0) + soLuongNhap;
  setListProducts(list_products);
  addTableProducts();
  alert(
    '✅ Nhập kho thành công!\n"' +
      sp.name +
      '": tồn kho mới = ' +
      sp.soLuongTon,
  );
}

function datLaiTonKho(masp) {
  var sp = timKiemTheoMa(list_products, masp);
  if (!sp) return;
  var soMoi = parseInt(
    window.prompt(
      'Đặt lại tồn kho?\nSản phẩm: "' +
        sp.name +
        '"\nTồn hiện tại: ' +
        (sp.soLuongTon || 0),
    ),
  );
  if (isNaN(soMoi) || soMoi < 0) return;
  sp.soLuongTon = soMoi;
  setListProducts(list_products);
  addTableProducts();
  alert(
    '✅ Cập nhật thành công!\n"' + sp.name + '": tồn kho = ' + sp.soLuongTon,
  );
}

// ==================== QUẢN LÝ HÃNG ====================

async function taiDanhSachHang() {
  try {
    const res = await fetch("/api/hang");
    const data = await res.json();
    hienThiTableHang(data);
  } catch (e) {
    console.error("Lỗi tải hãng:", e);
  }
}

function hienThiTableHang(list) {
  var tc = document.getElementById("tableHang");
  if (!tc) return;

  if (list.length === 0) {
    tc.innerHTML = `<p style="color:#64748b; text-align:center; padding:20px;">Chưa có hãng nào.</p>`;
    return;
  }

  var html = `<table style="width:100%; border-collapse:collapse; color:#fff;">
    <thead>
      <tr style="background:#0f172a;">
        <th style="padding:10px;">STT</th>
        <th style="padding:10px;">Tên Hãng</th>
        <th style="padding:10px;">Nước</th>
        <th style="padding:10px;">Năm TL</th>
        <th style="padding:10px; text-align:center;">Trạng thái</th>
        <th style="padding:10px; text-align:center;">Hành động</th>
      </tr>
    </thead><tbody>`;

  list.forEach(function (h, i) {
    var badge =
      h.trang_thai == 1
        ? `<span style="background:#28c76f; color:#fff; padding:3px 10px; border-radius:20px; font-size:12px;">Đang KD</span>`
        : `<span style="background:#ea5455; color:#fff; padding:3px 10px; border-radius:20px; font-size:12px;">Ngừng KD</span>`;

    html += `<tr style="border-bottom:1px solid #334155;">
      <td style="padding:10px; text-align:center;">${i + 1}</td>
      <td style="padding:10px; font-weight:bold; color:#ff9f43;">${h.ten_hang}</td>
      <td style="padding:10px;">${h.nuoc_xuat_xu || "--"}</td>
      <td style="padding:10px; text-align:center;">${h.nam_thanh_lap || "--"}</td>
      <td style="padding:10px; text-align:center;">${badge}</td>
      <td style="padding:10px; text-align:center;">
        <i class="fa fa-pencil" onclick="suaHang(${h.id_hang})"
          style="color:#ff9f43; cursor:pointer; margin-right:10px; font-size:16px;"></i>
        <i class="fa fa-trash" onclick="xoaHang(${h.id_hang}, '${h.ten_hang}')"
          style="color:#ea5455; cursor:pointer; font-size:16px;"></i>
      </td>
    </tr>`;
  });

  html += `</tbody></table>`;
  tc.innerHTML = html;
}

async function luuHang() {
  var id = document.getElementById("editHangId").value;
  var data = {
    ten_hang: document.getElementById("hang_ten").value.trim(),
    nuoc_xuat_xu: document.getElementById("hang_nuoc").value.trim(),
    nam_thanh_lap: document.getElementById("hang_nam").value || null,
    website: document.getElementById("hang_website").value.trim(),
    mo_ta: document.getElementById("hang_mota").value.trim(),
    trang_thai: document.getElementById("hang_trangthai").value,
  };

  if (!data.ten_hang) {
    alert("Vui lòng nhập tên hãng!");
    return;
  }

  try {
    var url = id == -1 ? "/api/hang" : "/api/hang/" + id;
    var method = id == -1 ? "POST" : "PUT";
    var res = await fetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    var result = await res.json();
    if (!res.ok) {
      alert(result.message);
      return;
    }
    alert(result.message);
    huyHang();
    taiDanhSachHang();
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

async function suaHang(id) {
  try {
    var res = await fetch("/api/hang");
    var list = await res.json();
    var h = list.find(function (x) {
      return x.id_hang == id;
    });
    if (!h) return;

    document.getElementById("editHangId").value = h.id_hang;
    document.getElementById("hang_ten").value = h.ten_hang;
    document.getElementById("hang_nuoc").value = h.nuoc_xuat_xu || "";
    document.getElementById("hang_nam").value = h.nam_thanh_lap || "";
    document.getElementById("hang_website").value = h.website || "";
    document.getElementById("hang_mota").value = h.mo_ta || "";
    document.getElementById("hang_trangthai").value = h.trang_thai;
    document.getElementById("formHangTitle").innerHTML =
      '<i class="fa fa-pencil"></i> Sửa Hãng: ' + h.ten_hang;
    document.getElementById("btnHuyHang").style.display = "inline-block";
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

async function xoaHang(id, ten) {
  if (!confirm("Xác nhận xóa hãng: " + ten + "?")) return;
  try {
    var res = await fetch("/api/hang/" + id, { method: "DELETE" });
    var result = await res.json();
    alert(result.message);
    taiDanhSachHang();
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

function huyHang() {
  document.getElementById("editHangId").value = "-1";
  document.getElementById("hang_ten").value = "";
  document.getElementById("hang_nuoc").value = "";
  document.getElementById("hang_nam").value = "";
  document.getElementById("hang_website").value = "";
  document.getElementById("hang_mota").value = "";
  document.getElementById("hang_trangthai").value = "1";
  document.getElementById("formHangTitle").innerHTML =
    '<i class="fa fa-plus"></i> Thêm Hãng Mới';
  document.getElementById("btnHuyHang").style.display = "none";
}

// ==================== MODEL ĐIỆN THOẠI ====================

async function taiDanhSachModel() {
  try {
    const res = await fetch("/api/model");
    const data = await res.json();
    hienThiTableModel(data);
  } catch (e) {
    console.error("Lỗi tải model:", e);
  }
}

function hienThiTableModel(list) {
  var tc = document.getElementById("tableModel");
  if (!tc) return;

  if (list.length === 0) {
    tc.innerHTML = `<p style="color:#64748b; text-align:center; padding:20px;">Chưa có model nào.</p>`;
    return;
  }

  var html = `<table style="width:100%; border-collapse:collapse; color:#fff; font-size:13px;">
    <thead>
      <tr style="background:#0f172a;">
        <th style="padding:10px;">STT</th>
        <th style="padding:10px;">Hãng</th>
        <th style="padding:10px;">Tên Model</th>
        <th style="padding:10px; text-align:center;">Tồn kho</th>
        <th style="padding:10px; text-align:right;">Giá nhập</th>
        <th style="padding:10px; text-align:right;">Giá bán</th>
        <th style="padding:10px; text-align:center;">Ngày nhập</th>
        <th style="padding:10px; text-align:center;">Trạng thái</th>
        <th style="padding:10px; text-align:center;">Hành động</th>
      </tr>
    </thead><tbody>`;

  list.forEach(function (m, i) {
    var loiNhuan =
      m.gia_ban && m.gia_nhap
        ? '<span style="color:#28c76f;">+' +
          numToString(m.gia_ban - m.gia_nhap) +
          "</span>"
        : "--";
    var badge =
      m.trang_thai == 1
        ? `<span style="background:#28c76f; color:#fff; padding:3px 8px; border-radius:20px; font-size:11px;">Đang KD</span>`
        : `<span style="background:#ea5455; color:#fff; padding:3px 8px; border-radius:20px; font-size:11px;">Ngừng KD</span>`;
    var ngayNhap = m.ngay_nhap
      ? new Date(m.ngay_nhap).toLocaleString("vi-VN")
      : "--";

    html += `<tr style="border-bottom:1px solid #334155;">
      <td style="padding:10px; text-align:center;">${i + 1}</td>
      <td style="padding:10px; color:#ff9f43; font-weight:bold;">${m.ten_hang}</td>
      <td style="padding:10px;">${m.ten_model}</td>
      <td style="padding:10px; text-align:center;">
        <span style="background:${m.so_luong_nhap > 10 ? "#28c76f" : m.so_luong_nhap > 0 ? "#ff9f43" : "#ea5455"};
          color:#fff; padding:3px 8px; border-radius:20px; font-size:11px;">
          ${m.so_luong_nhap || 0}
        </span>
      </td>
      <td style="padding:10px; text-align:right;">${m.gia_nhap ? numToString(m.gia_nhap) : "--"}</td>
      <td style="padding:10px; text-align:right;">${m.gia_ban ? numToString(m.gia_ban) : "--"}</td>
      <td style="padding:10px; text-align:center; font-size:12px;">${ngayNhap}</td>
      <td style="padding:10px; text-align:center;">${badge}</td>
      <td style="padding:10px; text-align:center;">
        <i class="fa fa-history" onclick="xemLichSuNhapKho(${m.id_model}, '${m.ten_model}')"
          style="color:#a29bfe; cursor:pointer; margin-right:8px; font-size:15px;" title="Lịch sử nhập kho"></i>
        <i class="fa fa-plus-circle" onclick="nhapThemKho(${m.id_model}, '${m.ten_model}')"
          style="color:#74b9ff; cursor:pointer; margin-right:8px; font-size:15px;" title="Nhập thêm kho"></i>
        <i class="fa fa-pencil" onclick="suaModel(${m.id_model})"
          style="color:#ff9f43; cursor:pointer; margin-right:8px; font-size:15px;" title="Sửa"></i>
        <i class="fa fa-trash" onclick="xoaModel(${m.id_model}, '${m.ten_model}')"
          style="color:#ea5455; cursor:pointer; font-size:15px;" title="Xóa"></i>
      </td>
    </tr>`;
  });

  html += `</tbody></table>`;
  tc.innerHTML = html;
}

async function taiBoSelectModel() {
  // Load danh sách hãng vào select
  try {
    const res = await fetch("/api/hang");
    const list = await res.json();
    var sel = document.getElementById("model_id_hang");
    if (!sel) return;
    var s = '<option value="">-- Chọn hãng --</option>';
    list.forEach(function (h) {
      s += `<option value="${h.id_hang}" data-ten="${h.ten_hang}">${h.ten_hang}</option>`;
    });
    sel.innerHTML = s;
  } catch (e) {}

  // Load danh sách NCC vào select
  try {
    const res2 = await fetch("/api/nhacungcap");
    const list2 = await res2.json();
    var sel2 = document.getElementById("model_ncc");
    if (!sel2) return;
    var s2 = '<option value="">-- Chọn NCC --</option>';
    list2.forEach(function (n) {
      s2 += `<option value="${n.id_ncc}">${n.ten}</option>`;
    });
    sel2.innerHTML = s2;
  } catch (e) {}
}

function chonHangModel(sel) {
  var opt = sel.options[sel.selectedIndex];
  // Lưu tên hãng vào hidden input để dùng khi lưu
  document.getElementById("editModelId").dataset.tenHang =
    opt.dataset.ten || "";
}

async function luuModel() {
  var id = document.getElementById("editModelId").value;
  var selHang = document.getElementById("model_id_hang");
  var tenHang =
    selHang.options[selHang.selectedIndex]?.dataset?.ten ||
    selHang.options[selHang.selectedIndex]?.text ||
    "";

  var data = {
    id_hang: selHang.value,
    ten_hang: tenHang,
    ten_model: document.getElementById("model_ten").value.trim(),
    kich_thuoc: document.getElementById("model_kichthuoc").value.trim(),
    cong_nghe_mh: document.getElementById("model_congnghe").value.trim(),
    cam_sau: document.getElementById("model_camsau").value.trim(),
    cam_truoc: document.getElementById("model_camtruoc").value.trim(),
    chipset: document.getElementById("model_chipset").value.trim(),
    bo_nho: document.getElementById("model_bonho").value.trim(),
    pin: document.getElementById("model_pin").value.trim(),
    he_dieu_hanh: document.getElementById("model_hdh").value.trim(),
    do_phan_giai: document.getElementById("model_dophangia").value.trim(),
    tinh_nang_mh: document.getElementById("model_tinhnang").value.trim(),
    gia_nhap: document.getElementById("model_gianhap").value || null,
    gia_ban: document.getElementById("model_giaban").value || null,
    so_luong_nhap: document.getElementById("model_soluong").value || 0,
    nguoi_nhap: document.getElementById("model_nguoinhap").value.trim(),
    id_ncc: document.getElementById("model_ncc").value || null,
    ngay_nhap: document.getElementById("model_ngaynhap").value || null,
    ghi_chu: document.getElementById("model_ghichu").value.trim(),
    trang_thai: document.getElementById("model_trangthai").value,
  };

  if (!data.id_hang || !data.ten_model) {
    alert("Vui lòng chọn hãng và nhập tên model!");
    return;
  }

  try {
    var url = id == -1 ? "/api/model" : "/api/model/" + id;
    var method = id == -1 ? "POST" : "PUT";
    var res = await fetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    var result = await res.json();
    if (!res.ok) {
      alert(result.message);
      return;
    }
    alert(result.message);
    huyModel();
    taiDanhSachModel();
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

async function suaModel(id) {
  try {
    const res = await fetch("/api/model/" + id);
    const m = await res.json();

    document.getElementById("editModelId").value = m.id_model;
    document.getElementById("model_id_hang").value = m.id_hang;
    document.getElementById("model_ten").value = m.ten_model;
    document.getElementById("model_kichthuoc").value = m.kich_thuoc || "";
    document.getElementById("model_congnghe").value = m.cong_nghe_mh || "";
    document.getElementById("model_camsau").value = m.cam_sau || "";
    document.getElementById("model_camtruoc").value = m.cam_truoc || "";
    document.getElementById("model_chipset").value = m.chipset || "";
    document.getElementById("model_bonho").value = m.bo_nho || "";
    document.getElementById("model_pin").value = m.pin || "";
    document.getElementById("model_hdh").value = m.he_dieu_hanh || "";
    document.getElementById("model_dophangia").value = m.do_phan_giai || "";
    document.getElementById("model_tinhnang").value = m.tinh_nang_mh || "";
    document.getElementById("model_gianhap").value = m.gia_nhap || "";
    document.getElementById("model_giaban").value = m.gia_ban || "";
    document.getElementById("model_trangthai").value = m.trang_thai;

    document.getElementById("formModelTitle").innerHTML =
      '<i class="fa fa-pencil"></i> Sửa Model: ' + m.ten_model;
    document.getElementById("btnHuyModel").style.display = "inline-block";
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

async function xoaModel(id, ten) {
  if (!confirm("Xác nhận xóa model: " + ten + "?")) return;
  try {
    var res = await fetch("/api/model/" + id, { method: "DELETE" });
    var result = await res.json();
    alert(result.message);
    taiDanhSachModel();
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

function huyModel() {
  document.getElementById("editModelId").value = "-1";
  document.getElementById("model_id_hang").value = "";
  document.getElementById("model_ten").value = "";
  document.getElementById("model_kichthuoc").value = "";
  document.getElementById("model_congnghe").value = "";
  document.getElementById("model_camsau").value = "";
  document.getElementById("model_camtruoc").value = "";
  document.getElementById("model_chipset").value = "";
  document.getElementById("model_bonho").value = "";
  document.getElementById("model_pin").value = "";
  document.getElementById("model_hdh").value = "";
  document.getElementById("model_dophangia").value = "";
  document.getElementById("model_tinhnang").value = "";
  document.getElementById("model_gianhap").value = "";
  document.getElementById("model_giaban").value = "";
  document.getElementById("model_soluong").value = "";
  document.getElementById("model_nguoinhap").value = "";
  document.getElementById("model_ncc").value = "";
  document.getElementById("model_ngaynhap").value = "";
  document.getElementById("model_ghichu").value = "";
  document.getElementById("model_trangthai").value = "1";
  document.getElementById("formModelTitle").innerHTML =
    '<i class="fa fa-plus"></i> Thêm Model Mới';
  document.getElementById("btnHuyModel").style.display = "none";
}

async function xemLichSuNhapKho(id, ten) {
  try {
    const res = await fetch("/api/model/" + id + "/lichsu");
    const list = await res.json();

    var html = `<h4 style="color:#a29bfe; margin-bottom:15px;">
      <i class="fa fa-history"></i> Lịch sử nhập kho: ${ten}
    </h4>`;

    if (list.length === 0) {
      html += `<p style="color:#64748b; text-align:center;">Chưa có lịch sử nhập kho.</p>`;
    } else {
      html += `<table style="width:100%; border-collapse:collapse; color:#fff; font-size:13px;">
        <thead>
          <tr style="background:#0f172a;">
            <th style="padding:8px;">Ngày nhập</th>
            <th style="padding:8px; text-align:center;">Số lượng</th>
            <th style="padding:8px; text-align:right;">Giá nhập</th>
            <th style="padding:8px;">Người nhập</th>
            <th style="padding:8px;">NCC</th>
          </tr>
        </thead><tbody>`;

      list.forEach(function (ls) {
        html += `<tr style="border-bottom:1px solid #334155;">
          <td style="padding:8px;">${new Date(ls.ngay_nhap).toLocaleString("vi-VN")}</td>
          <td style="padding:8px; text-align:center; color:#74b9ff; font-weight:bold;">${ls.so_luong}</td>
          <td style="padding:8px; text-align:right; color:#ff9f43;">${ls.gia_nhap ? numToString(ls.gia_nhap) : "--"}</td>
          <td style="padding:8px;">${ls.nguoi_nhap || "--"}</td>
          <td style="padding:8px;">${ls.ten_ncc || "--"}</td>
        </tr>`;
      });

      html += `</tbody></table>`;
    }

    // Hiển thị popup
    var popup = document.getElementById("popupLichSuNhap");
    if (!popup) {
      popup = document.createElement("div");
      popup.id = "popupLichSuNhap";
      popup.style.cssText = `position:fixed; top:0; left:0; width:100%; height:100%;
        background:rgba(0,0,0,0.7); z-index:99999; display:flex;
        align-items:center; justify-content:center;`;
      document.body.appendChild(popup);
    }

    popup.innerHTML = `<div style="background:#1e293b; border-radius:12px; padding:30px;
      width:700px; max-width:95%; max-height:80vh; overflow-y:auto; position:relative; color:#fff;">
      <span onclick="document.getElementById('popupLichSuNhap').style.display='none'"
        style="position:absolute; top:15px; right:20px; font-size:24px; cursor:pointer; color:#64748b;">&times;</span>
      ${html}
    </div>`;
    popup.style.display = "flex";
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

async function nhapThemKho(id, ten) {
  var soLuong = parseInt(prompt(`Nhập thêm số lượng cho "${ten}":`));
  if (!soLuong || soLuong <= 0) return;
  var giaNhap = prompt("Giá nhập (để trống nếu giữ nguyên):");
  var nguoiNhap = prompt("Người nhập:");

  try {
    var res = await fetch("/api/model/" + id + "/nhapkho", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        so_luong: soLuong,
        gia_nhap: giaNhap || null,
        nguoi_nhap: nguoiNhap || null,
        ngay_nhap: new Date().toISOString(),
      }),
    });
    var result = await res.json();
    alert(result.message);
    taiDanhSachModel();
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

// ========== SANPHAM - KẾT NỐI DATABASE ==========

var db_products = []; // Thay thế list_products cho tab sản phẩm

async function addTableProducts() {
  try {
    const res = await fetch("/api/sanpham");
    db_products = await res.json();

    var tc = document
      .getElementsByClassName("sanpham")[0]
      .getElementsByClassName("table-content")[0];
    var s = `<table class="table-outline hideImg">`;

    for (var i = 0; i < db_products.length; i++) {
      var p = db_products[i];

      var tonKhoBadge =
        p.so_luong_ton == 0
          ? '<span style="background:#ea5455;color:#fff;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:600;">Hết hàng</span>'
          : p.so_luong_ton <= 10
            ? '<span style="background:#ff9f43;color:#fff;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:600;">' +
              p.so_luong_ton +
              "</span>"
            : '<span style="background:#28c76f;color:#fff;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:600;">' +
              p.so_luong_ton +
              "</span>";

      s += `<tr>
        <td style="width:5%">${i + 1}</td>
        <td style="width:10%">${p.masp}</td>
        <td style="width:35%">
          <a title="Xem chi tiết" target="_blank">${p.tensp}</a>
          <img src="${p.hinhanh || ""}">
        </td>
        <td style="width:15%">${numToString(p.gia)}</td>
        <td style="width:10%">${p.khuyen_mai_ten || ""}</td>
        <td style="width:10%; text-align:center;">${tonKhoBadge}</td>
        <td style="width:15%">
          <i class="fa fa-archive" onclick="nhapKho('${p.idsp}')" 
            title="Nhập kho" style="color:#ff9f43;cursor:pointer;font-size:16px;margin-right:6px;"></i>
          <div class="tooltip">
            <i class="fa fa-wrench" onclick="addKhungSuaSanPham('${p.idsp}')"></i>
            <span class="tooltiptext">Sửa</span>
          </div>
          <div class="tooltip">
            <i class="fa fa-trash" onclick="xoaSanPham('${p.idsp}', '${p.tensp}')"></i>
            <span class="tooltiptext">Xóa</span>
          </div>
        </td>
      </tr>`;
    }

    s += `</table>`;
    tc.innerHTML = s;

    // Cập nhật filter hãng
    capNhatFilterHang_DB();
  } catch (e) {
    console.error("Lỗi tải sản phẩm:", e);
  }
}

// Cập nhật dropdown lọc hãng từ db_products
function capNhatFilterHang_DB() {
  var sel = document.getElementById("filterHang");
  if (!sel) return;
  var dsHang = [...new Set(db_products.map((p) => p.ten_hang))].sort();
  var s = '<option value="">-- Tất cả hãng --</option>';
  dsHang.forEach((h) => {
    s += `<option value="${h}">${h}</option>`;
  });
  sel.innerHTML = s;
}

// Xóa sản phẩm - kết nối DB
xoaSanPham = async function (idsp, tensp) {
  if (!window.confirm("Bạn có chắc muốn xóa " + tensp + "?")) return;
  try {
    const res = await fetch("/api/sanpham/" + idsp, { method: "DELETE" });
    const result = await res.json();
    if (!res.ok) {
      alert(result.message);
      return;
    }
    alert(result.message);
    addTableProducts();
    renderAdminStats();
  } catch (e) {
    alert("Lỗi xóa sản phẩm: " + e.message);
  }
};

// Nhập kho - kết nối DB
nhapKho = async function (idsp) {
  var sp = db_products.find((p) => p.idsp == idsp);
  if (!sp) return;

  var soLuongNhap = parseInt(
    window.prompt(
      'Nhập thêm bao nhiêu?\nSản phẩm: "' +
        sp.tensp +
        '"\nTồn hiện tại: ' +
        (sp.so_luong_ton || 0),
    ),
  );

  if (isNaN(soLuongNhap) || soLuongNhap <= 0) return;

  try {
    const res = await fetch("/api/sanpham/" + idsp + "/nhapkho", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ so_luong: soLuongNhap }),
    });
    const result = await res.json();
    if (!res.ok) {
      alert(result.message);
      return;
    }
    alert(
      '✅ Nhập kho thành công!\n"' +
        sp.tensp +
        '": tồn kho mới = ' +
        (sp.so_luong_ton + soLuongNhap),
    );
    addTableProducts();
  } catch (e) {
    alert("Lỗi nhập kho: " + e.message);
  }
};

// Tự động tạo mã sản phẩm - kết nối DB
autoMaSanPham = async function (company) {
  if (!company)
    company = document.querySelector(
      "#khungThemSanPham select[name='chonCompany']",
    ).value;
  if (!company) return;

  try {
    const res = await fetch(
      "/api/sanpham/mauto/" + encodeURIComponent(company),
    );
    const result = await res.json();
    document.getElementById("maspThem").value = result.masp;
  } catch (e) {
    // Fallback: tạo mã từ db_products local nếu API lỗi
    var index = db_products.filter((p) => p.ten_hang === company).length;
    document.getElementById("maspThem").value =
      company.substring(0, 3).toUpperCase() + index;
  }
};

// Thêm sản phẩm - kết nối DB
themSanPham = async function () {
  // Lấy dữ liệu từ form
  var masp = document.getElementById("maspThem").value.trim();
  var tensp = document.getElementById("them_tensp").value.trim();
  var company = document.querySelector(
    "#khungThemSanPham select[name='chonCompany']",
  ).value;
  var gia = document.querySelector(
    "#khungThemSanPham tr:nth-child(6) input",
  ).value;
  var soLuongTon = document.getElementById("them_soluongton").value;
  var soSao = document.querySelector(
    "#khungThemSanPham tr:nth-child(8) input",
  ).value;
  var soDanhGia = document.querySelector(
    "#khungThemSanPham tr:nth-child(9) input",
  ).value;
  var khuyenMaiTen =
    document.querySelector("#khungThemSanPham select[name='']") ||
    document.querySelectorAll("#khungThemSanPham select")[1];
  var khuyenMaiGiaTri = document.querySelector(
    "#khungThemSanPham tr:nth-child(11) input",
  ).value;

  // Lấy tên khuyến mãi
  var selKM = document.querySelectorAll("#khungThemSanPham select")[1];
  var kmTen = selKM ? selKM.value : "";

  // Thông số kỹ thuật
  var kich_thuoc = document.getElementById("them_kichthuoc").value.trim();
  var cong_nghe = document.getElementById("them_congnghe").value.trim();
  var cam_sau = document.getElementById("them_camsau").value.trim();
  var cam_truoc = document.getElementById("them_camtruoc").value.trim();
  var chipset = document.getElementById("them_chipset").value.trim();
  var bo_nho = document.getElementById("them_bonho").value.trim();
  var pin = document.getElementById("them_pin").value.trim();
  var hdh = document.getElementById("them_hdh").value.trim();
  var dpg = document.getElementById("them_dpg").value.trim();
  var tinh_nang = document.getElementById("them_tinhnang").value.trim();

  var fileInput = document.querySelector(
    "#khungThemSanPham input[type='file']",
  );
  var hinhanh = await uploadAnh(fileInput);

  // Validate
  if (!masp) {
    alert("Vui lòng nhập mã sản phẩm!");
    return;
  }
  if (!tensp) {
    alert("Vui lòng nhập tên sản phẩm!");
    return;
  }
  if (!company) {
    alert("Vui lòng chọn hãng!");
    return;
  }
  if (!gia || isNaN(gia)) {
    alert("Giá phải là số!");
    return;
  }

  // Lấy id_hang từ danh sách hãng
  var hang = null;
  try {
    const resHang = await fetch("/api/hang");
    const dsHang = await resHang.json();
    hang = dsHang.find((h) => h.ten_hang === company);
  } catch (e) {}

  if (!hang) {
    alert(
      "Không tìm thấy hãng trong database!\nVui lòng kiểm tra tab Quản Lý Hãng.",
    );
    return;
  }

  var data = {
    masp: masp,
    tensp: tensp,
    id_hang: hang.id_hang,
    ten_hang: company,
    hinhanh: hinhanh,
    gia: parseInt(gia),
    khuyen_mai_ten: kmTen || null,
    khuyen_mai_giatri: khuyenMaiGiaTri || null,
    so_sao: parseInt(soSao) || 0,
    so_danh_gia: parseInt(soDanhGia) || 0,
    so_luong_ton: parseInt(soLuongTon) || 0,
    kich_thuoc: kich_thuoc || null,
    cong_nghe_mh: cong_nghe || null,
    cam_sau: cam_sau || null,
    cam_truoc: cam_truoc || null,
    chipset: chipset || null,
    bo_nho: bo_nho || null,
    pin: pin || null,
    he_dieu_hanh: hdh || null,
    do_phan_giai: dpg || null,
    tinh_nang_mh: tinh_nang || null,
  };

  try {
    const res = await fetch("/api/sanpham", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    if (!res.ok) {
      alert(result.message);
      return;
    }
    alert('✅ Thêm sản phẩm "' + tensp + '" thành công!');
    document.getElementById("khungThemSanPham").style.transform = "scale(0)";
    addTableProducts();
    renderAdminStats();
  } catch (e) {
    alert("Lỗi thêm sản phẩm: " + e.message);
  }
};

// Mở form sửa sản phẩm - lấy dữ liệu từ db_products
addKhungSuaSanPham = async function (idsp) {
  var sp = db_products.find((p) => p.idsp == idsp);
  if (!sp) return;

  // Lấy danh sách hãng để điền vào select
  var dsHang = [];
  try {
    const res = await fetch("/api/hang");
    dsHang = await res.json();
  } catch (e) {}

  var optionsHang = dsHang
    .map(
      (h) =>
        `<option value="${h.ten_hang}" ${h.ten_hang === sp.ten_hang ? "selected" : ""}>${h.ten_hang}</option>`,
    )
    .join("");

  var s = `
    <span class="close" onclick="this.parentElement.style.transform='scale(0)'">&times;</span>
    <table class="overlayTable table-outline table-content table-header">
      <tr><th colspan="2">${sp.tensp}</th></tr>
      <tr>
        <td>Mã sản phẩm:</td>
        <td><input type="text" id="sua_masp" value="${sp.masp}"></td>
      </tr>
      <tr>
        <td>Tên sản phẩm:</td>
        <td><input type="text" id="sua_tensp" value="${sp.tensp}"></td>
      </tr>
      <tr>
        <td>Hãng:</td>
        <td>
          <select id="sua_hang">${optionsHang}</select>
        </td>
      </tr>
      <tr>
        <td>Hình:</td>
        <td>
          <img class="hinhDaiDien" id="anhDaiDienSanPhamSua" src="${sp.hinhanh || ""}">
          <input type="file" accept="image/*" 
            onchange="capNhatAnhSanPham(this.files, 'anhDaiDienSanPhamSua')">
        </td>
      </tr>
      <tr>
        <td>Giá tiền:</td>
        <td><input type="text" id="sua_gia" value="${sp.gia}"></td>
      </tr>
      <tr>
        <td>Số lượng tồn kho:</td>
        <td><input type="number" id="sua_soluongton" value="${sp.so_luong_ton || 0}" min="0"></td>
      </tr>
      <tr>
        <td>Số sao (0→5):</td>
        <td><input type="text" id="sua_sosao" value="${sp.so_sao || 0}"></td>
      </tr>
      <tr>
        <td>Đánh giá:</td>
        <td><input type="text" id="sua_sodanhgia" value="${sp.so_danh_gia || 0}"></td>
      </tr>
      <tr>
        <td>Khuyến mãi:</td>
        <td>
          <select id="sua_kmten">
            <option value="">Không</option>
            <option value="tragop" ${sp.khuyen_mai_ten === "tragop" ? "selected" : ""}>Trả góp</option>
            <option value="giamgia" ${sp.khuyen_mai_ten === "giamgia" ? "selected" : ""}>Giảm giá</option>
            <option value="giareonline" ${sp.khuyen_mai_ten === "giareonline" ? "selected" : ""}>Giá rẻ online</option>
            <option value="moiramat" ${sp.khuyen_mai_ten === "moiramat" ? "selected" : ""}>Mới ra mắt</option>
          </select>
        </td>
      </tr>
      <tr>
        <td>Giá trị KM:</td>
        <td><input type="text" id="sua_kmgiatri" value="${sp.khuyen_mai_giatri || ""}"></td>
      </tr>
      <tr><th colspan="2">Thông số kỹ thuật</th></tr>
      <tr>
        <td>Kích thước màn hình:</td>
        <td><input type="text" id="sua_kichthuoc" value="${sp.kich_thuoc || ""}"></td>
      </tr>
      <tr>
        <td>Công nghệ màn hình:</td>
        <td><input type="text" id="sua_congnghe" value="${sp.cong_nghe_mh || ""}"></td>
      </tr>
      <tr>
        <td>Camera sau:</td>
        <td><input type="text" id="sua_camsau" value="${sp.cam_sau || ""}"></td>
      </tr>
      <tr>
        <td>Camera trước:</td>
        <td><input type="text" id="sua_camtruoc" value="${sp.cam_truoc || ""}"></td>
      </tr>
      <tr>
        <td>Chipset:</td>
        <td><input type="text" id="sua_chipset" value="${sp.chipset || ""}"></td>
      </tr>
      <tr>
        <td>Bộ nhớ trong:</td>
        <td><input type="text" id="sua_bonho" value="${sp.bo_nho || ""}"></td>
      </tr>
      <tr>
        <td>Pin:</td>
        <td><input type="text" id="sua_pin" value="${sp.pin || ""}"></td>
      </tr>
      <tr>
        <td>Hệ điều hành:</td>
        <td><input type="text" id="sua_hdh" value="${sp.he_dieu_hanh || ""}"></td>
      </tr>
      <tr>
        <td>Độ phân giải:</td>
        <td><input type="text" id="sua_dpg" value="${sp.do_phan_giai || ""}"></td>
      </tr>
      <tr>
        <td>Tính năng MH:</td>
        <td><input type="text" id="sua_tinhnang" value="${sp.tinh_nang_mh || ""}"></td>
      </tr>
      <tr>
        <td colspan="2" class="table-footer">
          <button onclick="suaSanPham('${sp.idsp}')">SỬA</button>
        </td>
      </tr>
    </table>`;

  var khung = document.getElementById("khungSuaSanPham");
  khung.innerHTML = s;
  khung.style.transform = "scale(1)";
};
suaSanPham = async function (idsp) {
  var company = document.getElementById("sua_hang").value;

  // Lấy id_hang
  var hang = null;
  try {
    const res = await fetch("/api/hang");
    const dsHang = await res.json();
    hang = dsHang.find((h) => h.ten_hang === company);
  } catch (e) {}

  if (!hang) {
    alert("Không tìm thấy hãng trong database!");
    return;
  }

  // Upload ảnh mới nếu có, không thì giữ ảnh cũ
  var fileInput = document.querySelector("#khungSuaSanPham input[type='file']");
  var spCu = db_products.find((p) => p.idsp == idsp);
  var hinhanh = spCu ? spCu.hinhanh : null;
  if (fileInput && fileInput.files && fileInput.files[0]) {
    var anhMoi = await uploadAnh(fileInput);
    if (anhMoi) hinhanh = anhMoi;
  }

  var data = {
    masp: document.getElementById("sua_masp").value.trim(),
    tensp: document.getElementById("sua_tensp").value.trim(),
    id_hang: hang.id_hang,
    ten_hang: company,
    hinhanh: hinhanh,
    gia: parseInt(document.getElementById("sua_gia").value) || 0,
    so_luong_ton:
      parseInt(document.getElementById("sua_soluongton").value) || 0,
    so_sao: parseInt(document.getElementById("sua_sosao").value) || 0,
    so_danh_gia: parseInt(document.getElementById("sua_sodanhgia").value) || 0,
    khuyen_mai_ten: document.getElementById("sua_kmten").value || null,
    khuyen_mai_giatri: document.getElementById("sua_kmgiatri").value || null,
    kich_thuoc: document.getElementById("sua_kichthuoc").value || null,
    cong_nghe_mh: document.getElementById("sua_congnghe").value || null,
    cam_sau: document.getElementById("sua_camsau").value || null,
    cam_truoc: document.getElementById("sua_camtruoc").value || null,
    chipset: document.getElementById("sua_chipset").value || null,
    bo_nho: document.getElementById("sua_bonho").value || null,
    pin: document.getElementById("sua_pin").value || null,
    he_dieu_hanh: document.getElementById("sua_hdh").value || null,
    do_phan_giai: document.getElementById("sua_dpg").value || null,
    tinh_nang_mh: document.getElementById("sua_tinhnang").value || null,
    trang_thai: 1,
  };

  if (!data.masp || !data.tensp) {
    alert("Mã và tên sản phẩm không được trống!");
    return;
  }

  try {
    const res = await fetch("/api/sanpham/" + idsp, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    if (!res.ok) {
      alert(result.message);
      return;
    }
    alert("✅ Sửa " + data.tensp + " thành công!");
    document.getElementById("khungSuaSanPham").style.transform = "scale(0)";
    addTableProducts();
    renderAdminStats();
  } catch (e) {
    alert("Lỗi sửa sản phẩm: " + e.message);
  }
};

async function uploadAnh(fileInput) {
  if (!fileInput || !fileInput.files || !fileInput.files[0]) {
    console.log("Không có file!");
    return null;
  }

  console.log("File:", fileInput.files[0].name, fileInput.files[0].size);

  var formData = new FormData();
  formData.append("hinhanh", fileInput.files[0]);

  try {
    const res = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    });

    console.log("Status:", res.status);
    const text = await res.text();
    console.log("Response:", text);

    const result = JSON.parse(text);
    if (!res.ok) {
      alert("Lỗi upload ảnh: " + result.message);
      return null;
    }
    return result.duongDan;
  } catch (e) {
    alert("Lỗi upload ảnh: " + e.message);
    return null;
  }
}

// ========== KHÁCH HÀNG - KẾT NỐI DATABASE ==========

var db_users = []; // Thay thế getListUser()

async function addTableKhachHang() {
  try {
    const res = await fetch("/api/nguoidung");
    db_users = await res.json();

    var tc = document
      .getElementsByClassName("khachhang")[0]
      .getElementsByClassName("table-content")[0];

    var s = `<table class="table-outline hideImg">`;

    for (var i = 0; i < db_users.length; i++) {
      var u = db_users[i];
      var trangThaiBadge =
        u.da_xac_minh == 1
          ? '<span style="background:#28c76f;color:#fff;padding:3px 10px;border-radius:20px;font-size:12px;">Hoạt động</span>'
          : '<span style="background:#ea5455;color:#fff;padding:3px 10px;border-radius:20px;font-size:12px;">Bị khóa</span>';

      s += `<tr>
        <td style="width:5%">${i + 1}</td>
        <td style="width:15%">${u.tennd}</td>
        <td style="width:20%">${u.email}</td>
        <td style="width:15%">${u.username}</td>
        <td style="width:10%">${u.dienthoai || "--"}</td>
        <td style="width:10%; text-align:center;">${trangThaiBadge}</td>
        <td style="width:10%; text-align:center;">
          ${new Date(u.ngaydangky).toLocaleDateString("vi-VN")}
        </td>
        <td style="width:15%; text-align:center;">
          <div class="tooltip">
            <i class="fa fa-envelope" onclick="guiResetMatKhau(${u.idnd}, '${u.tennd}')"
              style="color:#a29bfe; cursor:pointer; margin-right:8px; font-size:16px;"></i>
            <span class="tooltiptext">Reset mật khẩu</span>
          </div>
          <div class="tooltip">
            <label class="switch">
              <input type="checkbox" ${u.da_xac_minh == 1 ? "checked" : ""} 
                onclick="khoaTaiKhoan(this, ${u.idnd}, '${u.username}')">
              <span class="slider round"></span>
            </label>
            <span class="tooltiptext">${u.da_xac_minh == 1 ? "Khóa" : "Mở"}</span>
          </div>
          <div class="tooltip">
            <i class="fa fa-remove" onclick="xoaNguoiDung_DB(${u.idnd}, '${u.username}')"></i>
            <span class="tooltiptext">Xóa</span>
          </div>
        </td>
      </tr>`;
    }

    s += `</table>`;
    tc.innerHTML = s;
  } catch (e) {
    console.error("Lỗi tải khách hàng:", e);
  }
}

// Khóa/Mở tài khoản
async function khoaTaiKhoan(inp, idnd, username) {
  var trangThai = inp.checked ? 1 : 0;
  try {
    const res = await fetch("/api/nguoidung/" + idnd + "/khoataikhoan", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trang_thai: trangThai }),
    });
    const result = await res.json();
    setTimeout(() => alert(result.message), 300);
    addTableKhachHang();
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

// Xóa người dùng
xoaNguoiDung = async function (idnd, username) {
  if (!confirm("Xác nhận xóa tài khoản: " + username + "?")) return;
  try {
    const res = await fetch("/api/nguoidung/" + idnd, { method: "DELETE" });
    const result = await res.json();
    alert(result.message);
    addTableKhachHang();
    renderAdminStats();
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
};

// Gửi email reset mật khẩu
async function guiResetMatKhau(idnd, tennd) {
  if (!confirm("Gửi email reset mật khẩu cho " + tennd + "?")) return;
  try {
    const res = await fetch("/api/nguoidung/" + idnd + "/resetmatkhau", {
      method: "POST",
    });
    const result = await res.json();
    alert(result.message);
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

// Tìm kiếm khách hàng
timKiemNguoiDung = function (inp) {
  var kieuTim = document.getElementsByName("kieuTimKhachHang")[0].value;
  var text = inp.value.toLowerCase();
  var vitri = { ten: 1, email: 2, taikhoan: 3 };

  var listTr = document
    .getElementsByClassName("khachhang")[0]
    .getElementsByClassName("table-content")[0]
    .getElementsByTagName("tr");
  for (var tr of listTr) {
    var td = tr
      .getElementsByTagName("td")
      [vitri[kieuTim]].innerHTML.toLowerCase();
    tr.style.display = td.indexOf(text) >= 0 ? "" : "none";
  }
};
// ========== ĐƠN HÀNG - KẾT NỐI DATABASE ==========

var trangThaiDonHang = {
  0: { text: "Chờ xử lý", mau: "#ff9f43" },
  1: { text: "Đã thanh toán", mau: "#28c76f" },
  2: { text: "Đang giao", mau: "#74b9ff" },
  3: { text: "Hoàn thành", mau: "#28c76f" },
  4: { text: "Đã hủy", mau: "#ea5455" },
};

async function addTableDonHang() {
  try {
    const res = await fetch("/api/donhang");
    const listDH = await res.json();

    var tc = document
      .getElementsByClassName("donhang")[0]
      .getElementsByClassName("table-content")[0];

    var tongDoanhThu = 0;
    var s = `<table class="table-outline hideImg">`;

    for (var i = 0; i < listDH.length; i++) {
      var d = listDH[i];
      var tt = trangThaiDonHang[d.trangthai] || {
        text: "Không rõ",
        mau: "#64748b",
      };

      // Danh sách sản phẩm
      var spHtml = "";
      if (d.chitiet && d.chitiet.length) {
        d.chitiet.forEach(function (ct) {
          spHtml += `<p style="text-align:right">${ct.ten_sp} [${ct.soluong}]</p>`;
        });
      }

      // Chỉ tính doanh thu đơn không hủy
      if (d.trangthai !== 4) tongDoanhThu += Number(d.tongtien);

      var ngayGio = new Date(d.ngaytao).toLocaleString("vi-VN");
      var badge = `<span style="background:${tt.mau};color:#fff;padding:4px 10px;
        border-radius:20px;font-size:12px;font-weight:600;">${tt.text}</span>`;

      s += `<tr>
        <td style="width:5%">${i + 1}</td>
        <td style="width:13%">#${d.id_donhang}</td>
        <td style="width:7%">${d.username || d.hoten}</td>
        <td style="width:20%">${spHtml}</td>
        <td style="width:15%">${numToString(d.tongtien)}</td>
        <td style="width:10%">${ngayGio}</td>
        <td style="width:10%">${badge}</td>
        <td style="width:10%">
          <i class="fa fa-check" onclick="duyetDonHang(${d.id_donhang}, ${d.trangthai})"
            style="cursor:pointer; color:#28c76f; margin-right:8px; font-size:16px;" title="Duyệt"></i>
          <i class="fa fa-remove" onclick="huyDonHang(${d.id_donhang}, ${d.trangthai})"
            style="cursor:pointer; color:#ea5455; font-size:16px;" title="Hủy"></i>
        </td>
      </tr>`;
    }

    s += `</table>`;
    s += `<div style="text-align:right; padding:15px 20px; margin-top:10px;
      background:#1e293b; border-radius:8px; font-size:16px; color:#fff;">
      Tổng doanh thu: <strong style="color:#28c76f; font-size:20px;">
        ${numToString(tongDoanhThu)}
      </strong></div>`;

    tc.innerHTML = s;
  } catch (e) {
    console.error("Lỗi tải đơn hàng:", e);
  }
}

// Duyệt đơn hàng
async function duyetDonHang(id, trangThaiHienTai) {
  if (trangThaiHienTai === 4) {
    alert("Không thể duyệt đơn đã hủy!");
    return;
  }
  if (trangThaiHienTai === 3) {
    alert("Đơn hàng đã hoàn thành!");
    return;
  }

  var trangThaiMoi = trangThaiHienTai + 1;
  var tenTT = trangThaiDonHang[trangThaiMoi]?.text || "Tiếp theo";

  if (!confirm(`Chuyển đơn #${id} sang "${tenTT}"?`)) return;

  try {
    const res = await fetch("/api/donhang/" + id + "/trangthai", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trangthai: trangThaiMoi }),
    });
    const result = await res.json();
    alert(result.message);
    addTableDonHang();
    renderAdminStats();
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

// Hủy đơn hàng
async function huyDonHang(id, trangThaiHienTai) {
  if (trangThaiHienTai === 3) {
    alert("Không thể hủy đơn đã hoàn thành!");
    return;
  }
  if (trangThaiHienTai === 4) {
    alert("Đơn hàng đã hủy rồi!");
    return;
  }

  if (!confirm(`Xác nhận hủy đơn #${id}? Hành động này không thể khôi phục!`))
    return;

  try {
    const res = await fetch("/api/donhang/" + id + "/trangthai", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trangthai: 4 }),
    });
    const result = await res.json();
    alert(result.message);
    addTableDonHang();
    renderAdminStats();
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

// ========== BANNER - KẾT NỐI DATABASE ==========

async function addTableBanners() {
  try {
    const res = await fetch("/api/banner");
    const listBanner = await res.json();

    var tc = document
      .getElementsByClassName("banner")[0]
      .getElementsByClassName("table-content")[0];

    var s = `<table class="table-outline">
      <thead>
        <tr>
          <th style="width:5%">STT</th>
          <th style="width:15%">Hình ảnh</th>
          <th style="width:20%">Tên banner</th>
          <th style="width:25%">Liên kết</th>
          <th style="width:10%; text-align:center;">Thứ tự</th>
          <th style="width:10%; text-align:center;">Trạng thái</th>
          <th style="width:15%; text-align:center;">Hành động</th>
        </tr>
      </thead>
      <tbody>`;

    if (listBanner.length === 0) {
      s += `<tr><td colspan="7" style="text-align:center;">Chưa có banner nào</td></tr>`;
    } else {
      listBanner.forEach(function (b, i) {
        var badge =
          b.trangthai == 1
            ? `<span style="background:#28c76f;color:#fff;padding:3px 10px;border-radius:20px;font-size:12px;">Hiện</span>`
            : `<span style="background:#ea5455;color:#fff;padding:3px 10px;border-radius:20px;font-size:12px;">Ẩn</span>`;

        s += `<tr>
          <td style="text-align:center;">${i + 1}</td>
          <td style="text-align:center;">
            <img src="${b.hinhanh}" style="max-width:100px; max-height:50px; object-fit:cover;">
          </td>
          <td>${b.ten_banner}</td>
          <td style="font-size:12px; color:#64748b;">${b.duong_dan_link || "--"}</td>
          <td style="text-align:center;">${b.thu_tu}</td>
          <td style="text-align:center;">${badge}</td>
          <td style="text-align:center; font-size:16px;">
            <i class="fa fa-pencil" onclick="suaBanner_DB(${b.id_banner})"
              style="color:#ff9f43; cursor:pointer; margin-right:15px;"></i>
            <i class="fa fa-trash" onclick="xoaBanner_DB(${b.id_banner})"
              style="color:#ea5455; cursor:pointer;"></i>
          </td>
        </tr>`;
      });
    }

    s += `</tbody></table>`;
    tc.innerHTML = s;
  } catch (e) {
    console.error("Lỗi tải banner:", e);
  }
}

// Thêm/Sửa banner
async function themHoacSuaBanner() {
  var editIndex = document.getElementById("editBannerIndex").value;
  var tenBanner = document.getElementById("inputTenBanner")
    ? document.getElementById("inputTenBanner").value.trim()
    : "Banner " + new Date().toLocaleDateString("vi-VN");
  var linkBanner = document.getElementById("inputLinkBanner").value;
  var ngayHetHan = document.getElementById("inputNgayHetHan").value;
  var fileInput = document.getElementById("inputAnhBanner");

  if (!fileInput.files[0] && editIndex == -1) {
    alert("Vui lòng chọn hình ảnh!");
    return;
  }

  var luuBanner = async function (hinhanh) {
    var data = {
      ten_banner: tenBanner || "Banner mới",
      hinhanh: hinhanh,
      duong_dan_link: linkBanner || null,
      thu_tu: 0,
      trangthai: 1,
    };

    try {
      var url, method;
      if (editIndex == -1) {
        url = "/api/banner";
        method = "POST";
      } else {
        url = "/api/banner/" + editIndex;
        method = "PUT";
      }

      const res = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!res.ok) {
        alert(result.message);
        return;
      }
      alert(result.message);
      huySuaBanner();
      addTableBanners();
    } catch (e) {
      alert("Lỗi: " + e.message);
    }
  };

  // Upload ảnh nếu có
  if (fileInput.files[0]) {
    var duongDan = await uploadAnh(fileInput);
    if (!duongDan) return;
    luuBanner(duongDan);
  } else {
    // Giữ ảnh cũ
    try {
      const res = await fetch("/api/banner");
      const list = await res.json();
      var bannerCu = list.find((b) => b.id_banner == editIndex);
      luuBanner(bannerCu ? bannerCu.hinhanh : "");
    } catch (e) {
      alert("Lỗi: " + e.message);
    }
  }
}

// Sửa banner
async function suaBanner_DB(id) {
  try {
    const res = await fetch("/api/banner");
    const list = await res.json();
    var b = list.find((x) => x.id_banner == id);
    if (!b) return;

    document.getElementById("formBannerTitle").innerText =
      "Sửa Banner: " + b.ten_banner;
    document.getElementById("editBannerIndex").value = id;
    document.getElementById("inputLinkBanner").value =
      b.duong_dan_link || "index.html";
    document.getElementById("previewAnhBanner").innerHTML =
      `<img src="${b.hinhanh}" style="max-width:150px; border:1px solid #ccc; margin-top:5px;">`;

    document.getElementById("btnHuySuaBanner").style.display = "inline-block";
    document.getElementById("btnLuuBanner").innerHTML =
      `<i class="fa fa-save"></i> Cập nhật`;
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

// Xóa banner
async function xoaBanner_DB(id) {
  if (!confirm("Xóa banner này?")) return;
  try {
    const res = await fetch("/api/banner/" + id, { method: "DELETE" });
    const result = await res.json();
    alert(result.message);
    addTableBanners();
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

// ==================== QUẢN LÝ TIN TỨC ====================

// Thêm case vào switch openTab
// (ghi đè hàm openTab để thêm case mới)
var _openTabOld = openTab;
openTab = function (nameTab) {
  var main = document.getElementsByClassName("main")[0].children;
  for (var e of main) e.style.display = "none";

  if (nameTab === "Tin Tức") {
    document.querySelector(".tintuc-admin").style.display = "block";
    taiDanhSachTinTuc();
    var title = document.getElementById("pageTitle");
    if (title) title.textContent = "Quản lý tin tức & nội dung";
    return;
  }
  _openTabOld(nameTab);
};

async function taiDanhSachTinTuc() {
  var danhMuc = document.getElementById("filterDanhMuc")?.value || "";

  // Nếu chọn "Tất cả" thì load tintuc mặc định, có admin=1 để thấy cả bài ẩn
  var url =
    window.location.origin +
    "/api/tintuc?admin=1&danhmuc=" +
    (danhMuc || "tintuc");

  try {
    const res = await fetch(url);
    const list = await res.json();
    hienThiTableTinTuc(list);
  } catch (e) {
    console.error("Lỗi tải tin tức:", e);
  }
}

// Hiển thị bảng
function hienThiTableTinTuc(list) {
  var tc = document.getElementById("tableTinTuc");
  if (!tc) return;

  if (list.length === 0) {
    tc.innerHTML = `<p style="color:#64748b; text-align:center; padding:20px;">Chưa có bài viết nào.</p>`;
    return;
  }

  var labelDanhMuc = {
    tintuc: "📰 Tin tức",
    tuyendung: "💼 Tuyển dụng",
    gioithieu: "ℹ️ Giới thiệu",
    baohanh: "🔧 Bảo hành",
    lienhe: "📞 Liên hệ",
  };

  var html = `<table style="width:100%; border-collapse:collapse; color:#fff; font-size:13px;">
    <thead>
      <tr style="background:#0f172a;">
        <th style="padding:10px;">STT</th>
        <th style="padding:10px;">Tiêu đề</th>
        <th style="padding:10px; text-align:center;">Danh mục</th>
        <th style="padding:10px; text-align:center;">Ngày tạo</th>
        <th style="padding:10px; text-align:center;">Trạng thái</th>
        <th style="padding:10px; text-align:center;">Hành động</th>
      </tr>
    </thead><tbody>`;

  list.forEach(function (b, i) {
    var badge =
      b.trang_thai == 1
        ? `<span style="background:#28c76f;color:#fff;padding:3px 8px;border-radius:20px;font-size:11px;">Hiện</span>`
        : `<span style="background:#ea5455;color:#fff;padding:3px 8px;border-radius:20px;font-size:11px;">Ẩn</span>`;
    var ngay = new Date(b.ngay_tao).toLocaleDateString("vi-VN");

    html += `<tr style="border-bottom:1px solid #334155;">
      <td style="padding:10px; text-align:center;">${i + 1}</td>
      <td style="padding:10px; color:#fff; max-width:200px;">
        ${b.hinh_anh ? `<img src="${b.hinh_anh}" style="width:40px;height:30px;object-fit:cover;border-radius:3px;margin-right:6px;vertical-align:middle;">` : ""}
        ${b.tieu_de}
      </td>
     <td style="padding:10px; text-align:center; color:#ff9f43;">${labelDanhMuc[b.danh_muc] || b.danh_muc || "--"}</td>
      <td style="padding:10px; text-align:center;">${ngay}</td>
      <td style="padding:10px; text-align:center;">${badge}</td>
      <td style="padding:10px; text-align:center;">
        <i class="fa fa-pencil" onclick="suaTinTuc(${b.id})"
          style="color:#ff9f43; cursor:pointer; margin-right:10px; font-size:15px;"></i>
        <i class="fa fa-trash" onclick="xoaTinTuc(${b.id}, '${b.tieu_de.replace(/'/g, "")}')"
          style="color:#ea5455; cursor:pointer; font-size:15px;"></i>
      </td>
    </tr>`;
  });

  html += `</tbody></table>`;
  tc.innerHTML = html;
}

// Lưu bài viết (thêm mới hoặc cập nhật)
async function luuTinTuc() {
  var id = document.getElementById("editTinTucId").value;
  var tieu_de = document.getElementById("tt_tieude").value.trim();
  var danh_muc = document.getElementById("tt_danhmuc").value;

  if (!tieu_de) {
    alert("Vui lòng nhập tiêu đề!");
    return;
  }

  var data = {
    tieu_de: tieu_de,
    mo_ta: document.getElementById("tt_mota").value.trim(),
    noi_dung: document.getElementById("tt_noidung").value.trim(),
    hinh_anh: document.getElementById("tt_hinhanh").value.trim() || null,
    danh_muc: danh_muc,
    tac_gia: document.getElementById("tt_tacgia").value.trim() || null,
    trang_thai: parseInt(document.getElementById("tt_trangthai").value),
  };

  try {
    var url = id == -1 ? "/api/tintuc" : "/api/tintuc/" + id;
    var method = id == -1 ? "POST" : "PUT";
    const res = await fetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    if (!res.ok) {
      alert(result.message);
      return;
    }
    alert(result.message);
    huyTinTuc();
    taiDanhSachTinTuc();
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

// Mở form sửa
async function suaTinTuc(id) {
  try {
    const res = await fetch("/api/tintuc/" + id);
    const b = await res.json();

    document.getElementById("editTinTucId").value = b.id;
    document.getElementById("tt_danhmuc").value = b.danh_muc;
    document.getElementById("tt_tieude").value = b.tieu_de;
    document.getElementById("tt_mota").value = b.mo_ta || "";
    document.getElementById("tt_noidung").value = b.noi_dung || "";
    document.getElementById("tt_hinhanh").value = b.hinh_anh || "";
    document.getElementById("tt_tacgia").value = b.tac_gia || "";
    document.getElementById("tt_trangthai").value = b.trang_thai;

    // Hiện preview ảnh
    var prev = document.getElementById("tt_preview");
    if (b.hinh_anh) {
      prev.src = b.hinh_anh;
      prev.style.display = "block";
    } else prev.style.display = "none";

    document.getElementById("formTinTucTitle").innerHTML =
      '<i class="fa fa-pencil"></i> Sửa Bài Viết';
    document.getElementById("btnHuyTinTuc").style.display = "inline-block";
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

// Xóa bài viết
async function xoaTinTuc(id, tieu_de) {
  if (!confirm("Xác nhận xóa: " + tieu_de + "?")) return;
  try {
    const res = await fetch("/api/tintuc/" + id, { method: "DELETE" });
    const result = await res.json();
    alert(result.message);
    taiDanhSachTinTuc();
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

// Reset form
function huyTinTuc() {
  document.getElementById("editTinTucId").value = "-1";
  document.getElementById("tt_danhmuc").value = "tintuc";
  document.getElementById("tt_tieude").value = "";
  document.getElementById("tt_mota").value = "";
  document.getElementById("tt_noidung").value = "";
  document.getElementById("tt_hinhanh").value = "";
  document.getElementById("tt_tacgia").value = "";
  document.getElementById("tt_trangthai").value = "1";
  document.getElementById("tt_preview").style.display = "none";
  document.getElementById("formTinTucTitle").innerHTML =
    '<i class="fa fa-plus"></i> Thêm Bài Viết Mới';
  document.getElementById("btnHuyTinTuc").style.display = "none";
}

// Upload ảnh cho tin tức
async function uploadAnhTinTuc(input) {
  if (!input.files || !input.files[0]) return;
  var formData = new FormData();
  formData.append("hinhanh", input.files[0]);
  try {
    const res = await fetch("/api/upload", { method: "POST", body: formData });
    const result = await res.json();
    if (res.ok) {
      document.getElementById("tt_hinhanh").value = result.duongDan;
      var prev = document.getElementById("tt_preview");
      prev.src = result.duongDan;
      prev.style.display = "block";
    }
  } catch (e) {
    alert("Lỗi upload: " + e.message);
  }
}

// ==================== QUẢN LÝ BẢO HÀNH ====================

// Thêm case vào openTab
var _openTabOldBH = openTab;
openTab = function (nameTab) {
  if (nameTab === "Bảo Hành") {
    var main = document.getElementsByClassName("main")[0].children;
    for (var e of main) e.style.display = "none";
    document.querySelector(".baohanh-admin").style.display = "block";
    taiDanhSachBaoHanhND();
    var title = document.getElementById("pageTitle");
    if (title) title.textContent = "Quản lý bảo hành";
    return;
  }
  _openTabOldBH(nameTab);
};

async function taiDanhSachBaoHanhND() {
  try {
    const res = await fetch(window.location.origin + "/api/baohanh?admin=1");
    const list = await res.json();
    hienThiTableBaoHanhND(list);
  } catch (e) {
    console.error("Lỗi tải bảo hành:", e);
  }
}

function hienThiTableBaoHanhND(list) {
  var tc = document.getElementById("tableBaoHanhND");
  if (!tc) return;

  if (list.length === 0) {
    tc.innerHTML = `<p style="color:#64748b; text-align:center; padding:20px;">Chưa có chính sách nào.</p>`;
    return;
  }

  var html = `<table style="width:100%; border-collapse:collapse; color:#fff; font-size:13px;">
    <thead>
      <tr style="background:#0f172a;">
        <th style="padding:10px;">STT</th>
        <th style="padding:10px;">Tiêu đề</th>
        <th style="padding:10px; text-align:center;">Thời hạn</th>
        <th style="padding:10px;">Áp dụng</th>
        <th style="padding:10px; text-align:center;">Trạng thái</th>
        <th style="padding:10px; text-align:center;">Hành động</th>
      </tr>
    </thead><tbody>`;

  list.forEach(function (b, i) {
    var badge =
      b.trang_thai == 1
        ? `<span style="background:#28c76f;color:#fff;padding:3px 8px;border-radius:20px;font-size:11px;">Hiện</span>`
        : `<span style="background:#ea5455;color:#fff;padding:3px 8px;border-radius:20px;font-size:11px;">Ẩn</span>`;

    html += `<tr style="border-bottom:1px solid #334155;">
      <td style="padding:10px; text-align:center;">${i + 1}</td>
      <td style="padding:10px; color:#ff9f43; font-weight:bold;">${b.tieu_de}</td>
      <td style="padding:10px; text-align:center;">
        <span style="background:#28c76f; color:#fff; padding:3px 8px; border-radius:20px; font-size:11px;">
          ${b.thoi_han || "--"}
        </span>
      </td>
      <td style="padding:10px;">${b.ap_dung || "--"}</td>
      <td style="padding:10px; text-align:center;">${badge}</td>
      <td style="padding:10px; text-align:center;">
        <i class="fa fa-pencil" onclick="suaBaoHanhND(${b.id})"
          style="color:#ff9f43; cursor:pointer; margin-right:10px; font-size:15px;"></i>
        <i class="fa fa-trash" onclick="xoaBaoHanhND(${b.id}, '${b.tieu_de.replace(/'/g, "")}')"
          style="color:#ea5455; cursor:pointer; font-size:15px;"></i>
      </td>
    </tr>`;
  });

  html += `</tbody></table>`;
  tc.innerHTML = html;
}

async function luuBaoHanhND() {
  var id = document.getElementById("editBaoHanhNDId").value;
  var tieude = document.getElementById("bhnd_tieude").value.trim();
  if (!tieude) {
    alert("Vui lòng nhập tiêu đề!");
    return;
  }

  var data = {
    tieu_de: tieude,
    mo_ta: document.getElementById("bhnd_mota").value.trim(),
    noi_dung: document.getElementById("bhnd_noidung").value.trim(),
    thoi_han: document.getElementById("bhnd_thoihan").value.trim() || null,
    dieu_kien: document.getElementById("bhnd_dieukien").value.trim() || null,
    ap_dung: document.getElementById("bhnd_apdung").value.trim() || null,
    hinh_anh: document.getElementById("bhnd_hinhanh").value.trim() || null,
    trang_thai: parseInt(document.getElementById("bhnd_trangthai").value),
  };

  try {
    var url = id == -1 ? "/api/baohanh" : "/api/baohanh/" + id;
    var method = id == -1 ? "POST" : "PUT";
    const res = await fetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    if (!res.ok) {
      alert(result.message);
      return;
    }
    alert(result.message);
    huyBaoHanhND();
    taiDanhSachBaoHanhND();
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

async function suaBaoHanhND(id) {
  try {
    const res = await fetch("/api/baohanh/" + id);
    const b = await res.json();
    document.getElementById("editBaoHanhNDId").value = b.id;
    document.getElementById("bhnd_tieude").value = b.tieu_de;
    document.getElementById("bhnd_mota").value = b.mo_ta || "";
    document.getElementById("bhnd_noidung").value = b.noi_dung || "";
    document.getElementById("bhnd_thoihan").value = b.thoi_han || "";
    document.getElementById("bhnd_dieukien").value = b.dieu_kien || "";
    document.getElementById("bhnd_apdung").value = b.ap_dung || "";
    document.getElementById("bhnd_hinhanh").value = b.hinh_anh || "";
    document.getElementById("bhnd_trangthai").value = b.trang_thai;
    var prev = document.getElementById("bhnd_preview");
    if (b.hinh_anh) {
      prev.src = b.hinh_anh;
      prev.style.display = "block";
    }
    document.getElementById("formBaoHanhNDTitle").innerHTML =
      '<i class="fa fa-pencil"></i> Sửa Chính Sách Bảo Hành';
    document.getElementById("btnHuyBaoHanhND").style.display = "inline-block";
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

async function xoaBaoHanhND(id, tieude) {
  if (!confirm("Xác nhận xóa: " + tieude + "?")) return;
  try {
    const res = await fetch("/api/baohanh/" + id, { method: "DELETE" });
    const result = await res.json();
    alert(result.message);
    taiDanhSachBaoHanhND();
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

function huyBaoHanhND() {
  document.getElementById("editBaoHanhNDId").value = "-1";
  document.getElementById("bhnd_tieude").value = "";
  document.getElementById("bhnd_mota").value = "";
  document.getElementById("bhnd_noidung").value = "";
  document.getElementById("bhnd_thoihan").value = "";
  document.getElementById("bhnd_dieukien").value = "";
  document.getElementById("bhnd_apdung").value = "";
  document.getElementById("bhnd_hinhanh").value = "";
  document.getElementById("bhnd_trangthai").value = "1";
  document.getElementById("bhnd_preview").style.display = "none";
  document.getElementById("formBaoHanhNDTitle").innerHTML =
    '<i class="fa fa-plus"></i> Thêm Chính Sách Bảo Hành';
  document.getElementById("btnHuyBaoHanhND").style.display = "none";
}

async function uploadAnhBaoHanh(input) {
  if (!input.files || !input.files[0]) return;
  var formData = new FormData();
  formData.append("hinhanh", input.files[0]);
  try {
    const res = await fetch("/api/upload", { method: "POST", body: formData });
    const result = await res.json();
    if (res.ok) {
      document.getElementById("bhnd_hinhanh").value = result.duongDan;
      var prev = document.getElementById("bhnd_preview");
      prev.src = result.duongDan;
      prev.style.display = "block";
    }
  } catch (e) {
    alert("Lỗi upload: " + e.message);
  }
}

// ==================== QUẢN LÝ TUYỂN DỤNG ====================
var _openTabOldTD = openTab;
openTab = function (nameTab) {
  if (nameTab === "Tuyển Dụng") {
    var main = document.getElementsByClassName("main")[0].children;
    for (var e of main) e.style.display = "none";
    document.querySelector(".tuyendung-admin").style.display = "block";
    taiDanhSachTuyenDung();
    var title = document.getElementById("pageTitle");
    if (title) title.textContent = "Quản lý tuyển dụng";
    return;
  }
  _openTabOldTD(nameTab);
};

async function taiDanhSachTuyenDung() {
  try {
    const res = await fetch(window.location.origin + "/api/tuyendung?admin=1");
    const list = await res.json();
    hienThiTableTuyenDung(list);
  } catch (e) {
    console.error("Lỗi tải tuyển dụng:", e);
  }
}

function hienThiTableTuyenDung(list) {
  var tc = document.getElementById("tableTuyenDung");
  if (!tc) return;

  if (list.length === 0) {
    tc.innerHTML = `<p style="color:#64748b; text-align:center; padding:20px;">Chưa có tin tuyển dụng nào.</p>`;
    return;
  }

  var html = `<table style="width:100%; border-collapse:collapse; color:#fff; font-size:13px;">
    <thead>
      <tr style="background:#0f172a;">
        <th style="padding:10px;">STT</th>
        <th style="padding:10px;">Vị trí</th>
        <th style="padding:10px; text-align:center;">Lương</th>
        <th style="padding:10px; text-align:center;">SL</th>
        <th style="padding:10px; text-align:center;">Hạn nộp</th>
        <th style="padding:10px; text-align:center;">Trạng thái</th>
        <th style="padding:10px; text-align:center;">Hành động</th>
      </tr>
    </thead><tbody>`;

  list.forEach(function (t, i) {
    var badge =
      t.trang_thai == 1
        ? `<span style="background:#28c76f;color:#fff;padding:3px 8px;border-radius:20px;font-size:11px;">Đang tuyển</span>`
        : `<span style="background:#ea5455;color:#fff;padding:3px 8px;border-radius:20px;font-size:11px;">Đã đóng</span>`;

    var hanNop = t.han_nop
      ? new Date(t.han_nop).toLocaleDateString("vi-VN")
      : "--";

    // Kiểm tra hết hạn
    var daHetHan = t.han_nop && new Date(t.han_nop) < new Date();
    var hanNopHtml = daHetHan
      ? `<span style="color:#ea5455;">${hanNop} (Hết hạn)</span>`
      : `<span style="color:#28c76f;">${hanNop}</span>`;

    html += `<tr style="border-bottom:1px solid #334155;">
      <td style="padding:10px; text-align:center;">${i + 1}</td>
      <td style="padding:10px;">
        <strong style="color:#ff9f43;">${t.vi_tri}</strong><br>
        <small style="color:#64748b;">${t.phong_ban || ""} ${t.dia_diem ? "| 📍" + t.dia_diem : ""}</small>
      </td>
      <td style="padding:10px; text-align:center; color:#28c76f;">${t.muc_luong || "--"}</td>
      <td style="padding:10px; text-align:center;">${t.so_luong || 1}</td>
      <td style="padding:10px; text-align:center;">${hanNopHtml}</td>
      <td style="padding:10px; text-align:center;">${badge}</td>
      <td style="padding:10px; text-align:center;">
        <i class="fa fa-pencil" onclick="suaTuyenDung(${t.id})"
          style="color:#ff9f43; cursor:pointer; margin-right:10px; font-size:15px;"></i>
        <i class="fa fa-trash" onclick="xoaTuyenDung(${t.id}, '${t.vi_tri.replace(/'/g, "")}')"
          style="color:#ea5455; cursor:pointer; font-size:15px;"></i>
      </td>
    </tr>`;
  });

  html += `</tbody></table>`;
  tc.innerHTML = html;
}

async function luuTuyenDung() {
  var id = document.getElementById("editTuyenDungId").value;
  var vitri = document.getElementById("td_vitri").value.trim();
  if (!vitri) {
    alert("Vui lòng nhập vị trí tuyển dụng!");
    return;
  }

  var data = {
    vi_tri: vitri,
    phong_ban: document.getElementById("td_phongban").value.trim() || null,
    mo_ta: document.getElementById("td_mota").value.trim() || null,
    yeu_cau: document.getElementById("td_yeucau").value.trim() || null,
    quyen_loi: document.getElementById("td_quyenloi").value.trim() || null,
    muc_luong: document.getElementById("td_mucluong").value.trim() || null,
    dia_diem: document.getElementById("td_diadiem").value.trim() || null,
    so_luong: parseInt(document.getElementById("td_soluong").value) || 1,
    han_nop: document.getElementById("td_hannop").value || null,
    trang_thai: parseInt(document.getElementById("td_trangthai").value),
  };

  try {
    var url = id == -1 ? "/api/tuyendung" : "/api/tuyendung/" + id;
    var method = id == -1 ? "POST" : "PUT";
    const res = await fetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    if (!res.ok) {
      alert(result.message);
      return;
    }
    alert(result.message);
    huyTuyenDung();
    taiDanhSachTuyenDung();
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

async function suaTuyenDung(id) {
  try {
    const res = await fetch("/api/tuyendung/" + id);
    const t = await res.json();
    document.getElementById("editTuyenDungId").value = t.id;
    document.getElementById("td_vitri").value = t.vi_tri;
    document.getElementById("td_phongban").value = t.phong_ban || "";
    document.getElementById("td_mota").value = t.mo_ta || "";
    document.getElementById("td_yeucau").value = t.yeu_cau || "";
    document.getElementById("td_quyenloi").value = t.quyen_loi || "";
    document.getElementById("td_mucluong").value = t.muc_luong || "";
    document.getElementById("td_diadiem").value = t.dia_diem || "";
    document.getElementById("td_soluong").value = t.so_luong || 1;
    document.getElementById("td_hannop").value = t.han_nop
      ? t.han_nop.split("T")[0]
      : "";
    document.getElementById("td_trangthai").value = t.trang_thai;
    document.getElementById("formTuyenDungTitle").innerHTML =
      '<i class="fa fa-pencil"></i> Sửa Tin Tuyển Dụng: ' + t.vi_tri;
    document.getElementById("btnHuyTuyenDung").style.display = "inline-block";
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

async function xoaTuyenDung(id, vitri) {
  if (!confirm("Xác nhận xóa: " + vitri + "?")) return;
  try {
    const res = await fetch("/api/tuyendung/" + id, { method: "DELETE" });
    const result = await res.json();
    alert(result.message);
    taiDanhSachTuyenDung();
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

function huyTuyenDung() {
  document.getElementById("editTuyenDungId").value = "-1";
  document.getElementById("td_vitri").value = "";
  document.getElementById("td_phongban").value = "";
  document.getElementById("td_mota").value = "";
  document.getElementById("td_yeucau").value = "";
  document.getElementById("td_quyenloi").value = "";
  document.getElementById("td_mucluong").value = "";
  document.getElementById("td_diadiem").value = "";
  document.getElementById("td_soluong").value = "1";
  document.getElementById("td_hannop").value = "";
  document.getElementById("td_trangthai").value = "1";
  document.getElementById("formTuyenDungTitle").innerHTML =
    '<i class="fa fa-plus"></i> Thêm Tin Tuyển Dụng';
  document.getElementById("btnHuyTuyenDung").style.display = "none";
}

// ===== MỞ TAB LIÊN HỆ & GIỚI THIỆU =====
// Thêm vào hàm openTab (trong switch case):
// case "Lien He":
//   document.querySelector(".lienhe-admin").style.display = "block";
//   taiLienHe(); taiThongTinCongTy();
//   break;
// case "Gioi Thieu":
//   document.querySelector(".gioithieu-admin").style.display = "block";
//   taiGioiThieu();
//   break;
// ==================== LIÊN HỆ ====================
var _openTabOldLH = openTab;
openTab = function (nameTab) {
  if (nameTab === "Liên Hệ") {
    var main = document.getElementsByClassName("main")[0].children;
    for (var e of main) e.style.display = "none";
    document.querySelector(".lienhe-admin").style.display = "block";
    taiDanhSachLienHe();
    var title = document.getElementById("pageTitle");
    if (title) title.textContent = "Quản lý liên hệ";
    return;
  }
  _openTabOldLH(nameTab);
};

async function taiDanhSachLienHe() {
  try {
    const res = await fetch(window.location.origin + "/api/lienhe");
    const list = await res.json();

    // Thống kê
    var chuaDoc = list.filter(function (l) {
      return l.da_doc == 0;
    }).length;
    var daDoc = list.filter(function (l) {
      return l.da_doc == 1;
    }).length;
    document.getElementById("thongKeLienHe").innerHTML = `
      <div style="background:#1e293b; border-radius:8px; padding:15px 25px; text-align:center; border-left:4px solid #ea5455;">
        <p style="color:#64748b; font-size:12px; margin-bottom:5px;">CHƯA ĐỌC</p>
        <strong style="font-size:28px; color:#ea5455;">${chuaDoc}</strong>
      </div>
      <div style="background:#1e293b; border-radius:8px; padding:15px 25px; text-align:center; border-left:4px solid #28c76f;">
        <p style="color:#64748b; font-size:12px; margin-bottom:5px;">ĐÃ ĐỌC</p>
        <strong style="font-size:28px; color:#28c76f;">${daDoc}</strong>
      </div>
      <div style="background:#1e293b; border-radius:8px; padding:15px 25px; text-align:center; border-left:4px solid #74b9ff;">
        <p style="color:#64748b; font-size:12px; margin-bottom:5px;">TỔNG</p>
        <strong style="font-size:28px; color:#74b9ff;">${list.length}</strong>
      </div>`;

    // Lọc theo trạng thái
    var filter = document.getElementById("filterLienHe").value;
    var filtered = list;
    if (filter !== "") {
      filtered = list.filter(function (l) {
        return l.da_doc == filter;
      });
    }

    hienThiTableLienHe(filtered);
  } catch (e) {
    console.error("Lỗi tải liên hệ:", e);
  }
}

function hienThiTableLienHe(list) {
  var tc = document.getElementById("tableLienHe");
  if (!tc) return;

  if (list.length === 0) {
    tc.innerHTML = `<p style="color:#64748b; text-align:center; padding:30px;">
      Không có tin nhắn nào.
    </p>`;
    return;
  }

  var html = `<table style="width:100%; border-collapse:collapse; color:#fff; font-size:13px;">
    <thead>
      <tr style="background:#0f172a;">
        <th style="padding:10px;">STT</th>
        <th style="padding:10px;">Họ tên</th>
        <th style="padding:10px;">Email</th>
        <th style="padding:10px;">Tiêu đề</th>
        <th style="padding:10px; text-align:center;">Ngày gửi</th>
        <th style="padding:10px; text-align:center;">Trạng thái</th>
        <th style="padding:10px; text-align:center;">Hành động</th>
      </tr>
    </thead><tbody>`;

  list.forEach(function (l, i) {
    var badge =
      l.da_doc == 0
        ? `<span style="background:#ea5455;color:#fff;padding:3px 8px;border-radius:20px;font-size:11px;">Chưa đọc</span>`
        : `<span style="background:#28c76f;color:#fff;padding:3px 8px;border-radius:20px;font-size:11px;">Đã đọc</span>`;

    var ngay = new Date(l.ngay_gui).toLocaleString("vi-VN");
    var rowStyle =
      l.da_doc == 0
        ? "border-bottom:1px solid #334155; background:rgba(234,84,85,0.05);"
        : "border-bottom:1px solid #334155;";

    html += `<tr style="${rowStyle}">
      <td style="padding:10px; text-align:center;">${i + 1}</td>
      <td style="padding:10px; font-weight:${l.da_doc == 0 ? "bold" : "normal"}; color:#fff;">
        ${l.ho_ten}
      </td>
      <td style="padding:10px; color:#74b9ff;">${l.email}</td>
      <td style="padding:10px; color:#cbd5e1;">${l.tieu_de || "--"}</td>
      <td style="padding:10px; text-align:center; font-size:12px;">${ngay}</td>
      <td style="padding:10px; text-align:center;">${badge}</td>
      <td style="padding:10px; text-align:center;">
        <i class="fa fa-eye" onclick="xemChiTietLienHe(${l.id})"
          style="color:#74b9ff; cursor:pointer; margin-right:10px; font-size:15px;" title="Xem chi tiết"></i>
        <i class="fa fa-check" onclick="danhDauDaDoc(${l.id})"
          style="color:#28c76f; cursor:pointer; margin-right:10px; font-size:15px;" title="Đánh dấu đã đọc"></i>
        <i class="fa fa-trash" onclick="xoaLienHe(${l.id})"
          style="color:#ea5455; cursor:pointer; font-size:15px;" title="Xóa"></i>
      </td>
    </tr>`;
  });

  html += `</tbody></table>`;
  tc.innerHTML = html;
}

// Tìm kiếm trong bảng
function locLienHe(text) {
  var trs = document.getElementById("tableLienHe").querySelectorAll("tbody tr");
  trs.forEach(function (tr) {
    var content = tr.textContent.toLowerCase();
    tr.style.display = content.includes(text.toLowerCase()) ? "" : "none";
  });
}

// Xem chi tiết
async function xemChiTietLienHe(id) {
  try {
    const res = await fetch("/api/lienhe");
    const list = await res.json();
    const l = list.find(function (x) {
      return x.id == id;
    });
    if (!l) return;

    var ngay = new Date(l.ngay_gui).toLocaleString("vi-VN");

    document.getElementById("popupLienHeContent").innerHTML = `
      <h3 style="color:#ff9f43; margin-bottom:20px;">
        <i class="fa fa-envelope"></i> Chi Tiết Liên Hệ
      </h3>
      <div style="background:#0f172a; border-radius:8px; padding:15px; margin-bottom:15px;">
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
          <div>
            <p style="color:#64748b; font-size:12px;">HỌ TÊN</p>
            <p style="color:#fff; font-weight:bold;">${l.ho_ten}</p>
          </div>
          <div>
            <p style="color:#64748b; font-size:12px;">EMAIL</p>
            <p style="color:#74b9ff;">${l.email}</p>
          </div>
          <div>
            <p style="color:#64748b; font-size:12px;">SĐT</p>
            <p style="color:#fff;">${l.sdt || "Không có"}</p>
          </div>
          <div>
            <p style="color:#64748b; font-size:12px;">NGÀY GỬI</p>
            <p style="color:#fff;">${ngay}</p>
          </div>
        </div>
      </div>
      <div style="background:#0f172a; border-radius:8px; padding:15px; margin-bottom:15px;">
        <p style="color:#64748b; font-size:12px; margin-bottom:8px;">TIÊU ĐỀ</p>
        <p style="color:#ff9f43; font-weight:bold;">${l.tieu_de || "Không có tiêu đề"}</p>
      </div>
      <div style="background:#0f172a; border-radius:8px; padding:15px; margin-bottom:20px;">
        <p style="color:#64748b; font-size:12px; margin-bottom:8px;">NỘI DUNG</p>
        <p style="color:#fff; line-height:1.8; white-space:pre-wrap;">${l.noi_dung}</p>
      </div>
      <div style="display:flex; gap:10px;">
        <a href="mailto:${l.email}?subject=Re: ${l.tieu_de || ""}"
          style="padding:10px 20px; background:#288ad6; color:#fff; border-radius:4px;
          text-decoration:none; font-weight:600;">
          <i class="fa fa-reply"></i> Trả lời Email
        </a>
        <button onclick="danhDauDaDoc(${l.id}); document.getElementById('popupLienHe').style.display='none';"
          style="padding:10px 20px; background:#28c76f; color:#fff; border:none;
          border-radius:4px; cursor:pointer; font-weight:600;">
          <i class="fa fa-check"></i> Đánh dấu đã đọc
        </button>
      </div>`;

    document.getElementById("popupLienHe").style.display = "flex";

    // Tự động đánh dấu đã đọc khi xem
    if (l.da_doc == 0) danhDauDaDoc(id);
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

async function danhDauDaDoc(id) {
  try {
    await fetch("/api/lienhe/" + id + "/dadoc", { method: "PUT" });
    taiDanhSachLienHe();
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

async function docTatCa() {
  try {
    const res = await fetch("/api/lienhe");
    const list = await res.json();
    var chuaDoc = list.filter(function (l) {
      return l.da_doc == 0;
    });
    for (var l of chuaDoc) {
      await fetch("/api/lienhe/" + l.id + "/dadoc", { method: "PUT" });
    }
    taiDanhSachLienHe();
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

async function xoaLienHe(id) {
  if (!confirm("Xác nhận xóa tin nhắn này?")) return;
  try {
    const res = await fetch("/api/lienhe/" + id, { method: "DELETE" });
    const result = await res.json();
    alert(result.message);
    taiDanhSachLienHe();
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}
// ===== THÔNG TIN CÔNG TY =====
async function taiThongTinCongTy() {
  try {
    var res = await fetch("/api/noidung/lienhe_congty");
    var data = await res.json();
    var ct = JSON.parse(data.noi_dung);
    document.getElementById("ct_ten").value = ct.ten || "";
    document.getElementById("ct_diachi").value = ct.diachi || "";
    document.getElementById("ct_telephone").value = ct.telephone || "";
    document.getElementById("ct_hotline").value = ct.hotline || "";
    document.getElementById("ct_email").value = ct.email || "";
    document.getElementById("ct_mst").value = ct.mst || "";
    document.getElementById("ct_sotk").value = ct.sotk || "";
    document.getElementById("ct_nganhang").value = ct.nganhang || "";
  } catch (e) {
    console.log("Chưa có thông tin công ty");
  }
}

async function luuThongTinCongTy() {
  var ct = {
    ten: document.getElementById("ct_ten").value.trim(),
    diachi: document.getElementById("ct_diachi").value.trim(),
    telephone: document.getElementById("ct_telephone").value.trim(),
    hotline: document.getElementById("ct_hotline").value.trim(),
    email: document.getElementById("ct_email").value.trim(),
    mst: document.getElementById("ct_mst").value.trim(),
    sotk: document.getElementById("ct_sotk").value.trim(),
    nganhang: document.getElementById("ct_nganhang").value.trim(),
  };
  try {
    var res = await fetch("/api/noidung/lienhe_congty", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ noi_dung: JSON.stringify(ct) }),
    });
    var data = await res.json();
    alert(data.message || "Lưu thành công!");
  } catch (e) {
    alert("Lỗi lưu!");
  }
}

// ===== GIỚI THIỆU =====
async function taiGioiThieu() {
  try {
    var res = await fetch("/api/noidung/gioithieu");
    var data = await res.json();
    document.getElementById("noiDungGioiThieu").value = data.noi_dung || "";
  } catch (e) {
    console.log("Chưa có nội dung giới thiệu");
  }
}

async function luuGioiThieu() {
  var nd = document.getElementById("noiDungGioiThieu").value;
  try {
    var res = await fetch("/api/noidung/gioithieu", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ noi_dung: nd }),
    });
    var data = await res.json();
    alert(data.message || "Lưu thành công!");
  } catch (e) {
    alert("Lỗi lưu!");
  }
}

function xemTruocGioiThieu() {
  var nd = document.getElementById("noiDungGioiThieu").value;
  var div = document.getElementById("xemTruocDiv");
  var ndDiv = document.getElementById("xemTruocNoiDung");
  if (div.style.display === "none") {
    ndDiv.innerHTML = nd;
    div.style.display = "block";
  } else {
    div.style.display = "none";
  }
}

async function capNhatSelectHangBaoHanh(idSelect) {
  var sel = document.getElementById(idSelect);
  if (!sel) return;

  // Lấy danh sách hãng từ API
  try {
    const res = await fetch("/api/hang");
    const list = await res.json();

    var s = '<option value="">-- Chọn hãng --</option>';
    list.forEach(function (h) {
      s += `<option value="${h.ten_hang}">${h.ten_hang}</option>`;
    });
    sel.innerHTML = s;
  } catch (e) {
    // Fallback: lấy từ list_products nếu API lỗi
    var dsHang = [...new Set(list_products.map((p) => p.company))].sort();
    var s = '<option value="">-- Chọn hãng --</option>';
    dsHang.forEach(function (h) {
      s += `<option value="${h}">${h}</option>`;
    });
    sel.innerHTML = s;
  }
}

// ==================== PHỤ KIỆN KÈM THEO ====================
var _openTabOldPK = openTab;
openTab = function (nameTab) {
  if (nameTab === "Phụ Kiện") {
    var main = document.getElementsByClassName("main")[0].children;
    for (var e of main) e.style.display = "none";
    document.querySelector(".phukien-admin").style.display = "block";
    taiDanhSachPhuKien();
    taiHangChoPhuKien();
    var title = document.getElementById("pageTitle");
    if (title) title.textContent = "Phụ kiện kèm theo";
    return;
  }
  _openTabOldPK(nameTab);
};

// Load danh sách hãng vào select
async function taiHangChoPhuKien() {
  try {
    const res = await fetch("/api/hang");
    const list = await res.json();
    var sel = document.getElementById("pk_hang");
    var s = '<option value="">-- Chọn hãng --</option>';
    list.forEach(function (h) {
      s += `<option value="${h.ten_hang}">${h.ten_hang}</option>`;
    });
    sel.innerHTML = s;
  } catch (e) {
    // Fallback từ list_products
    var dsHang = [...new Set(list_products.map((p) => p.company))].sort();
    var sel = document.getElementById("pk_hang");
    var s = '<option value="">-- Chọn hãng --</option>';
    dsHang.forEach(function (h) {
      s += `<option value="${h}">${h}</option>`;
    });
    sel.innerHTML = s;
  }
}

// Thêm tag phụ kiện từ input
function themPhuKienTag() {
  var inp = document.getElementById("pk_input_them");
  var ten = inp.value.trim();
  if (!ten) return;
  _themTag(ten);
  inp.value = "";
  inp.focus();
}

// Thêm nhanh phụ kiện
function themNhanhPhuKien(ten) {
  _themTag(ten);
}

// Hàm nội bộ thêm tag
function _themTag(ten) {
  // Kiểm tra đã có chưa
  var danhSach = _layDanhSach();
  if (danhSach.includes(ten)) return;

  var container = document.getElementById("pk_tags");
  var tag = document.createElement("span");
  tag.style.cssText = `
    background:#288ad6; color:#fff; padding:5px 10px;
    border-radius:20px; font-size:13px; display:inline-flex;
    align-items:center; gap:6px;
  `;
  tag.innerHTML = `${ten} <i class="fa fa-times" style="cursor:pointer;"
    onclick="this.parentElement.remove(); _capNhatDanhSach()"></i>`;
  container.appendChild(tag);
  _capNhatDanhSach();
}

// Lấy danh sách phụ kiện hiện tại
function _layDanhSach() {
  var val = document.getElementById("pk_danh_sach").value;
  return val
    ? val
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
}

function _capNhatDanhSach() {
  var tags = document.getElementById("pk_tags").querySelectorAll("span");
  var list = [];
  tags.forEach(function (tag) {
    var clone = tag.cloneNode(true);
    // Xóa icon fa-times trước khi lấy text
    var icon = clone.querySelector("i");
    if (icon) icon.remove();
    var text = clone.textContent.trim();
    if (text) list.push(text);
  });
  document.getElementById("pk_danh_sach").value = list.join(",");
}

// Tải danh sách phụ kiện
async function taiDanhSachPhuKien() {
  try {
    const res = await fetch(window.location.origin + "/api/phukien?admin=1");
    const list = await res.json();
    hienThiTablePhuKien(list);
  } catch (e) {
    console.error("Lỗi tải phụ kiện:", e);
  }
}

function hienThiTablePhuKien(list) {
  var tc = document.getElementById("tablePhuKien");
  if (!tc) return;

  if (list.length === 0) {
    tc.innerHTML = `<p style="color:#64748b; text-align:center; padding:20px;">
      Chưa có phụ kiện nào được cấu hình.
    </p>`;
    return;
  }

  var html = `<table style="width:100%; border-collapse:collapse; color:#fff; font-size:13px;">
    <thead>
      <tr style="background:#0f172a;">
        <th style="padding:10px;">STT</th>
        <th style="padding:10px;">Hãng</th>
        <th style="padding:10px;">Phụ kiện kèm theo</th>
        <th style="padding:10px; text-align:center;">Trạng thái</th>
        <th style="padding:10px; text-align:center;">Hành động</th>
      </tr>
    </thead><tbody>`;

  list.forEach(function (p, i) {
    var badge =
      p.trang_thai == 1
        ? `<span style="background:#28c76f;color:#fff;padding:3px 8px;border-radius:20px;font-size:11px;">Hiện</span>`
        : `<span style="background:#ea5455;color:#fff;padding:3px 8px;border-radius:20px;font-size:11px;">Ẩn</span>`;

    // Hiển thị danh sách phụ kiện dạng tag
    var dsPK = p.danh_sach.split(",").map(function (s) {
      return s.trim();
    });
    var tagHtml = dsPK
      .map(function (pk) {
        return `<span style="background:#334155; color:#fff; padding:3px 8px;
        border-radius:20px; font-size:11px; margin:2px; display:inline-block;">
        ${pk}
      </span>`;
      })
      .join("");

    html += `<tr style="border-bottom:1px solid #334155;">
      <td style="padding:10px; text-align:center;">${i + 1}</td>
      <td style="padding:10px; color:#ff9f43; font-weight:bold;">${p.ten_hang}</td>
      <td style="padding:10px;">${tagHtml}</td>
      <td style="padding:10px; text-align:center;">${badge}</td>
      <td style="padding:10px; text-align:center;">
        <i class="fa fa-pencil" onclick="suaPhuKien(${p.id})"
          style="color:#ff9f43; cursor:pointer; margin-right:10px; font-size:15px;"></i>
        <i class="fa fa-trash" onclick="xoaPhuKien(${p.id}, '${p.ten_hang}')"
          style="color:#ea5455; cursor:pointer; font-size:15px;"></i>
      </td>
    </tr>`;
  });

  html += `</tbody></table>`;
  tc.innerHTML = html;
}

async function luuPhuKien() {
  var id = document.getElementById("editPhuKienId").value;
  var hang = document.getElementById("pk_hang").value;
  var dsList = document.getElementById("pk_danh_sach").value.trim();

  if (!hang) {
    alert("Vui lòng chọn hãng!");
    return;
  }
  if (!dsList) {
    alert("Vui lòng thêm ít nhất 1 phụ kiện!");
    return;
  }

  var data = {
    ten_hang: hang,
    danh_sach: dsList,
    trang_thai: parseInt(document.getElementById("pk_trangthai").value),
  };

  try {
    var url = id == -1 ? "/api/phukien" : "/api/phukien/" + id;
    var method = id == -1 ? "POST" : "PUT";
    const res = await fetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    if (!res.ok) {
      alert(result.message);
      return;
    }
    alert(result.message);
    huyPhuKien();
    taiDanhSachPhuKien();
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

async function suaPhuKien(id) {
  try {
    const res = await fetch("/api/phukien?admin=1");
    const list = await res.json();
    const p = list.find(function (x) {
      return x.id == id;
    });
    if (!p) return;

    document.getElementById("editPhuKienId").value = p.id;
    document.getElementById("pk_hang").value = p.ten_hang;
    document.getElementById("pk_trangthai").value = p.trang_thai;

    // Reset tags rồi điền lại
    document.getElementById("pk_tags").innerHTML = "";
    document.getElementById("pk_danh_sach").value = "";
    p.danh_sach.split(",").forEach(function (pk) {
      _themTag(pk.trim());
    });

    document.getElementById("formPhuKienTitle").innerHTML =
      '<i class="fa fa-pencil"></i> Sửa Phụ Kiện: ' + p.ten_hang;
    document.getElementById("btnHuyPhuKien").style.display = "inline-block";
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

async function xoaPhuKien(id, hang) {
  if (!confirm("Xác nhận xóa phụ kiện của hãng: " + hang + "?")) return;
  try {
    const res = await fetch("/api/phukien/" + id, { method: "DELETE" });
    const result = await res.json();
    alert(result.message);
    taiDanhSachPhuKien();
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

function huyPhuKien() {
  document.getElementById("editPhuKienId").value = "-1";
  document.getElementById("pk_hang").value = "";
  document.getElementById("pk_tags").innerHTML = "";
  document.getElementById("pk_danh_sach").value = "";
  document.getElementById("pk_trangthai").value = "1";
  document.getElementById("formPhuKienTitle").innerHTML =
    '<i class="fa fa-plus"></i> Thêm Phụ Kiện';
  document.getElementById("btnHuyPhuKien").style.display = "none";
}

// ==================== KHUYẾN MÃI ====================
var _openTabOldKM = openTab;
openTab = function (nameTab) {
  if (nameTab === "Khuyến Mãi") {
    var main = document.getElementsByClassName("main")[0].children;
    for (var e of main) e.style.display = "none";
    document.querySelector(".khuyenmai-admin").style.display = "block";
    taiDanhSachKhuyenMai();
    taiHangChoKhuyenMai();
    var title = document.getElementById("pageTitle");
    if (title) title.textContent = "Quản lý khuyến mãi";
    return;
  }
  _openTabOldKM(nameTab);
};

async function taiHangChoKhuyenMai() {
  try {
    const res = await fetch("/api/hang");
    const list = await res.json();
    var sel = document.getElementById("km_hang");
    var s = '<option value="">-- Chọn hãng --</option>';
    list.forEach(function (h) {
      s += `<option value="${h.ten_hang}">${h.ten_hang}</option>`;
    });
    sel.innerHTML = s;
  } catch (e) {
    var dsHang = [...new Set(list_products.map((p) => p.company))].sort();
    var sel = document.getElementById("km_hang");
    var s = '<option value="">-- Chọn hãng --</option>';
    dsHang.forEach(function (h) {
      s += `<option value="${h}">${h}</option>`;
    });
    sel.innerHTML = s;
  }
}

// Tự động điền mô tả mẫu theo loại KM
function capNhatMoTaMau() {
  var loai = document.getElementById("km_loai").value;
  var giatri = document.getElementById("km_giatri").value;
  var moTaMau = {
    tragop:
      "Khách hàng có thể mua trả góp với lãi suất " +
      (giatri || "0%") +
      " trong 6 tháng.",
    giamgia:
      "Khách hàng được giảm " +
      (giatri || "500.000đ") +
      " khi mua trực tiếp tại cửa hàng.",
    giareonline:
      "Giảm " +
      (giatri || "1.000.000đ") +
      " khi mua online bằng thẻ VPBank hoặc SMS.",
    moiramat:
      "Sản phẩm mới ra mắt. Khách hàng được thử máy miễn phí và đổi trả trong 2 tháng.",
  };
  document.getElementById("km_mota").placeholder = moTaMau[loai] || "";
}

async function taiDanhSachKhuyenMai() {
  try {
    const res = await fetch(window.location.origin + "/api/khuyenmai?admin=1");
    const list = await res.json();
    hienThiTableKhuyenMai(list);
  } catch (e) {
    console.error("Lỗi tải khuyến mãi:", e);
  }
}

function hienThiTableKhuyenMai(list) {
  var tc = document.getElementById("tableKhuyenMai");
  if (!tc) return;

  if (list.length === 0) {
    tc.innerHTML = `<p style="color:#64748b; text-align:center; padding:20px;">
      Chưa có khuyến mãi nào.
    </p>`;
    return;
  }

  var labelLoai = {
    tragop: "💳 Trả góp",
    giamgia: "🏷️ Giảm giá",
    giareonline: "🛒 Giá rẻ online",
    moiramat: "🆕 Mới ra mắt",
  };

  var html = `<table style="width:100%; border-collapse:collapse; color:#fff; font-size:13px;">
    <thead>
      <tr style="background:#0f172a;">
        <th style="padding:10px;">STT</th>
        <th style="padding:10px;">Hãng</th>
        <th style="padding:10px;">Loại KM</th>
        <th style="padding:10px; text-align:center;">Giá trị</th>
        <th style="padding:10px; text-align:center;">Hạn KM</th>
        <th style="padding:10px; text-align:center;">Trạng thái</th>
        <th style="padding:10px; text-align:center;">Hành động</th>
      </tr>
    </thead><tbody>`;

  list.forEach(function (k, i) {
    var badge =
      k.trang_thai == 1
        ? `<span style="background:#28c76f;color:#fff;padding:3px 8px;border-radius:20px;font-size:11px;">Hiện</span>`
        : `<span style="background:#ea5455;color:#fff;padding:3px 8px;border-radius:20px;font-size:11px;">Ẩn</span>`;

    var hanKM = k.ngay_ket_thuc
      ? new Date(k.ngay_ket_thuc).toLocaleDateString("vi-VN")
      : "Không giới hạn";

    var daHetHan = k.ngay_ket_thuc && new Date(k.ngay_ket_thuc) < new Date();
    var hanHtml = daHetHan
      ? `<span style="color:#ea5455;">${hanKM} (Hết hạn)</span>`
      : `<span style="color:#28c76f;">${hanKM}</span>`;

    html += `<tr style="border-bottom:1px solid #334155;">
      <td style="padding:10px; text-align:center;">${i + 1}</td>
      <td style="padding:10px; color:#ff9f43; font-weight:bold;">${k.ten_hang}</td>
      <td style="padding:10px;">${labelLoai[k.loai_km] || k.loai_km}</td>
      <td style="padding:10px; text-align:center; color:#28c76f; font-weight:bold;">
        ${k.gia_tri || "--"}
      </td>
      <td style="padding:10px; text-align:center;">${hanHtml}</td>
      <td style="padding:10px; text-align:center;">${badge}</td>
      <td style="padding:10px; text-align:center;">
        <i class="fa fa-pencil" onclick="suaKhuyenMai(${k.id})"
          style="color:#ff9f43; cursor:pointer; margin-right:10px; font-size:15px;"></i>
        <i class="fa fa-trash" onclick="xoaKhuyenMai(${k.id}, '${k.ten_hang}')"
          style="color:#ea5455; cursor:pointer; font-size:15px;"></i>
      </td>
    </tr>`;
  });

  html += `</tbody></table>`;
  tc.innerHTML = html;
}

async function luuKhuyenMai() {
  var id = document.getElementById("editKhuyenMaiId").value;
  var hang = document.getElementById("km_hang").value;
  var loai = document.getElementById("km_loai").value;
  if (!hang) {
    alert("Vui lòng chọn hãng!");
    return;
  }
  if (!loai) {
    alert("Vui lòng chọn loại khuyến mãi!");
    return;
  }

  var data = {
    ten_hang: hang,
    loai_km: loai,
    gia_tri: document.getElementById("km_giatri").value.trim() || null,
    mo_ta: document.getElementById("km_mota").value.trim() || null,
    ngay_bat_dau: document.getElementById("km_ngaybatdau").value || null,
    ngay_ket_thuc: document.getElementById("km_ngayketthuc").value || null,
    trang_thai: parseInt(document.getElementById("km_trangthai").value),
  };

  try {
    var url = id == -1 ? "/api/khuyenmai" : "/api/khuyenmai/" + id;
    var method = id == -1 ? "POST" : "PUT";
    const res = await fetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    if (!res.ok) {
      alert(result.message);
      return;
    }
    alert(result.message);
    huyKhuyenMai();
    taiDanhSachKhuyenMai();
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

async function suaKhuyenMai(id) {
  try {
    const res = await fetch("/api/khuyenmai/" + id);
    const k = await res.json();
    document.getElementById("editKhuyenMaiId").value = k.id;
    document.getElementById("km_hang").value = k.ten_hang;
    document.getElementById("km_loai").value = k.loai_km;
    document.getElementById("km_giatri").value = k.gia_tri || "";
    document.getElementById("km_mota").value = k.mo_ta || "";
    document.getElementById("km_ngaybatdau").value = k.ngay_bat_dau
      ? k.ngay_bat_dau.split("T")[0]
      : "";
    document.getElementById("km_ngayketthuc").value = k.ngay_ket_thuc
      ? k.ngay_ket_thuc.split("T")[0]
      : "";
    document.getElementById("km_trangthai").value = k.trang_thai;
    document.getElementById("formKhuyenMaiTitle").innerHTML =
      '<i class="fa fa-pencil"></i> Sửa Khuyến Mãi: ' + k.ten_hang;
    document.getElementById("btnHuyKhuyenMai").style.display = "inline-block";
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

async function xoaKhuyenMai(id, hang) {
  if (!confirm("Xác nhận xóa khuyến mãi của hãng: " + hang + "?")) return;
  try {
    const res = await fetch("/api/khuyenmai/" + id, { method: "DELETE" });
    const result = await res.json();
    alert(result.message);
    taiDanhSachKhuyenMai();
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

function huyKhuyenMai() {
  document.getElementById("editKhuyenMaiId").value = "-1";
  document.getElementById("km_hang").value = "";
  document.getElementById("km_loai").value = "tragop";
  document.getElementById("km_giatri").value = "";
  document.getElementById("km_mota").value = "";
  document.getElementById("km_ngaybatdau").value = "";
  document.getElementById("km_ngayketthuc").value = "";
  document.getElementById("km_trangthai").value = "1";
  document.getElementById("formKhuyenMaiTitle").innerHTML =
    '<i class="fa fa-plus"></i> Thêm Khuyến Mãi';
  document.getElementById("btnHuyKhuyenMai").style.display = "none";
}

// ==================== THÔNG TIN CÔNG TY ====================
var _openTabOldCty = openTab;
openTab = function (nameTab) {
  if (nameTab === "Thông Tin Công Ty") {
    var main = document.getElementsByClassName("main")[0].children;
    for (var e of main) e.style.display = "none";
    document.querySelector(".thongtincty-admin").style.display = "block";
    taiThongTinCty();
    var title = document.getElementById("pageTitle");
    if (title) title.textContent = "Thông tin công ty";
    return;
  }
  _openTabOldCty(nameTab);
};

async function taiThongTinCty() {
  try {
    const res = await fetch("/api/thongtincty");
    if (!res.ok) return;
    const d = await res.json();

    document.getElementById("cty_ten").value = d.ten_cty || "";
    document.getElementById("cty_diachi").value = d.dia_chi || "";
    document.getElementById("cty_telephone").value = d.telephone || "";
    document.getElementById("cty_hotline").value = d.hotline || "";
    document.getElementById("cty_email").value = d.email || "";
    document.getElementById("cty_website").value = d.website || "";
    document.getElementById("cty_masothue").value = d.ma_so_thue || "";
    document.getElementById("cty_sotk").value = d.so_tk || "";
    document.getElementById("cty_nganhang").value = d.ngan_hang || "";
    document.getElementById("cty_mota").value = d.mo_ta || "";
    document.getElementById("cty_googlemaps").value = d.google_maps || "";

    capNhatPreview(d);
  } catch (e) {
    console.error("Lỗi tải thông tin công ty:", e);
  }
}

function capNhatPreview(d) {
  document.getElementById("previewThongTinCty").innerHTML = `
    <p><strong style="color:#ff9f43;">${d.ten_cty || "--"}</strong></p>
    <p><i class="fa fa-map-marker" style="color:#74b9ff;"></i> <strong>Địa chỉ:</strong> ${d.dia_chi || "--"}</p>
    <p><i class="fa fa-phone" style="color:#74b9ff;"></i> <strong>Telephone:</strong> ${d.telephone || "--"}</p>
    <p><i class="fa fa-phone" style="color:#28c76f;"></i> <strong>Hotline:</strong> ${d.hotline || "--"}</p>
    <p><i class="fa fa-envelope" style="color:#74b9ff;"></i> <strong>Email:</strong> ${d.email || "--"}</p>
    <p><i class="fa fa-globe" style="color:#74b9ff;"></i> <strong>Website:</strong> ${d.website || "--"}</p>
    <p><i class="fa fa-id-card" style="color:#74b9ff;"></i> <strong>Mã số thuế:</strong> ${d.ma_so_thue || "--"}</p>
    <p><i class="fa fa-bank" style="color:#74b9ff;"></i> <strong>Số TK:</strong> ${d.so_tk || "--"}</p>
    <p><i class="fa fa-bank" style="color:#74b9ff;"></i> <strong>Ngân hàng:</strong> ${d.ngan_hang || "--"}</p>
    ${d.mo_ta ? `<hr style="border-color:#334155; margin:10px 0;"><p style="font-style:italic;">${d.mo_ta}</p>` : ""}
  `;
}

async function luuThongTinCty() {
  var data = {
    ten_cty: document.getElementById("cty_ten").value.trim(),
    dia_chi: document.getElementById("cty_diachi").value.trim(),
    telephone: document.getElementById("cty_telephone").value.trim(),
    hotline: document.getElementById("cty_hotline").value.trim(),
    email: document.getElementById("cty_email").value.trim(),
    website: document.getElementById("cty_website").value.trim(),
    ma_so_thue: document.getElementById("cty_masothue").value.trim(),
    so_tk: document.getElementById("cty_sotk").value.trim(),
    ngan_hang: document.getElementById("cty_nganhang").value.trim(),
    google_maps: document.getElementById("cty_googlemaps").value.trim() || null,
    mo_ta: document.getElementById("cty_mota").value.trim() || null,
  };

  if (!data.ten_cty) {
    alert("Vui lòng nhập tên công ty!");
    return;
  }

  try {
    const res = await fetch("/api/thongtincty", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    if (!res.ok) {
      alert(result.message);
      return;
    }
    alert(result.message);
    capNhatPreview(data);
  } catch (e) {
    alert("Lỗi: " + e.message);
  }
}

// ========== QUẢN LÝ HÃNG & MODEL KHI THÊM SẢN PHẨM ==========

// Load danh sách hãng từ DB vào dropdown
async function taiDanhSachHangChoForm() {
  try {
    var res = await fetch("/api/hang");
    var dsHang = await res.json();

    var selHang = document.getElementById("chonHangThem");
    if (!selHang) return;

    selHang.innerHTML = '<option value="">-- Chọn hãng --</option>';
    dsHang.forEach(function (h) {
      selHang.innerHTML += `<option value="${h.ten_hang}">${h.ten_hang}</option>`;
    });
  } catch (e) {
    console.error("Lỗi tải hãng:", e);
  }
}

// Khi chọn hãng → load model theo hãng đó
async function taiModelTheoHang(tenHang) {
  var selModel = document.getElementById("chonModelThem");
  if (!selModel) return;

  // Reset model
  selModel.innerHTML = '<option value="">-- Đang tải... --</option>';

  if (!tenHang) {
    selModel.innerHTML = '<option value="">-- Chọn hãng trước --</option>';
    return;
  }

  try {
    var res = await fetch("/api/model?hang=" + encodeURIComponent(tenHang));
    var dsModel = await res.json();

    if (dsModel.length === 0) {
      selModel.innerHTML = '<option value="">-- Chưa có model nào --</option>';
      return;
    }

    selModel.innerHTML = '<option value="">-- Chọn model --</option>';
    dsModel.forEach(function (m) {
      // Lưu toàn bộ thông số vào data-specs
      selModel.innerHTML += `<option value="${m.id_model}" 
        data-specs='${JSON.stringify(m).replace(/'/g, "&apos;")}'>
        ${m.ten_model}
      </option>`;
    });
  } catch (e) {
    selModel.innerHTML = '<option value="">-- Lỗi tải model --</option>';
    console.error("Lỗi tải model:", e);
  }
}

// Khi chọn model → tự động điền thông số
function dienThongSoTuModel(selectEl) {
  var option = selectEl.options[selectEl.selectedIndex];
  if (!option || !option.dataset.specs) {
    // Xóa trắng các ô nếu không chọn
    xoaThongSoForm();
    return;
  }

  try {
    var specs = JSON.parse(option.dataset.specs.replace(/&apos;/g, "'"));

    // Điền vào các ô input
    var setValue = function (id, val) {
      var el = document.getElementById(id);
      if (el) el.value = val || "";
    };

    setValue("them_kichthuoc", specs.kich_thuoc);
    setValue("them_congnghe", specs.cong_nghe_mh);
    setValue("them_camsau", specs.cam_sau);
    setValue("them_camtruoc", specs.cam_truoc);
    setValue("them_chipset", specs.chipset);
    setValue("them_bonho", specs.bo_nho);
    setValue("them_pin", specs.pin);
    setValue("them_hdh", specs.he_dieu_hanh);
    setValue("them_dpg", specs.do_phan_giai);
    setValue("them_tinhnang", specs.tinh_nang_mh);

    // Tự động điền tên sản phẩm theo model được chọn
    var tenInput = document.getElementById("them_tensp");
    if (tenInput) {
      tenInput.value = specs.ten_model;
    }

    // Tự động tạo mã sản phẩm
    var hangSelect = document.getElementById("chonHangThem");
    if (hangSelect && hangSelect.value) {
      autoMaSanPham(hangSelect.value);
    }
  } catch (e) {
    console.error("Lỗi đọc thông số:", e);
  }
}

// Xóa trắng các ô thông số
function xoaThongSoForm() {
  var ids = [
    "them_kichthuoc",
    "them_congnghe",
    "them_camsau",
    "them_camtruoc",
    "them_chipset",
    "them_bonho",
    "them_pin",
    "them_hdh",
    "them_dpg",
    "them_tinhnang",
  ];
  ids.forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.value = "";
  });
}
