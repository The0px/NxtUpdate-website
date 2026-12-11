(function () {
  if (
    document.querySelector(
      'script[src="https://rybbit.nxtaigen.com/api/script.js"]',
    )
  ) {
    return;
  }

  const script = document.createElement("script");
  script.src = "https://rybbit.nxtaigen.com/api/script.js";
  script.setAttribute("data-site-id", "8662d73ab409");
  script.defer = true;
  document.head.appendChild(script);
})();