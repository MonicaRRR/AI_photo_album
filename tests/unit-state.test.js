/* Unit tests — normalizeState */
Harness.suite("state", () => {
  Harness.test("normalizeState rejects illegal theme", () => {
    const next = normalizeState({ theme: "neon", reviewRange: "最近 99 天", mediaFilter: "未知" });
    assertEq(next.theme, "system");
    assertEq(next.reviewRange, "最近 7 天");
    assertEq(next.mediaFilter, "全部素材");
    assertEq(next.stateVersion, 3);
  });

  Harness.test("normalizeState restores lastRoute", () => {
    const next = normalizeState({ lastRoute: "profile" });
    assertEq(next.lastRoute, "profile");
  });

  Harness.test("normalizeState keeps undoSnapshot object or null", () => {
    assertEq(normalizeState({ undoSnapshot: "bad" }).undoSnapshot, null);
    const snap = normalizeState({ undoSnapshot: { cacheSize: "0 MB" } }).undoSnapshot;
    assert(snap && snap.cacheSize === "0 MB");
  });

  Harness.test("normalizeState bounds caption undo history", () => {
    const long = Array.from({ length: 25 }, (_, i) => ({ index: i, before: "a", after: "b" }));
    const next = normalizeState({ captionUndoHistory: long, captionRedoHistory: "bad" });
    assertEq(next.captionUndoHistory.length, 20);
    assertEq(next.captionRedoHistory.length, 0);
  });
});
