export function buildWatcherScript(appUrl: string): string {
  return `#!/bin/bash
# PortBridge macOS Volume & Mobile Transfer Watcher
# Triggers automatically via LaunchAgent when /Volumes or ~/Downloads/MobileTransfers changes.

APP_URL="${appUrl}"
STATE_FILE="$HOME/.portbridge_volumes.state"
OPEN_CMD="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

# Snapshot currently mounted external volumes (excluding root OS volume)
CURRENT_VOLS=$(ls -1 /Volumes 2>/dev/null | grep -v "^Macintosh HD" | sort)
PREV_VOLS=""
[ -f "$STATE_FILE" ] && PREV_VOLS=$(cat "$STATE_FILE")

echo "$CURRENT_VOLS" > "$STATE_FILE"

# Detect newly connected drive
NEW_VOL=$(comm -13 <(echo "$PREV_VOLS") <(echo "$CURRENT_VOLS") | head -n 1)

if [ -n "$NEW_VOL" ]; then
  EncodedVol=$(python3 -c "import urllib.parse, sys; print(urllib.parse.quote(sys.argv[1]))" "$NEW_VOL")
  TARGET_URL="\${APP_URL}?detected=\${EncodedVol}"

  osascript -e "display notification \\"Connected: $NEW_VOL — opening in PortBridge\\" with title \\"PortBridge\\""

  if [ -x "$OPEN_CMD" ]; then
    "$OPEN_CMD" --app="$TARGET_URL" >/dev/null 2>&1 &
  else
    open "$TARGET_URL"
  fi
fi
`;
}

export function buildLaunchAgentPlist(homeHint = '~'): string {
  const expanded = homeHint === '~' ? '/Users/YOUR_USERNAME' : homeHint;
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN"
  "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>com.portbridge.watcher</string>
  <key>ProgramArguments</key>
  <array>
    <string>/bin/bash</string>
    <string>${expanded}/.local/bin/portbridge-watcher.sh</string>
  </array>
  <key>WatchPaths</key>
  <array>
    <string>/Volumes</string>
    <string>${expanded}/Downloads/MobileTransfers</string>
  </array>
  <key>RunAtLoad</key>
  <false/>
  <key>StandardErrorPath</key>
  <string>/tmp/portbridge-watcher.err</string>
  <key>StandardOutPath</key>
  <string>/tmp/portbridge-watcher.out</string>
</dict>
</plist>
`;
}

export function buildLauncherCommand(appUrl: string): string {
  return `#!/bin/bash
# Double-click this file on macOS to open PortBridge in standalone app window mode.

APP_URL="${appUrl}"

if [ -x "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" ]; then
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --app="$APP_URL" >/dev/null 2>&1 &
elif [ -x "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser" ]; then
  "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser" --app="$APP_URL" >/dev/null 2>&1 &
elif [ -x "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge" ]; then
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge" --app="$APP_URL" >/dev/null 2>&1 &
else
  open "$APP_URL"
fi
`;
}

export function buildOneLineInstaller(appUrl: string): string {
  return `mkdir -p "$HOME/.local/bin" "$HOME/Downloads/MobileTransfers" && cat << 'EOF' > "$HOME/.local/bin/portbridge-watcher.sh"
${buildWatcherScript(appUrl).trim()}
EOF
chmod +x "$HOME/.local/bin/portbridge-watcher.sh"
cat << EOF > "$HOME/Library/LaunchAgents/com.portbridge.watcher.plist"
${buildLaunchAgentPlist('$HOME').trim()}
EOF
launchctl unload "$HOME/Library/LaunchAgents/com.portbridge.watcher.plist" 2>/dev/null || true
launchctl load "$HOME/Library/LaunchAgents/com.portbridge.watcher.plist"
echo "PortBridge watcher installed for /Volumes and ~/Downloads/MobileTransfers"`;
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
