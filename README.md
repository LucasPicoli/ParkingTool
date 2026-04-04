# ParkingTool

One-tap free parking session automation for [Hangtag](https://pay.hangtag.io) parking lots.

Calls the Hangtag API directly to get a quote and start a free parking session — no UI automation or DOM manipulation.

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

### iOS (Userscripts)

1. Install **[Userscripts](https://apps.apple.com/app/userscripts/id1463298887)** from the App Store (free, open source)
2. Enable it: Settings → Safari → Extensions → Userscripts → ON
3. In Safari, tap the puzzle piece icon → Userscripts → add `parkingtool.user.js`
4. Bookmark `https://pay.hangtag.io/en/park/<YOUR_EZ_CODE>`
5. Tap the bookmark — the script runs automatically

The same `parkingtool.user.js` file works on both platforms. The script title includes your plate and lot code (e.g. "ParkingTool — ABC123 @ 12345") so you can manage multiple lots easily.

### Fallback: Bookmarklet (any browser)

1. Run `python parkingtool.py` and copy the `javascript:...` bookmarklet URL
2. Create a bookmark in your mobile browser and paste that URL as the address
3. Navigate to your parking page, then tap the bookmarklet

## Requirements

- Python 3.6+ (standard library only, no external dependencies)
- Android: Firefox for Android + Tampermonkey
- iOS: Safari + [Userscripts](https://apps.apple.com/app/userscripts/id1463298887)

## Safety

The script only starts a session if the quote is **FREE**. If the session would cost money, it alerts you and aborts.
