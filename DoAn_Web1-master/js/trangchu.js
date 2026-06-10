// Chuyển đổi sản phẩm từ DB sang định dạng cũ
function chuyenDoiSanPham(sp) {
  return {
    masp: sp.masp,
    name: sp.tensp,
    company: sp.ten_hang,
    img: sp.hinhanh || "img/default.jpg",
    price: sp.gia
      ? sp.gia.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")
      : "0",
    star: sp.so_sao || 0,
    rateCount: sp.so_danh_gia || 0,
    soLuongTon: sp.so_luong_ton || 0,
    promo: {
      name: sp.khuyen_mai_ten || "",
      value: sp.khuyen_mai_giatri || "",
    },
    detail: {
      screen: sp.kich_thuoc || "",
      os: sp.he_dieu_hanh || "",
      camara: sp.cam_sau || "",
      camaraFront: sp.cam_truoc || "",
      cpu: sp.chipset || "",
      ram: "",
      rom: sp.bo_nho || "",
      microUSB: sp.do_phan_giai || "",
      battery: sp.pin || "",
      congnghe: sp.cong_nghe_mh || "",
      tinhnang: sp.tinh_nang_mh || "",
    },
  };
}
var soLuongSanPhamMaxTrongMotTrang = 15;

var filtersFromUrl = {
  company: "",
  search: "",
  price: "",
  promo: "",
  star: "",
  page: "",
  sort: {
    by: "",
    type: "ascending",
  },
};
window.onload = async function () {
  // Tải sản phẩm từ DB
  try {
    const res = await fetch("/api/sanpham");
    const data = await res.json();
    list_products = data.map(chuyenDoiSanPham);
    localStorage.setItem("ListProducts", JSON.stringify(list_products));
  } catch (e) {
    console.error("Lỗi tải sản phẩm từ DB:", e);
  }

  khoiTao();

  // 1. Xử lý phần Banner (Chỉ chạy nếu có khung chứa owl-carousel)
  var bannerContainer = document.getElementsByClassName("owl-carousel")[0];
  if (bannerContainer) {
    // Tải banner từ DB
    try {
      const resBanner = await fetch("/api/banner");
      const listBannerDB = await resBanner.json();
      var countValidBanner = 0;

      for (var b of listBannerDB) {
        if (b.trangthai == 1) {
          addBanner(b.hinhanh, b.duong_dan_link || b.hinhanh);
          countValidBanner++;
        }
      }

      if (countValidBanner === 0) {
        addBanner("img/banners/banner0.gif", "img/banners/banner0.gif");
        var numBanner = 9;
        for (var i = 1; i <= numBanner; i++) {
          addBanner(
            "img/banners/banner" + i + ".png",
            "img/banners/banner" + i + ".png",
          );
        }
      }
    } catch (e) {
      console.error("Lỗi tải banner:", e);
      addBanner("img/banners/banner0.gif", "img/banners/banner0.gif");
    }
    // Khởi động Slider
    var owl = $(".owl-carousel");
    owl.owlCarousel({
      items: 1.5,
      margin: 100,
      center: true,
      loop: true,
      smartSpeed: 450,
      autoplay: true,
      autoplayTimeout: 3500,
    });
  }

  // 2. Autocomplete & Tags & Company (Chỉ chạy nếu có các thẻ tương ứng)
  var searchBox = document.getElementById("search-box");
  if (searchBox) {
    autocomplete(searchBox, list_products);
  }

  if (document.getElementsByClassName("tags")[0]) {
    var tags = ["Samsung", "iPhone", "Huawei", "Oppo", "Mobi"];
    for (var t of tags) addTags(t, "index.html?search=" + t);
  }

  if (document.getElementsByClassName("companyMenu")[0]) {
    var company = [
      "Apple.jpg",
      "Samsung.jpg",
      "Oppo.jpg",
      "Nokia.jpg",
      "Huawei.jpg",
      "Xiaomi.png",
      "Realme.png",
      "Vivo.jpg",
      "Philips.jpg",
      "Mobell.jpg",
      "Mobiistar.jpg",
      "Itel.jpg",
      "Coolpad.png",
      "HTC.jpg",
      "Motorola.jpg",
    ];
    for (var c of company)
      addCompany("img/company/" + c, c.slice(0, c.length - 4));
  }

  // 3. ⏩ KHỐI LOGIC ĐỔ SẢN PHẨM (Đã đưa vào onload để đợi HTML load xong)
  var containProducts = document.getElementsByClassName("contain-products")[0];
  if (containProducts) {
    var filters = getFilterFromURL();
    if (filters.length) {
      sanPhamPhanTich = phanTich_URL(filters, true);
      sanPhamPhanTrang = tinhToanPhanTrang(
        sanPhamPhanTich,
        filtersFromUrl.page || 1,
      );

      if (!sanPhamPhanTrang.length) alertNotHaveProduct(false);
      else addProductsFrom(sanPhamPhanTrang);

      containProducts.style.display = "";
    } else {
      var soLuong = window.innerWidth < 1200 ? 4 : 5;
      var yellow_red = ["#ff9c00", "#ec1f1f"];
      var blue = ["#42bcf4", "#004c70"];
      var green = ["#5de272", "#007012"];

      var div = document.getElementsByClassName("contain-khungSanPham")[0];
      if (div) {
        addKhungSanPham(
          "NỔI BẬT NHẤT",
          yellow_red,
          ["star=3", "sort=rateCount-decrease"],
          soLuong,
          div,
        );
        addKhungSanPham(
          "SẢN PHẨM MỚI",
          blue,
          ["promo=moiramat", "sort=rateCount-decrease"],
          soLuong,
          div,
        );
        addKhungSanPham(
          "TRẢ GÓP 0%",
          yellow_red,
          ["promo=tragop", "sort=rateCount-decrease"],
          soLuong,
          div,
        );
        addKhungSanPham(
          "GIÁ SỐC ONLINE",
          green,
          ["promo=giareonline", "sort=rateCount-decrease"],
          soLuong,
          div,
        );
        addKhungSanPham(
          "GIẢM GIÁ LỚN",
          yellow_red,
          ["promo=giamgia"],
          soLuong,
          div,
        );
        addKhungSanPham(
          "GIÁ RẺ CHO MỌI NHÀ",
          green,
          ["price=0-3000000", "sort=price"],
          soLuong,
          div,
        );
      }
    }

    // Thiết lập các bộ lọc giao diện trang chủ
    addPricesRange(0, 2000000);
    addPricesRange(2000000, 4000000);
    addPricesRange(4000000, 7000000);
    addPricesRange(7000000, 13000000);
    addPricesRange(13000000, 0);

    addPromotion("giamgia");
    addPromotion("tragop");
    addPromotion("moiramat");
    addPromotion("giareonline");

    addStarFilter(3);
    addStarFilter(4);
    addStarFilter(5);

    addSortFilter("ascending", "price", "Giá tăng dần");
    addSortFilter("decrease", "price", "Giá giảm dần");
    addSortFilter("ascending", "star", "Sao tăng dần");
    addSortFilter("decrease", "star", "Sao giảm dần");
    addSortFilter("ascending", "rateCount", "Đánh giá tăng dần");
    addSortFilter("decrease", "rateCount", "Đánh giá giảm dần");
    addSortFilter("ascending", "name", "Tên A-Z");
    addSortFilter("decrease", "name", "Tên Z-A");

    addAllChoosedFilter();
  }
};

// ================= CÁC HÀM XỬ LÝ ĐỊNH NGHĨA GIỮ NGUYÊN PHÍA DƯỚI ==================

function getFilterFromURL() {
  var fullLocation = window.location.href;
  fullLocation = decodeURIComponent(fullLocation);
  var dauHoi = fullLocation.split("?");

  if (dauHoi[1]) {
    var dauVa = dauHoi[1].split("&");
    return dauVa;
  }
  return [];
}

function phanTich_URL(filters, saveFilter) {
  var result = copyObject(list_products);

  for (var i = 0; i < filters.length; i++) {
    var dauBang = filters[i].split("=");

    switch (dauBang[0]) {
      case "search":
        dauBang[1] = dauBang[1].split("+").join(" ");
        result = timKiemTheoTen(result, dauBang[1]);
        if (saveFilter) filtersFromUrl.search = dauBang[1];
        break;

      case "price":
        if (saveFilter) filtersFromUrl.price = dauBang[1];
        var prices = dauBang[1].split("-");
        prices[1] = Number(prices[1]) || 1e10;
        result = timKiemTheoGiaTien(result, prices[0], prices[1]);
        break;

      case "company":
        result = timKiemTheoCongTySanXuat(result, dauBang[1]);
        if (saveFilter) filtersFromUrl.company = dauBang[1];
        break;

      case "star":
        result = timKiemTheoSoLuongSao(result, dauBang[1]);
        if (saveFilter) filtersFromUrl.star = dauBang[1];
        break;

      case "promo":
        result = timKiemTheoKhuyenMai(result, dauBang[1]);
        if (saveFilter) filtersFromUrl.promo = dauBang[1];
        break;

      case "page":
        if (saveFilter) filtersFromUrl.page = dauBang[1];
        break;

      case "sort":
        var s = dauBang[1].split("-");
        var tenThanhPhanCanSort = s[0];

        switch (tenThanhPhanCanSort) {
          case "price":
            if (saveFilter) filtersFromUrl.sort.by = "price";
            result.sort(function (a, b) {
              var giaA = parseInt(a.price.split(".").join(""));
              var giaB = parseInt(b.price.split(".").join(""));
              return giaA - giaB;
            });
            break;

          case "star":
            if (saveFilter) filtersFromUrl.sort.by = "star";
            result.sort(function (a, b) {
              return a.star - b.star;
            });
            break;

          case "rateCount":
            if (saveFilter) filtersFromUrl.sort.by = "rateCount";
            result.sort(function (a, b) {
              return a.rateCount - b.rateCount;
            });
            break;

          case "name":
            if (saveFilter) filtersFromUrl.sort.by = "name";
            result.sort(function (a, b) {
              return a.name.localeCompare(b.name);
            });
            break;
        }

        if (s[1] == "decrease") {
          if (saveFilter) filtersFromUrl.sort.type = "decrease";
          result.reverse();
        }
        break;
    }
  }
  return result;
}

function addProductsFrom(list, vitri, soluong) {
  var start = vitri || 0;
  var end = soluong ? start + soluong : list.length;
  for (var i = start; i < end; i++) {
    addProduct(list[i]);
  }
}

function clearAllProducts() {
  var prodDiv = document.getElementById("products");
  if (prodDiv) prodDiv.innerHTML = "";
}

function addKhungSanPham(tenKhung, color, filter, len, ele) {
  if (!ele) return;
  var gradient = `background-image: linear-gradient(120deg, ${color[0]} 0%, ${color[1]} 50%, ${color[0]} 100%);`;
  var borderColor = `border-color: ${color[0]}`;
  var borderA = `border-left: 2px solid ${color[0]}; border-right: 2px solid ${color[0]};`;

  var s = `<div class="khungSanPham" style="${borderColor}">
              <h3 class="tenKhung" style="${gradient}">* ${tenKhung} *</h3>
              <div class="listSpTrongKhung flexContain">`;

  var spResult = phanTich_URL(filter, false);
  if (spResult.length < len) len = spResult.length;

  for (var i = 0; i < len; i++) {
    s += addProduct(spResult[i], null, true);
  }

  s += ` </div>
          <a class="xemTatCa" href="index.html?${filter.join("&")}" style="${borderA}">
              Xem tất cả ${spResult.length} sản phẩm
          </a>
      </div> <hr>`;

  ele.innerHTML += s;
}

function themNutPhanTrang(soTrang, trangHienTai) {
  var divPhanTrang = document.getElementsByClassName("pagination")[0];
  if (!divPhanTrang) return;

  var k = createLinkFilter("remove", "page");
  if (k.indexOf("?") > 0) k += "&";
  else k += "?";

  divPhanTrang.innerHTML = "";

  if (trangHienTai > 1) {
    divPhanTrang.innerHTML = `<a href="${k}page=${trangHienTai - 1}"><i class="fa fa-angle-left"></i></a>`;
  }

  if (soTrang > 1) {
    for (var i = 1; i <= soTrang; i++) {
      if (i == trangHienTai) {
        divPhanTrang.innerHTML += `<a href="javascript:;" class="current">${i}</a>`;
      } else {
        divPhanTrang.innerHTML += `<a href="${k}page=${i}">${i}</a>`;
      }
    }
  }

  if (trangHienTai < soTrang) {
    divPhanTrang.innerHTML += `<a href="${k}page=${trangHienTai + 1}"><i class="fa fa-angle-right"></i></a>`;
  }
}

function tinhToanPhanTrang(list, vitriTrang) {
  var sanPhamDu = list.length % soLuongSanPhamMaxTrongMotTrang;
  var soTrang =
    parseInt(list.length / soLuongSanPhamMaxTrongMotTrang) +
    (sanPhamDu ? 1 : 0);
  var trangHienTai = parseInt(vitriTrang < soTrang ? vitriTrang : soTrang);

  themNutPhanTrang(soTrang, trangHienTai);
  var start = soLuongSanPhamMaxTrongMotTrang * (trangHienTai - 1);
  var temp = copyObject(list);

  return temp.splice(start, soLuongSanPhamMaxTrongMotTrang);
}

function timKiemTheoCongTySanXuat(list, tenCongTy, soluong) {
  var count,
    result = [];
  count = soluong < list.length ? soluong : list.length;

  for (var i = 0; i < list.length; i++) {
    if (list[i].company.toUpperCase().indexOf(tenCongTy.toUpperCase()) >= 0) {
      result.push(list[i]);
      count--;
      if (count <= 0) break;
    }
  }
  return result;
}

function timKiemTheoSoLuongSao(list, soLuongSaoToiThieu, soluong) {
  var count,
    result = [];
  count = soluong < list.length ? soluong : list.length;

  for (var i = 0; i < list.length; i++) {
    if (list[i].star >= soLuongSaoToiThieu) {
      result.push(list[i]);
      count--;
      if (count <= 0) break;
    }
  }
  return result;
}

function timKiemTheoGiaTien(list, giaMin, giaMax, soluong) {
  var count,
    result = [];
  count = soluong < list.length ? soluong : list.length;

  for (var i = 0; i < list.length; i++) {
    var gia = parseInt(list[i].price.split(".").join(""));
    if (gia >= giaMin && gia <= giaMax) {
      result.push(list[i]);
      count--;
      if (count <= 0) break;
    }
  }
  return result;
}

function timKiemTheoKhuyenMai(list, tenKhuyenMai, soluong) {
  var count,
    result = [];
  count = soluong < list.length ? soluong : list.length;

  for (var i = 0; i < list.length; i++) {
    if (list[i].promo.name == tenKhuyenMai) {
      result.push(list[i]);
      count--;
      if (count <= 0) break;
    }
  }
  return result;
}

function timKiemTheoRAM(list, luongRam, soluong) {
  var count,
    result = [];
  count = soluong < list.length ? soluong : list.length;

  for (var i = 0; i < list.length; i++) {
    if (parseInt(list[i].detail.ram) == luongRam) {
      result.push(list[i]);
      count--;
      if (count <= 0) break;
    }
  }
  return result;
}

function addChoosedFilter(type, textInside) {
  var link = createLinkFilter("remove", type);
  var tag_a = `<a href="${link}"><h3>${textInside} <i class="fa fa-close"></i> </h3></a>`;

  var divChoosedFilter = document.getElementsByClassName("choosedFilter")[0];
  if (divChoosedFilter) divChoosedFilter.innerHTML += tag_a;

  var deleteAll = document.getElementById("deleteAllFilter");
  if (deleteAll) {
    deleteAll.style.display = "block";
    deleteAll.href = window.location.href.split("?")[0];
  }
}

function addAllChoosedFilter() {
  if (filtersFromUrl.company != "")
    addChoosedFilter("company", filtersFromUrl.company);
  if (filtersFromUrl.search != "")
    addChoosedFilter("search", '"' + filtersFromUrl.search + '"');
  if (filtersFromUrl.price != "") {
    var prices = filtersFromUrl.price.split("-");
    addChoosedFilter("price", priceToString(prices[0], prices[1]));
  }
  if (filtersFromUrl.promo != "")
    addChoosedFilter("promo", promoToString(filtersFromUrl.promo));
  if (filtersFromUrl.star != "")
    addChoosedFilter("star", starToString(filtersFromUrl.star));
  if (filtersFromUrl.sort.by != "") {
    var sortBy = sortToString(filtersFromUrl.sort.by);
    var kieuSapXep =
      filtersFromUrl.sort.type == "decrease" ? "giảm dần" : "tăng dần";
    addChoosedFilter("sort", sortBy + kieuSapXep);
  }
}

function createLinkFilter(type, nameFilter, valueAdd) {
  var o = copyObject(filtersFromUrl);
  o.page = "";

  if (nameFilter == "sort") {
    if (type == "add") {
      o.sort.by = valueAdd.by;
      o.sort.type = valueAdd.type;
    } else if (type == "remove") {
      o.sort.by = "";
    }
  } else {
    if (type == "add") o[nameFilter] = valueAdd;
    else if (type == "remove") o[nameFilter] = "";
  }

  var link = "index.html";
  var h = false;

  for (var i in o) {
    if (i != "sort" && o[i]) {
      link += (h ? "&" : "?") + i + "=" + o[i];
      h = true;
    }
  }

  if (o.sort.by != "")
    link += (h ? "&" : "?") + "sort=" + o.sort.by + "-" + o.sort.type;
  return link;
}

function alertNotHaveProduct(coSanPham) {
  var thongbao = document.getElementById("khongCoSanPham");
  if (!thongbao) return;
  if (!coSanPham) {
    thongbao.style.width = "auto";
    thongbao.style.opacity = "1";
    thongbao.style.margin = "auto";
    thongbao.style.transitionDuration = "1s";
  } else {
    thongbao.style.width = "0";
    thongbao.style.opacity = "0";
    thongbao.style.margin = "0";
    thongbao.style.transitionDuration = "0s";
  }
}

function showLi(li) {
  if (!li) return;
  li.style.opacity = 1;
  li.style.width = "239px";
  li.style.borderWidth = "1px";
}

function hideLi(li) {
  if (!li) return;
  li.style.width = 0;
  li.style.opacity = 0;
  li.style.borderWidth = "0";
}

function getLiArray() {
  var ul = document.getElementById("products");
  if (!ul) return [];
  return ul.getElementsByTagName("li");
}

function getNameFromLi(li) {
  var a = li.getElementsByTagName("a")[0];
  var h3 = a.getElementsByTagName("h3")[0];
  return h3.innerHTML;
}

function filterProductsName(ele) {
  var filter = ele.value.toUpperCase();
  var listLi = getLiArray();
  var coSanPham = false;
  var soLuong = 0;

  for (var i = 0; i < listLi.length; i++) {
    if (
      getNameFromLi(listLi[i]).toUpperCase().indexOf(filter) > -1 &&
      soLuong < soLuongSanPhamMaxTrongMotTrang
    ) {
      showLi(listLi[i]);
      coSanPham = true;
      soLuong++;
    } else {
      hideLi(listLi[i]);
    }
  }
  alertNotHaveProduct(coSanPham);
}

function getStarFromLi(li) {
  var a = li.getElementsByTagName("a")[0];
  var divRate = a.getElementsByClassName("ratingresult");
  if (divRate.length === 0) return 0;

  var starCount = divRate[0].getElementsByClassName("fa-star").length;
  return starCount;
}

function filterProductsStar(num) {
  var listLi = getLiArray();
  var coSanPham = false;

  for (var i = 0; i < listLi.length; i++) {
    if (getStarFromLi(listLi[i]) >= num) {
      showLi(listLi[i]);
      coSanPham = true;
    } else {
      hideLi(listLi[i]);
    }
  }
  alertNotHaveProduct(coSanPham);
}
// Thêm banner (Đoạn này chuẩn 100% không lỗi cú pháp)
function addBanner(img, link) {
  var newDiv =
    `<div class='item'>
                <a href='` +
    link +
    `'>
                    <img src='` +
    img +
    `' class='img-banner'> </a>
            </div>`;
  var banner = document.getElementsByClassName("owl-carousel")[0];
  banner.innerHTML += newDiv;
}

function addCompany(img, nameCompany) {
  var khung_hangSanXuat = document.getElementsByClassName("companyMenu")[0];
  if (!khung_hangSanXuat) return false;

  var link = createLinkFilter("add", "company", nameCompany);
  var new_tag = `<a href='${link}'><img src='${img}'></a>`;
  khung_hangSanXuat.innerHTML += new_tag;
}

function addPricesRange(min, max) {
  var text = priceToString(min, max);
  var link = createLinkFilter("add", "price", min + "-" + max);
  var mucgia = `<a href="${link}">${text}</a>`;

  var parent = document.getElementsByClassName("pricesRangeFilter")[0];
  if (parent) {
    var dropdown = parent.getElementsByClassName("dropdown-content")[0];
    if (dropdown) dropdown.innerHTML += mucgia;
  }
}

function addPromotion(name) {
  var link = createLinkFilter("add", "promo", name);
  var text = promoToString(name);
  var promo = `<a href="${link}">${text}</a>`;

  var parent = document.getElementsByClassName("promosFilter")[0];
  if (parent) {
    var dropdown = parent.getElementsByClassName("dropdown-content")[0];
    if (dropdown) dropdown.innerHTML += promo;
  }
}

function addStarFilter(value) {
  var link = createLinkFilter("add", "star", value);
  var text = starToString(value);
  var star = `<a href="${link}">${text}</a>`;

  var parent = document.getElementsByClassName("starFilter")[0];
  if (parent) {
    var dropdown = parent.getElementsByClassName("dropdown-content")[0];
    if (dropdown) dropdown.innerHTML += star;
  }
}

function addSortFilter(type, nameFilter, text) {
  var link = createLinkFilter("add", "sort", { by: nameFilter, type: type });
  var sortTag = `<a href="${link}">${text}</a>`;

  var parent = document.getElementsByClassName("sortFilter")[0];
  if (parent) {
    var dropdown = parent.getElementsByClassName("dropdown-content")[0];
    if (dropdown) dropdown.innerHTML += sortTag;
  }
}

function priceToString(min, max) {
  if (min == 0) return "Dưới " + max / 1e6 + " triệu";
  if (max == 0) return "Trên " + min / 1e6 + " triệu";
  return "Từ " + min / 1e6 + " - " + max / 1e6 + " triệu";
}

function promoToString(name) {
  switch (name) {
    case "tragop":
      return "Trả góp";
    case "giamgia":
      return "Giảm giá";
    case "giareonline":
      return "Giá rẻ online";
    case "moiramat":
      return "Mới ra mắt";
  }
}

function starToString(star) {
  return "Trên " + (star - 1) + " sao";
}

function sortToString(sortBy) {
  switch (sortBy) {
    case "price":
      return "Giá ";
    case "star":
      return "Sao ";
    case "rateCount":
      return "Đánh giá ";
    case "name":
      return "Tên ";
    default:
      return "";
  }
}

function hideSanPhamKhongThuoc(list) {
  var allLi = getLiArray();
  for (var i = 0; i < allLi.length; i++) {
    var hide = true;
    for (var j = 0; j < list.length; j++) {
      if (getNameFromLi(allLi[i]) == list[j].name) {
        hide = false;
        break;
      }
    }
    if (hide) hideLi(allLi[i]);
  }
}
