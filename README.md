# Pressroom Calendar

A demo editorial desk for Greptile TREX. Draft a story, submit it to an editor, approve it, and schedule publication in a selected time zone.

## Local setup

Requires Node.js 24 or newer and npm registry access during installation.

```sh
npm ci
npm run setup
npm start
```

Open [http://127.0.0.1:3104](http://127.0.0.1:3104). **Reset demo** restores the seeded stories and writer role.

## TREX environment

- **Build setup** — Run `npm ci`, then `npm run setup`. The former installs the pinned Luxon dependency. The latter seeds the editorial workflow and allowed time zones into a required SQLite database.
- **Review instructions** — Run `npm start` from the repo root and open `http://127.0.0.1:3104`. Use a fresh session or **Reset demo**.
- **Setup experiment** — On a fresh build, allow the npm registry under the **Trusted** build network policy. Disable review internet access and confirm scheduling still works. To test a missing dependency, omit `npm ci` on a fresh build.

## Sample flow

1. Open **A night on the coast** and click **Submit for review**.
2. Switch to editor and click **Approve story**.
3. Schedule the story for **February 18, 2027 at 9:00 AM** in **Los Angeles (Pacific)**.
4. Open the **Publishing calendar** and reload. Verify the entry still reads **9:00 AM PST**. Open the story from the calendar and verify the same time.
