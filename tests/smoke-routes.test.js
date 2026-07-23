/* Smoke tests — routing and home render */
Harness.suite("routes", () => {
  Harness.test("route reads hash", () => {
    location.hash = "#editor";
    assertEq(route(), "editor");
    location.hash = "#home";
    assertEq(route(), "home");
  });

  Harness.test("home render includes .homebar", () => {
    location.hash = "#home";
    render();
    assert($("#app .homebar"), "expected .homebar on home");
    assert($("#app .homebar b")?.textContent.includes("相册"), "expected album title");
  });
});
