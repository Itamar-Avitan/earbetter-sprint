const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const {
  applyStatuses,
  createSnapshot,
  parseImport,
  validateConfig,
} = require("../tracker-core.js");

function validConfig() {
  return {
    version: 1,
    storageKey: "run-tracker.test",
    project: {
      title: "Release run",
      subtitle: "Internal delivery board",
      deadline: null,
    },
    owners: [
      { id: "lead", name: "Project lead", role: "Coordination" },
      { id: "maker", name: "Builder", role: "Delivery" },
    ],
    workflows: [
      { id: "plan", label: "Plan", color: "#2a78d6" },
      { id: "ship", label: "Ship", color: "#1b9a70" },
    ],
    tasks: [
      {
        id: "scope",
        title: "Confirm scope",
        ownerIds: ["lead"],
        workflow: "plan",
        priority: "MUST",
        status: "Todo",
      },
      {
        id: "release",
        title: "Release the build",
        ownerIds: ["maker"],
        workflow: "ship",
        priority: "NICE",
        status: "WIP",
      },
    ],
  };
}

test("a complete human-edited configuration is accepted", () => {
  assert.deepEqual(validateConfig(validConfig()), []);
});

test("the shipped tracker-data.js example is valid", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "tracker-data.js"), "utf8");
  const context = { window: {} };
  vm.runInNewContext(source, context, { filename: "tracker-data.js" });

  assert.deepEqual(validateConfig(context.window.RUN_TRACKER_CONFIG), []);
});

test("duplicate IDs and unknown references are rejected with useful paths", () => {
  const config = validConfig();
  config.tasks[1].id = "scope";
  config.tasks[1].ownerIds = ["missing-person"];
  config.tasks[1].workflow = "missing-workflow";

  const errors = validateConfig(config);

  assert.ok(errors.some((error) => error.includes('tasks[1].id "scope" is duplicated')));
  assert.ok(errors.some((error) => error.includes('unknown owner "missing-person"')));
  assert.ok(errors.some((error) => error.includes('unknown workflow "missing-workflow"')));
});

test("IDs that collide with object internals are rejected", () => {
  const config = validConfig();
  config.tasks[0].id = "__proto__";

  const errors = validateConfig(config);

  assert.ok(errors.some((error) => error.includes('tasks[0].id "__proto__" is reserved')));
});

test("deadlines require a real ISO date-time with an explicit timezone", () => {
  const impossible = validConfig();
  impossible.project.deadline = "2026-02-31T09:00:00-05:00";
  const missingTimezone = validConfig();
  missingTimezone.project.deadline = "2026-08-10T09:00:00";
  const impossibleOffset = validConfig();
  impossibleOffset.project.deadline = "2026-08-10T09:00:00+14:01";

  assert.ok(validateConfig(impossible).includes("project.deadline must be null or an ISO date-time with a timezone"));
  assert.ok(validateConfig(missingTimezone).includes("project.deadline must be null or an ISO date-time with a timezone"));
  assert.ok(validateConfig(impossibleOffset).includes("project.deadline must be null or an ISO date-time with a timezone"));
});

test("saved statuses are applied only to matching tasks and allowed states", () => {
  const config = validConfig();

  const updated = applyStatuses(config, {
    scope: "Done",
    release: "not-a-status",
    deletedTask: "WIP",
  });

  assert.equal(updated.tasks[0].status, "Done");
  assert.equal(updated.tasks[1].status, "WIP");
  assert.equal(updated.tasks.length, 2);
  assert.equal(config.tasks[0].status, "Todo", "the source configuration stays unchanged");
});

test("an exported snapshot can be imported without losing status changes", () => {
  const config = validConfig();
  const snapshot = createSnapshot(config, { scope: "Done" }, "2026-08-10T12:00:00.000Z");

  const imported = parseImport(JSON.stringify(snapshot));

  assert.equal(imported.config.project.title, "Release run");
  assert.equal(imported.statuses.scope, "Done");
  assert.equal(snapshot.exportedAt, "2026-08-10T12:00:00.000Z");
});

test("a raw configuration file is also a valid import", () => {
  const imported = parseImport(JSON.stringify(validConfig()));

  assert.equal(imported.config.tasks.length, 2);
  assert.deepEqual(imported.statuses, {});
});
