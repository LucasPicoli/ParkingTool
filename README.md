# ParkingTool

One-tap free parking session automation for [Hangtag](https://pay.hangtag.io) parking lots.

Calls the Hangtag API directly to get a quote and start a free parking session — no UI automation or DOM manipulation.

## Setup

Visit the configurator page:

**https://LucasPicoli.github.io/ParkingTool/**

Enter your license plate, email, and lot code, then download the userscript or grab the bookmarklet. The page includes platform-specific setup instructions for Android, iOS, and any browser.

## Requirements

- Android: Firefox for Android + Tampermonkey
- iOS: Safari + [Userscripts](https://apps.apple.com/app/userscripts/id1463298887)

## Safety

The script only starts a session if the quote is **FREE**. If the session would cost money, it alerts you and aborts.
