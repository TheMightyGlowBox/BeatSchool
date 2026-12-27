# Beat School

A beat-making course for the Akai MPC Sample, hosted by a cartoon studio dog. Short interactive lessons, streaks, XP and bones, a pad lab for making beats, and a crate for recording sounds.

Plain HTML, CSS and JavaScript, with no build step. It runs on its own. An optional database adds anonymous totals and progress sharing by invite.

## Accounts and privacy

Anyone can make a producer account with a nickname. No email or password. Accounts, progress, beats, recordings and notes are saved **in the browser on that device**. The pad combo is a friendly lock, not security. To move an account, use **Crew, Settings, Save a backup file** and **Load a backup**. **Delete my account** erases everything that producer made on that device and stops any sharing.

If `js/config.js` is filled in, two things are sent. If it's empty, nothing is.

- **Anonymous totals.** Counts such as "lesson 3 was finished", with a date. No names, IDs or device details are stored. The database's host sees network addresses while handling requests, like any web host.
- **Progress sharing, by invite only.** A learner who types an invite code shares lessons, stars, XP, streak, mistakes per lesson and practice time with the person who invited them. Never recordings, beats, notes or login combos. The app says so on screen, and **Stop sharing** ends it. If the learner turns on streak reminders, the device's notification address, time zone and chosen hour are stored too, until they turn them off or stop sharing.

`js/reach.js` is the only file in the app that sends anything.

## Coach's desk

`coach.html` is a private page for the site's owner: follow invited learners and see the totals.

1. Make a [Supabase](https://supabase.com) project. Turn off new sign-ups and add yourself under Authentication, Users.
2. Paste `server/setup.sql` into the SQL editor and run it.
3. Put the project's URL and its **publishable** key in `js/config.js`. Never use a secret key there.
4. Open `coach.html`, sign in and make an invite code.

## Use it on an iPad

Open the site in **Safari**, tap Share, then **Add to Home Screen**. Always open it from that icon, because the icon and Safari keep separate saves. It works offline after the first visit.

## Host your own

Put these files on any `https` web host, or turn on GitHub Pages for `main` and `/ (root)`. To try it locally, run `python3 -m http.server 8080` and open http://localhost:8080.

### Streak reminders (optional)

Deploy `server/remind.ts` as an Edge Function named `remind`, with JWT verification off, then run `server/reminders.sql`. Change the project address and key in both files to your own. Linked learners can then turn on reminders under **Crew**. They get at most one a day, only if they haven't practiced, and reminders pause after 5 days away.

## Adding lessons

The curriculum is in `js/lessons.js`: 10 units, 38 lessons. A lesson without `steps` shows as planned. Step kinds are `say`, `find`, `quiz`, `ear`, `tap`, `build`, `order` and `real`, one function each in `js/player.js`. Patterns are 16 characters per bar: `x` hit, `o` quiet hit, `.` rest. Keep existing ids, or saved progress is lost.

## Credits

Made with help from AI: the code was written with Claude, and the dog art is AI-generated. All drum and synth sounds are generated in the browser. Akai and MPC are trademarks of their owner; this project isn't affiliated with or endorsed by them.
