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
  xcrun simctl io "$id" screenshot "shots/$name.png" > /dev/null 2>&1
  xcrun simctl io "$id" recordVideo --codec=h264 --force "shots/$name.mp4" > /dev/null 2>&1 & film=$!
  xcodebuild test-without-building -project .github/safari/Probe.xcodeproj -scheme Probe \
    -destination "id=$id" -derivedDataPath /tmp/probe -only-testing:Tests/Tests/testScroll 2>&1 | grep -E "error|passed|failed" | head -5
  kill -INT "$film"; wait "$film"
  sleep 1
done
