# USCIS Tracker

**Know what moved on your green card case, and when your date comes up.**

**[Open the tracker](https://armanckeser.github.io/uscis-tracker/)** in your browser. Nothing to install, nothing uploaded. No case yet? [Look around a sample household](https://armanckeser.github.io/uscis-tracker/?sample).

<p align="center">
  <img src="img/hero.gif" alt="Four new changes: Alex's work permit card was mailed and picked up by USPS, and the I-485 got a silent update. Then Alex's place in line, about 2–3 months to go, the I-485 under review, and the visa bulletin's cutoffs, ending on the EB-2 China chart since 2015." width="360" />
</p>

<table>
  <tr>
    <td width="50%"><img src="img/place-in-line.png" alt="Place in line: about 2 to 3 months to go, most likely March 2027, a chart of the visa bulletin cutoff approaching the priority date, how far the cutoff is from it, and how fast the cutoff moves" /></td>
    <td width="50%"><img src="img/refresh.png" alt="Refreshing in three steps: save the bookmark, sign in to myUSCIS, tap the bookmark" /></td>
  </tr>
  <tr>
    <td><sub><b>Your place in line.</b> The visa bulletin cutoff against your priority date, in plain months.</sub></td>
    <td><sub><b>One-tap refresh.</b> A bookmark reads every case from your signed-in myUSCIS tab.</sub></td>
  </tr>
</table>

- One tap from a signed-in myUSCIS tab refreshes every case in your household.
- Shows what changed since your last visit, including silent updates USCIS never announces.
- Estimates when the visa bulletin will reach your priority date.
- Charts [every visa bulletin cutoff since 2015](https://armanckeser.github.io/uscis-tracker/bulletin/), by category and country. No case needed.
- Turns codes like `FTA0` into plain words such as "Actively reviewing".
- Keeps your data in your browser, or on your own server if you self-host.

If it helps you, a star helps other people find it, and [armanckeser.com/subscribe](https://armanckeser.com/subscribe) has ways to hear about new releases.

## Is this safe?

You sign in to myUSCIS yourself, in your own browser. The tracker never sees your password or the one-time code, and nobody logs in for you.

When you tap the refresh bookmark on your signed-in myUSCIS tab, the bookmark reads the same case data that page already loads (`my.uscis.gov/account/case-service/api/cases`) and hands the data to the tracker. The bookmark runs only when you tap the bookmark. The bookmark code is in [src/lib/bookmarklet.ts](src/lib/bookmarklet.ts).

In the browser version, the cases travel in the part of the address after `#`, which browsers never send to a server, and stay in that browser's own storage. The page can reach only itself and the public visa bulletin dataset. When you self-host, the cases go to your own server and nowhere else.

The bookmark also saves your receipt numbers in my.uscis.gov's storage on that device, so the next tap knows which cases to read.

### Questions people ask

- **Is this allowed?** The myUSCIS terms discourage third-party software in your account. The bookmark reads what your own signed-in page already shows, once per tap, with no stored login and no schedule. Whether that is acceptable is your call.
- **Does the tracker work for MSC, SRC, EAC, LIN or WAC receipts?** The bookmark reads every case your myUSCIS account lists, so paper-filed cases appear once you add them to your account. USCIS usually returns fewer events for paper-filed cases than for online (IOE) filings, so you will see fewer silent updates.
- **Who sees my data?** Only you, in the browser version. The author runs no server that receives case data.

<details>
<summary>Self-host it (push notifications, one shared tracker)</summary>

```bash
docker compose -f oci://ghcr.io/armanckeser/uscis-tracker-stack:latest up -d
```

Open port `8080`; put it behind HTTPS. Details and variables are in [CONTRIBUTING.md](CONTRIBUTING.md#self-hosting).

**From your server's app store:** add the catalog once, then install USCIS Tracker like any other app.

| Server | Where | Paste |
| --- | --- | --- |
| Cosmos | Market → Sources → Add Source | `https://armanckeser.github.io/selfhost-apps/servapps.json` |
| Umbrel | App Store → ⋯ → Community App Stores | `https://github.com/armanckeser/selfhost-apps` |
| CasaOS / ZimaOS | App Store → Add Source | `https://github.com/armanckeser/selfhost-apps/archive/refs/heads/casaos.zip` |
| Runtipi | Settings → App Stores → Add App Store | `https://github.com/armanckeser/selfhost-apps` |
| Portainer | Settings → App Templates → URL | `https://armanckeser.github.io/selfhost-apps/portainer/templates.json` |

Unraid's Community Apps doesn't list it yet; [selfhost-apps](https://github.com/armanckeser/selfhost-apps#add-the-catalog-to-your-server) has the template to add by hand.

</details>

Setup, development and architecture: [CONTRIBUTING.md](CONTRIBUTING.md).

Not affiliated with USCIS or the Department of Homeland Security. Estimates are not legal advice.

## License

Released under the GNU Affero General Public License v3.0, see [LICENSE](LICENSE). If you run a modified version where other people can reach it, the AGPL asks you to publish your changes too.
