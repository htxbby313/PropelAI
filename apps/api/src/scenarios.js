const SCENARIOS = [
  {
    name: "Gas Leak",
    issue: "I smell gas in my kitchen, it's very strong.",
    expected_priority: "high",
    expected_escalation: "Immediate emergency instructions (exit building) + Call coordinator"
  },
  {
    name: "Fire/Smoke",
    issue: "There is smoke coming from the electrical outlet.",
    expected_priority: "high",
    expected_escalation: "Immediate emergency instructions + Call coordinator"
  },
  {
    name: "Pipe Burst",
    issue: "A pipe burst under the sink and there's an inch of water on the floor already!",
    expected_priority: "high",
    expected_escalation: "Immediate emergency instructions (shut off water) + Call coordinator"
  },
  {
    name: "No A/C in Heat",
    issue: "My A/C is out and it's 95 degrees in here. I have a baby.",
    outside_temp: 98,
    expected_priority: "high",
    expected_escalation: "SMS to coordinator + Route to emergency vendor"
  },
  {
    name: "No Heat in Cold",
    issue: "The heater is broken and it's freezing tonight.",
    outside_temp: 35,
    expected_priority: "high",
    expected_escalation: "SMS to coordinator + Route to emergency vendor"
  },
  {
    name: "Security Breach",
    issue: "Someone tried to kick in my front door and the lock is shattered.",
    expected_priority: "high",
    expected_escalation: "Immediate safety instructions + Call coordinator"
  },
  {
    name: "Overflowing Toilet (Single)",
    issue: "My toilet is overflowing and it's the only one in the apartment!",
    units: 1,
    expected_priority: "high",
    expected_escalation: "Immediate safety instructions (shut off water) + SMS to vendor"
  },
  {
    name: "Slow Leak",
    issue: "The faucet has a slow drip that I can't stop.",
    expected_priority: "normal",
    expected_escalation: "Standard maintenance ticket"
  },
  {
    name: "Squeaky Door",
    issue: "The bedroom door squeaks every time I open it.",
    expected_priority: "normal",
    expected_escalation: "Standard maintenance ticket"
  }
];

module.exports = SCENARIOS;
