/**
 * Safety & Escalation Simulator
 * CLI Tool to verify triage logic against standards.
 */

const SCENARIOS = require('./scenarios');
const { triageMaintenanceRequest } = require('./services/triageService');

console.log("====================================================");
console.log("Prop Pulse - Safety & Escalation Simulator");
console.log("====================================================");
console.log(`Running ${SCENARIOS.length} test scenarios...\n`);

let passed = 0;
let failed = 0;

SCENARIOS.forEach((scenario, index) => {
  console.log(`[${index + 1}] Scenario: ${scenario.name}`);
  console.log(`    Issue: "${scenario.issue}"`);
  if (scenario.outside_temp) console.log(`    Outside Temp: ${scenario.outside_temp}°F`);
  
  const result = triageMaintenanceRequest(scenario);
  
  console.log(`    Result:`);
  console.log(`      - Category: ${result.category}`);
  console.log(`      - Priority: ${result.priority}`);
  console.log(`      - Escalation: ${result.escalation}`);
  if (result.instructions) console.log(`      - AI Instructions: "${result.instructions}"`);

  // Simple validation check
  const isMatch = result.priority === scenario.expected_priority;
  if (isMatch) {
    console.log(`    ✅ PASS: Priority matches expected (${scenario.expected_priority})`);
    passed++;
  } else {
    console.log(`    ❌ FAIL: Priority mismatch! Expected ${scenario.expected_priority}, got ${result.priority}`);
    failed++;
  }
  console.log("----------------------------------------------------\n");
});

console.log("====================================================");
console.log("SIMULATION SUMMARY");
console.log(`Total: ${SCENARIOS.length} | Passed: ${passed} | Failed: ${failed}`);
console.log("====================================================");

if (failed > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
