// Single derivation point: params -> parts[] -> schedule. 2D, 3D, schedule and exports all read this result.
import { sanitize } from '../schema/params.js';
import { validateParts } from '../geometry/parts.js';
import { buildSchedule } from '../schedule/schedule.js';

export function evaluate(mod, rawParams) {
  const params = sanitize(mod.schema, rawParams);
  const parts = mod.generate(params);
  const errors = validateParts(parts);
  if (errors.length) throw new Error(errors[0]);
  return { params, parts, schedule: buildSchedule(parts) };
}
