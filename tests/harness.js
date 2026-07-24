/* Test harness — assert helpers and runner */
const Harness = (() => {
  const suites = [];
  let current = null;

  function test(name, fn) {
    if (!current) throw new Error("test() must run inside a suite callback");
    current.tests.push({ name, fn });
  }

  function suite(name, fn) {
    current = { name, tests: [] };
    suites.push(current);
    fn();
    current = null;
  }

  function assert(condition, message = "assertion failed") {
    if (!condition) throw new Error(message);
  }

  function assertEq(actual, expected, message) {
    const same = Object.is(actual, expected) || JSON.stringify(actual) === JSON.stringify(expected);
    if (!same) {
      throw new Error(message || `expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
    }
  }

  async function run() {
    const root = document.getElementById("results") || document.body;
    let passed = 0;
    let failed = 0;
    const lines = [];

    for (const group of suites) {
      lines.push(`\n## ${group.name}`);
      for (const item of group.tests) {
        try {
          await item.fn();
          passed += 1;
          lines.push(`✓ ${item.name}`);
        } catch (error) {
          failed += 1;
          lines.push(`✗ ${item.name} — ${error.message || error}`);
          console.error(group.name, item.name, error);
        }
      }
    }

    const summary = `Passed ${passed} / Failed ${failed} / Total ${passed + failed}`;
    lines.unshift(summary);
    root.textContent = lines.join("\n");
    document.title = failed ? `FAIL — ${summary}` : `OK — ${summary}`;
    return { passed, failed };
  }

  // Allow bare test() registration by creating an implicit suite when needed
  window.test = (name, fn) => {
    if (!current) {
      current = { name: "default", tests: [] };
      suites.push(current);
      const created = current;
      created.tests.push({ name, fn });
      current = null;
      return;
    }
    test(name, fn);
  };

  return { test, suite, assert, assertEq, run };
})();

const { assert, assertEq } = Harness;
window.assert = assert;
window.assertEq = assertEq;
window.Harness = Harness;
