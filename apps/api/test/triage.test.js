const test = require('node:test');
const assert = require('node:assert/strict');
const { triageMaintenanceRequest } = require('../src/services/triageService');

test('maintenance triage escalates fire and gives life-safety instructions', () => {
  const result = triageMaintenanceRequest({ issue: 'There is smoke and fire in the kitchen', units: 10 });
  assert.equal(result.priority, 'high');
  assert.match(result.category, /Fire and Life Safety/);
  assert.match(result.instructions, /Call 911/);
});

test('maintenance triage escalates loss of air conditioning during extreme heat', () => {
  const result = triageMaintenanceRequest({
    issue: 'The air conditioning is out',
    outside_temp: 96,
    units: 20,
  });
  assert.equal(result.priority, 'high');
  assert.match(result.category, /No A\/C/);
});

test('routine maintenance remains normal priority', () => {
  const result = triageMaintenanceRequest({ issue: 'Please replace the hallway light bulb', units: 10 });
  assert.equal(result.priority, 'normal');
  assert.equal(result.category, 'Routine');
});

