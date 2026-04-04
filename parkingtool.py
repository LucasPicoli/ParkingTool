"""
ParkingTool — One-tap free parking session.

Generates setup for both iOS and Android:
  - iOS + Android: Userscript (parkingtool.user.js) via Tampermonkey / Userscripts
  - Fallback: Bookmarklet (any browser, two taps)

Usage:
  1. Edit PLATE, EMAIL, and EZ_CODE below.
  2. Run: python parkingtool.py
  3. Follow the printed instructions for your platform.
"""

# ── Configuration ──────────────────────────────────────────────
PLATE = "REPLACE_ME"
EMAIL = "REPLACE_ME@example.com"
EZ_CODE = "12345"  # Replace with the lot code from your parking sign
HOURS = 1
MINUTES = 0
PAGE_URL = f"https://pay.hangtag.io/en/park/{EZ_CODE}"

# ── Bookmarklet generator ─────────────────────────────────────

BOOKMARKLET_JS = r"""
(function(){
var P='__PLATE__',E='__EMAIL__',H=__HOURS__,M=__MINUTES__,U='__PAGE_URL__';
if(location.href.indexOf('pay.hangtag.io')===-1){location.href=U;return;}
var s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
function f(e){e.dispatchEvent(new Event('input',{bubbles:1}));e.dispatchEvent(new Event('change',{bubbles:1}));}
function w(ms,cb){setTimeout(cb,ms);}
function find(sel,test){return Array.from(document.querySelectorAll(sel)).find(test);}
function go(){
var hb=find('[role="button"]',function(b){return /^\d+ Hours?$/.test(b.textContent.trim());});
if(hb)hb.click();
w(500,function(){
var ho=find('[role="option"]',function(o){var t=o.textContent.trim();return t===H+' Hour'||t===H+' Hours';});
if(ho)ho.click();
w(500,function(){
var mb=find('[role="button"]',function(b){return /^\d+ Minutes?$/.test(b.textContent.trim());});
if(mb&&parseInt(mb.textContent)!==M){
mb.click();
w(500,function(){
var mo=find('[role="option"]',function(o){var t=o.textContent.trim();return t===M+' Minutes'||t===M+' Minute';});
if(mo)mo.click();
w(500,fill);
});
}else{w(300,fill);}
});
});
}
function fill(){
var pi=document.querySelector('input[placeholder*="e.g."]');
if(pi){s.call(pi,P);f(pi);}
var ei=document.querySelector('input[type="email"]');
if(ei){s.call(ei,E);f(ei);}
w(500,quote);
}
function quote(){
var qb=find('button',function(b){return b.textContent.trim()==='Get Quote';});
if(!qb){alert('ParkingTool: Get Quote button not found');return;}
qb.click();
var n=0;
var t=setInterval(function(){
n++;
var sb=find('button',function(b){return b.textContent.indexOf('Start Session')!==-1&&!b.disabled;});
if(sb){clearInterval(t);confirm_start(sb);}
else if(n>30){clearInterval(t);alert('ParkingTool: Timed out waiting for quote');}
},500);
}
function confirm_start(btn){
if(btn.textContent.indexOf('FREE')!==-1){
btn.click();
setTimeout(function(){alert('Parking session started!');},1000);
}else{
alert('ParkingTool: NOT free ('+btn.textContent.trim()+'). Aborting.');
}
}
var tries=0;
var init=setInterval(function(){
tries++;
if(document.querySelector('input[placeholder*="e.g."]')){clearInterval(init);go();}
else if(tries>30){clearInterval(init);alert('ParkingTool: Page did not load in time');}
},500);
})();
""".strip()


def generate_bookmarklet():
    import urllib.parse
    js = BOOKMARKLET_JS
    js = js.replace("__PLATE__", PLATE)
    js = js.replace("__EMAIL__", EMAIL)
    js = js.replace("__HOURS__", str(HOURS))
    js = js.replace("__MINUTES__", str(MINUTES))
    js = js.replace("__PAGE_URL__", PAGE_URL)
    return "javascript:" + urllib.parse.quote(js, safe="(){}[];:,.'\"=!+&|?/<>*-%@_ ")


def patch_userscript():
    """Update parkingtool.user.js with current config values."""
    import os, re
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "parkingtool.user.js")
    with open(path, "r") as f:
        content = f.read()
    content = re.sub(r"// @name\s+.*", f"// @name         ParkingTool — {PLATE} @ {EZ_CODE}", content)
    content = re.sub(r"var PLATE = '.*?'", f"var PLATE = '{PLATE}'", content)
    content = re.sub(r"var EMAIL = '.*?'", f"var EMAIL = '{EMAIL}'", content)
    content = re.sub(r"var HOURS = \d+", f"var HOURS = {HOURS}", content)
    content = re.sub(r"var MINUTES = \d+", f"var MINUTES = {MINUTES}", content)
    with open(path, "w") as f:
        f.write(content)
    return path


if __name__ == "__main__":
    if PLATE == "REPLACE_ME" or EMAIL == "REPLACE_ME@example.com":
        print("ERROR: Edit PLATE and EMAIL in parkingtool.py first!")
        print(f'  PLATE = "{PLATE}"')
        print(f'  EMAIL = "{EMAIL}"')
        raise SystemExit(1)

    bookmarklet = generate_bookmarklet()
    userscript_path = patch_userscript()

    print()
    print("=" * 60)
    print(" iOS + ANDROID — One tap (Userscript)")
    print("=" * 60)
    print()
    print("The same userscript works on both platforms:")
    print(f"  {userscript_path}")
    print()
    print("  Android:")
    print("    1. Install Firefox for Android + Tampermonkey extension")
    print("    2. Open the userscript file and install it")
    print(f"    3. Bookmark: {PAGE_URL}")
    print("    4. Tap the bookmark — script runs automatically")
    print()
    print("  iOS:")
    print("    1. Install Userscripts from the App Store (free)")
    print("    2. Settings → Safari → Extensions → Userscripts → ON")
    print("    3. In Safari, tap puzzle icon → Userscripts → add the script")
    print(f"    4. Bookmark: {PAGE_URL}")
    print("    5. Tap the bookmark — script runs automatically")
    print()
    print("=" * 60)
    print(" FALLBACK — Bookmarklet (any browser, two taps)")
    print("=" * 60)
    print()
    print(bookmarklet)
    print()
    print(f"  1. Open: {PAGE_URL}")
    print("  2. Tap the bookmarklet.")
    print("=" * 60)
