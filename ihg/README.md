# IHG room inventory script

Shows how many rooms of each type an IHG hotel has left for your dates, with cash price, points price, and cents per point. IHG's website receives these counts but mostly doesn't display them.

There are two versions with the same numbers:

- **Userscript** ([`ihg-inventory.user.js`](ihg-inventory.user.js)): shows a panel on IHG's page automatically. Install it once with Tampermonkey.
- **Console script** ([`ihg-inventory.js`](ihg-inventory.js)): paste it into the browser's console each time. No extension needed.

Both read the search result the page has already saved in that tab. They don't book anything or change your account.

Last tested: December 22, 2026.

## Userscript

1. **Install [Tampermonkey](https://www.tampermonkey.net/)** in Chrome or Firefox. In Chrome, also open the extension's details page and turn on **Allow User Scripts**, or **Developer mode** in older versions.
2. **Open [this install link](https://raw.githubusercontent.com/allisterakun/hotel_inventory/main/ihg/ihg-inventory.user.js)** and click Install.
3. **Search on ihg.com** and choose a hotel. The "Rooms left" panel appears at the bottom left of the "Select your room" page.

The panel updates when you change hotel or dates. Rooms you can book with points are listed first, then the rest, cheapest first in each group.

- Click the panel's title to collapse or expand it. It remembers your choice.
- Click **Refresh** to reload the page with fresh data from IHG.

Tampermonkey checks for new versions and updates the script by itself.

## Console script

1. **Sign in** to ihg.com if you want member benefits, such as the cardmember fourth night free, included.
2. **Search** for a hotel and dates, then open the hotel's "Select your room" page. Wait for the rooms to appear.
3. **Open the console:** `Cmd+Option+J` in Chrome on Mac, `Ctrl+Shift+J` on Windows. If Chrome blocks pasting, type `allow pasting` first.
4. **Paste** the contents of `ihg-inventory.js` and press Enter.

The Money / Points + Cash / Points setting on the page doesn't matter.

### Example

Kimpton Hotel Fontenot, New Orleans, January 11–15, 2027, signed in with the cardmember benefit (some rows omitted):

```
MSYPS 2027-01-11 → 2027-01-15 (4 nights) | free reward nights applied: 1
```

| (index) | Room | Cash | Points | Cash/night (USD) | Points/night | Total points | Cents/point |
|---|---|---|---|---|---|---|---|
| KLON | 1 King Premium City View | 1 | 1 | 288.75 | 28750 | 115000 | 1 |
| XSTN | 1 Bedroom Suite | 6 | - | 351.82 | - | - | - |
| XEXN | 1 Bedroom Suite Spa | 6 | - | 374.14 | - | - | - |

One King Premium City View is left, and it can be booked with cash or points. Both suites have six left, but can't be booked with points for this whole stay.

## Columns

These are the console script's column names. The panel uses slightly different ones: `Cash left`, `Points left`, and `¢/point`. It shows `–` where the console shows `-`, and the room code when you hover over a row.

| Column | Meaning |
|---|---|
| (index) | IHG's room type code |
| Room | Room name |
| Cash | Rooms left to book with cash. `9+` means nine or more. |
| Points | Rooms left if the room can be booked with points. `-` means it can't be for these dates. |
| Cash/night (XXX) | Lowest cash rate in the hotel's currency, averaged per night, including the taxes and fees IHG lists |
| Cash/night (USD) | The same price in US dollars. Only shown when the hotel uses another currency. |
| Points/night | Total points ÷ nights, after any free nights |
| Total points | Points for the whole stay, after any free nights |
| Cents/point | Cash price of the stay in US cents ÷ total points |

All prices are for one room.

## How to read the numbers

**Counts cover the whole stay.** A room type must be available every night to appear, and the count is that of the tightest night. If a room is missing, search one night at a time. Splitting the stay may open up more rooms.

**A count is what IHG will sell, not how empty the hotel is.** A missing room type may be sold out or just closed for sale on those dates.

**The Points count is not a separate award allotment.** In the results checked, it equaled the Cash count wherever points booking was open. Treat it as "points booking is open, and this many rooms of that type remain."

**Cash/night is the cheapest rate, which may be non-refundable** or need IHG One Rewards membership. Compare cancellation terms before deciding between cash and points.

**Cents/point ignores fees charged on points stays.** Some hotels still charge them. Fontenot's points checkout listed $33 a night, which makes the real value lower than shown.

## Fourth night free

The IHG cardmember benefit applies to points stays only. When you're signed in with an eligible account, IHG applies it to the search result and the script picks it up.

Check `free reward nights applied` in the console output, or `free with points` in the panel's title:

| Stay | Expected |
|---|---|
| 4–7 nights | 1 |
| 8–11 nights | 2 |

If it shows 0, or the panel doesn't mention free nights, on a stay of four or more nights, either you were signed out when you searched, the account doesn't have the benefit, or no room can be booked with points for the whole stay.

## Refreshing the data

IHG saves search results in the tab, so repeating a search can show old counts. In the panel, click **Refresh**. In the console, run this, wait for the page to load, then run the script again:

```js
sessionStorage.removeItem('CACHE_STORAGE'); location.reload()
```

Do this after signing in, too, if you searched while signed out.

## Editing the URL

Changing the URL is a quick way to try other dates or hotels:

```
https://www.ihg.com/hotels/us/en/find-hotels/select-roomrate?qDest=New%20Orleans,%20LA,%20USA&qPt=CASH&qCiD=24&qCoD=26&qCiMy=112026&qCoMy=112026&qAdlt=2&qChld=0&qRms=1&qAAR=6CBARC&qSlH=MSYPS&srb_u=1
```

| Parameter | Meaning | Example |
|---|---|---|
| `qDest` | Destination. Pages gave a 404 error without it. | `Tokyo,%20Japan` |
| `qSlH` | Hotel code | `MSYPS` |
| `qCiD`, `qCoD` | Check-in and check-out day | `24`, `26` |
| `qCiMy`, `qCoMy` | Check-in and check-out month and year. **Months start at 0.** | `112026` = December 2026, `002027` = January 2027 |
| `qAdlt`, `qChld`, `qRms` | Adults, children, rooms | `2`, `0`, `1` |

To find a hotel's code, open its page on ihg.com. It's the five-character part before `/hoteldetail`: `.../new-orleans-la/msyps/hoteldetail` → `MSYPS`.

## Troubleshooting

| Problem | Fix |
|---|---|
| The panel doesn't appear | Check that Tampermonkey and the script are on, and that Chrome's **Allow User Scripts** setting is on. The panel only shows on the "Select your room" page. |
| `No room data for …`, or the panel keeps waiting | Wait for the rooms to load and rerun. If IHG sent you to the hotel list instead, the hotel has no rooms for those dates. |
| 404 page | Add `qDest` to the URL and check the hotel code. |
| Counts look old | [Refresh the data](#refreshing-the-data). |
| USD and Cents/point show `-` at a hotel abroad | The exchange rate didn't load. Rerun the script, or click **Refresh** in the panel. The other columns are still right. |
| `No room data` on every hotel | IHG has probably changed its site. See [If it stops working](#if-it-stops-working). |

## Limits

- **Counts appear to stop at 9.** No higher number showed up in testing, so the script shows 9 as `9+`.
- **Some taxes may be missing.** Some cities collect a tourist tax at the hotel. Paris does, but IHG's data listed only VAT there.
- **USD prices are approximate.** IHG's own USD prices ran about 1–2% higher than the script's.
- **Free night certificates aren't covered.** The script can't tell you whether a room accepts one.
- **Guest count isn't checked.** The script matches results by hotel and dates only. If you change just the number of guests or rooms, refresh the data first.

## Privacy

Both versions read data already in your browser tab. The userscript runs only on ihg.com search pages and saves one setting there: whether the panel is open. At hotels that don't price in US dollars, the script makes a request to `open.er-api.com` for an exchange rate. That request contains the currency code but no hotel, date, or account details. Like any web request, it does reveal your IP address.

## How it works

IHG's page requests room data from `apis.ihg.com/availability/v3/hotels/offers` and saves the response in `sessionStorage` under `CACHE_STORAGE`. The script:

1. Decodes `CACHE_STORAGE` and opens `q#getSinglePropertyAvailabilityRaw`, the list of recent searches.
2. Picks the search that matches the hotel and dates in the URL, or stops with a warning.
3. Goes through every offer and keeps the count, lowest cash price, and lowest points price for each room type.
4. Converts to USD if needed, then calculates cents per point.

These are the fields it uses, inside `response.hotels[0]`:

| Field | Used for |
|---|---|
| `productDefinitions[].inventoryTypeCode`, `.inventoryTypeName` | Room code and name |
| `propertyCurrency` | Hotel currency |
| `rateDetails.offers[].ratePlanCode` | Codes starting with `IVAN` are points rates. All others are treated as cash. |
| `rateDetails.offers[].productUses[].numberOfAvailableProducts` | Rooms left |
| `rateDetails.offers[].totalRate.average.amountAfterTax` | Cash price per night with taxes and fees |
| `rateDetails.offers[].rewardNights.pointsOnly.totalPoints` | Points for the stay, after free nights |
| `rateDetails.offers[].rewardNights.pointsOnly.daily[]` | Free nights: `points` is 0 while `originalPoints` isn't |

Don't use `averageDailyPoints` for the nightly points price. It leaves out the free fourth night.

### If it stops working

IHG doesn't document or support this data, so it can change or disappear at any time. To check by hand:

1. Open a new tab, then open DevTools → Network.
2. Load a room-rate page and filter for `offers`.
3. Search the response for `numberOfAvailableProducts`.

If the field is there, IHG probably changed how the page saves results, and steps 1 and 2 of both scripts need updating. If it's gone, IHG has stopped sending the counts.

## Tested on

| Hotel | Code | Currency | Longest stay tested |
|---|---|---|---|
| Kimpton Hotel Fontenot, New Orleans | MSYPS | USD | 9 nights |
| Kimpton Shinjuku Tokyo | TYOSJ | JPY | 8 nights |
| Holiday Inn Express, Chicago | CHIMM | USD | 4 nights |
| InterContinental, New York | NYCHA | USD | 4 nights |
| InterContinental, Cancun | CUNHC | USD | 4 nights |
| Kimpton Tres Rios, Riviera Maya (all-inclusive) | PCMHT | USD | 4 nights |
| InterContinental London Park Lane | LONHB | GBP | 4 nights |
| InterContinental Paris Le Grand | PARHB | EUR | 4 nights |
| InterContinental Bangkok | BKKHB | THB | 4 nights |

The Fontenot tests used earlier versions of the console script. The current version was tested on the other eight hotels.

The userscript's code was tested on Kimpton Shinjuku Tokyo and InterContinental Tokyo Bay (TYOHB) by running it directly in the page, not through Tampermonkey.
