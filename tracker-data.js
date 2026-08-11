/*
 * RUN TRACKER CONFIGURATION
 * -------------------------
 * Edit this file to reuse the dashboard for a new project.
 *
 * - IDs must be unique and should not change after a run starts.
 * - deadline accepts an ISO date with a timezone, for example:
 *   "2026-09-15T09:00:00-04:00". Use null when there is no deadline.
 * - task status must be "Todo", "WIP", or "Done".
 * - task priority must be "MUST", "NICE", or "EXTRA".
 * - ownerIds and workflow refer to IDs declared below.
 */
window.RUN_TRACKER_CONFIG = {
  version: 1,
  storageKey: "internal-run-tracker.example.v1",

  project: {
    title: "Internal Run Tracker",
    subtitle: "A local-first execution board for a focused team run",
    deadline: null,
    countdownLabel: "Time to the run",
    mustNote: "Protect this scope first",
    allNote: "Includes nice-to-have and stretch work",
    accent: "#2a78d6",
  },

  owners: [
    { id: "lead", name: "Project lead", role: "Scope & decisions" },
    { id: "delivery", name: "Delivery owner", role: "Build & execution" },
    { id: "review", name: "Reviewer", role: "Quality & sign-off" },
  ],

  workflows: [
    { id: "plan", label: "Plan", color: "#4b61c9" },
    { id: "build", label: "Build", color: "#d96735" },
    { id: "validate", label: "Validate", color: "#16876c" },
    { id: "launch", label: "Launch", color: "#a33d73" },
  ],

  tasks: [
    {
      id: "success-criteria",
      title: "Agree on success criteria",
      ownerIds: ["lead"],
      workflow: "plan",
      priority: "MUST",
      status: "Todo",
      day: "D-5",
      details: "Write down the outcome, the non-goals, and who makes the final call.",
    },
    {
      id: "dependencies",
      title: "Confirm inputs and dependencies",
      ownerIds: ["lead", "delivery"],
      workflow: "plan",
      priority: "NICE",
      status: "Todo",
      day: "D-4",
      details: "List anything the run depends on and assign a clear owner to each item.",
    },
    {
      id: "working-output",
      title: "Prepare the working output",
      ownerIds: ["delivery"],
      workflow: "build",
      priority: "MUST",
      status: "WIP",
      day: "D-3",
      details: "Produce the smallest complete version that can be reviewed end to end.",
    },
    {
      id: "integration-check",
      title: "Check the complete handoff",
      ownerIds: ["delivery", "review"],
      workflow: "build",
      priority: "MUST",
      status: "Todo",
      day: "D-2",
      details: "Verify that every piece arrives where the next person expects it.",
    },
    {
      id: "run-through",
      title: "Run the critical path once",
      ownerIds: ["lead", "review"],
      workflow: "validate",
      priority: "MUST",
      status: "Todo",
      day: "D-1",
      details: "Use the real sequence and record blockers; do not rely on isolated spot checks.",
    },
    {
      id: "risk-review",
      title: "Review open risks",
      ownerIds: ["review"],
      workflow: "validate",
      priority: "NICE",
      status: "Todo",
      day: "D-1",
      details: "Choose an owner and fallback for each risk that could stop the run.",
    },
    {
      id: "go-live",
      title: "Confirm the go-live decision",
      ownerIds: ["lead"],
      workflow: "launch",
      priority: "MUST",
      status: "Todo",
      day: "Run day",
      details: "Make the final decision against the agreed success criteria.",
    },
    {
      id: "follow-ups",
      title: "Capture follow-ups and decisions",
      ownerIds: ["lead", "delivery", "review"],
      workflow: "launch",
      priority: "EXTRA",
      status: "Todo",
      day: "After",
      details: "Record what changed, what remains open, and the next review date.",
    },
  ],
};
