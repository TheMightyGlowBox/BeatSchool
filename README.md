# Beat School

A beat-making course for the Akai MPC Sample, hosted by a cartoon studio dog. Short interactive lessons, streaks, XP and bones, a pad lab for making beats, and a crate for recording sounds.

Plain HTML, CSS and JavaScript. No build step, no server, no tracking.

## Accounts and privacy

Anyone can make a producer account with a nickname. No email or password. Accounts, progress, beats, recordings and notes are saved **in the browser on that device**, and this site never receives them. Devices don't share anything on their own: use **Crew, Settings, Save a backup file** and **Load a backup** to move an account. The pad combo is a friendly lock, not security. **Delete my account** erases everything that producer made on that device.

## Use it on an iPad

Open the site in **Safari**, tap Share, then **Add to Home Screen**. Always open it from that icon, because the icon and Safari keep separate saves. It works offline after the first visit.

## Host your own

Put these files on any `https` web host, or turn on GitHub Pages for `main` and `/ (root)`. To try it locally, run `python3 -m http.server 8080` and open http://localhost:8080.

## The clay look

The pads, records, speakers, cacti and sampler are rendered pictures in `art/clay/`, laid out by `css/app.css`. The practice sampler is our own simplified design that uses the real button names. It isn't a copy of the MPC Sample's layout.

## Adding lessons

The curriculum is in `js/lessons.js`: 10 units, 38 lessons. A lesson without `steps` shows as planned. Step kinds are `say`, `find`, `quiz`, `ear`, `tap`, `build`, `order` and `real`, one function each in `js/player.js`. Patterns are 16 characters per bar: `x` hit, `o` quiet hit, `.` rest. Keep existing ids, or saved progress is lost.

## Credits

Made with help from AI: the code was written with Claude, and the dog art is AI-generated. The typeface is Fredoka, under the SIL Open Font License (see `fonts/OFL.txt`). All drum and synth sounds are generated in the browser. Akai and MPC are trademarks of their owner; this project isn't affiliated with or endorsed by them.
