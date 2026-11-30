# Security Policy

## What the tracker handles

USCIS Tracker never handles a myUSCIS password or one-time code. A bookmark run on your signed-in my.uscis.gov tab reads your case data there and passes the data to the tracker.

- **Browser version:** case data travels in the URL fragment and stays in that browser's IndexedDB. No server receives the data.
- **Self-hosted:** case data goes to your own server and stays in that server's Postgres database. Set `AUTH_PASSWORD` unless only your own devices can reach the tracker (for example over Tailscale or a VPN), and serve the tracker over HTTPS.

A self-hosted tracker generates the Web Push keys on first start. The database password and `AUTH_PASSWORD` are environment variables, described in [CONTRIBUTING.md](CONTRIBUTING.md#self-hosting). Never commit them.

## Reporting a vulnerability

Report security issues privately through GitHub Security Advisories:

**[Report a vulnerability](https://github.com/armanckeser/uscis-tracker/security/advisories/new)**

Please do not open a public issue for anything security-sensitive.
