(function exposeRunTrackerCore(root) {
  "use strict";

  const STATUSES = ["Todo", "WIP", "Done"];
  const PRIORITIES = ["MUST", "NICE", "EXTRA"];
  const RESERVED_IDS = new Set(["__proto__", "constructor", "prototype"]);

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function isObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }

  function isNonEmptyString(value) {
    return typeof value === "string" && value.trim().length > 0;
  }

  function isISODateTimeWithTimezone(value) {
    if (!isNonEmptyString(value)) return false;
    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-](?:(?:0\d|1[0-3]):[0-5]\d|14:00))$/);
    if (!match) return false;

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (month < 1 || month > 12) return false;
    const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    const daysInMonth = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    return day >= 1 && day <= daysInMonth[month - 1] && !Number.isNaN(Date.parse(value));
  }

  function validateUniqueIds(items, path, errors) {
    const seen = new Set();
    items.forEach((item, index) => {
      if (!isObject(item) || !isNonEmptyString(item.id)) {
        errors.push(`${path}[${index}].id must be a non-empty string`);
        return;
      }
      if (seen.has(item.id)) {
        errors.push(`${path}[${index}].id "${item.id}" is duplicated`);
      }
      if (RESERVED_IDS.has(item.id)) {
        errors.push(`${path}[${index}].id "${item.id}" is reserved`);
      }
      seen.add(item.id);
    });
    return seen;
  }

  function validateConfig(config) {
    const errors = [];
    if (!isObject(config)) return ["configuration must be an object"];

    if (config.version !== 1) errors.push("version must be 1");
    if (!isNonEmptyString(config.storageKey)) {
      errors.push("storageKey must be a non-empty string");
    }

    if (!isObject(config.project)) {
      errors.push("project must be an object");
    } else {
      if (!isNonEmptyString(config.project.title)) {
        errors.push("project.title must be a non-empty string");
      }
      if (config.project.subtitle !== undefined && typeof config.project.subtitle !== "string") {
        errors.push("project.subtitle must be a string");
      }
      if (config.project.deadline !== null && config.project.deadline !== undefined
        && !isISODateTimeWithTimezone(config.project.deadline)) {
        errors.push("project.deadline must be null or an ISO date-time with a timezone");
      }
      if (
        config.project.accent !== undefined &&
        !/^#[0-9a-f]{6}$/i.test(config.project.accent)
      ) {
        errors.push("project.accent must be a six-digit hex color");
      }
    }

    if (!Array.isArray(config.owners)) errors.push("owners must be an array");
    if (!Array.isArray(config.workflows) || config.workflows.length === 0) {
      errors.push("workflows must be a non-empty array");
    }
    if (!Array.isArray(config.tasks)) errors.push("tasks must be an array");
    if (errors.some((error) => /^(owners|workflows|tasks) must/.test(error))) return errors;

    const ownerIds = validateUniqueIds(config.owners, "owners", errors);
    config.owners.forEach((owner, index) => {
      if (!isObject(owner)) {
        errors.push(`owners[${index}] must be an object`);
        return;
      }
      if (!isNonEmptyString(owner.name)) errors.push(`owners[${index}].name must be a non-empty string`);
      if (owner.role !== undefined && typeof owner.role !== "string") {
        errors.push(`owners[${index}].role must be a string`);
      }
    });

    const workflowIds = validateUniqueIds(config.workflows, "workflows", errors);
    config.workflows.forEach((workflow, index) => {
      if (!isObject(workflow)) {
        errors.push(`workflows[${index}] must be an object`);
        return;
      }
      if (!isNonEmptyString(workflow.label)) {
        errors.push(`workflows[${index}].label must be a non-empty string`);
      }
      if (!/^#[0-9a-f]{6}$/i.test(workflow.color || "")) {
        errors.push(`workflows[${index}].color must be a six-digit hex color`);
      }
    });

    validateUniqueIds(config.tasks, "tasks", errors);
    config.tasks.forEach((task, index) => {
      if (!isObject(task)) {
        errors.push(`tasks[${index}] must be an object`);
        return;
      }
      if (!isNonEmptyString(task.title)) errors.push(`tasks[${index}].title must be a non-empty string`);
      if (!Array.isArray(task.ownerIds)) {
        errors.push(`tasks[${index}].ownerIds must be an array`);
      } else {
        task.ownerIds.forEach((ownerId) => {
          if (!ownerIds.has(ownerId)) {
            errors.push(`tasks[${index}] references unknown owner "${ownerId}"`);
          }
        });
      }
      if (!workflowIds.has(task.workflow)) {
        errors.push(`tasks[${index}] references unknown workflow "${task.workflow}"`);
      }
      if (!PRIORITIES.includes(task.priority)) {
        errors.push(`tasks[${index}].priority must be one of ${PRIORITIES.join(", ")}`);
      }
      if (!STATUSES.includes(task.status)) {
        errors.push(`tasks[${index}].status must be one of ${STATUSES.join(", ")}`);
      }
      ["day", "details"].forEach((field) => {
        if (task[field] !== undefined && typeof task[field] !== "string") {
          errors.push(`tasks[${index}].${field} must be a string`);
        }
      });
    });

    return errors;
  }

  function applyStatuses(config, statuses) {
    const result = clone(config);
    const safeStatuses = isObject(statuses) ? statuses : {};
    result.tasks.forEach((task) => {
      if (STATUSES.includes(safeStatuses[task.id])) task.status = safeStatuses[task.id];
    });
    return result;
  }

  function createSnapshot(config, statuses, exportedAt) {
    const errors = validateConfig(config);
    if (errors.length) throw new Error(`Invalid configuration:\n- ${errors.join("\n- ")}`);

    const taskIds = new Set(config.tasks.map((task) => task.id));
    const safeStatuses = Object.create(null);
    if (isObject(statuses)) {
      Object.entries(statuses).forEach(([taskId, status]) => {
        if (taskIds.has(taskId) && STATUSES.includes(status)) safeStatuses[taskId] = status;
      });
    }

    return {
      schemaVersion: 1,
      exportedAt: exportedAt || new Date().toISOString(),
      config: clone(config),
      statuses: safeStatuses,
    };
  }

  function parseImport(text) {
    let data;
    try {
      data = JSON.parse(text);
    } catch (error) {
      throw new Error(`This is not valid JSON: ${error.message}`);
    }

    const isSnapshot = isObject(data) && data.schemaVersion === 1 && isObject(data.config);
    const config = isSnapshot ? data.config : data;
    const statuses = isSnapshot && isObject(data.statuses) ? data.statuses : {};
    const errors = validateConfig(config);
    if (errors.length) throw new Error(`The tracker data is invalid:\n- ${errors.join("\n- ")}`);

    const statusErrors = Object.entries(statuses)
      .filter(([, status]) => !STATUSES.includes(status))
      .map(([taskId]) => `statuses.${taskId} must be one of ${STATUSES.join(", ")}`);
    if (statusErrors.length) throw new Error(`The tracker data is invalid:\n- ${statusErrors.join("\n- ")}`);

    return { config: clone(config), statuses: clone(statuses) };
  }

  const api = {
    PRIORITIES,
    STATUSES,
    applyStatuses,
    createSnapshot,
    parseImport,
    validateConfig,
  };

  root.RunTrackerCore = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
