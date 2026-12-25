# BankLearn AI – automatic voice guidance

The active `index.html` loads `src/js/voice-guidance.js` after the existing application script. The voice guide observes the live `#view` content, then reads the visible headings, instructions, labels, feedback, dialogs and action labels in the currently selected app language.

## Behaviour
- Automatic narration when a screen or displayed instruction changes.
- English uses `en-NG`; Hausa uses `ha-NG`, following the existing EN/HA language selector.
- Speech is cancelled before a new screen is narrated to prevent overlapping or stale guidance.
- PIN/input values are not read. Long digit sequences and displayed currency amounts are excluded from narration.
- Speech uses the device's built-in Web Speech / text-to-speech engine and does not require a network connection when the device has the required voice installed.

## Device requirement
For accurate Hausa speech, the Android device must have a Hausa (`ha-NG`) text-to-speech voice installed/enabled in Android's Text-to-speech settings. If no Hausa voice is available, the WebView may use a fallback voice or may not pronounce Hausa correctly. English depends on an installed English voice.

## Test
1. Run `npm install` if dependencies are not installed.
2. Run `npm run build`.
3. Run the app in a browser or install the Capacitor Android build.
4. Open the home screen, then visit ATM, mobile banking, wallet, lessons, quiz, history and settings.
5. Switch between EN and HA and confirm narration follows the selected language.
6. Confirm that PINs, account numbers and input values are not spoken.

The source ZIP did not include `node_modules`, so the Vite production build could not be run in this editing environment. The new JavaScript module passed Node.js syntax validation.
