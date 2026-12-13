(function () {
  var WA = "https://wa.me/201145241274";
  var SIZES = ["M", "L", "XL", "XXL"];

  var PHOTO_WHITE = "assets/img/white-hoodie.webp";
  var PHOTO_BLACK_HOODIE = "assets/img/black-hoodie.webp";
  var PHOTO_ROUND = "assets/img/round-black.webp";
  var PHOTO_ROUND_NAVY = "assets/img/round-navy.webp";
  var PHOTO_ROUND_BURGUNDY = "assets/img/round-burgundy.webp";
  var PHOTO_POLO = "assets/img/blue-polo.webp";
  var PHOTO_BURGUNDY = "assets/img/burgundy-hoodie.webp";
  var PHOTO_PURPLE = "assets/img/purple-hoodie.webp";
  var PHOTO_NAVY = "assets/img/navy-hoodie.webp";
  var PHOTO_BROWN = "assets/img/brown-hoodie.webp";

  /* Colours he stocks. A colour gets a photo only where we hold the real
     photo of that colour for that product; every other colour is chosen by
     name and the sheet says so instead of showing a stand-in image. */
  var STOCK_COLOURS = ["برجندي", "بنفسجي", "أسود", "أبيض", "كحلي"];

  function coloursWith(photoMap) {
    var list = STOCK_COLOURS.map(function (name) {
      return { name: name, photo: photoMap[name] || null };
    });
    Object.keys(photoMap).forEach(function (name) {
      if (STOCK_COLOURS.indexOf(name) === -1) {
        list.unshift({ name: name, photo: photoMap[name] });
      }
    });
    return list;
  }

  var HOODIE_COLOURS = coloursWith({
    "أسود": PHOTO_BLACK_HOODIE,
    "أبيض": PHOTO_WHITE,
    "برجندي": PHOTO_BURGUNDY,
    "كحلي": PHOTO_NAVY,
    "بنفسجي": PHOTO_PURPLE
  }).concat([
    { name: "أوليف BLISS", photo: "assets/img/print-1.jpg", printed: true },
    { name: "أسود برنت", photo: "assets/img/print-2.jpg", printed: true },
    { name: "كحلي NO DAYS OFF", photo: "assets/img/print-3.jpg", printed: true },
    { name: "كحلي برنت", photo: "assets/img/print-4.jpg", printed: true },
    { name: "أخضر", photo: "assets/img/print-5.jpg", printed: true },
    { name: "أحمر", photo: "assets/img/print-6.jpg", printed: true },
    { name: "أسود BRAND", photo: "assets/img/print-7.jpg", printed: true }
  ]);

  var PRODUCTS = {
    "hoodie": {
      name: "هودي بيكابوش",
      desc: "بكابوش وربطة وجيب أمامي كبير",
      colours: HOODIE_COLOURS,
      colour: "أبيض"
    },
    "round-black": {
      name: "سويت شيرت راوند",
      desc: "رقبة دائرية، بدون كابوش",
      colours: coloursWith({ "أسود": PHOTO_ROUND, "كحلي": PHOTO_ROUND_NAVY, "برجندي": PHOTO_ROUND_BURGUNDY }),
      colour: "أسود"
    },
    "polo-blue": {
      name: "سويت شيرت بولو",
      desc: "ياقة بولو وأزرار",
      colours: coloursWith({ "أزرق": PHOTO_POLO }),
      colour: "أزرق"
    }
  };

  /* ---------- scroll highlighting for the bottom bar ---------- */

  var tabs = Array.prototype.slice.call(document.querySelectorAll(".tab[data-target]"));
  var entries = tabs.map(function (tab) {
    return { tab: tab, el: document.getElementById(tab.getAttribute("data-target")) };
  });
  var ticking = false;

  function syncTabs() {
    ticking = false;
    var line = window.scrollY + 130;
    var active = entries[0];
    for (var i = 0; i < entries.length; i++) {
      if (entries[i].el && entries[i].el.offsetTop <= line) active = entries[i];
    }
    entries.forEach(function (e) {
      e.tab.classList.toggle("is-active", e === active);
    });
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(syncTabs);
    }
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  syncTabs();

  /* ---------- cart (localStorage, one WhatsApp order) ---------- */

  var CART_KEY = "oneway-cart-v1";
  var PRICE = 550;
  var cart = (function () {
    try {
      var raw = localStorage.getItem(CART_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) { return []; }
  })();

  var cartUi = {
    sheet: document.getElementById("cart"),
    open: document.getElementById("cartOpen"),
    count: document.getElementById("cartCount"),
    list: document.getElementById("cartList"),
    empty: document.getElementById("cartEmpty"),
    foot: document.getElementById("cartFoot"),
    total: document.getElementById("cartTotal"),
    order: document.getElementById("cartOrder"),
    clear: document.getElementById("cartClear")
  };

  function cartSave() {
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) {}
  }

  function cartQty() {
    return cart.reduce(function (n, l) { return n + l.qty; }, 0);
  }

  function cartSum() {
    return cart.reduce(function (n, l) { return n + l.qty * PRICE; }, 0);
  }

  function cartMessage() {
    var lines = cart.map(function (l, i) {
      return (i + 1) + ") " + l.name + " — اللون: " + l.colour + " — المقاس: " + l.size + " — الكمية: " + l.qty;
    });
    return "أهلاً Oneway، عايز أطلب:\n" + lines.join("\n") + "\nالإجمالي: " + cartSum() + " ج.م";
  }

  function cartRender() {
    if (!cartUi.list) return;
    cartUi.list.innerHTML = "";
    cart.forEach(function (line, idx) {
      var li = document.createElement("li");
      li.className = "cart__line";

      var thumb = document.createElement("div");
      thumb.className = "cart__thumb" + (line.photo ? "" : "");
      if (line.photo) {
        var im = document.createElement("img");
        im.src = line.photo;
        im.alt = line.name + " " + line.colour;
        thumb.appendChild(im);
      }

      var meta = document.createElement("div");
      meta.className = "cart__meta";
      var nm = document.createElement("p");
      nm.className = "cart__name";
      nm.textContent = line.name;
      var opts = document.createElement("p");
      opts.className = "cart__opts";
      opts.textContent = line.colour + " · " + line.size;
      var priceEl = document.createElement("p");
      priceEl.className = "cart__price";
      priceEl.textContent = PRICE + " ج.م";
      var rm = document.createElement("button");
      rm.type = "button";
      rm.className = "cart__remove";
      rm.textContent = "شيل";
      rm.addEventListener("click", function () {
        cart.splice(idx, 1);
        cartSave(); cartRender();
      });
      meta.appendChild(nm); meta.appendChild(opts); meta.appendChild(priceEl); meta.appendChild(rm);

      var qty = document.createElement("div");
      qty.className = "cart__qty";
      var minus = document.createElement("button");
      minus.type = "button"; minus.textContent = "−"; minus.setAttribute("aria-label", "قلل الكمية");
      minus.addEventListener("click", function () {
        if (line.qty > 1) { line.qty -= 1; } else { cart.splice(idx, 1); }
        cartSave(); cartRender();
      });
      var num = document.createElement("span");
      num.textContent = line.qty;
      var plus = document.createElement("button");
      plus.type = "button"; plus.textContent = "+"; plus.setAttribute("aria-label", "زود الكمية");
      plus.addEventListener("click", function () {
        line.qty += 1; cartSave(); cartRender();
      });
      qty.appendChild(minus); qty.appendChild(num); qty.appendChild(plus);

      li.appendChild(thumb); li.appendChild(meta); li.appendChild(qty);
      cartUi.list.appendChild(li);
    });

    var count = cartQty();
    if (cartUi.count) {
      cartUi.count.textContent = count;
      cartUi.count.hidden = count === 0;
    }
    if (cartUi.empty) cartUi.empty.hidden = cart.length > 0;
    if (cartUi.foot) cartUi.foot.hidden = cart.length === 0;
    if (cartUi.total) cartUi.total.textContent = cartSum();
    if (cartUi.order) {
      cartUi.order.setAttribute("href", WA + (cart.length ? "?text=" + encodeURIComponent(cartMessage()) : ""));
      cartUi.order.setAttribute("aria-disabled", cart.length ? "false" : "true");
    }
  }

  function cartAdd(item) {
    var key = item.name + "|" + item.colour + "|" + item.size;
    var found = null;
    for (var i = 0; i < cart.length; i++) {
      if (cart[i].key === key) { found = cart[i]; break; }
    }
    if (found) { found.qty += 1; }
    else cart.push({ key: key, name: item.name, colour: item.colour, size: item.size, photo: item.photo || "", qty: 1 });
    cartSave(); cartRender();
  }

  function cartOpen() {
    if (!cartUi.sheet) return;
    cartUi.sheet.hidden = false;
    document.body.classList.add("sheet-open");
  }

  function cartClose() {
    if (!cartUi.sheet) return;
    cartUi.sheet.hidden = true;
    document.body.classList.remove("sheet-open");
  }

  if (cartUi.open) cartUi.open.addEventListener("click", cartOpen);
  if (cartUi.sheet) {
    cartUi.sheet.addEventListener("click", function (e) {
      if (e.target.hasAttribute("data-cart-close")) cartClose();
    });
  }
  if (cartUi.clear) {
    cartUi.clear.addEventListener("click", function () {
      cart = []; cartSave(); cartRender();
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && cartUi.sheet && !cartUi.sheet.hidden) cartClose();
  });
  cartRender();

  /* ---------- product sheet ---------- */

  var sheet = document.getElementById("sheet");
  if (!sheet) return;

  var el = {
    panel: sheet.querySelector(".sheet__panel"),
    media: sheet.querySelector(".sheet__media"),
    img: document.getElementById("sheetImg"),
    nophoto: document.getElementById("sheetNoPhoto"),
    title: document.getElementById("sheetTitle"),
    desc: document.getElementById("sheetDesc"),
    pick: document.getElementById("sheetPick"),
    coloursBlock: document.getElementById("sheetColours"),
    colourChips: document.getElementById("sheetColourChips"),
    colourHint: document.getElementById("sheetColourHint"),
    sizeBlock: document.getElementById("sheetSizeChips").closest(".sheet__block"),
    sizeChips: document.getElementById("sheetSizeChips"),
    cta: document.getElementById("sheetCta"),
    add: document.getElementById("sheetAdd")
  };

  var current = null;
  var lastFocus = null;

  function orderMessage() {
    if (!current || !current.size) return "";
    var text = "أهلاً Oneway، عايز أطلب " + current.product.name;
    if (current.colour) text += " — اللون: " + current.colour.name;
    text += " — المقاس: " + current.size;
    return text;
  }

  function paintPick() {
    var bits = [];
    if (current && current.colour) bits.push("اللون: " + current.colour.name);
    if (current && current.size) bits.push("المقاس: " + current.size);
    if (bits.length) {
      el.pick.textContent = bits.join(" — ");
      el.pick.hidden = false;
    } else {
      el.pick.hidden = true;
      el.pick.textContent = "";
    }
  }

  function refreshCta() {
    paintPick();
    var msg = orderMessage();
    if (el.add) el.add.setAttribute("aria-disabled", msg ? "false" : "true");
    if (msg) {
      el.cta.setAttribute("href", WA + "?text=" + encodeURIComponent(msg));
      el.cta.removeAttribute("aria-disabled");
      el.cta.textContent = "اطلب على واتساب";
    } else {
      el.cta.setAttribute("href", WA);
      el.cta.setAttribute("aria-disabled", "true");
      el.cta.textContent = "اختار المقاس";
    }
  }

  function paintPhoto() {
    var photo = current.colourPhoto;
    if (el.media) el.media.classList.toggle("is-photo", !!(current.colour && current.colour.printed));
    if (photo) {
      el.img.src = photo;
      el.img.alt = current.product.name + (current.colour ? " — " + current.colour.name : "");
      el.img.hidden = false;
      el.nophoto.hidden = true;
    } else {
      el.img.hidden = true;
      el.img.removeAttribute("src");
      el.nophoto.hidden = false;
    }
  }

  function buildColours() {
    var colours = current.product.colours;
    el.colourChips.innerHTML = "";
    if (!colours) {
      el.coloursBlock.hidden = true;
      return;
    }
    el.coloursBlock.hidden = false;
    var withPhoto = colours.filter(function (c) { return c.photo; }).map(function (c) { return c.name; });
    if (withPhoto.length === colours.length) {
      el.colourHint.hidden = true;
      el.colourHint.textContent = "";
    } else {
      el.colourHint.hidden = false;
      el.colourHint.textContent = withPhoto.length
        ? "الصور متوفرة لـ " + withPhoto.join(" و") + ". باقي الألوان تطلبها بالاسم."
        : "الألوان تطلبها بالاسم على واتساب.";
    }

    colours.forEach(function (colour) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "chip-swatch";
      b.textContent = colour.name;
      b.setAttribute("aria-pressed", current.colour && current.colour.name === colour.name ? "true" : "false");
      b.addEventListener("click", function () {
        current.colour = colour;
        current.colourPhoto = colour.photo || null;
        Array.prototype.forEach.call(el.colourChips.children, function (c) {
          c.setAttribute("aria-pressed", c === b ? "true" : "false");
        });
        paintPhoto();
        refreshCta();
      });
      el.colourChips.appendChild(b);
    });
  }

  function buildSizes() {
    el.sizeChips.innerHTML = "";
    SIZES.forEach(function (size) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "chip-swatch";
      b.textContent = size;
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", function () {
        current.size = size;
        Array.prototype.forEach.call(el.sizeChips.children, function (c) {
          c.setAttribute("aria-pressed", c === b ? "true" : "false");
        });
        el.sizeBlock.classList.remove("is-nudged");
        refreshCta();
      });
      el.sizeChips.appendChild(b);
    });
  }

  function open(id, card) {
    var product = PRODUCTS[id];
    if (!product) return;
    lastFocus = card || null;
    current = { product: product, size: null, colour: null, colourPhoto: null };

    if (product.colours) {
      for (var i = 0; i < product.colours.length; i++) {
        if (product.colours[i].name === product.colour) {
          current.colour = product.colours[i];
          current.colourPhoto = product.colours[i].photo || null;
          break;
        }
      }
    }

    el.title.textContent = product.name;
    el.desc.textContent = product.desc;
    buildColours();
    buildSizes();
    paintPhoto();
    refreshCta();

    sheet.hidden = false;
    document.body.classList.add("sheet-open");
    el.panel.scrollTop = 0;
    el.panel.focus();
  }

  function close() {
    sheet.hidden = true;
    document.body.classList.remove("sheet-open");
    current = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  if (el.add) {
    el.add.addEventListener("click", function () {
      if (!current || !current.size) {
        el.sizeBlock.classList.remove("is-nudged");
        void el.sizeBlock.offsetWidth;
        el.sizeBlock.classList.add("is-nudged");
        var firstSize = el.sizeChips.querySelector("button");
        if (firstSize) firstSize.focus();
        return;
      }
      cartAdd({
        name: current.product.name,
        colour: current.colour ? current.colour.name : "",
        size: current.size,
        photo: current.colourPhoto || ""
      });
      close();
      cartOpen();
    });
  }

  el.cta.addEventListener("click", function (e) {
    if (!current || !current.size) {
      e.preventDefault();
      el.sizeBlock.classList.remove("is-nudged");
      void el.sizeBlock.offsetWidth;
      el.sizeBlock.classList.add("is-nudged");
      var first = el.sizeChips.querySelector("button");
      if (first) first.focus();
    }
  });

  sheet.addEventListener("click", function (e) {
    if (e.target.hasAttribute("data-close")) close();
  });

  document.addEventListener("keydown", function (e) {
    if (sheet.hidden) return;
    if (e.key === "Escape") close();
    if (e.key !== "Tab") return;
    var focusable = el.panel.querySelectorAll("button, a[href]");
    if (!focusable.length) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });

  Array.prototype.forEach.call(document.querySelectorAll("[data-product]"), function (card) {
    card.addEventListener("click", function () {
      open(card.getAttribute("data-product"), card);
    });
    card.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        open(card.getAttribute("data-product"), card);
      }
    });
  });
})();
