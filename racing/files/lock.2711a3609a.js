// The test address's password page (seal.mjs): opens the page sealed inside this one. The key is kept where the game's own
// test copy keeps it, "gwc:key", so either one opens both.
(function () {
  var sealed = document.getElementById("page"), gate = document.querySelector(".gate"), subtle = crypto.subtle;
  function bytes(s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }
  function open(key) {
    var b = bytes(sealed.textContent);
    return subtle.decrypt({ name: "AES-GCM", iv: b.slice(0, 12) }, key, b.slice(12)).then(function (gz) {
      return new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
    });
  }
  function show(html) {
    var at = location.hash.slice(1);
    document.open();
    document.write(html);
    document.close();
    if (at) addEventListener("load", function () { var x = document.getElementById(at); if (x) x.scrollIntoView(); });
  }
  function ask() {
    gate.hidden = false;
    var form = gate.querySelector("form"), box = form.querySelector("input"), button = form.querySelector("button"), bad = form.querySelector(".bad");
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      button.disabled = true;
      bad.textContent = "";
      subtle.importKey("raw", new TextEncoder().encode(box.value.trim()), "PBKDF2", false, ["deriveKey"]).then(function (base) {
        return subtle.deriveKey({ name: "PBKDF2", salt: bytes(sealed.dataset.salt), iterations: +sealed.dataset.rounds, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, true, ["decrypt"]);
      }).then(function (key) {
        return open(key).then(function (html) {
          return subtle.exportKey("raw", key).then(function (raw) {
            try { localStorage.setItem("gwc:key", btoa(String.fromCharCode.apply(null, new Uint8Array(raw)))); } catch (e) { /* private browsing: asked again next time */ }
            show(html);
          });
        });
      }).catch(function () { button.disabled = false; bad.textContent = "That password didn’t work."; box.select(); });
    });
  }
  var kept = null;
  try { kept = localStorage.getItem("gwc:key"); } catch (e) { /* none */ }
  if (!kept) return ask();
  Promise.resolve().then(function () { return subtle.importKey("raw", bytes(kept), "AES-GCM", false, ["decrypt"]); }).then(open).then(show, ask);
})();
