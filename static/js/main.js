/* =========================================================================
   bolly — small UI interactions (mobile nav toggle)
   ========================================================================= */
(function () {
  var toggle = document.getElementById("navToggle");
  var pill = document.getElementById("navPill");
  if (!toggle || !pill) return;

  toggle.addEventListener("click", function () {
    var open = pill.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  });

  // Close the menu after choosing a link (mobile)
  pill.addEventListener("click", function (e) {
    if (e.target.closest("a") && pill.classList.contains("open")) {
      pill.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    }
  });

  // Reset state when resizing back up to desktop
  var mq = window.matchMedia("(min-width: 721px)");
  var handler = function () {
    if (mq.matches) {
      pill.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    }
  };
  if (mq.addEventListener) mq.addEventListener("change", handler);
  else if (mq.addListener) mq.addListener(handler);
})();
