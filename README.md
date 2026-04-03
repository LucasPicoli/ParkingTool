# ParkingTool

One-tap free parking session automation for [Hangtag](https://pay.hangtag.io) parking lots.

Automates the Hangtag web flow: fills in your license plate, email, selects duration, gets a quote, and starts a free session automatically.

## Setup

### 1. Configure

Edit `parkingtool.py` and set your details:

```python
PLATE = "ABC123"          # Your license plate
EMAIL = "you@example.com" # Your email
EZ_CODE = "12345"         # Lot code (from the Hangtag parking sign)
HOURS = 1                 # Session duration
MINUTES = 0
```

### 2. Generate

```bash
python parkingtool.py
```

This prints setup instructions for each platform and patches `parkingtool.user.js` with your config.

## Platform Instructions

### Android (Tampermonkey)

1. Install **Firefox for Android** from the Play Store
2. Install the **Tampermonkey** extension (Menu > Add-ons > Tampermonkey)
3. Transfer `parkingtool.user.js` to your phone and open it in Firefox, or paste it into a new Tampermonkey script
4. Bookmark `https://pay.hangtag.io/en/park/<YOUR_EZ_CODE>`
5. Tap the bookmark — the script runs automatically

The Tampermonkey script title includes your plate and lot code (e.g. "ParkingTool — ABC123 @ 12345") so you can manage multiple lots easily.

### iOS (Shortcuts)

1. Open the **Shortcuts** app
2. Create a new Shortcut with two actions:
   - **Open URLs** — set to `https://pay.hangtag.io/en/park/<YOUR_EZ_CODE>`
   - **Run JavaScript on Web Page** — paste the iOS JS from the `python parkingtool.py` output
3. Add the Shortcut to your Home Screen (tap `...` > Add to Home Screen)
4. Tap the icon to park

### Fallback: Bookmarklet (any browser)

1. Run `python parkingtool.py` and copy the `javascript:...` bookmarklet URL
2. Create a bookmark in your mobile browser and paste that URL as the address
3. Navigate to your parking page, then tap the bookmarklet

## Requirements

- Python 3.6+ (standard library only, no external dependencies)
- Android: Firefox for Android + Tampermonkey
- iOS: Shortcuts app (built-in)

## Safety

The script only starts a session if the quote is **FREE**. If the session would cost money, it alerts you and aborts.
