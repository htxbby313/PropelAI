#!/bin/bash
# Seed script for Propel AI demo data
API="http://localhost:3002/api"

echo "=== Seeding Properties ==="
curl -s -X POST $API/properties -H 'Content-Type: application/json' \
  -d '{"name":"Sunset Gardens","address":"123 AI Lane, Tech City, CA 94102","description":"Luxury 2BR apartments with pool and gym. Close to transit.","units":24}'
echo ""

curl -s -X POST $API/properties -H 'Content-Type: application/json' \
  -d '{"name":"Oakwood Heights","address":"456 Oak Ave, Tech City, CA 94103","description":"Modern studio and 1BR units. Pet-friendly with on-site laundry.","units":18}'
echo ""

curl -s -X POST $API/properties -H 'Content-Type: application/json' \
  -d '{"name":"Maple Terrace","address":"789 Maple Dr, Tech City, CA 94104","description":"Family-friendly 3BR townhouses with garages and backyard.","units":12}'
echo ""

curl -s -X POST $API/properties -H 'Content-Type: application/json' \
  -d '{"name":"Pine Crest Village","address":"321 Pine St, Tech City, CA 94105","description":"Affordable 1BR and 2BR units. Newly renovated with smart home features.","units":36}'
echo ""

echo "=== Seeding Agents ==="
curl -s -X POST $API/agents -H 'Content-Type: application/json' \
  -d '{"name":"Leasing Agent Alpha","type":"email","config":{"industry":"property-management"}}'
echo ""

curl -s -X POST $API/agents -H 'Content-Type: application/json' \
  -d '{"name":"Maintenance Coordinator","type":"voice","config":{"industry":"property-management"}}'
echo ""

curl -s -X POST $API/agents -H 'Content-Type: application/json' \
  -d '{"name":"Inquiry Handler","type":"scheduler","config":{"industry":"property-management"}}'
echo ""

echo "=== Seeding Maintenance ==="
curl -s -X POST $API/maintenance -H 'Content-Type: application/json' \
  -d '{"property_id":1,"tenant_name":"Jane Smith","issue":"Leaky faucet in kitchen sink","priority":"normal"}'
echo ""

curl -s -X POST $API/maintenance -H 'Content-Type: application/json' \
  -d '{"property_id":2,"tenant_name":"Bob Johnson","issue":"Heater not working - urgent!","priority":"urgent"}'
echo ""

curl -s -X POST $API/maintenance -H 'Content-Type: application/json' \
  -d '{"property_id":1,"tenant_name":"Alice Williams","issue":"Broken garbage disposal","priority":"normal"}'
echo ""

echo "=== Seeding Billing ==="
curl -s -X POST $API/billing/invoice -H 'Content-Type: application/json' \
  -d '{"customer_id":101,"amount":499,"plan":"Pro Agent Monthly"}'
echo ""
curl -s -X POST $API/billing/invoice -H 'Content-Type: application/json' \
  -d '{"customer_id":102,"amount":199,"plan":"Starter Agent Monthly"}'
echo ""
curl -s -X POST $API/billing/invoice -H 'Content-Type: application/json' \
  -d '{"customer_id":103,"amount":499,"plan":"Pro Agent Monthly"}'
echo ""

echo "=== Seeding Tasks (activity log) ==="
curl -s -X POST $API/tasks/trigger -H 'Content-Type: application/json' \
  -d '{"agent_id":1,"type":"email_inquiry","payload":{"from":"prospect@email.com","text":"Is the 2BR apartment still available?"}}'
echo ""
curl -s -X POST $API/tasks/trigger -H 'Content-Type: application/json' \
  -d '{"agent_id":2,"type":"phone_call","payload":{"caller":"+15550199","transcription":"Tenant reported a leaky faucet."}}'
echo ""
curl -s -X POST $API/tasks/trigger -H 'Content-Type: application/json' \
  -d '{"agent_id":3,"type":"viewing_request","payload":{"property":"Sunset Gardens #402","time":"Tomorrow at 10am"}}'
echo ""

echo "=== Seeding Documents ==="
curl -s -X POST $API/documents -H 'Content-Type: application/json' \
  -d '{"name":"Lease_Agreement_Unit_402.pdf","type":"Lease"}'
echo ""
curl -s -X POST $API/documents -H 'Content-Type: application/json' \
  -d '{"name":"Notice_to_Vacate_Smith.docx","type":"Notice"}'
echo ""
curl -s -X POST $API/documents -H 'Content-Type: application/json' \
  -d '{"name":"Maintenance_Invoice_March.pdf","type":"Invoice"}'
echo ""

echo "=== Seeding Appointments ==="
curl -s -X POST $API/appointments -H 'Content-Type: application/json' \
  -d '{"property_id":1,"prospect_name":"Emily Davis","time":"2026-06-06T10:00:00"}'
echo ""
curl -s -X POST $API/appointments -H 'Content-Type: application/json' \
  -d '{"property_id":2,"prospect_name":"Michael Brown","time":"2026-06-06T14:00:00"}'
echo ""

echo "=== Seeding Leads ==="
curl -s -X POST $API/leads -H 'Content-Type: application/json' \
  -d '{"company_name":"Prime Properties Inc","contact_name":"Sarah Wilson","email":"sarah@primeprop.com","notes":"Manages 500+ units, interested in Pro plan."}'
echo ""
curl -s -X POST $API/leads -H 'Content-Type: application/json' \
  -d '{"company_name":"Coastal Management Group","contact_name":"David Lee","email":"david@coastal-mgmt.com","notes":"Mid-size portfolio, wants demo."}'
echo ""

echo "=== Seed Complete! ==="