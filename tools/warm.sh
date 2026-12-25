#!/bin/bash
# keep one headless Chrome alive for tools/shot.py
curl -s -m 2 http://127.0.0.1:9333/json/version >/dev/null && exit 0
nohup /usr/bin/google-chrome --headless=new --no-sandbox --remote-debugging-port=9333 --user-data-dir=/tmp/hlw-chrome --use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist --allow-file-access-from-files --disable-background-networking --no-first-run about:blank >/tmp/hlw-chrome.log 2>&1 &
sleep 2
