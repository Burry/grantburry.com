#!/bin/bash
# Scrolls each page with real swipes: run.sh <simulator> <label>=<url>...
id=$1; shift
for page in "$@"; do
  name=${page%%=*}; url=${page#*=}
  echo "== $name $url" | tee -a shots/log.txt
  before=$(grep -c ' page ' shots/log.txt)
  xcrun simctl openurl "$id" "$url" || { sleep 5; xcrun simctl openurl "$id" "$url"; }
  for _ in $(seq 60); do
    [ "$(grep -c ' page ' shots/log.txt)" -gt "$before" ] && break
    sleep 2
  done
  xcrun simctl io "$id" screenshot ${DISPLAY_ID:+--display=$DISPLAY_ID} "shots/$name.png" 2>&1 | tail -1
  xcodebuild test-without-building -project .github/safari/Probe.xcodeproj -scheme Probe \
    -destination "id=$id" -derivedDataPath /tmp/probe -only-testing:Tests/Tests/testScroll 2>&1 | grep -E "error|passed|failed" | head -5
  sleep 1
done
