#!/bin/sh
# usage: shot.sh page.html out.png [height]
cd "$(dirname "$0")"
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files --force-device-scale-factor=1 --window-size=1280,${3:-720} --virtual-time-budget=2000 --screenshot="$PWD/$2" "file://$PWD/$1" 2>/dev/null
