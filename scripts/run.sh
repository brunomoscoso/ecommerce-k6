#!/usr/bin/env bash
set -u -o pipefail
cd "$(dirname "$0")/.." || exit 1
mkdir -p reports
export K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_PORT=-1 K6_WEB_DASHBOARD_PERIOD=2s
export K6_WEB_DASHBOARD_EXPORT=reports/dashboard.html
k6 run test/k6/main.js "$@" 2>&1 | tee reports/execution.log
exit "${PIPESTATUS[0]}"
