#!/bin/bash
cd /home/team/shared/propel-ai/apps/web
nohup npx vite --host 0.0.0.0 --port 5173 > /tmp/vite-frontend.log 2>&1 &
echo "Vite PID: $!"
sleep 5
cat /tmp/vite-frontend.log