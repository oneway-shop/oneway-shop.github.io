(function () {
  "use strict";

  var CART_KEY = "oneway-cart-v1";
  var SIZES = ["M", "L", "XL", "XXL"];
  var SIZE_WEIGHT = { "M": "٥٥–٧٠", "L": "٧٠–٨٢", "XL": "٨٢–٩٥", "XXL": "٩٥–١١٠" };
  var PRICE = 550;
  var PRINT_FEE = 50;

  var SECTION_IDS = { "هوديز": "hoodies", "راوند": "round", "بولو": "polo", "بناطيل": "pants" };
  var SECTION_TITLES = { "هوديز": "هوديز", "راوند": "راوند", "بولو": "بولو", "بناطيل": "بناطيل" };

  /* ---------- fallback catalogue (used only if the sheet and the committed CSV both fail) ---------- */

  var PRODUCTS = {
    "hoodie": {
      name: "هودي بيكابوش", desc: "بكابوش وربطة وجيب أمامي كبير", price: PRICE, printFee: PRINT_FEE,
      sizes: SIZES.slice(),
      colours: [
        { name: "برجندي", hex: "#551621", photo: "assets/img/burgundy-hoodie.webp" },
        { name: "بنفسجي", hex: "#5C3E7C", photo: "assets/img/purple-hoodie.webp" },
        { name: "أسود", hex: "#171717", photo: "assets/img/black-hoodie.webp" },
        { name: "أبيض", hex: "#E2E2E2", photo: "assets/img/white-hoodie.webp" },
        { name: "كحلي", hex: "#1F2A45", photo: "assets/img/navy-hoodie.webp" }
      ]
    },
    "round": {
      name: "سويت شيرت راوند", desc: "رقبة دائرية، بدون كابوش", price: PRICE, printFee: PRINT_FEE,
      sizes: SIZES.slice(),
      colours: [
        { name: "برجندي", hex: "#832938", photo: "assets/img/round-burgundy.webp" },
        { name: "أسود", hex: "#1A1A1A", photo: "assets/img/round-black.webp" },
        { name: "كحلي", hex: "#181D2F", photo: "assets/img/round-navy.webp" }
      ]
    },
    "polo": {
      name: "سويت شيرت بولو", desc: "ياقة بولو وأزرار", price: PRICE, printFee: PRINT_FEE,
      sizes: SIZES.slice(),
      colours: [{ name: "أزرق", hex: "#94B2CD", photo: "assets/img/blue-polo.webp" }]
    }
  };

  /* ---------- tiny helpers ---------- */

  function $(id) { return document.getElementById(id); }
  function money(n) { return n + " ج.م"; }

  function waPretty() {
    var n = waNumber();
    return (n.length === 12 && n.slice(0, 2) === "20") ? "0" + n.slice(2) : n;
  }

  function checkoutLabel(total) { return "إتمام الطلب — " + money(total); }

  function csvRows(text) {
    var rows = [], row = [], cell = "", quoted = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      if (quoted) {
        if (ch === '"') {
          if (text.charAt(i + 1) === '"') { cell += '"'; i++; }
          else quoted = false;
        } else cell += ch;
      } else if (ch === '"') quoted = true;
      else if (ch === ",") { row.push(cell); cell = ""; }
      else if (ch === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
      else if (ch !== "\r") cell += ch;
    }
    if (cell.length || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }

  function driveId(v) {
    var m = v.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:[^#]*&)?id=|thumbnail\?id=)([A-Za-z0-9_-]{10,})/) ||
            v.match(/[?&]id=([A-Za-z0-9_-]{10,})/) ||
            v.match(/\/d\/([A-Za-z0-9_-]{10,})/);
    return m ? m[1] : "";
  }

  function resolvePhoto(value) {
    if (!value) return "";
    var v = value.trim();
    if (!v) return "";
    if (/drive\.google\.com|docs\.google\.com/i.test(v)) {
      var id = driveId(v);
      if (id) return "https://drive.google.com/thumbnail?id=" + id + "&sz=w1000";
    }
    if (/^(https?:)?\/\//i.test(v)) return v;
    if (v.indexOf("/") !== -1) return v.replace(/^\.?\//, "");
    return "assets/img/" + v;
  }

  /* a Drive image can still refuse to load: fall back once, then show a clean placeholder */
  /* shop photos (jpg/png) carry their own near-white background: multiply melts it into the cream card.
     the .webp assets are already cut out with alpha, so they are left alone. */
  function blendPhoto(img) {
    if (!img) return;
    var src = img.getAttribute("src") || "";
    if (/\.(jpe?g|png)(\?|$)/i.test(src)) img.classList.add("photo-blend");
  }

  function fastPhoto(u) {
    return String(u || "").replace(/https:\/\/drive\.google\.com\/thumbnail\?id=([A-Za-z0-9_-]{10,})[^"'\s]*/, "https://lh3.googleusercontent.com/d/$1=w800");
  }

  /* a Drive photo can refuse once and then work: try every known form of the link
     before the card gives up and shows the placeholder */
  /* a smaller candidate for the same photo, so a phone never pulls the big one */
  var LQIP = {"assets/img/black-crew.webp":"data:image/webp;base64,UklGRm4AAABXRUJQVlA4IGIAAADQAwCdASoQABUAPyV6tFGuJ6UisAgBwCSJaQAAUwSoar9CDhvC3JAA/ufsFp27I1pZCrG5+fM9ZiH3k6RrAe0fCCtl9J10iWA2iPJYTsrTYderZqoldvdAg0iXtgULdW2AAA==","assets/img/black-hoodie.webp":"data:image/webp;base64,UklGRm4AAABXRUJQVlA4IGIAAACwAwCdASoQABUAPyV6tFGuJ6UisAgBwCSJaQAAUYBlDpZTKQ3wAAD+50Hos7/kSyq7KVpQNsmGci+hbtlE13yVCQIxLnPuskgyukvJ20kZp2CilO7hCW7cDPM6LksjWZIUAA==","assets/img/blue-polo.webp":"data:image/webp;base64,UklGRkgAAABXRUJQVlA4IDwAAACwAQCdASoQAA0ABIByJQBOgBnIw9dAAP7wQJeXhFitya1EGF+rpPrsCHVk1r/2Gm5R3/3jADHzChaC0AA=","assets/img/brown-hoodie.webp":"data:image/webp;base64,UklGRnIAAABXRUJQVlA4IGYAAACwAwCdASoQABYAPyV8tVGuJ6UisAgBwCSJYwCsAB4lQIjzHW5+AAD+6pDgvsDswQo9pXcIKzE7xjrWfqOeknTLK/XCtx6FMS0Va5zCR49WnnY5mdrUDI4/jYMPY/L0rphmhRjMAAA=","assets/img/burgundy-hoodie.webp":"data:image/webp;base64,UklGRnYAAABXRUJQVlA4IGoAAACwAwCdASoQABUAPyV8tVIuJ6UisAgBwCSJZAC/OB6yfzj347Dm7AD+4Kbg2dk8DGJxvUy8ofMzYx8jfWuINuH2CoIqd9btvJT5tNxo1g20tHA8bS/OZlSAcwTNS2fZc2v14D6FrdvlMAAA","assets/img/navy-hoodie.webp":"data:image/webp;base64,UklGRnIAAABXRUJQVlA4IGYAAADwAwCdASoQABMAPyV6tFGuJ6UisAgBwCSJQBdgBH8Bz1h7wvZJ+AIAAP7n7Bal1EbtVby0kJWnoba14UlVkr5VnVcYPV82KNi9JcrGaiYgB/7j2YQB5TeU5qBbpeFL5QQG0JPgAAA=","assets/img/purple-hoodie.webp":"data:image/webp;base64,UklGRngAAABXRUJQVlA4IGwAAAAwBACdASoQABQAPyV8tFGuJ6UisAgBwCSJQBOkJDE/wH0INaKlPvDHM1AA/uctkocsSd1uJNrXy08Bzok73POz7vLzIlHMB6OqQ7dQSMMwlo69zp6g9FnR8MLmEzxsFYFG77B6HOW//hkwAAA=","assets/img/round-black.webp":"data:image/webp;base64,UklGRmQAAABXRUJQVlA4IFgAAADQAwCdASoQABEAPyV8tVIuJ6UisAgBwCSJaQAAYcmMusCXoqtMwTAA/soxv0HG/dBmNsEsMqe89yCK32zOEVC3Q9b10drmK1Xn+mZk7bvYFA+YrY07pZgA","assets/img/round-burgundy.webp":"data:image/webp;base64,UklGRmAAAABXRUJQVlA4IFQAAADQAQCdASoQABAABIByJbACdADs+XYN0AD+669aW/juME3BSEPWL5q5+TzN/Q/lOUvK/pnpteAohAqdntva7ssmCHvui6dlxU1utZj+TZws+F4AAAA=","assets/img/round-navy.webp":"data:image/webp;base64,UklGRlIAAABXRUJQVlA4IEYAAADwAQCdASoQAA8ABIByJZQAAxZqqXAZyGAA/thnuh4CENNSMhGS/uWRSeW1PdR1VWvUtpyyHGnWVijfLtIvkZEAI1EJeAAA","assets/img/set-hoodie-black.webp":"data:image/webp;base64,UklGRlIAAABXRUJQVlA4IEYAAADwAQCdASoQAAwABIByJZwAAt2EIRCxlAAA/u3PV/H59fOe/FVokInZPdJBNZPyKTDcJNbyf7auDx+tnQAQ9VhlUpzIQAAA","assets/img/set-hoodie-burgundy.webp":"data:image/webp;base64,UklGRmIAAABXRUJQVlA4IFYAAADQAQCdASoQAA0ABIByJYgC7ADG2UjL4gDOP1KsZZMl3BffcTwTM9vRydkfSs3xWtL0oo3EyISes+l/H97vM946Z2dt5UXuowcMS99PLsqD9qV5AkgAAA==","assets/img/set-hoodie-navy.webp":"data:image/webp;base64,UklGRlwAAABXRUJQVlA4IFAAAADQAQCdASoQAAwABIByJZQAArMr+7B4QAD2vxSM5tF1P0rlK4+0KvvdZR+xOUxetXy3nq4pQfaQuumsdQTV2OxdFlNqHA/xUt3aAZk8FSBwAA==","assets/img/set-hoodie-white.webp":"data:image/webp;base64,UklGRkgAAABXRUJQVlA4IDwAAACQAQCdASoQAA0ABIByJZwAAxeHumAAzj9SrGWV+gfFitQY21DFoD43M2CqnUiGNoWAW3rrX+9I5bAKAAA=","assets/img/trousers-black.webp":"data:image/webp;base64,UklGRm4AAABXRUJQVlA4IGIAAACwAwCdASoQACAAPyWMuVQuKqWjMAgBwCSJaQABHwvSIGRm4+x9AAD+4p8ZFuzEO0QhO6p6v7CnwKEVQZbGlyAO7UYMzgWbxTkpx9/Pr2W+YSQAkEfJ6diQLo3xGhTn+RCgAA==","assets/img/trousers-brown.webp":"data:image/webp;base64,UklGRngAAABXRUJQVlA4IGwAAABwAwCdASoQABwALuWSyWSkri4uDgDkSygF2BlgF827pW+RGwAA/u5aKXPxye+QFF9aQ/bn9iolF8h2auwnfubGlHSlA17nqLAl7twJHgmw2FT8+KHP502JDXyvAOMuJ50KlfF9IviUydUVQAA=","assets/img/trousers-white.webp":"data:image/webp;base64,UklGRkYAAABXRUJQVlA4IDoAAABQAwCdASoQABoAPyV8tVIuJ6UisAgBwCSJaQAAetY+5JXKAAD+7myDP2acTRkMyTL9l7rdE92uBAAA","assets/img/white-hoodie.webp":"data:image/webp;base64,UklGRlQAAABXRUJQVlA4IEgAAACQAwCdASoQABUAPyV8tFIuJ6UisAgBwCSJaQAAV5FJhf5vm/McAP7qldSxAtDw26fGiMyN7DCM4EFIIi62RpxC+xIztQcAAAA=","assets/prints/thumbs/print-01.webp":"data:image/webp;base64,UklGRj4AAABXRUJQVlA4IDIAAACwAQCdASoKAA0ABoCQJYwAAlcph+9AAPaB4brQ0uoz0y30xabnZLnUamNyXvuOz8NeAA==","assets/prints/thumbs/print-02.webp":"data:image/webp;base64,UklGRkIAAABXRUJQVlA4IDYAAACQAQCdASoKAA0ABoCQJQAAPtCX8AAA9rt7ufRC2EKQmyiyARm7EQvgK52X5ZaIsG5OjwOAAAA=","assets/prints/thumbs/print-03.webp":"data:image/webp;base64,UklGRjAAAABXRUJQVlA4ICQAAACwAQCdASoKAAoABoCQJZwAAlKYa7wAAP6QhFEroNecqYAgAAA=","assets/prints/thumbs/print-04.webp":"data:image/webp;base64,UklGRjYAAABXRUJQVlA4ICoAAADQAQCdASoKAAoABoCQJaQAAq80wri9AADiMmOotwV21TqntIJTEYAAAAA=","assets/prints/thumbs/print-05.webp":"data:image/webp;base64,UklGRjoAAABXRUJQVlA4IC4AAACwAQCdASoKAA0ABoCQJaQAAl3H8AgAAPa+TjDI92VvLQ8eOf8rOr8uuIozGLAA","assets/prints/thumbs/print-06.webp":"data:image/webp;base64,UklGRkoAAABXRUJQVlA4ID4AAAAQAwCdASoKABIAP2Waw1ezKyejsAgCYCyJYwAAW8SlAAAA/nkjeR7wqBfhGpe2zwWSmrp98oY8plX1kQAAAA==","assets/prints/thumbs/print-07.webp":"data:image/webp;base64,UklGRjwAAABXRUJQVlA4IDAAAACwAQCdASoKAAoABoCQJaQAAlHm9wAAAP4BHwi9xoVyEFNtpqQVuBSvz71FAigAAAA=","assets/prints/thumbs/print-08.webp":"data:image/webp;base64,UklGRkAAAABXRUJQVlA4IDQAAADQAQCdASoKAAoABoCQJZACdADRrIwBgAD+fkAtQwRhPMNZ1GE9v30S093hPLhXdxFsEIAA","assets/prints/thumbs/print-09.webp":"data:image/webp;base64,UklGRkAAAABXRUJQVlA4IDQAAACwAQCdASoKAAoABoCQJaQAAq+VaIsAAP4FyO8/APY2uV4Y6NLDG+Py2tVHsbqh4pilSgAA","assets/prints/thumbs/print-10.webp":"data:image/webp;base64,UklGRjIAAABXRUJQVlA4ICYAAACQAQCdASoKAAoABoCQJZwAAp0wOAAA/IyVOvhspjE2GX1fEIAAAA==","assets/prints/thumbs/print-11.webp":"data:image/webp;base64,UklGRkQAAABXRUJQVlA4IDgAAABQAwCdASoKABIAP2Waw1ezKyejsAgCYCyJZwDE2CHfwrobAAD+w76PlhNhErGLY6znM9FvZ4AAAA==","assets/prints/thumbs/print-12.webp":"data:image/webp;base64,UklGRjgAAABXRUJQVlA4ICwAAADwAQCdASoKAAoABoCQJaQAAq+bV9uMUAAA4jJjqLcFdtU65JFjIykOhIAAAA==","assets/prints/thumbs/print-13.webp":"data:image/webp;base64,UklGRkIAAABXRUJQVlA4IDYAAAAwAgCdASoKAA8ABoCQJZACdAELZN6t7KcFcAD4/bZIHxtsBydwvT++YEl6Vog5lzVsbKjgAAA=","assets/prints/thumbs/print-14.webp":"data:image/webp;base64,UklGRjoAAABXRUJQVlA4IC4AAADwAQCdASoKAAoABoCQJZACdAEQXA6vxEAA/NeNHQVUKXoT7X1CwzME+9i1n2AA","assets/prints/thumbs/print-15.webp":"data:image/webp;base64,UklGRjwAAABXRUJQVlA4IDAAAADwAQCdASoKAAgABoCQJaQAArJmMvAoDgAAzj7ZMOj6DY5Wzu/aCtNi1VXCRejeAAA=","assets/prints/thumbs/print-16.webp":"data:image/webp;base64,UklGRkgAAABXRUJQVlA4IDwAAADwAQCdASoKAAoABoCQJaQAAl26ClIC+ZAA+Xh8SQIZZSp2WdDW+mhf1Vz5Utclww12lEnYPZUrsmwAAAA=","assets/prints/thumbs/print-17.webp":"data:image/webp;base64,UklGRkoAAABXRUJQVlA4ID4AAADwAQCdASoKAA8ABoCQJaQAAl248YFeTNAA/teFzs/ny/x/erDwPW5ckmDuKb2X1zSiKMOkbvogOJMUQAAAAA==","assets/prints/thumbs/print-18.webp":"data:image/webp;base64,UklGRkYAAABXRUJQVlA4IDoAAADwAQCdASoKAAoABoCQJaQAAn/6PyoHsAAA4n8NP7kyVzfIAS1JrcqXYatvfDiUoleYl801Wn4YAAAA","assets/prints/thumbs/print-19.webp":"data:image/webp;base64,UklGRkQAAABXRUJQVlA4IDgAAAAQAgCdASoKAAoABoCQJYwCdADQ8cuxcrgAAP0AkahyGrm+QAljNX+yszYO7ZEL5mMHHgIvKs8AAA==","assets/prints/thumbs/print-20.webp":"data:image/webp;base64,UklGRk4AAABXRUJQVlA4IEIAAAAQAgCdASoKAAoABoCQJbACdADp/fHmB/5AAP4KxLi5/czEUhhpboJ/A1H7g7jadSm53fny3QQ/GWWENZ39gyoAAAA=","assets/prints/thumbs/print-21.webp":"data:image/webp;base64,UklGRkoAAABXRUJQVlA4ID4AAADQAQCdASoKAAoABoCQJYwAAjPLwTQ+gADifw0/uTJXN8gBLUmlqxX0yoOAEBlGsEUl5R03RzOvMTKtw8gAAA==","assets/prints/thumbs/print-22.webp":"data:image/webp;base64,UklGRk4AAABXRUJQVlA4IEIAAAAQAgCdASoKAAoABoCQJbACdADRS3Jh72EAAP0AkahyGrm+QAljNYA2O2Z9Eobs1JNXrgx5brM76DeF7ctORhkWQAA=","assets/prints/thumbs/print-23.webp":"data:image/webp;base64,UklGRk4AAABXRUJQVlA4IEIAAAAQAgCdASoKAAoABoCQJbACdADRElrWCFAAAP0AkahyGrm+QAljNYA6OD6RZVe1WFDhQjcBRlg96md0RYQ1B312AAA=","assets/prints/thumbs/print-24.webp":"data:image/webp;base64,UklGRkQAAABXRUJQVlA4IDgAAACwAQCdASoKAAoABoCQJaACdADdn+8AAP63lxvhiaCGr94GXzVxXwmQbQx4SupNRUS9bhox8xAAAA==","assets/prints/thumbs/print-25.webp":"data:image/webp;base64,UklGRkwAAABXRUJQVlA4IEAAAAAQAgCdASoKAAoABoCQJbACdADRElrRgHCwAP0AkahyGrm+QAljNYA6MJMMq/ZsCmY3iOSQb3w3j8oIV6WaqAAA","assets/prints/thumbs/print-26.webp":"data:image/webp;base64,UklGRjIAAABXRUJQVlA4ICYAAADQAQCdASoKAAoABoCQJaQAAueFl30tgAD+59J58pB95+30gAAAAA==","assets/prints/thumbs/print-27.webp":"data:image/webp;base64,UklGRkwAAABXRUJQVlA4IEAAAADwAQCdASoKAAoABoCQJbACdADREQw0pNgA/QCRqHIaub5ACWM1gDWfLbcA/t/akAuv1nLcW98N4/KCFelPdgAA","assets/prints/thumbs/print-28.webp":"data:image/webp;base64,UklGRjIAAABXRUJQVlA4ICYAAADwAQCdASoKAAoABoCQJaQAAueG5spGnAAA/ufSefK8jQCxZ3AAAA==","assets/prints/thumbs/print-29.webp":"data:image/webp;base64,UklGRjwAAABXRUJQVlA4IDAAAADwAQCdASoKAAoABoCQJQBOgCFsmEYusAAA/tdq0Lb1DaXbfEUEiM/ivXYCIyRIAAA=","assets/prints/thumbs/print-30.webp":"data:image/webp;base64,UklGRkgAAABXRUJQVlA4IDwAAADQAQCdASoKAAoABoCQJaQAAjprJMB5AADifw0/uTJXN8gBLUmlqw1pxPmcbwQ8j0KqciCXV2znUygAAAA=","assets/prints/thumbs/print-31.webp":"data:image/webp;base64,UklGRjgAAABXRUJQVlA4ICwAAADQAQCdASoKAAoABoCQJQBOgCFmTtsOAAD+12sNcgnlrjnzOXd9exPalT5gAA==","assets/prints/thumbs/print-32.webp":"data:image/webp;base64,UklGRjYAAABXRUJQVlA4ICoAAACQAQCdASoKAAoABoCQJaQAAuUaYAAA/ufSeffyJP2am8v2KVy9O2AAAAA=","assets/prints/thumbs/print-33.webp":"data:image/webp;base64,UklGRkgAAABXRUJQVlA4IDwAAADQAQCdASoKAAoABoCQJaQAAjprFl23AADifw0/uTJXN8gBLUmlqw1nOhF3pb49r++vnFJAlmVkiGgAAAA=","assets/prints/thumbs/print-34.webp":"data:image/webp;base64,UklGRj4AAABXRUJQVlA4IDIAAADQAQCdASoKAAoABoCQJaQAAl2wW7GqIAD+bEBtSf3MtKZDH6xgyr6Mer8FAzg8WQAAAA==","assets/prints/thumbs/print-35.webp":"data:image/webp;base64,UklGRkgAAABXRUJQVlA4IDwAAADwAQCdASoKAAoABoCQJZQAAjdf5g/FgAAA4n8DFf4fqusfDLmiWdE+y/XSGOHxpbT9IgJAKYNye83oAAA=","assets/prints/thumbs/print-36.webp":"data:image/webp;base64,UklGRkYAAABXRUJQVlA4IDoAAAAQAgCdASoKAAoABoCQJYwC7ADPydcetAQAAP0AkahyGmZo+GW80TYmJ3t37Pc6CrMvv3/1MsqqMMAA","assets/prints/thumbs/print-37.webp":"data:image/webp;base64,UklGRkAAAABXRUJQVlA4IDQAAADQAQCdASoKAAoABoCQJZgCdADZHIPOAAD+muaES/rucYAbH5tqiQn09Oy8Z5FZCRGwiswA","assets/prints/thumbs/print-38.webp":"data:image/webp;base64,UklGRjwAAABXRUJQVlA4IDAAAAAQAgCdASoKAAoABoCQJQBOgCFsq+CeDigAAP7XatC29Qvw/yoWnjU5ffWSoSIAAAA=","assets/prints/thumbs/print-39.webp":"data:image/webp;base64,UklGRjwAAABXRUJQVlA4IDAAAADQAQCdASoKAAoABoCQJQBOgCFk5xqwAAD+12sNcgnlrjzXaPPIe9JmK4R0nZIgAAA=","assets/prints/thumbs/print-40.webp":"data:image/webp;base64,UklGRkIAAABXRUJQVlA4IDYAAAAQAgCdASoKAAoABoCQJYgCdADdpM5ReDAAAP4JtDD7LoLNUJMfhMglE8JPNx912s/fyHhYgAA=","assets/prints/thumbs/print-41.webp":"data:image/webp;base64,UklGRkQAAABXRUJQVlA4IDgAAAAQAgCdASoKAAoABoCQJYwCdADQ8cuxZ2AAAP0AkahyGrm+QAljNYBHyFMy+z9qjYFSkeUtU/lYAA==","assets/prints/thumbs/print-42.webp":"data:image/webp;base64,UklGRkQAAABXRUJQVlA4IDgAAAAQAgCdASoKAAoABoCQJQBdgBoqUhc6rCEAAP0AkahyGrm+QAljNX+fNck+zcgOqbDrFD9l5W9cAA==","assets/prints/thumbs/print-43.webp":"data:image/webp;base64,UklGRkYAAABXRUJQVlA4IDoAAADQAQCdASoKAAoABoCQJQAARuyXOMXpgAD5cyZs/B4+opDDeCxkADCJpXgF/WGOkQHqSkCuv2Wl4AAA","assets/prints/thumbs/print-44.webp":"data:image/webp;base64,UklGRkgAAABXRUJQVlA4IDwAAADQAQCdASoKAAoABoCQJZQAAjprJMCkAADifw0/uTJXN8gBLUmlqw1pwlD57lWRlkosgRxIpkQRGQRcgAA=","assets/prints/thumbs/print-45.webp":"data:image/webp;base64,UklGRjgAAABXRUJQVlA4ICwAAADQAQCdASoKAAoABoCQJaQAAl2oEragAAD+t5bFlFb6cj6Ez+abSPyW+AAAAA==","assets/prints/thumbs/print-46.webp":"data:image/webp;base64,UklGRjgAAABXRUJQVlA4ICwAAACwAQCdASoKAAoABoCQJQBOgCFmHcwAAP7hzFjkFxVBkt7pajlRnCyPrW9gAA==","assets/prints/thumbs/print-47.webp":"data:image/webp;base64,UklGRjIAAABXRUJQVlA4ICYAAACQAQCdASoKAAoABoCQJaQAAudH6GAA/ufSefacpAKB0SeZl+AAAA==","assets/prints/thumbs/print-48.webp":"data:image/webp;base64,UklGRkYAAABXRUJQVlA4IDoAAADQAQCdASoKAAoABoCQJYwAAjprFl3U4ADifw0/uTJXN8gBLUmlqwDqaKQ7M2ecqwJGgnxXINhLwAAA","assets/prints/thumbs/print-49.webp":"data:image/webp;base64,UklGRkAAAABXRUJQVlA4IDQAAADQAQCdASoKAAoABoCQJZACdADdo3vNIAD+m5u3cmRWQ82v+lWVrahitxhkEIaioX2bBAAA","assets/prints/thumbs/print-50.webp":"data:image/webp;base64,UklGRkgAAABXRUJQVlA4IDwAAADwAQCdASoKAAoABoCQJYwCdADQ8cuxcHQA/QCRqHIaub5ACWM1gDo+wuJYI+oWI5AdR9H4RpQV4r/KwAA=","assets/prints/thumbs/print-51.webp":"data:image/webp;base64,UklGRkIAAABXRUJQVlA4IDYAAADQAQCdASoKAAoABoCQJQAAR08MYIFJQAD9AJGochpmaPhlvNE2zWPoZuaYUxIKnMiiF5v64AA=","assets/prints/thumbs/print-52.webp":"data:image/webp;base64,UklGRkQAAABXRUJQVlA4IDgAAACwAQCdASoKAAoABoCQJQAAR06l42qgAPlzJmz8Hj6ikMN4LGQLfAfyLQCuH4Weov8LNvD7LS8AAA==","assets/prints/thumbs/print-53.webp":"data:image/webp;base64,UklGRkQAAABXRUJQVlA4IDgAAACwAQCdASoKAAoABoCQJZQAAjPByubgAOJ/AxX+H6rrHwy5olnRPsv+vVNJ+b8cJQ/caKElroUAAA==","assets/prints/thumbs/print-54.webp":"data:image/webp;base64,UklGRjgAAABXRUJQVlA4ICwAAADQAQCdASoKAAoABoCQJaQAAlra2YzyAAD+yiTCt0B0Eb6feQBwNsMZpKWAAA==","assets/prints/thumbs/print-55.webp":"data:image/webp;base64,UklGRjYAAABXRUJQVlA4ICoAAADQAQCdASoKAAoABoCQJaQAAueDjD4qAAD+5+j2e3yIur+FvYA8DKegAAA=","assets/prints/thumbs/print-56.webp":"data:image/webp;base64,UklGRkYAAABXRUJQVlA4IDoAAADwAQCdASoKAAoABoCQJaQAAn/6DGsf9AAA4n8NP7kyVzfIAS1JrZ2euGmgxXAFAr2b1EU2fnsoNAAA"};

  /* a blurred thumbnail painted under every photo, so a frame is never empty */
  function lqipKey(src) {
    var v = String(src || "").split("?")[0].replace(/^https?:\/\/[^\/]+\//, "");
    if (LQIP[v]) return v;
    var m = v.match(/^assets\/img\/card\/(.+\.webp)$/);
    if (m && LQIP["assets/img/" + m[1]]) return "assets/img/" + m[1];
    return "";
  }

  function applyLqip(root) {
    var scope = root || document;
    Array.prototype.forEach.call(scope.querySelectorAll("img"), function (img) {
      if (img.getAttribute("data-lq")) return;
      var k = lqipKey(img.getAttribute("src"));
      if (!k) return;
      img.setAttribute("data-lq", "1");
      /* the stand-in lives on the image element itself, so it is masked and
         contained exactly like the photo it stands for: no halo, no white box */
      img.style.backgroundImage = 'url("' + LQIP[k] + '")';
      img.style.backgroundSize = "contain";
      img.style.backgroundPosition = "center";
      img.style.backgroundRepeat = "no-repeat";
      var done = function () {
        img.style.opacity = "1";
        /* the real photo is on screen: drop the stand-in completely */
        img.style.backgroundImage = "none";
      };
      if (img.complete && img.naturalWidth) { done(); return; }
      img.style.opacity = "0";
      img.style.transition = "opacity .22s";
      img.addEventListener("load", done, { once: true });
      setTimeout(done, 3500);
    });
  }

  function smallPhoto(u) {
    var v = String(u || "");
    var m = v.match(/^assets\/img\/([^\/]+)\.webp$/);
    if (m) return "assets/img/card/" + m[1] + ".webp";
    if (/=w800$/.test(v)) return v.replace(/=w800$/, "=w400");
    return "";
  }

  function photoSet(full, wSmall, wBig, sizes) {
    var sm = smallPhoto(full);
    if (!sm) return "";
    var mid = sm.replace("/card/", "/card540/");
    var midPart = (mid !== sm && wBig > 600) ? mid + " 540w, " : "";
    return ' srcset="' + sm + " " + wSmall + 'w, ' + midPart + full + " " + wBig + 'w" sizes="' + sizes + '"';
  }

  function driveIdOf(src) {
    var v = String(src || "");
    var m = v.match(/thumbnail\?id=([A-Za-z0-9_-]{10,})/);
    if (m) return m[1];
    m = v.match(/googleusercontent\.com\/d\/([A-Za-z0-9_-]{10,})/);
    if (m) return m[1];
    m = v.match(/[?&]id=([A-Za-z0-9_-]{10,})/);
    return m ? m[1] : "";
  }

  function driveForms(id) {
    return [
      "https://lh3.googleusercontent.com/d/" + id + "=w800",
      "https://drive.google.com/thumbnail?id=" + id + "&sz=w800",
      "https://lh3.googleusercontent.com/d/" + id + "=s800",
      "https://drive.google.com/uc?export=view&id=" + id
    ];
  }

  function guardImage(img) {
    if (!img || img.getAttribute("data-guarded")) return;
    img.setAttribute("data-guarded", "1");
    var src0 = img.getAttribute("src") || "";
    if (driveIdOf(src0)) {
      try { img.referrerPolicy = "no-referrer"; } catch (e) {}
    }
    var queue = [];
    var step = 0;
    img.addEventListener("error", function () {
      var src = img.getAttribute("src") || "";
      if (!queue.length) {
        var id = driveIdOf(src);
        if (id) queue = driveForms(id).filter(function (u) { return u !== src; });
      }
      if (step < queue.length) { img.src = queue[step++]; return; }
      img.removeAttribute("src");
      img.classList.add("is-broken");
      var holder = img.parentNode;
      if (holder && !holder.querySelector(".imgfallback")) {
        var d = document.createElement("div");
        d.className = "imgfallback";
        d.innerHTML = "<span>الصورة مش متاحة دلوقتي</span>";
        holder.appendChild(d);
      }
    });
  }

  /* ---------- cart (localStorage, one WhatsApp order) ---------- */

  var cart = (function () {
    try {
      var raw = localStorage.getItem(CART_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) { return []; }
  })();

  function cartSave() {
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) {}
  }

  function cartQty() {
    return cart.reduce(function (n, l) { return n + l.qty; }, 0);
  }

  function cartSum() {
    return cart.reduce(function (n, l) { return n + l.qty * (l.price + (l.print ? (l.printFee || 0) : 0)); }, 0);
  }

  function cartMessage() {
    var lines = cart.map(function (l, i) {
      return (i + 1) + ") " + l.name +
        " — اللون: " + l.colour +
        " — المقاس: " + l.size +
        " — " + (l.print ? (printFeeOf(l) === 0 ? "طباعة على ذوقك (مجاني)" : "طباعة على ذوقك (+" + printFeeOf(l) + ")") : "بدون طباعة") +
        " — الكمية: " + l.qty;
    });

    var msg = "أهلاً Oneway، عايز أطلب:\n";
    msg += "الاسم: " + (checkout.name.trim() || "-") + "\n";
    msg += "التلفون: " + (checkout.phone.trim() || "-") + "\n";
    msg += "المحافظة: " + (checkout.gov || "-") + "\n";
    msg += "الموقع: " + (checkout.address.trim() || "-") + "\n";
    msg += "الدفع: " + (checkout.prepay ? "دفعت مقدمًا" : "عند الاستلام") + "\n\n";
    msg += lines.join("\n") + "\n";

    var info = shippingInfo();
    if (info.kind === "free") {
      msg += "الشحن (" + info.label + "): مجاني\n";
      msg += "الإجمالي: " + cartSum() + " ج.م";
    } else if (info.kind === "town" || info.kind === "gov") {
      msg += "الشحن (" + info.label + "): " + info.price + " ج.م\n";
      msg += "الإجمالي: " + (cartSum() + info.price) + " ج.م";
    } else if (info.kind === "unknown") {
      msg += "الشحن: يتحدد من الرسايل في الموقع\n";
      msg += "الإجمالي قبل الشحن: " + cartSum() + " ج.م";
    } else {
      msg += "الإجمالي قبل الشحن: " + cartSum() + " ج.م";
    }

    var note = checkout.note.trim();
    if (note) msg += "\nملاحظة على الطباعة: " + note;

    var wantsPrint = note || cart.some(function (l) { return l.print; });
    var asks = [];
    if (checkout.prepay) asks.push("صورة التحويل");
    if (wantsPrint) asks.push("صورة التصميم اللي عايز تطبعه");
    if (asks.length) {
      msg += "\n\nمهم: الصور مش بتتبعت مع الرسالة دي. ابعت " + asks.join(" و") + " في نفس الشات بعد ما ترسل.";
    }
    return msg;
  }

  function cartAdd(line) {
    var key = line.name + "|" + line.colour + "|" + line.size + "|" + (line.print ? "p" : "n");
    for (var i = 0; i < cart.length; i++) {
      if (cart[i].key === key) { cart[i].qty += line.qty; cartSave(); return; }
    }
    line.key = key;
    cart.push(line);
    cartSave();
  }

  /* ---------- checkout details (persisted with the cart) ---------- */

  var CHECKOUT_KEY = "oneway-checkout-v1";

  var SHIPPING = {}; /* governorate -> price, from the shipping tab */

  var SECTIONS = [];

  var SETTINGS = {
    whatsapp_block: "لا",
    whatsapp_number: "201145241274",
    base_price: PRICE,
    print_price: PRINT_FEE,
    shop_open: "نعم"
  };

  function setting(name) { return SETTINGS[name]; }
  function waNumber() { return String(SETTINGS.whatsapp_number || "201145241274").replace(/[^0-9]/g, ""); }
  function waLink() { return "https://wa.me/" + waNumber(); }
  function shopOpen() { return String(SETTINGS.shop_open || "نعم").trim() !== "لا"; }

  function applySettings(table) {
    if (!table || table.length < 2) return;
    var head = table[0].map(function (h) { return h.trim(); });
    var ki = head.indexOf("الإعداد");
    var vi = -1;
    head.forEach(function (h, i) { if (vi === -1 && /قيمة|value/i.test(h)) vi = i; });
    if (ki === -1) ki = 0;
    if (vi === -1) vi = 1;

    for (var i = 1; i < table.length; i++) {
      var r = table[i];
      if (!r) continue;
      var k = (r[ki] || "").trim();
      var v = (r[vi] == null ? "" : String(r[vi])).trim();
      if (!k || !v) continue;
      if (k === "base_price" || k === "print_price") {
        var n = parseInt(v.replace(/[^\d]/g, ""), 10);
        if (n > 0) SETTINGS[k] = n;
      } else {
        SETTINGS[k] = v;
      }
    }
  }

  var GOVERNORATES = [
    "القاهرة", "الجيزة", "الإسكندرية", "القليوبية", "الدقهلية", "الشرقية", "المنوفية",
    "الغربية", "كفر الشيخ", "البحيرة", "دمياط", "بورسعيد", "الإسماعيلية", "السويس",
    "شمال سيناء", "جنوب سيناء", "بني سويف", "الفيوم", "المنيا", "أسيوط", "سوهاج",
    "قنا", "الأقصر", "أسوان", "البحر الأحمر", "الوادي الجديد", "مطروح"
  ];
  try { window.OW_GOVS = GOVERNORATES; } catch (eG) {}

  var checkout = (function () {
    try {
      var raw = localStorage.getItem(CHECKOUT_KEY);
      var o = raw ? JSON.parse(raw) : null;
      /* a previous customer's name, phone, address and note never carry over to a new session */
      var fresh = {
        name: "",
        phone: "",
        email: "",
        address: "",
        gov: (o && o.gov) || "",
        prepay: !!(o && o.prepay),
        note: ""
      };
      if (o) { try { localStorage.setItem(CHECKOUT_KEY, JSON.stringify(fresh)); } catch (e) {} }
      return fresh;
    } catch (e) {
      return { name: "", phone: "", email: "", address: "", gov: "", prepay: false, note: "" };
    }
  })();

  function saveCheckout() {
    try { localStorage.setItem(CHECKOUT_KEY, JSON.stringify(checkout)); } catch (e) {}
  }

  function printFeeOf(p) {
    var f = p ? p.printFee : null;
    return (typeof f === "number" && !isNaN(f)) ? f : SETTINGS.print_price;
  }

  function esc(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function phoneOk(v) {
    var d = String(v || "").replace(/[^\d+]/g, "");
    if (d.indexOf("+20") === 0) d = "0" + d.slice(3);
    else if (d.indexOf("0020") === 0) d = "0" + d.slice(4);
    else if (d.indexOf("20") === 0 && d.length > 10) d = "0" + d.slice(2);
    return /^01\d{9}$/.test(d);
  }

  function hasShippingTable() {
    for (var k in SHIPPING) { if (SHIPPING[k] > 0) return true; }
    return false;
  }

  var TOWNS = []; /* [{label, price, keys:[normalised aliases]}] from the towns tab */

  function normArabic(v) {
    return String(v == null ? "" : v)
      .toLowerCase()
      .replace(/[\u064B-\u0652\u0640]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .replace(/[^0-9a-z\u0621-\u064A]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function applyTowns(table) {
    if (!table || table.length < 2) return;
    var head = table[0].map(function (h) { return h.trim(); });
    var ni = head.indexOf("المكان");
    if (ni === -1) ni = 0;
    var pi = -1, ai = -1;
    head.forEach(function (h, i) {
      if (i === ni) return;
      if (pi === -1 && /سعر|شحن|price/i.test(h)) pi = i;
      if (ai === -1 && /بديل|اسم|alias/i.test(h)) ai = i;
    });
    if (pi === -1) pi = ni === 0 ? 1 : 0;

    for (var i = 1; i < table.length; i++) {
      var r = table[i];
      if (!r) continue;
      var label = (r[ni] || "").trim();
      var raw = String(r[pi] == null ? "" : r[pi]).replace(/[^\d.]/g, "");
      if (!label || !raw) continue;
      var price = parseFloat(raw);
      if (!isFinite(price) || price < 0) continue;

      var keys = [normArabic(label)];
      if (ai !== -1) {
        String(r[ai] || "").split(",").forEach(function (alias) {
          var k = normArabic(alias);
          if (k) keys.push(k);
        });
      }
      TOWNS.push({ label: label, price: price, keys: keys.filter(Boolean) });
    }
  }

  /* first matching row wins, in the sheet's own order: specific rows sit above the markaz rule */
  function townMatch() {
    var a = normArabic(checkout.address);
    if (!a) return null;
    for (var i = 0; i < TOWNS.length; i++) {
      var t = TOWNS[i];
      for (var j = 0; j < t.keys.length; j++) {
        if (t.keys[j] && a.indexOf(t.keys[j]) !== -1) return t;
      }
    }
    return null;
  }

  /* a row in أماكن الشحن named exactly like the chosen governorate prices that governorate */
  function govPlace() {
    var g = normArabic(checkout.gov);
    if (!g) return null;
    for (var i = 0; i < TOWNS.length; i++) {
      if (normArabic(TOWNS[i].label) === g) return TOWNS[i];
    }
    return null;
  }

  function shippingInfo() {
    /* what the governorate box shows is what gets charged: if it still says
       «اختار المحافظة» (or cannot show a saved value), no shipping is assumed */
    var sel = document.querySelector('select[data-field="gov"]');
    if (sel) {
      var shown = sel.value || "";
      if (shown !== checkout.gov) { checkout.gov = shown; saveCheckout(); }
    }
    var t = townMatch();
    if (t) return { kind: t.price > 0 ? "town" : "free", price: t.price, label: t.label };

    var gp = govPlace();
    if (gp) return { kind: gp.price > 0 ? "gov" : "free", price: gp.price, label: checkout.gov };

    var p = checkout.gov ? SHIPPING[checkout.gov] : 0;
    if (p > 0) return { kind: "gov", price: p, label: checkout.gov };
    if (checkout.gov && hasShippingTable()) return { kind: "unknown", price: 0, label: checkout.gov };
    return { kind: "none", price: 0, label: checkout.gov };
  }

  function totalsParts() {
    var info = shippingInfo();
    var sums, note;

    if (info.kind === "free") {
      sums = '<div class="cartpage__sum cartpage__sum--ship"><span>الشحن (' + esc(info.label) + ')</span><b class="is-free">مجاني</b></div>' +
             '<div class="cartpage__sum cartpage__sum--total"><span>الإجمالي</span><b>' + money(cartSum()) + '</b></div>';
      note = "التوصيل داخل " + esc(info.label) + " مجاني، والشحن علينا.";
    } else if (info.kind === "town" || info.kind === "gov") {
      sums = '<div class="cartpage__sum cartpage__sum--ship"><span>الشحن (' + esc(info.label) + ')</span><b>' + money(info.price) + '</b></div>' +
             '<div class="cartpage__sum cartpage__sum--total"><span>الإجمالي</span><b>' + money(cartSum() + info.price) + '</b></div>';
      note = "الشحن محسوب على " + esc(info.label) + ".";
    } else if (info.kind === "unknown") {
      sums = '<div class="cartpage__sum cartpage__sum--ship"><span>الشحن (' + esc(info.label) + ')</span><b class="is-soft">يتحدد من الرسايل</b></div>' +
             '<div class="cartpage__sum cartpage__sum--total"><span>الإجمالي قبل الشحن</span><b>' + money(cartSum()) + '</b></div>';
      note = "سعر الشحن للمحافظة دي لسه مش متحدد، وهنأكده من الرسايل في الموقع.";
    } else {
      sums = '<div class="cartpage__sum"><span>الإجمالي قبل الشحن</span><b>' + money(cartSum()) + '</b></div>';
      note = "مصاريف الشحن بتتضاف حسب محافظتك في الخطوة الجاية";
    }

    var totalVal = cartSum() + ((info.kind === "town" || info.kind === "gov") ? Number(info.price || 0) : 0);
    return { sums: sums, note: note, total: totalVal };
  }

  function shippingFor() {
    var p = checkout.gov ? SHIPPING[checkout.gov] : 0;
    return p > 0 ? p : 0;
  }

  function checkoutErrors() {
    var e = {};
    if (checkout.name.trim().length < 2) e.name = "اكتب اسمك";
    if (!phoneOk(checkout.phone)) e.phone = "اكتب رقم تلفون مصري صحيح، مثال 01012345678";
    if (!checkout.gov) e.gov = "اختار المحافظة";
    if (checkout.address.trim().length < 5) e.address = "اكتب تفاصيل العنوان: الشارع ورقم العمارة";
    return e;
  }

  function paintBadges() {
    var n = cartQty();
    ["cartCount", "tabCount"].forEach(function (id) {
      var el = $(id);
      if (!el) return;
      el.textContent = n;
      el.hidden = n === 0;
    });
  }

  /* ---------- views / router ---------- */

  var viewHome = $("view-home");
  var viewAccount = $("view-account");
  var viewProduct = $("view-product");
  var viewCart = $("view-cart");

  function showView(which) {
    viewHome.hidden = which !== "home";
    viewProduct.hidden = which !== "product";
    viewCart.hidden = which !== "cart";
    if (viewAccount) viewAccount.hidden = which !== "account";
    var vCats = $("view-cats");
    var vCat = $("view-cat");
    if (vCats) vCats.hidden = which !== "cats";
    if (vCat) vCat.hidden = which !== "cat";
    var vPrints = $("view-prints");
    if (vPrints) vPrints.hidden = which !== "prints";
    Array.prototype.forEach.call(document.querySelectorAll(".tab"), function (t) {
      t.classList.toggle("is-active", t.getAttribute("data-tab") === which);
    });
    /* the brand line shows once per screen: above on home, in the footer everywhere else */
    var foot = document.querySelector(".foot");
    if (foot) foot.classList.toggle("foot--home", which === "home");
  }

  function revealCollection() {
    var c = document.getElementById("collection");
    if (c) c.hidden = false;
  }

  function isHomeRoute() {
    var h = location.hash || "";
    return h === "" || h === "#" || h === "#/";
  }

  function syncInstallBar() {
    var bar = document.getElementById("installBar");
    if (!bar || !installArmed) return;
    bar.hidden = !isHomeRoute();
  }

  /* ---------- categories tab from the sheet ---------- */

  function applySections(table) {
    if (!table || table.length < 2) return false;
    var head = table[0].map(function (h) { return h.trim(); });
    var idx = {};
    head.forEach(function (h, i) { idx[h] = i; });
    if (idx.section === undefined) return false;
    var out = [];
    for (var i = 1; i < table.length; i++) {
      var r = table[i];
      if (!r || !r.length) continue;
      var get = function (n) { return idx[n] === undefined ? "" : (r[idx[n]] || "").trim(); };
      var name = get("section");
      if (!name || name.charAt(0) === "#") continue;
      if (get("visible") === "لا") continue;
      out.push({ name: name, photo: resolvePhoto(get("photo")), sort: parseInt(get("sort"), 10) || 9999 });
    }
    out.sort(function (a, b) { return a.sort - b.sort; });
    if (!out.length) return false;
    SECTIONS = out;
    return true;
  }

  /* ---------- categories, built from the sheet's section column ---------- */

  function cardHtml(p, id) {
    var first = (p.colours || []).filter(function (c) { return c.photo; })[0] || (p.colours || [])[0] || { photo: "" };
    return '<article class="card" role="button" tabindex="0" data-product="' + id + '">' +
      '<div class="card__media"><img class="card__img" src="' + fastPhoto((first.photo || "").replace("sz=w1000", "sz=w800")) + '"' + photoSet(fastPhoto((first.photo || "").replace("sz=w1000", "sz=w800")), 380, 760, "(max-width: 480px) 46vw, 300px") + ' width="760" height="1000" alt="' + p.name + (p.desc ? " — " + p.desc : "") + " — Oneway" + '" loading="lazy" decoding="async"></div>' +
      '<div class="card__info">' +
        '<div class="card__text">' +
          '<h3 class="card__name">' + p.name + '</h3>' +
          '<p class="card__desc" style="display:block">' + (p.desc || "") + '</p>' +
        '</div>' +
        '<span class="price"><b>' + p.price + '</b><span class="price__cur">ج.م</span>' +
        '<svg class="price__arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5.5"/><path d="M11 5.8 4.8 12l6.2 6.2"/></svg></span>' +
      '</div>' +
    '</article>';
  }

  function sectionOrder() {
    if (SECTIONS.length) return SECTIONS.map(function (s) { return s.name; });
    var out = [];
    Object.keys(PRODUCTS).forEach(function (id) {
      var p = PRODUCTS[id];
      if (p && p.section && out.indexOf(p.section) === -1) out.push(p.section);
    });
    return out;
  }

  /* one group per section, in the order the الأقسام tab gives, so the hoodie leads */
  var GROUPS = {};

  function renderGroups() {
    var host = $("collectionGroups");
    if (!host) return;
    var order = sectionOrder().filter(function (s) { return GROUPS[s]; });
    Object.keys(GROUPS).forEach(function (s) { if (order.indexOf(s) === -1) order.push(s); });
    host.innerHTML = '<div class="grid grid--tiles">' + order.map(function (section) {
      return '<div class="tile-sec" data-sec="' + esc(section) + '">' + GROUPS[section].join("") + '</div>';
    }).join("") + '</div>';
    Array.prototype.forEach.call(host.querySelectorAll(".card__img"), function (img) { guardImage(img); blendPhoto(img); });
    applyLqip(host);
    bindCards();
    paintHomeChips(order);
  }

  /* filter chips over the model sections: كل الموديلات / هوديز / راوند / بولو */
  var homeChipsBound = false;

  function paintHomeChips(order) {
    var host = $("homeChips");
    if (!host) return;
    var secs = (order || []).filter(Boolean);
    if (!secs.length) { host.hidden = true; return; }
    host.hidden = false;
    var chips = ["الكل"].concat(secs);
    host.innerHTML = chips.map(function (c, i) {
      return '<button type="button" class="fchip" data-sec="' + esc(c) + '" aria-pressed="' + (i === 0 ? "true" : "false") + '">' + esc(c) + '</button>';
    }).join("");
    if (!homeChipsBound) {
      homeChipsBound = true;
      host.addEventListener("click", function (e) {
        var b = e.target && e.target.closest ? e.target.closest(".fchip") : null;
        if (!b) return;
        Array.prototype.forEach.call(host.querySelectorAll(".fchip"), function (x) {
          x.setAttribute("aria-pressed", x === b ? "true" : "false");
        });
        filterGroups(b.getAttribute("data-sec"));
      });
    }
  }

  function filterGroups(sec) {
    var host = $("collectionGroups");
    if (!host) return;
    Array.prototype.forEach.call(host.querySelectorAll(".tile-sec"), function (g) {
      g.hidden = !(sec === "الكل" || g.getAttribute("data-sec") === sec);
    });
  }

  function sectionPhoto(sec) {
    var fromTab = "";
    SECTIONS.forEach(function (s) { if (!fromTab && s.name === sec && s.photo) fromTab = s.photo; });
    if (fromTab) return fromTab;
    var photo = "";
    Object.keys(PRODUCTS).forEach(function (id) {
      var p = PRODUCTS[id];
      if (photo || !p || p.section !== sec) return;
      (p.colours || []).forEach(function (c) { if (!photo && c.photo) photo = c.photo; });
    });
    return photo;
  }

  function sectionProductIds(sec) {
    return Object.keys(PRODUCTS).filter(function (id) {
      return PRODUCTS[id] && PRODUCTS[id].section === sec;
    });
  }

  var PRINTS_SEC = "مقترحات طباعة";   /* a section with no products: it opens the gallery instead */
  var PRINTS_COVER = "assets/prints/print-01.webp";
  var PRINTS_SECTION = "مقترحات طباعة";

  /* the gallery is its own sheet tab: one image per row, in row order, no price, no cart, no button */
  function looksPhoto(v) {
    return /^(https?:)?\/\//.test(v) || /^assets\//.test(v) || /\.(webp|jpe?g|png|gif)(\?|$)/i.test(v);
  }

  function printSet(u) {
    var v = String(u || "");
    var m = v.match(/^assets\/img\/sets\/([^\/]+)\.jpg$/);
    if (m) return ' srcset="assets/img/sets/small/' + m[1] + '.jpg 280w, assets/img/sets/mid/' + m[1] + '.webp 360w, ' + v + ' 560w" sizes="(max-width: 480px) 31vw, 150px"';
    m = v.match(/^assets\/prints\/thumbs\/([^\/]+)\.webp$/);
    if (m) return ' srcset="assets/prints/thumbs/small/' + m[1] + '.webp 240w, assets/prints/thumbs/mid/' + m[1] + '.webp 360w, ' + v + ' 480w" sizes="(max-width: 480px) 31vw, 150px"';
    return "";
  }

  function paintPrintsRows(table) {
    if (!table || !table.length) return;
    var photos = [];
    for (var i = 0; i < table.length; i++) {
      var r = table[i] || [];
      var pick = "";
      for (var j = r.length - 1; j >= 0; j--) {
        var cell = String(r[j] == null ? "" : r[j]).trim();
        if (cell && looksPhoto(cell)) { pick = cell; break; }
      }
      if (pick) photos.push(resolvePhoto(pick));
    }
    paintPrints(photos);
  }

  /* ---------- gallery: light thumbnails, big photo only when opened ---------- */

  /* displayed size of every gallery photo: the 480px thumbnail keeps the original proportions,
     so the browser reserves the right box before the file arrives (no jumping) */
  var PRINT_DIMS = {"print-01":[480,640],"print-02":[480,642],"print-03":[480,480],"print-04":[480,480],"print-05":[480,640],"print-06":[480,853],"print-07":[480,480],"print-08":[480,480],"print-09":[480,480],"print-10":[480,480],"print-11":[480,860],"print-12":[480,480],"print-13":[480,720],"print-14":[480,480],"print-15":[480,381],"print-16":[480,480],"print-17":[480,720],"print-18":[480,480],"print-19":[480,480],"print-20":[480,480],"print-21":[480,480],"print-22":[480,480],"print-23":[480,480],"print-24":[480,480],"print-25":[480,480],"print-26":[480,480],"print-27":[480,480],"print-28":[480,480],"print-29":[480,480],"print-30":[480,480],"print-31":[480,480],"print-32":[480,480],"print-33":[480,480],"print-34":[480,480],"print-35":[480,480],"print-36":[480,480],"print-37":[480,480],"print-38":[480,480],"print-39":[480,480],"print-40":[480,480],"print-41":[480,480],"print-42":[480,480],"print-43":[480,480],"print-44":[480,480],"print-45":[480,480],"print-46":[480,480],"print-47":[480,480],"print-48":[480,480],"print-49":[480,480],"print-50":[480,480],"print-51":[480,480],"print-52":[480,480],"print-53":[480,480],"print-54":[480,480],"print-55":[480,480],"print-56":[480,480]};

  /* a gallery photo URL -> its 480px thumbnail (any other URL keeps its own file) */
  function printThumb(url) {
    var m = /\/prints\/(print-\d+)\.webp(?:$|[?#])/.exec(url || "");
    return m && PRINT_DIMS[m[1]] ? { name: m[1], src: "assets/prints/thumbs/" + m[1] + ".webp" } : null;
  }

  /* which ideas are lettering and which are artwork — set by eye from the gallery */
  var PRINTS_CATS = {
    "02":"حروف","03":"حروف","04":"حروف","05":"حروف","07":"حروف","08":"حروف","09":"حروف",
    "10":"حروف","11":"حروف","12":"حروف","14":"حروف","17":"حروف","20":"حروف","21":"حروف",
    "30":"حروف","33":"حروف","35":"حروف","49":"حروف","50":"حروف"
  };

  var PRINTS_ALL = [];
  var printFilter = { cat: "الكل", q: "" };
  var printBound = false;

  function arNorm(v) {
    return String(v == null ? "" : v)
      .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
      .replace(/[\u0623\u0625\u0622\u0671]/g, "\u0627")
      .replace(/\u0649/g, "\u064A")
      .replace(/\u0629/g, "\u0647")
      .replace(/[^\w\u0600-\u06FF0-9 ]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  var PRINTS_META = {
    "print-01": { n: "كولاج ميسي", t: "ميسي Messi كولاج صور" },
    "print-02": { n: "برنت حروف وصور", t: "حروف برنت صور ظهر" },
    "print-03": { n: "هودي مبابي", t: "مبابي Mbappe ريال مدريد Real Madrid 9 اسبانيا" },
    "print-04": { n: "هودي بورش", t: "بورش Porsche سيارات HOODIE سباق" },
    "print-05": { n: "شعار بسيط", t: "شعار لوجو حروف" },
    "print-06": { n: "هودي رونالدو", t: "رونالدو Ronaldo كريستيانو Cristiano النصر" },
    "print-07": { n: "خط عربي", t: "خط عربي حروف عربي كاليجرافي" },
    "print-08": { n: "برنت IG7", t: "IG7 حروف لوجو" },
    "print-09": { n: "ريال مدريد", t: "ريال مدريد Real Madrid الامارات Emirates هلا مدريد" },
    "print-10": { n: "خط عربي", t: "خط عربي حروف عربي كاليجرافي" },
    "print-11": { n: "برنت باتريك", t: "باتريك Patrick حروف انيمي" },
    "print-12": { n: "هودي HOODIE", t: "HOODIE حروف انيمي" },
    "print-13": { n: "برنت بيسبول", t: "بيسبول Baseball رياضه" },
    "print-14": { n: "برنت صليب", t: "صليب Cross حروف" },
    "print-15": { n: "برنت رسومات", t: "رسومات جرافيك" },
    "print-16": { n: "برنت جمجمه", t: "جمجمه Skull اجنحه" },
    "print-17": { n: "برنت VISION", t: "VISION حروف" },
    "print-18": { n: "برنت خط عربي", t: "خط عربي رسومات" },
    "print-19": { n: "برنت نجمه", t: "نجمه Star رسومات" },
    "print-20": { n: "برشلونه وريال", t: "برشلونه Barcelona ريال مدريد Real Madrid" },
    "print-21": { n: "برشلونه", t: "برشلونه Barcelona RMA" },
    "print-22": { n: "برنت تشيلسي", t: "تشيلسي Chelsea لندن London" },
    "print-23": { n: "برنت ارسنال", t: "ارسنال Arsenal لندن London" },
    "print-24": { n: "برنت مانشستر سيتي", t: "مانشستر سيتي Manchester City مانشستر" },
    "print-25": { n: "برنت ليفربول", t: "ليفربول Liverpool" },
    "print-26": { n: "برنت جمجمه", t: "جمجمه Skull رسومات" },
    "print-27": { n: "برنت نسر", t: "نسر Eagle حروف" },
    "print-28": { n: "برنت نسر", t: "نسر Eagle شعار" },
    "print-29": { n: "برنت شعار", t: "شعار رسومات" },
    "print-30": { n: "برنت حروف", t: "حروف لوجو" },
    "print-31": { n: "برنت نسر", t: "نسر Eagle رسومات" },
    "print-32": { n: "برنت جمجمه", t: "جمجمه Skull رسومات" },
    "print-33": { n: "برنت حروف ورسومات", t: "حروف رسومات" },
    "print-34": { n: "برنت حذاء", t: "حذاء Shoes سنيكرز" },
    "print-35": { n: "برنت حروف", t: "حروف رسومات" },
    "print-36": { n: "برنت رسومات", t: "رسومات جرافيك" },
    "print-37": { n: "برنت سمايلي", t: "سمايلي Smiley ورده" },
    "print-38": { n: "برنت قلب", t: "قلب Heart رسومات" },
    "print-39": { n: "برنت نسر", t: "نسر Eagle رسومات" },
    "print-40": { n: "برنت رسومات", t: "رسومات جرافيك" },
    "print-41": { n: "برنت رسومات", t: "رسومات جرافيك" },
    "print-42": { n: "برنت انيمي", t: "انيمي Anime كارتون" },
    "print-43": { n: "برنت انيمي", t: "انيمي Anime كارتون" },
    "print-44": { n: "برنت ذئب", t: "ذئب Wolf" },
    "print-45": { n: "برنت انيمي", t: "انيمي Anime كارتون" },
    "print-46": { n: "برنت انيمي", t: "انيمي Anime كارتون" },
    "print-47": { n: "برنت انيمي", t: "انيمي Anime كارتون" },
    "print-48": { n: "برنت رسومات", t: "رسومات جرافيك" },
    "print-49": { n: "برنت حروف", t: "حروف رسومات" },
    "print-50": { n: "برنت BREAK", t: "BREAK حروف" },
    "print-51": { n: "برنت نمر", t: "نمر Tiger" },
    "print-52": { n: "برنت نسر", t: "نسر Eagle" },
    "print-53": { n: "برنت تنين", t: "تنين Dragon" },
    "print-54": { n: "برنت تنين", t: "تنين Dragon" },
    "print-55": { n: "كولاج صور", t: "كولاج صور Collage" },
    "print-56": { n: "برنت حصان", t: "حصان Horse" }
  };

  var PRINT_GENERIC = ["تصميم", "تصاميم", "تصميمات", "طباعه", "برنت", "print", "design", "صوره", "صور"];

  function printMatches(it, tokens) {
    if (!tokens.length) return true;
    var meta = PRINTS_META[it.name] || {};
    var hay = arNorm((meta.n || "") + " " + (meta.t || "") + " " + (it.name || "") + " " + it.n);
    for (var i = 0; i < tokens.length; i++) {
      var t = tokens[i];
      if (PRINT_GENERIC.indexOf(t) !== -1) continue;
      if (hay.indexOf(t) === -1) return false;
    }
    return true;
  }

  /* Arabic counts: 0 / 1 / 2 / 3-10 / 11+ */
  function arPlural(n, one, two, few, many) {
    if (n === 1) return one;
    if (n === 2) return two;
    if (n >= 3 && n <= 10) return n + " " + few;
    return n + " " + many;
  }

  function printCountLine(n, q, generic) {
    if (generic) return arPlural(n, "تصميم واحد", "تصميمين", "تصميمات", "تصميم");
    if (!n) return "مفيش نتايج لـ " + q;
    if (n === 1) return "نتيجة واحدة لـ " + q;
    if (n === 2) return "نتيجتين لـ " + q;
    if (n <= 10) return n + " نتايج لـ " + q;
    return n + " نتيجة لـ " + q;
  }

  function printCat(name) { return PRINTS_CATS[String(name || "").replace(/^print-/, "")] || "رسومات"; }

  function paintPrints(photos) {
    PRINTS_ALL = (photos || []).map(function (full, i) {
      var t = printThumb(full);
      return { full: full, thumb: t ? t.src : full, name: t ? t.name : "", n: i + 1 };
    });
    buildPrintChips();
    bindPrintSearch();
    renderPrintGrid();
  }

  function buildPrintChips() {
    var host = $("printChips");
    if (!host) return;
    var cats = ["الكل", "حروف", "رسومات", "تصميمك"];
    host.innerHTML = cats.map(function (c) {
      return '<button type="button" class="fchip" data-cat="' + esc(c) + '" aria-pressed="' + (c === printFilter.cat ? "true" : "false") + '">' + esc(c) + '</button>';
    }).join("");
    if (!printBound) {
      printBound = true;
      host.addEventListener("click", function (e) {
        var b = e.target && e.target.closest ? e.target.closest(".fchip") : null;
        if (!b) return;
        printFilter.cat = b.getAttribute("data-cat");
        Array.prototype.forEach.call(host.querySelectorAll(".fchip"), function (x) {
          x.setAttribute("aria-pressed", x === b ? "true" : "false");
        });
        renderPrintGrid();
      });
    }
  }

  function bindPrintSearch() {
    var box = $("printSearch");
    if (!box || box.getAttribute("data-bound")) return;
    box.setAttribute("data-bound", "1");
    box.addEventListener("input", function () {
      printFilter.q = box.value || "";
      renderPrintGrid();
    });
    box.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); printFilter.q = box.value || ""; renderPrintGrid(); }
    });
    var mag = document.querySelector(".prints__search svg");
    if (mag && !mag.getAttribute("data-bound")) {
      mag.setAttribute("data-bound", "1");
      mag.style.pointerEvents = "auto";
      mag.style.cursor = "pointer";
      mag.addEventListener("click", function () {
        printFilter.q = box.value || "";
        renderPrintGrid();
      });
    }
  }

  function renderPrintGrid() {
    var list = document.getElementById("printsList");
    if (!list) return;
    var q = String(printFilter.q || "").trim();
    var cat = printFilter.cat;
    var tokens = arNorm(q).split(" ").filter(Boolean);
    var items = PRINTS_ALL.filter(function (it) {
      if (cat === "تصميمك") return false;
      if (cat !== "الكل" && printCat(it.name) !== cat) return false;
      return printMatches(it, tokens);
    });
    var special = '<a class="pspecial" href="#/chat"><span class="pspecial__icon">✎</span><b>اطلب تصميم خاص</b><span>ابعتلنا فكرتك في الرسايل</span></a>' +
                  '<a class="pspecial" href="#/chat"><span class="pspecial__icon">+</span><b>ارفع تصميمك</b><span>ابعت الصورة وهنطبعها</span></a>';
    var cells = [];
    if (cat === "تصميمك") {
      cells.push(special);
    } else {
      if (!tokens.length) cells.push(special);
      items.forEach(function (it, i) {
        cells.push('<figure class="prints__item"><a class="prints__open" href="' + it.full + '" data-full="' + it.full + '"' +
          ' aria-label="افتح الصورة بحجمها الكامل"><img src="' + it.thumb + '"' + printSet(it.thumb) + ' alt="مقترح طباعة رقم ' + it.n + '"' +
          ' loading="lazy" decoding="async" draggable="false"></a></figure>');
      });
      if (!items.length) {
        cells.push('<div class="prints__empty">مفيش نتايج للبحث ده.<br><button type="button" class="fchip" id="printsClear" style="margin-top:10px">امسح البحث</button></div>');
      }
    }
    list.innerHTML = cells.join("");
    applyLqip(list);
    var clearBtn = document.getElementById("printsClear");
    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        printFilter.q = "";
        var box = $("printSearch");
        if (box) box.value = "";
        renderPrintGrid();
      });
    }
    wirePrints(list);
    var cnt = $("printsCount");
    if (cnt) {
      if (cat === "تصميمك") {
        cnt.textContent = "مساحة للتصميم بتاعك";
      } else if (tokens.length) {
        var generic = tokens.every(function (t) { return PRINT_GENERIC.indexOf(t) !== -1; });
        cnt.textContent = printCountLine(items.length, q, generic);
      } else {
        cnt.textContent = items.length + " تصميم + مساحة للتصميم";
      }
    }
  }

  /* ---------- the big photo opens over the page ---------- */

  var viewerBound = false;
  function printViewer() { return document.getElementById("printViewer"); }

  function openPrintViewer(src) {
    var v = printViewer();
    if (!v || !src) return;
    v.querySelector("img").setAttribute("src", src);
    v.hidden = false;
    document.documentElement.style.overflow = "hidden";
    try { history.pushState({ printViewer: 1 }, ""); } catch (e) {}
    window.OW_VIEWER = true;
  }

  function closePrintViewer(keepHistory) {
    var v = printViewer();
    if (!v || v.hidden) return;
    v.hidden = true;
    v.querySelector("img").removeAttribute("src");
    document.documentElement.style.overflow = "";
    var was = window.OW_VIEWER;
    window.OW_VIEWER = false;
    if (!keepHistory && was) { try { history.back(); } catch (e) {} }
  }

  function wirePrints(list) {
    if (list.getAttribute("data-wired") === "1") return;
    list.setAttribute("data-wired", "1");
    list.addEventListener("click", function (e) {
      var a = e.target && e.target.closest ? e.target.closest(".prints__open") : null;
      if (!a) return;
      e.preventDefault();
      openPrintViewer(a.getAttribute("data-full") || a.getAttribute("href"));
    });
    if (!viewerBound) {
      viewerBound = true;
      window.addEventListener("popstate", function () { if (window.OW_VIEWER) closePrintViewer(true); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") closePrintViewer(); });
      var v = printViewer();
      if (v) {
        v.addEventListener("click", function (e) {
          if (e.target === v || (e.target && e.target.id === "printViewerClose")) closePrintViewer();
        });
      }
    }
  }

  function renderCats() {
    var host = $("catsList");
    if (!host) return;
    host.innerHTML = sectionOrder().map(function (sec) {
      var photo = sectionPhoto(sec) || (sec === PRINTS_SEC ? PRINTS_COVER : "");
      var ids = sectionProductIds(sec);
      /* a section with a single product opens that product straight away; the prints section opens the gallery */
      var href = sec === PRINTS_SEC ? "#prints" : (ids.length === 1 ? "#/p/" + ids[0] : "#/c/" + encodeURIComponent(sec));
      return '<a class="catcard" href="' + href + '">' +
        '<div class="catcard__media">' + (photo ? '<img src="' + fastPhoto((photo || "").replace("sz=w1000", "sz=w800")) + '"' + photoSet(fastPhoto((photo || "").replace("sz=w1000", "sz=w800")), 380, 760, "(max-width: 480px) 100vw, 420px") + ' alt="" width="760" height="1000" decoding="async">' : '') + '</div>' +
        '<div class="catcard__body"><h3>' + esc(sec) + '</h3>' +
        '<span class="catcard__go">اتفرج<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5.5"/><path d="M11 5.8 4.8 12l6.2 6.2"/></svg></span>' +
        '</div></a>';
    }).join("");
    Array.prototype.forEach.call(host.querySelectorAll("img"), function (img) { guardImage(img); });
  }

  function renderCat(sec) {
    var host = $("catGrid");
    var title = $("catTitle");
    if (title) title.textContent = sec || "";
    if (!host) return;
    var html = Object.keys(PRODUCTS).filter(function (id) {
      return PRODUCTS[id] && PRODUCTS[id].section === sec;
    }).map(function (id) { return cardHtml(PRODUCTS[id], id); }).join("");
    host.innerHTML = html || '<p class="cats__empty">مفيش قطع في القسم ده لسه.</p>';
    Array.prototype.forEach.call(host.querySelectorAll(".card__img"), function (img) { guardImage(img); blendPhoto(img); });
    bindCards();
  }

  function syncTrackTab() {
    var t = document.getElementById("tabTrack");
    if (t) t.hidden = false;   /* حالة الطلب عنصر ثابت في الشريط */
  }

  function route() {
    syncTrackTab();
    var h = location.hash || "";
    if (h === "#collection" || h === "#hoodies" || h === "#pants") revealCollection();
    syncInstallBar();
    var m = h.match(/^#\/p\/(.+)$/);
    if (m) {
      openProduct(decodeURIComponent(m[1]));
      seoProduct(decodeURIComponent(m[1]));
      return;
    }
    if (h === "#/cats") { renderCats(); showView("cats"); window.scrollTo(0, 0); return; }
    if (h === "#prints") { showView("prints"); window.scrollTo(0, 0); return; }
    var mc = h.match(/^#\/c\/(.+)$/);
    if (mc) {
      var sname = decodeURIComponent(mc[1]);
      if (sname === PRINTS_SEC) { location.hash = "#prints"; return; }
      renderCat(sname); seoSection(sname); showView("cat"); window.scrollTo(0, 0); return;
    }
    if (h === "#/cart") {
      setSEO("السلة — Oneway", "سلة مشترياتك من Oneway. الدفع عند الاستلام والتوصيل لكل محافظات مصر.");
      renderCart();
      showView("cart");
      window.scrollTo(0, 0);
      return;
    }
    if (h === "#/account" || h.indexOf("#/account/") === 0) {
      if (window.OW_account) window.OW_account.render();
      showView("account");
      window.scrollTo(0, 0);
      return;
    }
    showView("home");
    setSEO(SEO_HOME[0], SEO_HOME[1]);
    revealCollection();   /* the models grid lives on home now, under the promo banner */
    if (h === "#collection" || h === "#hoodies" || h === "#pants") {
      var target = $(h.slice(1)) || $("collection");
      if (target) setTimeout(function () { target.scrollIntoView({ block: "start" }); }, 30);
    }
  }


  /* ---------- SEO: title + description per route ---------- */
  var SEO_HOME = ["Oneway ون واي | هودي وسويت شيرت وبولو وبنطلون رجالي في مصر", "ملابس رجالي من Oneway (ون واي): هودي، سويت شيرت، بولو وبنطلون وايد ليج بمقاسات M–XXL، وطباعة على ذوقك. دفع عند الاستلام وتوصيل لكل محافظات مصر."];
  var SEO_SEC = {
    "هودي": ["هودي رجالي — Oneway ون واي | هوديز قطن بألوان كتير ومقاسات M–XXL", "هوديز رجالي من Oneway بقماش قطن تقيل، ألوان كتير ومقاسات M–XXL. طباعة على ذوقك +50 ج.م، دفع عند الاستلام وتوصيل لكل محافظات مصر."],
    "راوند": ["سويت شيرت راوند رجالي — Oneway | ألوان ومقاسات M–XXL", "سويت شيرت راوند رجالي من Oneway، ألوان كتير ومقاسات M–XXL. اطلب بلونك ومقاسك، دفع عند الاستلام وتوصيل لكل محافظات مصر."],
    "بولو": ["بولو رجالي — Oneway | هودي بولو بياقة وألوان كتير", "بولو رجالي من Oneway (هودي بولو) بياقة وألوان كتير، مقاسات M–XXL. دفع عند الاستلام وتوصيل لكل محافظات مصر."],
    "بنطلون": ["بنطلون وايد ليج رجالي — Oneway | ألوان ومقاسات M–XXL", "بنطلون وايد ليج رجالي من Oneway بألوان كتير ومقاسات M–XXL. دفع عند الاستلام وتوصيل لكل محافظات مصر."]
  };
  var SEO_SET_DESC = "طقم كامل من Oneway: القطعة والبنطلون مع بعض بلون واحد، مقاسات M–XXL. دفع عند الاستلام وتوصيل لكل محافظات مصر.";

  function setSEO(t, d) {
    if (t) document.title = t;
    var m = document.querySelector('meta[name="description"]'); if (m && d) m.setAttribute("content", d);
    var ot = document.querySelector('meta[property="og:title"]'); if (ot && t) ot.setAttribute("content", t);
    var od = document.querySelector('meta[property="og:description"]'); if (od && d) od.setAttribute("content", d);
  }
  function seoSection(name) {
    if (SEO_SEC[name]) { setSEO(SEO_SEC[name][0], SEO_SEC[name][1]); return; }
    if (String(name || "").indexOf("سوت") === 0) {
      setSEO("طقم " + String(name).replace("سوت كامل", "").replace("سوت", "").trim() + " — Oneway | سوت كامل", SEO_SET_DESC);
      return;
    }
    setSEO(name + " — Oneway", SEO_SET_DESC);
  }
  function seoProduct(id) {
    var p = PRODUCTS[id]; if (!p) return;
    var sec = p.section || "";
    setSEO(p.name + " — " + sec + " من Oneway | " + p.price + " ج.م",
      p.name + " من Oneway بلون " + (state && state.colour ? state.colour.name : "") + " ومقاس " + (state && state.size ? state.size : "") + "، بسعر " + p.price + " ج.م. دفع عند الاستلام وتوصيل لكل محافظات مصر.");
  }

  window.addEventListener("hashchange", route);

  document.addEventListener("click", function (e) {
    /* bottom bar: always land on the tab's own screen, even when the hash already matches */
    var tab = e.target && e.target.closest ? e.target.closest("a.tab") : null;
    if (tab) {
      e.preventDefault();
      var href = tab.getAttribute("href") || "#/";
      if (location.hash === href) route();
      else location.hash = href;
      return;
    }
    var a = e.target.closest ? e.target.closest('a[href="#collection"]') : null;
    if (a) revealCollection();
  });

  /* a page restored from the back-forward cache keeps its old DOM: put the right screen back */
  window.addEventListener("pageshow", function (e) { if (e.persisted) route(); });

  /* ---------- product page ---------- */

  var state = null;
  var refs = {};

  function tplProduct(p) {
    var colourBlock = p.colours && p.colours.length
      ? '<section class="pp__block">' +
          '<div class="pp__row">' +
            '<span class="pp__label">اللون</span>' +
            '<span class="pp__value" id="ppColourName"></span>' +
          '</div>' +
          '<p class="pp__count">' + p.colours.length + ' ألوان متاحة</p>' +
          '<div class="ctiles" id="ppSwatches"></div>' +
        '</section>'
      : "";

    return '' +
      '<div class="pp">' +
        '<button class="pp__back" type="button" data-act="back" aria-label="رجوع">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>' +
          '<span>رجوع</span>' +
        '</button>' +

        '<div class="pp__media">' +
          '<img class="pp__img" id="ppImg" alt="" width="760" height="1000">' +
          '<div class="pp__nophoto" id="ppNoPhoto" hidden>' +
            '<span class="pp__nophoto-dot" aria-hidden="true"></span>' +
            '<p>صور اللون ده لسه مش متوفرة</p>' +
            '<span>بس تقدر تطلبه بالاسم في الرسايل</span>' +
          '</div>' +
        '</div>' +


        '<div class="pp__head">' +
          '<h2 class="pp__title">' + p.name + '</h2>' +
          '<p class="pp__desc">' + (p.desc || "") + '</p>' +
          '<div class="pp__pricerow">' +
            '<p class="pp__price"><b id="ppPrice">' + p.price + '</b><span>ج.م</span></p>' +
            '<span class="pp__sizes">مقاسات ' + ((p.sizes && p.sizes.length) ? p.sizes.join(" · ") : "M · L · XL · XXL") + '</span>' +
          '</div>' +
        '</div>' +

        colourBlock +

        '<section class="pp__block">' +
          '<div class="pp__row"><span class="pp__label">المقاس</span><span class="pp__value" id="ppSizeName"></span></div>' +
          '<div class="sizes" id="ppSizes"></div>' +
          '<p class="pp__sizehint" id="ppSizeHint" hidden></p>' +
          '<p class="pp__hint">كل لون بصورة واحدة، بنفس الخلفية والمقاس — تختار وتشوف على طول</p>' +
        '</section>' +

        '<section class="printcard" id="ppPrintCard">' +
          '<div class="printcard__head">' +
            '<span class="printcard__title">' +
              '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6l1.9 4.6 4.9.4-3.7 3.2 1.1 4.8L12 14l-4.2 2.6 1.1-4.8L5.2 8.6l4.9-.4z"/></svg>' +
              'الطباعة على ' + (p.section === "هوديز" || /هودي/.test(p.name) ? "الهودي" : "القطعة") +
            '</span>' +
            '<span class="printcard__tag">حسب الطلب</span>' +
          '</div>' +
          '<div class="seg seg--three" id="ppPrint">' +
            '<button type="button" class="seg__btn" data-act="print" data-v="0">من غير طباعة</button>' +
            '<button type="button" class="seg__btn" data-act="print" data-v="1">طباعة على ذوقك</button>' +
            '<button type="button" class="seg__btn" data-act="prints">مقترحات طباعة</button>' +
          '</div>' +
'<p class="printcard__note" id="ppPrintNote" hidden>لو عندك تصميم معين ابعتلنا الصورة في رسالة - ' + (printFeeOf(p) === 0 ? "الطباعة مجانية على القطعة" : "الطباعة بتضيف " + printFeeOf(p) + " ج.م على القطعة") + '</p>' +
        '<button class="printmsg" id="ppMsgBtn" type="button" data-owmsg-open hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.2 5.6h15.6v9.6H9.4l-3.9 3.2v-3.2H4.2z"/><path d="M8 9.2h8M8 12h5"/></svg>رسالة</button>' +
        '</section>' +

        '<div class="buybar">' +
          '<div class="buybar__total"><span>الإجمالي</span><b id="ppTotal"></b></div>' +
          '<div class="buybar__row">' +
            '<div class="stepper" id="ppStepper">' +
              '<button type="button" data-act="qty" data-v="-1" aria-label="قلل الكمية">−</button>' +
              '<span id="ppQty">1</span>' +
              '<button type="button" data-act="qty" data-v="1" aria-label="زود الكمية">+</button>' +
            '</div>' +
            '<button type="button" class="buybar__add" id="ppAdd" data-act="add">أضف للسلة</button>' +
          '</div>' +
        '</div>' +

        '<ul class="trust">' +
          '<li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.8 7.6h16.4v10.2H3.8z"/><path d="M3.8 11.2h16.4"/><path d="M6.6 14.6h3.2"/></svg><span>دفع عند الاستلام أو دفع مسبق</span></li>' +
          '<li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.6 7.2h9.2v9.4H3.6z"/><path d="M12.8 10.4h3.7l3 3v3.2h-6.7z"/><circle cx="7.4" cy="17.8" r="1.7"/><circle cx="16.6" cy="17.8" r="1.7"/></svg><span>مصاريف الشحن بتتحسب حسب المحافظة</span></li>' +
          '<li><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.2"/><path d="M12 7.6V12l3 1.8"/></svg><span>التوصيل خلال 4 أيام من الطلب (الموديل يتطبع بعد الأوردر)</span></li>' +
        '</ul>' +

        '<a class="pp__ask" id="ppAsk" href="#/chat">عندك سؤال؟ كلمنا في الرسايل</a>' +
      '</div>';
  }

  /* ---------- colour viewer: whole piece, swipe between colours ---------- */

  var cvIndex = 0;

  function colourList() {
    var p = PRODUCTS[state.id];
    return (p && p.colours) ? p.colours : [];
  }

  function paintColourViewer() {
    var list = colourList();
    var c = list[cvIndex];
    if (!c) return;
    var img = document.getElementById("cvImg");
    var nm = document.getElementById("cvName");
    var pr = document.getElementById("cvPrice");
    var add = document.getElementById("cvAdd");
    if (img) {
      img.src = fastPhoto(String(c.photo || "").replace("sz=w1000", "sz=w800"));
      img.alt = (PRODUCTS[state.id].name || "") + " — " + c.name;
      guardImage(img);
    }
    if (nm) nm.textContent = c.name + (list.length > 1 ? " · " + (cvIndex + 1) + "/" + list.length : "");
    if (pr) pr.textContent = money(unitPrice());
    if (add) add.textContent = "أضف للسلة — " + money(unitPrice());
    document.body.classList.add("cv-open");
    document.documentElement.style.overflow = "hidden";
  }

  function openColourViewer() {
    var list = colourList();
    if (!list.length) return;
    cvIndex = 0;
    for (var i = 0; i < list.length; i++) { if (state.colour && list[i].name === state.colour.name) { cvIndex = i; break; } }
    var v = document.getElementById("colourViewer");
    if (!v) return;
    v.hidden = false;
    paintColourViewer();
  }

  function closeColourViewer() {
    var v = document.getElementById("colourViewer");
    if (!v || v.hidden) return;
    v.hidden = true;
    document.body.classList.remove("cv-open");
    document.documentElement.style.overflow = "";
  }

  function stepColour(d) {
    var list = colourList();
    if (!list.length) return;
    cvIndex = (cvIndex + d + list.length) % list.length;
    state.colour = list[cvIndex];
    paintProduct();
    paintColourViewer();
  }

  function bindColourViewer() {
    var v = document.getElementById("colourViewer");
    if (!v || v.getAttribute("data-bound")) return;
    v.setAttribute("data-bound", "1");
    var close = document.getElementById("cvClose");
    if (close) close.addEventListener("click", function () { closeColourViewer(); });
    var back = document.getElementById("cvPrev");
    if (back) back.addEventListener("click", function () { closeColourViewer(); });
    var add = document.getElementById("cvAdd");
    if (add) add.addEventListener("click", function () {
      var p = PRODUCTS[state.id];
      cartAdd({
        name: p.name,
        colour: state.colour ? state.colour.name : "",
        size: state.size,
        photo: (state.colour && state.colour.photo) || "",
        price: p.price,
        print: printApplies(),
        printFee: printFeeOf(p),
        qty: state.qty
      });
      paintBadges();
      closeColourViewer();
      location.hash = "#/cart";
    });
    var x0 = null;
    v.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    v.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 40) stepColour(dx < 0 ? 1 : -1);
    }, { passive: true });
    v.addEventListener("click", function (e) { if (e.target === v) closeColourViewer(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeColourViewer();
      if (e.key === "ArrowLeft") stepColour(1);
      if (e.key === "ArrowRight") stepColour(-1);
    });
  }

  function printApplies() {
    return !!(state && state.print && state.colour && !state.colour.printed);
  }

  function unitPrice() {
    var p = PRODUCTS[state.id];
    return p.price + (printApplies() ? printFeeOf(p) : 0);
  }

  function paintProduct() {
    var p = PRODUCTS[state.id];
    var c = state.colour;

    if (refs.colourName) refs.colourName.textContent = c ? c.name : "";

    if (c && c.photo) {
      refs.img.src = fastPhoto(String(c.photo || "").replace("sz=w1000", "sz=w800"));
      refs.img.classList.remove("photo-blend");
      blendPhoto(refs.img);
      refs.img.alt = p.name + (c.name ? " — اللون " + c.name : "") + (p.desc ? " — " + p.desc : "") + " — Oneway";
      refs.img.hidden = false;
      refs.noPhoto.hidden = true;
    } else {
      refs.img.hidden = true;
      refs.img.removeAttribute("src");
      refs.noPhoto.hidden = false;
    }

    Array.prototype.forEach.call(refs.swatches.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", c && b.getAttribute("data-name") === c.name ? "true" : "false");
    });

    if (refs.sizeName) refs.sizeName.textContent = state.size ? "مقاس " + state.size : "";
    Array.prototype.forEach.call(refs.sizes.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-v") === state.size ? "true" : "false");
    });

    if (refs.sizeHint) {
      var range = state.sizePicked ? SIZE_WEIGHT[state.size] : "";
      refs.sizeHint.hidden = !range;
      refs.sizeHint.textContent = range ? "مناسب تقريبًا " + range + " كيلو — لو وزنك بين مقاسين، خد الأكبر" : "";
    }

    var printedColour = !!(c && c.printed);
    if (refs.printCard) refs.printCard.hidden = printedColour;

    /* السطر وزرار «رسالة» يظهروا بس لما «طباعة على ذوقك» تكون مختارة */
    var showNote = !printedColour && !!state.print;
    var noteEl = document.getElementById("ppPrintNote");
    if (noteEl) noteEl.hidden = !showNote;
    var msgBtn = document.getElementById("ppMsgBtn");
    if (msgBtn) msgBtn.hidden = !showNote;

    Array.prototype.forEach.call(refs.print.querySelectorAll("button"), function (b) {
      var dv = b.getAttribute("data-v");
      if (dv === null) { b.setAttribute("aria-pressed", "false"); return; }   /* the gallery button is not a choice */
      var v = dv === "1";
      b.setAttribute("aria-pressed", v === state.print ? "true" : "false");
    });

    refs.qty.textContent = state.qty;
    refs.add.textContent = "أضف للسلة — " + money(unitPrice() * state.qty);
    if (refs.total) refs.total.textContent = money(unitPrice() * state.qty);
    refs.price.textContent = p.price;

    if (refs.ask) {
      refs.ask.setAttribute("href", "#/chat");
    }
  }

  function openProduct(id) {
    var p = PRODUCTS[id];
    if (!p) { return; }   /* data may still be loading: keep the hash and retry after load */
    state = { id: id, colour: (p.colours && p.colours[0]) || null, size: (p.sizes && p.sizes[0]) || SIZES[0], sizePicked: false, print: false, qty: 1 };

    viewProduct.innerHTML = tplProduct(p);
    applyLqip(viewProduct);
    bindColourViewer();
    var media = viewProduct.querySelector(".pp__media");
    if (media) {
      media.style.cursor = "zoom-in";
      media.addEventListener("click", function () { openColourViewer(); });
    }
    refs = {
      img: $("ppImg"), noPhoto: $("ppNoPhoto"), price: $("ppPrice"),
      colourName: $("ppColourName"), swatches: $("ppSwatches"),
      sizeName: $("ppSizeName"), sizes: $("ppSizes"), sizeHint: $("ppSizeHint"),
      print: $("ppPrint"), printCard: $("ppPrintCard"), qty: $("ppQty"), add: $("ppAdd"), ask: $("ppAsk"), total: $("ppTotal")
    };

    if (refs.swatches) {
      var plain = p.colours.filter(function (c) { return !c.printed; });
      var printed = p.colours.filter(function (c) { return c.printed; });

      function addSwatch(c) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "ctile";
        b.setAttribute("data-act", "colour");
        b.setAttribute("data-name", c.name);
        b.setAttribute("aria-label", c.name);
        if (c.photo) {
          var im = document.createElement("img");
          var swSrc = fastPhoto(String(c.photo).replace("sz=w1000", "sz=w800")).replace(/=w800$/, "=w200");
          im.src = smallPhoto(swSrc) || swSrc;
          im.alt = "";
          im.loading = "lazy";
          im.decoding = "async";
          b.appendChild(im);
          guardImage(im);
        } else {
          var dot = document.createElement("span");
          dot.className = "ctile__dot";
          dot.style.background = c.hex || "#DDD6CC";
          b.appendChild(dot);
        }
        var nm = document.createElement("span");
        nm.className = "ctile__name";
        nm.textContent = c.name;
        b.appendChild(nm);
        refs.swatches.appendChild(b);
      }

      plain.forEach(addSwatch);
      if (plain.length && printed.length) {
        var brk = document.createElement("div");
        brk.className = "sw-break";
        brk.setAttribute("aria-hidden", "true");
        refs.swatches.appendChild(brk);
      }
      printed.forEach(addSwatch);
    }

    if (refs.sizes) {
      (p.sizes && p.sizes.length ? p.sizes : SIZES).forEach(function (s) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "size";
        b.setAttribute("data-act", "size");
        b.setAttribute("data-v", s);
        b.textContent = s;
        refs.sizes.appendChild(b);
      });
    }

    guardImage(refs.img);
    blendPhoto(refs.img);
    applyLqip(viewProduct);
    paintProduct();
    showView("product");
    window.scrollTo(0, 0);
  }

  viewProduct.addEventListener("click", function (e) {
    var el = e.target.closest("[data-act]");
    if (!el) return;
    var act = el.getAttribute("data-act");
    var p = PRODUCTS[state.id];

    if (act === "back") {
      if (p && sectionProductIds(p.section).length === 1) { location.hash = "#/cats"; return; }
      history.length > 1 ? history.back() : (location.hash = "#/");
      return;
    }

    if (act === "colour") {
      var name = el.getAttribute("data-name");
      for (var i = 0; i < p.colours.length; i++) {
        if (p.colours[i].name === name) { state.colour = p.colours[i]; break; }
      }
      paintProduct();
      return;
    }

    if (act === "size") {
      state.size = el.getAttribute("data-v");
      state.sizePicked = true;
      paintProduct();
      return;
    }

    /* the third print button is not a choice: it opens the gallery */
    if (act === "prints") { location.hash = "#prints"; return; }

    if (act === "print") {
      state.print = el.getAttribute("data-v") === "1";
      paintProduct();
      return;
    }

    if (act === "qty") {
      var d = parseInt(el.getAttribute("data-v"), 10);
      state.qty = Math.max(1, Math.min(20, state.qty + d));
      paintProduct();
      return;
    }

    if (act === "add") {
      cartAdd({
        name: p.name,
        colour: state.colour ? state.colour.name : "",
        size: state.size,
        photo: (state.colour && state.colour.photo) || "",
        price: p.price,
        print: printApplies(),
        printFee: printFeeOf(p),
        qty: state.qty
      });
      paintBadges();
      location.hash = "#/cart";
    }
  });

  /* ---------- cart page ---------- */

  function tplCart() {
    var n = cartQty();
    var head = '<div class="cartpage__head">' +
      '<button class="pp__back" type="button" data-act="back" aria-label="رجوع">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg><span>رجوع</span>' +
      '</button>' +
      '<h1 class="cartpage__title">السلة (' + n + ')</h1>' +
    '</div>';

    if (!cart.length) {
      return '<div class="cartpage">' + head +
        '<div class="cartpage__empty">' +
          '<p>السلة فاضية.</p>' +
          '<a class="btn btn--solid" href="#/cats">اتفرج على الموديلات</a>' +
        '</div></div>';
    }

    var lines = cart.map(function (l, i) {
      var baseP = Number(l.price);
      if (!isFinite(baseP)) baseP = Number(SETTINGS.base_price) || 0;
      var linePrice = (baseP + (l.print ? printFeeOf(l) : 0)) * l.qty;
      return '<li class="cline">' +
        '<div class="cline__media">' + (l.photo ? '<img src="' + l.photo + '" alt="' + l.name + '" class="' + (/\.(jpe?g|png)(\?|$)/i.test(l.photo) ? "photo-blend" : "") + '">' : '') + '</div>' +
        '<div class="cline__body">' +
          '<p class="cline__name">' + l.name + '</p>' +
          '<p class="cline__opts">' + l.colour + ' • مقاس ' + l.size + '</p>' +
          (l.print ? '<p class="cline__print">طباعة على ذوقك</p>' : '') +
          '<div class="cline__row">' +
            '<div class="stepper stepper--sm">' +
              '<button type="button" data-act="line-qty" data-i="' + i + '" data-v="-1" aria-label="قلل">−</button>' +
              '<span>' + l.qty + '</span>' +
              '<button type="button" data-act="line-qty" data-i="' + i + '" data-v="1" aria-label="زود">+</button>' +
            '</div>' +
            '<span class="cline__price">' + money(linePrice) + '</span>' +
          '</div>' +
        '</div>' +
        '<button class="cline__del" type="button" data-act="line-del" data-i="' + i + '" aria-label="شيل من السلة">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.4 7.4h13.2"/><path d="M9.4 7.4V5.6h5.2v1.8"/><path d="M7 7.4l.9 11.4h8.2L17 7.4"/></svg>' +
        '</button>' +
      '</li>';
    }).join("");

    function designBlock() {
      var anyPrint = cart.some(function (l) { return l.print; });
      if (!anyPrint) return "";
      return '<div class="cform__design" id="designBox">' +
        '<span class="field__label">تصميمك <em>(لو عندك صورة جاهزة)</em></span>' +
        '<input class="cform__file" type="file" id="designFile" accept="image/*" hidden>' +
        '<label class="cform__pick" for="designFile">اختار صورة من جهازك</label>' +
        '<span class="cform__picked" id="designPicked">' + (design.file ? "هيتبعت: " + esc(designPickedName()) : "مفيش صورة مختارة") + '</span>' +
        '<input class="field__input" type="text" id="designLink" dir="ltr" placeholder="أو حط لينك التصميم (اختياري)" value="' + esc(design.link) + '">' +
        '<span class="field__hint">الصورة بتتحفظ مع الطلب، وبتوصل لصاحب المتجر في الرسايل كمان.</span>' +
      '</div>';
    }

    var form = '<section class="cform">' +
      '<h2 class="cform__title">بيانات الطلب</h2>' +

      '<label class="field">' +
        '<span class="field__label">الاسم</span>' +
        '<input class="field__input" type="text" data-field="name" value="' + esc(checkout.name) + '" placeholder="اسمك بالكامل" autocomplete="name">' +
        '<span class="field__err" id="err-name" hidden></span>' +
      '</label>' +

      '<label class="field">' +
        '<span class="field__label">رقم التلفون</span>' +
        '<input class="field__input" type="tel" inputmode="tel" data-field="phone" value="' + esc(checkout.phone) + '" placeholder="01xxxxxxxxx" autocomplete="tel" dir="ltr">' +
        '<span class="field__err" id="err-phone" hidden></span>' +
      '</label>' +

      '<label class="field">' +
        '<span class="field__label">الإيميل <em>(اختياري)</em></span>' +
        '<input class="field__input" type="email" inputmode="email" data-field="email" value="' + esc(checkout.email) + '" placeholder="name@mail.com" autocomplete="email" dir="ltr">' +
      '</label>' +

      '<label class="field">' +
        '<span class="field__label">المحافظة</span>' +
        '<select class="field__input field__select" data-field="gov">' +
          '<option value=""' + (checkout.gov ? "" : " selected") + '>اختار المحافظة</option>' +
          GOVERNORATES.map(function (g) {
            return '<option value="' + esc(g) + '"' + (checkout.gov === g ? " selected" : "") + '>' + esc(g) + '</option>';
          }).join("") +
        '</select>' +
        '<span class="field__err" id="err-gov" hidden></span>' +
      '</label>' +

      '<label class="field">' +
        '<span class="field__label">الموقع</span>' +
        '<textarea class="field__input" rows="2" data-field="address" placeholder="المدينة أو الحي، الشارع، رقم العمارة">' + esc(checkout.address) + '</textarea>' +
        '<span class="field__err" id="err-address" hidden></span>' +
      '</label>' +

      '<div class="field field--plain">' +
        '<span class="field__label">الدفع</span>' +
        '<div class="seg seg--pay">' +
          '<button type="button" class="seg__btn" data-act="prepay" data-v="0">دفع عند الاستلام</button>' +
          '<button type="button" class="seg__btn" data-act="prepay" data-v="1">دفعت مقدمًا</button>' +
        '</div>' +
        '<p class="field__hint" id="payHint" hidden>هتطلب منك تبعت صورة التحويل في الرسايل بعد الطلب.</p>' +
        '<div class="paynum" id="payNum" hidden>' +
          '<span class="paynum__label">حوّل المبلغ على الرقم ده</span>' +
          '<b class="paynum__num" dir="ltr">' + esc(siteText("transfer_number")) + '</b>' +
          '<span class="paynum__hint">وبعد ما تحوّل، ابعتلنا صورة التحويل في الرسايل.</span>' +
        '</div>' +
      '</div>' +

      '<label class="field">' +
        '<span class="field__label">ملاحظة على الطباعة <em>(اختياري)</em></span>' +
        '<textarea class="field__input" rows="2" data-field="note" placeholder="اكتب تفاصيل الطباعة اللي عايزها هنا">' + esc(checkout.note) + '</textarea>' +
      '</label>' +

      designBlock() +

      '<p class="cform__err" id="formErr" hidden>كمّل الاسم والتلفون والموقع قبل ما تبعت الطلب.</p>' +
    '</section>';

    var parts = totalsParts();
    var sums = parts.sums, note = parts.note;

    var sumBox = '<section class="cartpage__sums" id="cartSums">' +
      '<div class="cartpage__sum cartpage__sum--products"><span>المنتج</span><b>' + money(cartSum()) + '</b></div>' +
      sums +
    '</section>';

    var waAsk = "عايز أستفسر عن طلب من Oneway";
    var infoBox = '<div class="cartpage__info">' +
      '<div><b>استبدال ٣ أيام</b><span>لو المقاس مش مظبوط</span></div>' +
      '<a class="cartpage__info-wa" href="' + waLink() + "?text=" + encodeURIComponent(waAsk) + '" target="_blank" rel="noopener" aria-label="واتساب Oneway للاستفسار عن طلب">' +
        '<b>واتساب للاستفسار</b><span dir="ltr">' + esc(waPretty()) + '</span><i>دوس تفتح واتساب</i>' +
      '</a>' +
    '</div>';

    var foot = '<div class="cartpage__box" id="cartBox">' +
      '<p class="cartpage__note">' + note + '</p>' +
      '<button class="cartpage__checkout" id="cartOrder" type="button">' +
        '<span>' + checkoutLabel(parts.total) + '</span>' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5.5"/><path d="M11 5.8 4.8 12l6.2 6.2"/></svg>' +
      '</button>' +
    '</div>';

    return '<div class="cartpage">' + head +
      '<ul class="cartpage__list">' + lines + '</ul>' + sumBox + infoBox + form + foot +
      '<p class="cartpage__foot-note">بنأكد التوصيل والدفع بالتليفون قبل الشحن.</p>' +
    '</div>';
  }

  function paintCheckout() {
    var seg = viewCart.querySelector(".seg--pay");
    if (seg) {
      Array.prototype.forEach.call(seg.querySelectorAll("button"), function (b) {
        b.setAttribute("aria-pressed", (b.getAttribute("data-v") === "1") === checkout.prepay ? "true" : "false");
      });
    }
    var hint = $("payHint");
    if (hint) hint.hidden = !checkout.prepay;
    var paynum = $("payNum");
    if (paynum) paynum.hidden = !checkout.prepay;
    syncCheckoutLink();
  }

  function orderDone(no) {
    var phone = checkout.phone.trim();
    try { localStorage.setItem("oneway-last-order-v1", JSON.stringify({ no: no, phone: phone })); } catch (e) {}
    try { if (window.OW_askPush) window.OW_askPush(); } catch (e) {}   /* once, right after the order lands */
    try { localStorage.removeItem(CHECKOUT_KEY); } catch (e) {}   /* the order is placed: drop the saved draft */
    cart = []; cartSave();
    if (!viewCart) return;
    viewCart.innerHTML = '<div class="cartpage"><div class="cartpage__box" style="text-align:center">' +
      '<h2 style="font-size:19px;font-weight:800;margin:8px 0 2px">تم استلام طلبك</h2>' +
      '<p style="color:#8d7c76;font-size:13px;margin:0 0 6px">رقم طلبك</p>' +
      '<div dir="ltr" style="font-size:22px;font-weight:800;letter-spacing:.06em;color:#5b1220">' + esc(no) + '</div>' +
      '<p style="color:#8d7c76;font-size:13px;margin:14px 0 0;line-height:1.7">هنكلمك على التلفون لتأكيد التوصيل والدفع.<br>تقدر تتابع حالة الطلب في أي وقت.</p>' +
      '<a class="btn btn--solid" href="#/track" style="margin-top:16px;display:inline-flex">تابع حالة الطلب</a>' +
    '</div></div>';
    window.scrollTo(0, 0);
    setTimeout(function () { location.hash = "#/track"; }, 1200);
  }

  /* تصميم العميل: صورة يرفعها في السلة، بتتحفظ مع الأوردر في الملاحظة وبتتبعت في الرسايل كمان */
  var design = { file: null, link: "" };

  function designPickedName() {
    if (!design.file) return "";
    var n = String(design.file.name || "").replace(/[<>]/g, "");
    return n.length > 40 ? n.slice(0, 38) + "…" : n;
  }

  function compressDesign(file, cb) {
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        var max = 1000, w = img.width, h = img.height;
        if (w > max || h > max) { var r = Math.min(max / w, max / h); w = Math.round(w * r); h = Math.round(h * r); }
        var cv = document.createElement("canvas"); cv.width = w; cv.height = h;
        cv.getContext("2d").drawImage(img, 0, 0, w, h);
        cb(cv.toDataURL("image/jpeg", 0.7).split(",")[1]);
      };
      img.onerror = function () { cb(null); };
      img.src = fr.result;
    };
    fr.onerror = function () { cb(null); };
    fr.readAsDataURL(file);
  }

  /* بيرفع الصورة على نفس نقطة النهاية اللي الشات بيستخدمها، ولو فشلت الأوردر بيكمل عادي */
  function uploadDesign(cb) {
    var ph = String(checkout.phone || "").replace(/[^0-9]/g, "");
    if (!design.file || ph.length < 9) return cb("");
    compressDesign(design.file, function (b64) {
      if (!b64) return cb("");
      fetch(ORDER_EP, {
        method: "POST", redirect: "follow",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "imgup", phone: ph, name: String(checkout.name || ""), mime: "image/jpeg", data: b64 })
      }).then(function (r) { return r.text(); }).then(function (t) { return JSON.parse(t); })
        .then(function (d) { cb(d && d.ok === true && d.id ? String(d.id) : ""); })
        .catch(function () { cb(""); });
    });
  }

  /* التصميم بيتبعت كرسالة في محادثة المتجر كمان، عشان صاحب المتجر يشوف الصورة نفسها */
  function sendDesignToChat(id) {
    var ph = String(checkout.phone || "").replace(/[^0-9]/g, "");
    if (!id || ph.length < 9) return;
    fetch(ORDER_EP, {
      method: "POST", redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "message", phone: ph, name: String(checkout.name || ""), text: "[img] " + id })
    }).catch(function () {});
  }

  var PENDING_KEY = "oneway-pending-order-v1";

  function pendingOrder() {
    try { return JSON.parse(localStorage.getItem(PENDING_KEY) || "null"); } catch (e) { return null; }
  }
  function savePending(qs) { try { localStorage.setItem(PENDING_KEY, JSON.stringify({ qs: qs, t: Date.now() })); } catch (e) {} }
  function clearPending() { try { localStorage.removeItem(PENDING_KEY); } catch (e) {} }
  function hidePendingBar() { var el = document.getElementById("orderBar"); if (el) el.hidden = true; }

  function showPendingBar() {
    var el = document.getElementById("orderBar");
    if (!el) {
      el = document.createElement("div");
      el.id = "orderBar";
      el.style.cssText = "position:fixed;left:0;right:0;bottom:calc(64px + env(safe-area-inset-bottom));z-index:99;margin:8px;padding:12px 14px;border-radius:14px;background:#fff4f2;border:1px solid #e4b8ae;color:#3a2a24;font:15px/1.5 system-ui,sans-serif;text-align:center;box-shadow:0 6px 18px rgba(0,0,0,.12)";
      document.body.appendChild(el);
    }
    el.hidden = false;
    el.innerHTML = 'عندك طلب لسه مبعتش — طلبك محفوظ على جهازك.<br><b id="orderRetry" style="cursor:pointer;color:#8a2b1e;text-decoration:underline">حاول تاني</b>';
  }

  /* the one and only retry path: same endpoint, same payload as the original send */
  function retryPending() {
    var p = pendingOrder();
    if (!p || !p.qs) { hidePendingBar(); return; }
    var b = document.getElementById("orderRetry");
    if (b) b.textContent = "بنبعت...";
    fetch(ORDER_EP + "?" + p.qs, { method: "GET", cache: "no-store", redirect: "follow" })
      .then(function (r) { return r.text(); })
      .then(function (t) {
        var d = JSON.parse(t);
        if (!d || d.ok !== true) throw new Error("bad");
        clearPending(); hidePendingBar(); orderDone(String(d.no || ""));
      })
      .catch(function () { if (b) b.textContent = "حاول تاني"; });
  }

  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest("#orderRetry") : null;
    if (!b) return;
    e.preventDefault();
    retryPending();
  });

  function orderFail() {
    var b = document.getElementById("cartOrder");
    if (b) { b.disabled = false; var sp = b.querySelector("span"); if (sp) sp.textContent = checkoutLabel(totalsParts().total); }
    var box = document.getElementById("formErr");
    if (box) { box.hidden = false; box.textContent = "مقدرناش نبعت الطلب — اتأكد من النت وجرب تاني."; }
  }

  var ORDER_EP = "https://script.google.com/macros/s/AKfycbzYdhVKLkNB-xIOkd38A88Q73ovtB-4TpcO-Q0niZukmsF8xlPHA7QJfCcQoJ5H-65xEg/exec";

  function submitOrder() {
   try {
    var errs = checkoutErrors();
    if (Object.keys(errs).length) {
      showFieldErrors(errs);
      var fb = document.getElementById("formErr");
      if (fb) fb.hidden = false;
      return;
    }
    var btn = document.getElementById("cartOrder");
    if (btn) { btn.disabled = true; var sp2 = btn.querySelector("span"); if (sp2) sp2.textContent = "بنبعت الطلب…"; }
    var info = shippingInfo();
    var ship = (info.kind === "town" || info.kind === "gov") ? info.price : 0;
    var items = cart.map(function (l) {
      return { n: l.name + " — اللون: " + l.colour + " — المقاس: " + l.size + " — " + (l.print ? "طباعة على ذوقك" : "بدون طباعة"), q: l.qty };
    });
    var total = cartSum() + ship;
    var finish = function (designId) {
      var noteOut = checkout.note.trim();
      if (designId) noteOut += (noteOut ? " | " : "") + "التصميم: [img] " + designId;
      if (design.link.trim()) noteOut += (noteOut ? " | " : "") + "لينك التصميم: " + design.link.trim();
      var qs = "action=order" +
        "&name=" + encodeURIComponent(checkout.name.trim()) +
        "&phone=" + encodeURIComponent(checkout.phone.trim()) +
        "&email=" + encodeURIComponent(checkout.email.trim()) +
        "&gov=" + encodeURIComponent(checkout.gov) +
        "&address=" + encodeURIComponent(checkout.address.trim()) +
        "&pay=" + encodeURIComponent(checkout.prepay ? "دفعت مقدمًا" : "عند الاستلام") +
        "&items=" + encodeURIComponent(JSON.stringify(items)) +
        "&ship=" + ship + "&total=" + total +
        "&note=" + encodeURIComponent(noteOut) +
        "&design=" + encodeURIComponent(designId || "");
      var ctl = window.AbortController ? new AbortController() : null;
      var tm = setTimeout(function () { if (ctl) ctl.abort(); }, 20000);
      fetch(ORDER_EP + "?" + qs, { method: "GET", cache: "no-store", redirect: "follow", signal: ctl ? ctl.signal : undefined })
        .then(function (r) { return r.text(); })
        .then(function (t) { clearTimeout(tm); var d = JSON.parse(t); if (!d || d.ok !== true) throw new Error("bad"); design = { file: null, link: "" }; clearPending(); hidePendingBar(); orderDone(String(d.no || "")); })
        .catch(function () { clearTimeout(tm); savePending(qs); showPendingBar(); orderFail(); });
    };

    /* الصورة تترفع الأول (لو فيه صورة)، والأوردر مبيستناهاش لو فشلت */
    if (design.file) {
      uploadDesign(function (id) {
        if (id) sendDesignToChat(id);
        finish(id);
      });
    } else {
      finish("");
    }
   } catch (e) { orderFail(); }
  }

  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest("#cartOrder") : null;
    if (!b) return;
    e.preventDefault();
    submitOrder();
  });
  function syncCheckoutLink() {
    var a = $("cartOrder");
    if (a && a.tagName === "A") a.setAttribute("href", "#/cart");
  }

  function showFieldErrors(errs) {
    ["name", "phone", "gov", "address"].forEach(function (k) {
      var el = $("err-" + k);
      if (!el) return;
      el.textContent = errs[k] || "";
      el.hidden = !errs[k];
    });
    var box = $("formErr");
    if (box) box.hidden = !Object.keys(errs).length;
  }

  /* رقم التليفون اللي العميل بعت بيه رسالة من صفحة المنتج، لو مفيش حساب مسجل */
  function fillFromChatPhone() {
    if (checkout.phone) return;
    try {
      var cp = String(localStorage.getItem("oneway-chat-phone-v1") || "").replace(/[^0-9]/g, "");
      if (cp.length >= 9) checkout.phone = cp;
    } catch (e) {}
  }

  function fillFromAccount() {
    var a = null;
    try { a = JSON.parse(localStorage.getItem("oneway-account-v1") || "null"); } catch (e) { a = null; }
    if (!a || !a.phone) { fillFromChatPhone(); return; }
    if (!checkout.name) checkout.name = ((a.first || "") + " " + (a.last || "")).trim();
    if (!checkout.phone) checkout.phone = a.phone;
    if (!checkout.email) checkout.email = a.email || "";
    if (!checkout.gov) checkout.gov = a.gov || "";
    if (!checkout.address) checkout.address = a.addr || "";
  }

  function renderCart() {
    fillFromAccount();
    viewCart.innerHTML = tplCart();
    paintBadges();
    paintCheckout();
  }

  viewCart.addEventListener("click", function (e) {
    var link = e.target.closest("#cartOrder");
    if (link) {
      var errs = checkoutErrors();
      showFieldErrors(errs);
      if (Object.keys(errs).length) {
        e.preventDefault();
        var first = errs.name ? "name" : errs.phone ? "phone" : errs.gov ? "gov" : "address";
        var input = viewCart.querySelector('[data-field="' + first + '"]');
        if (input) input.focus();
      }
      return;
    }

    var el = e.target.closest("[data-act]");
    if (!el) return;
    var act = el.getAttribute("data-act");

    if (act === "back") { history.length > 1 ? history.back() : (location.hash = "#/"); return; }

    /* the third print choice is not a selection: it opens the gallery section on the home page */
    if (act === "prints") { location.hash = "#prints"; return; }

    if (act === "prepay") {
      checkout.prepay = el.getAttribute("data-v") === "1";
      saveCheckout();
      paintCheckout();
      return;
    }

    var i = parseInt(el.getAttribute("data-i"), 10);
    if (act === "line-qty") {
      var d = parseInt(el.getAttribute("data-v"), 10);
      cart[i].qty = Math.max(1, Math.min(20, cart[i].qty + d));
      cartSave(); renderCart();
      return;
    }
    if (act === "line-del") {
      cart.splice(i, 1);
      cartSave(); renderCart();
    }
  });

  viewCart.addEventListener("change", function (e) {
    if (e.target.id === "designFile") {
      var f = e.target.files && e.target.files[0] ? e.target.files[0] : null;
      design.file = f && /^image\//.test(f.type || "") ? f : null;
      var picked = $("designPicked");
      if (picked) picked.textContent = design.file ? "هيتبعت: " + designPickedName() : "مفيش صورة مختارة";
      return;
    }
    if (e.target.tagName === "SELECT") handleFieldEdit(e);
  });

  viewCart.addEventListener("input", function (e) {
    if (e.target.id === "designLink") { design.link = e.target.value; return; }
  });

  viewCart.addEventListener("input", function (e) {
    if (e.target.tagName === "SELECT") return;
    handleFieldEdit(e);
  });

  function handleFieldEdit(e) {
    var field = e.target.getAttribute("data-field");
    if (!field) return;
    checkout[field] = e.target.value;
    saveCheckout();
    var err = $("err-" + field);
    if (err) { err.hidden = true; err.textContent = ""; }
    var box = $("formErr");
    if (box && !Object.keys(checkoutErrors()).length) box.hidden = true;

    if (field === "gov" || field === "address") {
      var parts2 = totalsParts();
      var sums2 = $("cartSums");
      if (sums2) {
        sums2.innerHTML = '<div class="cartpage__sum cartpage__sum--products"><span>المنتج</span><b>' + money(cartSum()) + '</b></div>' + parts2.sums;
      }
      var box2 = $("cartBox");
      if (box2) {
        box2.innerHTML = '<p class="cartpage__note">' + parts2.note + '</p>' +
          '<button class="cartpage__checkout" id="cartOrder" type="button">' +
            '<span>' + checkoutLabel(parts2.total) + '</span>' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5.5"/><path d="M11 5.8 4.8 12l6.2 6.2"/></svg>' +
          '</button>';
      }
      return;
    }
    syncCheckoutLink();
  }

  /* ---------- home: sections from the sheet ---------- */

  function applyData(table) {
    if (!table || table.length < 2) return false;
    var head = table[0].map(function (h) { return h.trim(); });
    var idx = {};
    head.forEach(function (h, i) { idx[h] = i; });
    if (idx.section === undefined || idx.product === undefined) return false;

    var products = [], byKey = {}, sections = [];
    for (var i = 1; i < table.length; i++) {
      var r = table[i];
      if (!r || !r.length) continue;
      var get = function (name) { return idx[name] === undefined ? "" : (r[idx[name]] || "").trim(); };
      var section = get("section"), name = get("product");
      if (!section || !name) continue;
      if (section.charAt(0) === "#") continue;          /* note rows */
      if (get("visible") === "لا") continue;
      var priceCell = get("price");
      if (!priceCell || !parseInt(priceCell, 10)) continue;  /* no price, no product */
      var key = section + "|" + name;
      if (!byKey[key]) {
        byKey[key] = {
          id: "d" + products.length,
          section: section,
          name: name,
          desc: get("desc"),
          price: parseInt(priceCell, 10),
          sort: parseInt(get("sort"), 10) || 9999,
          printFee: (function () {
            var pf = get("print_fee");
            if (pf === "") return SETTINGS.print_price;
            var n = parseInt(pf, 10);
            return isNaN(n) ? SETTINGS.print_price : n;
          })(),
          sizes: get("sizes") ? get("sizes").split(",").map(function (x) { return x.trim(); }).filter(Boolean) : SIZES.slice(),
          colours: []
        };
        products.push(byKey[key]);
        if (sections.indexOf(section) === -1) sections.push(section);
      }
      byKey[key].colours.push({
        name: get("colour"),
        hex: get("hex"),
        photo: resolvePhoto(get("photo")),
        photoBack: resolvePhoto(get("صورة خلفية")),
        printed: get("printed") === "نعم"
      });
    }
    if (!products.length) return false;
    products.sort(function (a, b) { return a.sort - b.sort; });

    Object.keys(PRODUCTS).forEach(function (k) { delete PRODUCTS[k]; });

    var bySection = {};

    products.forEach(function (p) {
      PRODUCTS[p.id] = {
        name: p.name, desc: p.desc, price: p.price, printFee: p.printFee,
        sizes: p.sizes, colours: p.colours, section: p.section
      };

      var first = p.colours.filter(function (c) { return c.photo; })[0] || p.colours[0] || { photo: "" };
      var card =
        '<article class="card" role="button" tabindex="0" data-product="' + p.id + '">' +
          '<div class="card__media"><img class="card__img" src="' + fastPhoto((first.photo || "").replace("sz=w1000", "sz=w800")) + '"' + photoSet(fastPhoto((first.photo || "").replace("sz=w1000", "sz=w800")), 380, 760, "(max-width: 480px) 46vw, 300px") + ' width="760" height="1000" alt="' + p.name + (p.desc ? " — " + p.desc : "") + " — Oneway" + '" loading="lazy" decoding="async"></div>' +
          '<div class="card__info">' +
            '<div class="card__text">' +
              '<h3 class="card__name">' + p.name + '</h3>' +
              '<p class="card__desc" style="display:block">' + (p.desc || "") + '</p>' +
            '</div>' +
            '<span class="price"><b>' + p.price + '</b><span class="price__cur">ج.م</span>' +
            '<svg class="price__arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5.5"/><path d="M11 5.8 4.8 12l6.2 6.2"/></svg></span>' +
          '</div>' +
        '</article>';

      (bySection[p.section] = bySection[p.section] || []).push(card);
    });

    GROUPS = bySection;
    renderGroups();

    Array.prototype.forEach.call(document.querySelectorAll(".card__img"), function (img) { guardImage(img); blendPhoto(img); });
    bindCards();
    return true;
  }

  function bindCards() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-product]"), function (card) {
      if (card.getAttribute("data-bound")) return;
      card.setAttribute("data-bound", "1");
      card.addEventListener("click", function () {
        location.hash = "#/p/" + card.getAttribute("data-product");
      });
      card.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          location.hash = "#/p/" + card.getAttribute("data-product");
        }
      });
    });
  }

  /* ---------- data: sheet first, committed CSV second ---------- */

  var SHEET_SOURCE = "data/source.txt";
  var SHEET_FALLBACK = "data/products.csv";

  var SRC_KEY = "oneway-source-v1";

  function sourceList(text) {
    var out = [];
    (text || "").split(/\r?\n/).forEach(function (line) {
      line = line.trim();
      if (line && line.charAt(0) !== "#") out.push(line);
    });
    return out;
  }

  /* the list of sheet links is remembered for an hour: one less round trip before the products */
  function sourceUrls() {
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(SRC_KEY) || "null"); } catch (e) { saved = null; }
    var fresh = saved && saved.list && saved.list.length && (Date.now() - (saved.t || 0) < 3600000);
    var net = fetch(SHEET_SOURCE, { cache: "no-store" })
      .then(function (r) { return r.ok ? r.text() : ""; })
      .then(function (text) {
        var out = sourceList(text);
        if (out.length) { try { localStorage.setItem(SRC_KEY, JSON.stringify({ t: Date.now(), list: out })); } catch (e) {} }
        return out.length ? out : (fresh ? saved.list : []);
      })
      .catch(function () { return fresh ? saved.list : []; });
    return fresh ? Promise.resolve(saved.list).then(function (l) { net.catch(function () {}); return l; }) : net;
  }

  function applyShipping(table) {
    if (!table || table.length < 2) return;
    var head = table[0].map(function (h) { return h.trim(); });
    var gi = head.indexOf("المحافظة");
    if (gi === -1) gi = 0;
    var pi = -1;
    head.forEach(function (h, i) {
      if (pi === -1 && i !== gi && /سعر|شحن|price/i.test(h)) pi = i;
    });
    if (pi === -1) pi = gi === 0 ? 1 : 0;

    for (var i = 1; i < table.length; i++) {
      var r = table[i];
      if (!r) continue;
      var gov = (r[gi] || "").trim();
      var raw = String(r[pi] == null ? "" : r[pi]).replace(/[^\d.]/g, "");
      if (!gov || !raw) continue;
      var n = parseFloat(raw);
      if (isFinite(n) && n > 0) SHIPPING[gov] = n;
    }
  }

  /* ---------- his own text and links, from the بيانات الموقع tab ---------- */

  var SITE = {};   /* key -> value, straight from the tab */

  /* used when a row is empty, so the site never changes by itself */
  var SITE_FALLBACK = {
    brand_line: "كل قطعة وراها فكرة، وكل تصميم معمول عشان يبقى مختلف.\nإنت مش بتشتري قطعة وخلاص… إنت بتختار ستايل معمول بروح One Way.",
    instagram: "https://www.instagram.com/onewayofficial.eg",
    tiktok: "https://www.tiktok.com/@one.way0000",
    facebook: "https://www.facebook.com/share/1CrLCY7N9u/",
    whatsapp_channel: "https://whatsapp.com/channel/0029VbE6nywLdQeWa3Yz0B0r",
    transfer_number: "01108285041",
    size_guide: "M ٥٥–٧٠ / L ٧٠–٨٢ / XL ٨٢–٩٥ / XXL ٩٥–١١٠"
  };

  function siteText(key) {
    var v = SITE[key];
    v = v == null ? "" : String(v).trim();
    return v || SITE_FALLBACK[key] || "";
  }

  function parseSizeGuide(text) {
    var out = {};
    String(text || "").split("/").forEach(function (part) {
      var m = part.trim().match(/^([A-Za-z]+)\s+(.+)$/);
      if (!m) return;
      var size = m[1].toUpperCase();
      if (SIZES.indexOf(size) === -1) return;
      out[size] = m[2].trim();
    });
    if (Object.keys(out).length) SIZE_WEIGHT = out;
  }

  /* خط الموقع مفيهوش رموز إيموجي، فالفلاج والقلب بيطلعوا مربعات فاضية: بنشيلهم قبل الرسم */
  function cleanBrandText(s) {
    return String(s || "")
      .replace(/[\u{1F000}-\u{1FAFF}\u{2190}-\u{21FF}\u{2300}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE00}-\u{FE0F}\u{200D}]/gu, "")
      .replace(/[ \t]+$/gm, "")
      .replace(/[ \t]{2,}/g, " ")
      .replace(/\s+([.،!؟])/g, "$1")
      .trim();
  }

  function endDot(t) { return /[.!؟،…]$/.test(t) ? t : t + "."; }

  function paintSiteText() {
    var html = endDot(cleanBrandText(siteText("brand_line"))).split(/\r?\n/).map(esc).join("<br>");
    var hero = document.querySelector(".hero__intro");
    if (hero) hero.innerHTML = html;
    var footLine = document.querySelector(".foot__line");
    if (footLine) footLine.innerHTML = html;

    [["instagram", "instagram"], ["tiktok", "tiktok"], ["facebook", "facebook"]]
      .forEach(function (pair) {
        var a = document.querySelector('.foot__link[data-site="' + pair[1] + '"]');
        var v = siteText(pair[0]);
        if (a && v) a.setAttribute("href", v);
      });

    parseSizeGuide(siteText("size_guide"));
  }

  function applySiteText(table) {
    if (!table || !table.length) return;
    for (var i = 1; i < table.length; i++) {
      var r = table[i];
      if (!r) continue;
      var k = String(r[0] || "").trim();
      if (!k || k.charAt(0) === "#") continue;
      SITE[k] = r[1] == null ? "" : String(r[1]);
    }
    paintSiteText();
  }

  /* a sheet read is kept for a few minutes so the second visit paints at once,
     and the network copy always comes back on top of it */
  var CSV_TTL = 10 * 60 * 1000;

  function sheetGet(url, apply, after) {
    if (!url) return Promise.resolve("");
    var key = "oneway-csv:" + url, saved = null;
    try { saved = JSON.parse(localStorage.getItem(key) || "null"); } catch (e) { saved = null; }
    var fresh = saved && typeof saved.text === "string" && saved.text && (Date.now() - (saved.t || 0) < CSV_TTL);
    var net = fetch(url, { cache: "no-store" })
      .then(function (r) { return r.ok ? r.text() : ""; })
      .then(function (text) {
        if (!text) return fresh ? saved.text : "";
        try { localStorage.setItem(key, JSON.stringify({ t: Date.now(), text: text })); } catch (e) {}
        if (!fresh || text !== saved.text) { if (apply) apply(text); if (after) after(); }
        return text;
      })
      .catch(function () { return fresh ? saved.text : ""; });
    if (fresh) { if (apply) apply(saved.text); net.catch(function () {}); return Promise.resolve(saved.text); }
    return net;
  }

  /* the gallery keeps the last set it managed to read: a dropped connection shows the saved
     photos instead of falling back to the 18 built-in ones, and it refills when the net returns */
  function loadPrints(url) {
    if (!url) return Promise.resolve("");
    var key = "oneway-csv:" + url, saved = null;
    try { saved = JSON.parse(localStorage.getItem(key) || "null"); } catch (e) { saved = null; }
    function paint(text) { if (text) paintPrintsRows(csvRows(text)); }
    if (saved && saved.text) paint(saved.text);
    function attempt(n) {
      return fetch(url, { cache: "no-store" })
        .then(function (r) { if (!r.ok) throw new Error("sheet " + r.status); return r.text(); })
        .then(function (text) {
          if (!text) throw new Error("empty");
          try { localStorage.setItem(key, JSON.stringify({ t: Date.now(), text: text })); } catch (e) {}
          if (!saved || text !== saved.text) paint(text);
          return text;
        })
        .catch(function () {
          if (n < 1) return new Promise(function (ok) { setTimeout(ok, 900); }).then(function () { return attempt(n + 1); });
          return saved && saved.text ? saved.text : "";
        });
    }
    var first = attempt(0);
    if (!window.__owPrintsBack) {
      window.__owPrintsBack = 1;
      window.addEventListener("online", function () {
        fetch(url, { cache: "no-store" })
          .then(function (r) { return r.ok ? r.text() : ""; })
          .then(function (text) {
            if (!text) return;
            try { localStorage.setItem(key, JSON.stringify({ t: Date.now(), text: text })); } catch (e) {}
            paint(text);
          })
          .catch(function () {});
      });
    }
    return first;
  }

  /* a slim drag bar for the gallery: it follows the page scroll and can be dragged to move down */
  function initPrintBar() {
    if (document.getElementById("owPrintBar")) return;
    var st = document.createElement("style");
    st.textContent =
      "html.ow-nosb{scrollbar-width:none;-ms-overflow-style:none}" +
      "html.ow-nosb::-webkit-scrollbar{width:0;height:0}" +
      "#owPrintBar{position:fixed;top:0;right:0;width:13px;height:100%;z-index:70;display:none;pointer-events:none;" +
      "background:rgba(91,18,32,.10);border-radius:13px 0 0 13px}" +
      "#owPrintBar.act{display:block}" +
      "#owPrintBar b{position:absolute;right:3px;width:7px;border-radius:5px;pointer-events:auto;cursor:grab;height:90px;" +
      "background:linear-gradient(180deg,#a12b3d,#5b1220);box-shadow:0 1px 6px rgba(91,18,32,.5);" +
      "touch-action:none;-webkit-user-select:none;user-select:none;will-change:top}" +
      "#owPrintBar b:active{cursor:grabbing;background:#5b1220}";
    document.head.appendChild(st);
    var bar = document.createElement("div");
    bar.id = "owPrintBar";
    bar.innerHTML = "<b></b>";
    document.body.appendChild(bar);
    var thumb = bar.firstChild;
    var dragging = false, grabY = 0;

    function scroller() { return document.scrollingElement || document.documentElement; }
    function maxScroll() { return Math.max(0, scroller().scrollHeight - window.innerHeight); }
    function span() { return Math.max(1, window.innerHeight - thumb.offsetHeight); }
    function jump(y) {
      var s = scroller();
      var prev = s.style.scrollBehavior;
      s.style.scrollBehavior = "auto";
      s.scrollTop = y;
      if (prev !== "auto") s.style.scrollBehavior = prev;
    }
    function sync() {
      if (dragging) return;
      var vp = document.getElementById("view-prints");
      var on = !!(vp && !vp.hidden && maxScroll() > 40);
      if (on !== bar.classList.contains("act")) {
        bar.classList.toggle("act", on);
        document.documentElement.classList.toggle("ow-nosb", on);
      }
      if (!on) return;
      var h = window.innerHeight, th = Math.min(90, Math.round(h * 0.25));
      thumb.style.height = th + "px";
      var p = maxScroll() ? (scroller().scrollTop / maxScroll()) : 0;
      thumb.style.top = Math.round(p * (h - th)) + "px";
    }
    function moveTo(clientY) {
      var s = span();
      var top = clientY - grabY;
      if (top < 0) top = 0;
      if (top > s) top = s;
      thumb.style.top = top + "px";
      jump(top / s * maxScroll());
    }
    function down(e) {
      dragging = true;
      grabY = e.clientY - thumb.getBoundingClientRect().top;
      e.preventDefault();
      e.stopPropagation();
      if (thumb.setPointerCapture) { try { thumb.setPointerCapture(e.pointerId); } catch (err) {} }
    }
    function move(e) {
      if (!dragging) return;
      e.preventDefault();
      moveTo(e.clientY);
    }
    function up(e) {
      if (!dragging) return;
      dragging = false;
      if (thumb.releasePointerCapture) { try { thumb.releasePointerCapture(e.pointerId); } catch (err) {} }
      sync();
    }
    thumb.addEventListener("pointerdown", down);
    thumb.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    thumb.addEventListener("touchstart", function (e) { e.preventDefault(); }, { passive: false });
    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    setInterval(sync, 700);
    sync();
  }

  function loadProducts() {
    sourceUrls().then(function (urls) {
      var productsUrl = urls[0] || "";
      var townsUrl = urls[2] || "";
      var settingsUrl = urls[3] || "";
      var sectionsUrl = urls[4] || "";
      var siteUrl = urls[5] || "";
      var printsUrl = urls[6] || "";

      var live = productsUrl
        ? fetch(productsUrl, { cache: "no-store" }).then(function (r) {
            if (!r.ok) throw new Error("sheet " + r.status);
            return r.text();
          })
        : Promise.reject(new Error("no sheet url"));

      var settings = settingsUrl
        ? sheetGet(settingsUrl, function (text) { applySettings(csvRows(text)); })
        : Promise.resolve();

      var sections = sectionsUrl
        ? sheetGet(sectionsUrl, function (text) { applySections(csvRows(text)); }, function () { renderGroups(); })
        : Promise.resolve();

      var site = siteUrl
        ? sheetGet(siteUrl, function (text) { applySiteText(csvRows(text)); })
        : Promise.resolve();

      var towns = townsUrl
        ? sheetGet(townsUrl, function (text) { applyTowns(csvRows(text)); })
        : Promise.resolve();

      var prints = printsUrl ? loadPrints(printsUrl) : Promise.resolve();

      var products = live
        .then(function (text) {
          sheetStamp = text;
          var table = csvRows(text);
          if (!applyData(table)) throw new Error("empty sheet");
        })
        .catch(function () {
          return fetch(SHEET_FALLBACK, { cache: "no-store" })
            .then(function (r) { return r.ok ? r.text() : Promise.reject(new Error("no csv")); })
            .then(function (text) { applyData(csvRows(text)); })
            .catch(function () {});
        });

      Promise.all([settings, sections, products, towns, site, prints]).then(function () {
        paintBadges();
        renderGroups();
        route();
        paintStructuredData();
        paintHomeExtras();
        paintHero();
      });
    });
  }

  /* ---------- hero photo: the original asset, failing soft if it will not load ---------- */

  var HERO_SPARE = ["assets/img/navy-hoodie.webp", "assets/img/brown-hoodie.webp", "assets/img/white-hoodie.webp"];

  function paintHero() {
    var img = document.getElementById("heroImg");
    if (!img || img.getAttribute("data-hero")) return;
    img.setAttribute("data-hero", "1");
    var at = 0;
    function next() {
      if (at < HERO_SPARE.length) { img.src = HERO_SPARE[at++]; return; }
      img.removeAttribute("src");
      img.hidden = true;          /* never leave the alt text or a white void on screen */
    }
    img.addEventListener("error", next);
    if (img.complete && img.naturalWidth === 0) next();   /* already failed before this ran */
  }

  /* ---------- home extras driven by the settings tab ---------- */

  function paintHomeExtras() {
    var note = $("collectionNote");
    if (note) {
      note.innerHTML = "السعر قدام كل موديل — دوس عليه يفتح على طول";
    }

    var wa = $("homeWa");
    if (wa) {
      var show = String(SETTINGS.whatsapp_block || "").trim() === "نعم";
      wa.hidden = !show;
      if (show) {
        wa.innerHTML = '<section class="order">' +
          '<h2 class="order__title">عايز تسأل قبل ما تطلب؟</h2>' +
          '<p class="order__text">كلمنا في الرسايل وابعتلنا المقاس أو الطباعة اللي محتاجها.</p>' +
          '<a class="btn btn--solid" href="#/chat">كلمنا في الرسايل</a>' +
        '</section>';
      }
    }

    var closed = $("shopClosed");
    if (closed) closed.hidden = shopOpen();
  }

  /* ---------- structured data for search ---------- */

  function paintStructuredData() {
    var items = [];
    Object.keys(PRODUCTS).forEach(function (id, i) {
      var p = PRODUCTS[id];
      if (!p || !p.name) return;
      items.push({
        "@type": "ListItem",
        "position": i + 1,
        "item": {
          "@type": "Product",
          "name": p.name,
          "description": p.desc || p.name,
          "image": "https://oneway-shop.github.io/" + ((p.colours[0] && p.colours[0].photo) || "assets/img/og.jpg"),
          "brand": { "@type": "Brand", "name": "Oneway" },
          "offers": {
            "@type": "Offer",
            "price": String(p.price),
            "priceCurrency": "EGP",
            "availability": "https://schema.org/InStock",
            "url": "https://oneway-shop.github.io/"
          }
        }
      });
    });
    if (!items.length) return;

    var data = { "@context": "https://schema.org", "@type": "ItemList", "itemListElement": items };
    var el = document.getElementById("ld-products");
    if (!el) {
      el = document.createElement("script");
      el.type = "application/ld+json";
      el.id = "ld-products";
      document.head.appendChild(el);
    }
    el.textContent = JSON.stringify(data);
  }

  /* ---------- install as an app ---------- */

  var installEvent = null;
  var installArmed = false;

  /* the owner asked for the install notice to be gone: nothing shows it any more */
  function showInstallBar(hint) {
    return;
  }

  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    installEvent = e;
    showInstallBar("يفتح زي التطبيق، وأسرع في كل مرة.");
  });

  window.addEventListener("appinstalled", function () {
    installEvent = null;
    var bar = document.getElementById("installBar");
    if (bar) bar.hidden = true;
  });

  (function wireInstall() {
    var bar = document.getElementById("installBar");
    var btn = document.getElementById("installBtn");
    var close = document.getElementById("installClose");
    if (!bar || !btn) return;

    close.addEventListener("click", function () {
      bar.hidden = true;
    });

    /* Messenger, Instagram, Facebook, TikTok and friends cannot install a PWA at all,
       so there is no prompt to open: the tap has to say what to do instead. */
    var uaNow = navigator.userAgent || "";
    var inApp = /FBAN|FBAV|FB_IAB|Instagram|Messenger|Line\/|TikTok|musical_ly|Twitter|Snapchat|Pinterest/i.test(uaNow);

    btn.addEventListener("click", function (ev) {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      if (installEvent) {
        var evt = installEvent;
        installEvent = null;
        try { evt.prompt(); } catch (e) {}
        if (evt.userChoice && evt.userChoice.then) {
          evt.userChoice.then(function (res) { if (res && res.outcome === "accepted") bar.hidden = true; }, function () {});
        }
        return;
      }
      var hint = document.getElementById("installHint");
      if (hint) {
        if (inApp) {
          hint.textContent = "المتصفح اللي فاتح بيه الموقع مش بيثبت التطبيقات. اضغط النقط اللي فوق ← «فتح في المتصفح»، وبعدين من كروم: ⋮ ← «إضافة إلى الشاشة الرئيسية».";
        } else if (/iPad|iPhone|iPod/.test(uaNow)) {
          hint.textContent = "من سفاري: اضغط زر المشاركة تحت، وبعدين «إضافة إلى الشاشة الرئيسية».";
        } else {
          hint.textContent = "من كروم: اضغط ⋮ فوق على اليمين، وبعدين «إضافة إلى الشاشة الرئيسية».";
        }
      }
    });

    var ua = navigator.userAgent || "";
    var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    var standalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
    if (isIOS && !standalone) {
      setTimeout(function () { showInstallBar("من سفاري: اضغط زر المشاركة تحت، وبعدين «إضافة إلى الشاشة الرئيسية»."); }, 2500);
    }

    /* keep the bar visible while the app is not installed; the button only opens the real prompt */
    if (!standalone) {
      setTimeout(function () {
        showInstallBar(null);
        btn.disabled = false;   /* never a dead button: a tap always answers */
      }, 1200);
    }
  })();

  /* ---------- service worker ---------- */

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").then(function (reg) {
        reg.addEventListener("updatefound", function () {
          var w = reg.installing;
          if (!w) return;
          w.addEventListener("statechange", function () {
            if (w.state === "installed" && navigator.serviceWorker.controller) showUpdate();
          });
        });
      }).catch(function () {});
    });
  }

  /* ---------- keep the shop in step with the sheet, quietly ---------- */

  function midCheckout() {
    var h = location.hash || "";
    if (h !== "#/cart") return false;
    return !!(checkout && (checkout.name || checkout.phone || checkout.address || checkout.gov));
  }

  var sheetStamp = "";
  var lastCheck = 0;
  var updateShown = false;

  function showUpdate() {
    var bar = $("updateBar");
    if (!bar || updateShown) return;
    var install = $("installBar");
    if (install) install.hidden = true;      /* one bar at a time */
    bar.hidden = false;
    updateShown = true;
  }

  function currentBuild() {
    var tag = document.querySelector('script[src*="assets/js/app.js"]');
    var src = tag ? tag.getAttribute("src") : "";
    var m = src.match(/v=(\d+)/);
    return m ? m[1] : "";
  }

  function checkDeployVersion() {
    fetch("index.html?cb=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.text() : ""; })
      .then(function (html) {
        var m = html.match(/assets\/js\/app\.js\?v=(\d+)/);
        if (m && currentBuild() && m[1] !== currentBuild()) showUpdate();
      })
      .catch(function () {});
  }

  function checkForUpdate() {
    if (document.hidden || updateShown) return;
    if (Date.now() - lastCheck < 45000) return;        /* never hammer the sheet */
    if (midCheckout()) return;                         /* do not nag over a half-filled order */
    lastCheck = Date.now();
    checkDeployVersion();
    sourceUrls().then(function (urls) {
      if (!urls[0]) return null;
      return fetch(urls[0], { cache: "no-store" })
        .then(function (r) { return r.ok ? r.text() : ""; })
        .then(function (text) { if (sheetStamp && text && text !== sheetStamp) showUpdate(); })
        .catch(function () {});
    }).catch(function () {});
  }

  setInterval(function () { if (!document.hidden) checkForUpdate(); }, 60000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) checkForUpdate(); });
  window.addEventListener("focus", checkForUpdate);

  (function wireUpdateBar() {
    var btn = $("updateBtn");
    var close = $("updateClose");
    if (btn) btn.addEventListener("click", function () { location.reload(); });
    if (close) close.addEventListener("click", function () {
      var bar = $("updateBar");
      if (bar) bar.hidden = true;
    });
  })();

  paintBadges();
  paintHero();
  if (pendingOrder()) showPendingBar();
  route();
  loadProducts();
  initPrintBar();
})();

/* ---- footer: unique visitors count ---- */
(function () {
  var NS = "oneway-shop";
  var KEY = "visitors";
  var API = "https://abacus.jasoncameron.dev";

  var box = document.getElementById("viewCount");
  var num = document.getElementById("viewCountNum");
  if (!box || !num) return;

  var seen = false;
  try { seen = localStorage.getItem("ow_visitor") === "1"; } catch (e) {}

  fetch(API + "/" + (seen ? "get" : "hit") + "/" + NS + "/" + KEY, { mode: "cors" })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      if (d && typeof d.value === "number") {
        num.textContent = String(d.value);
        box.hidden = false;
      }
      try { localStorage.setItem("ow_visitor", "1"); } catch (e) {}
    })
    .catch(function () {});
})();

try{(function(){var run=function(){var N="oneway-shop",A="https://abacus.jasoncameron.dev",p=function(n){return(n<10?"0":"")+n},d=new Date(),k="visitors-"+d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate()),sa=false,sd=false;try{sa=localStorage.getItem("ow_visitor")==="1";sd=localStorage.getItem("ow_day")===k}catch(e){}function b(x,s){try{return fetch(A+"/"+(s?"get":"hit")+"/"+N+"/"+x,{mode:"cors",cache:"no-store"}).then(function(r){return r.json()}).catch(function(){})}catch(e){}}b("visitors",sa);b(k,sd);try{localStorage.setItem("ow_visitor","1");localStorage.setItem("ow_day",k)}catch(e){}};if(document.readyState==="complete"){setTimeout(function(){requestIdleCallback(run,{timeout:6000})},1500);}else{window.addEventListener("load",function(){setTimeout(function(){requestIdleCallback(run,{timeout:6000})},1500)});}})()}catch(e){}/* ---- footer: share button ---- */
(function () {
  var btn = document.getElementById("shareBtn");
  var toast = document.getElementById("shareToast");
  var timer = null;

  function say() {
    if (!toast) return;
    toast.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(function () { toast.hidden = true; }, 2200);
  }
  function copyFallback(url) {
    var ta = document.createElement("textarea");
    ta.value = url;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    ta.remove();
    say();
  }
  if (!btn) return;
  btn.addEventListener("click", function () {
    var url = location.origin + location.pathname;
    if (navigator.share) {
      navigator.share({ title: "Oneway — هوديز وسويت شيرتات", text: "شوف Oneway", url: url })
        .catch(function () {});
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(say, function () { copyFallback(url); });
    } else {
      copyFallback(url);
    }
  });

  /* after the page is usable, quietly fill the cache with the photos it showed,
     so the next visit has them before they are asked for */
  function warmImages() {
    try {
      var cn = navigator.connection || {};
      if (cn.saveData || /(^|-)2g$/.test(cn.effectiveType || "")) return;
    } catch (e) {}
    var urls = [];
    var limit = Math.max(2, Math.round(innerHeight * 2));
    Array.prototype.forEach.call(document.querySelectorAll("img"), function (i) {
      var v = i.getAttribute("src");
      if (!v || v.indexOf("data:") === 0 || urls.indexOf(v) !== -1) return;
      var r = i.getBoundingClientRect();
      if (r.top > limit) return;          /* only what the next screen will show */
      urls.push(v);
    });
    urls = urls.slice(0, 10);
    var at = 0;
    function next() {
      if (at >= urls.length) return;
      var u = urls[at++];
      fetch(u, { cache: "default" }).catch(function () {}).then(function () { setTimeout(next, 120); });
    }
    next();
  }
  if (document.readyState === "complete") {
    setTimeout(function () { if ("requestIdleCallback" in window) requestIdleCallback(warmImages, { timeout: 6000 }); else warmImages(); }, 2500);
  } else {
    window.addEventListener("load", function () {
      setTimeout(function () { if ("requestIdleCallback" in window) requestIdleCallback(warmImages, { timeout: 6000 }); else warmImages(); }, 2500);
    });
  }
})();
