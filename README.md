# hotel_inventory

Browser scripts that show how many rooms a hotel has left, using data the hotel chain's own website already sends to your browser.

Each chain has its own folder with its scripts and documentation. The userscript shows a panel on the hotel's page and works in Chrome and Firefox with [Tampermonkey](https://www.tampermonkey.net/). The console script needs no extension.

| Chain | Userscript | Console script | Documentation |
|---|---|---|---|
| IHG | [Install](https://raw.githubusercontent.com/allisterakun/hotel_inventory/main/ihg/ihg-inventory.user.js) | [`ihg-inventory.js`](ihg/ihg-inventory.js) | [`ihg/README.md`](ihg/README.md) |

The scripts only read data. They don't book anything or change your account.

This project isn't affiliated with or supported by any hotel chain. The scripts rely on undocumented website data, so they can stop working at any time.

## License

[MIT](LICENSE)
