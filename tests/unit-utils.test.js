/* Unit tests — utils */
Harness.suite("utils", () => {
  Harness.test("escapeHtml escapes markup", () => {
    assertEq(escapeHtml(`<a href="x">y's</a>`), "&lt;a href=&quot;x&quot;&gt;y&#39;s&lt;/a&gt;");
    assertEq(escapeHtml(null), "");
  });

  Harness.test("fmt formats seconds", () => {
    assertEq(fmt(8), "8秒");
    assertEq(fmt(65), "1:05");
    assertEq(fmt(120), "2:00");
  });

  Harness.test("clamp and clock", () => {
    assertEq(clamp(5, 0, 3), 3);
    assertEq(clock(75), "01:15");
  });

  Harness.test("rubberBand progressively resists overshoot", () => {
    const near = rubberBand(20, 400);
    const far = rubberBand(200, 400);
    assert(near > 0 && near < 20);
    assert(far > near && far < 200);
  });
});
