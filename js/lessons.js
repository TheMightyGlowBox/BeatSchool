/* The whole curriculum. To add a lesson, give a planned one a `steps` list.
   Text marks: [[PLAY]] draws an MPC button, **word** is bold.
   Step kinds: say, find, quiz, ear, tap, build, order, real.
   Patterns: 'x' hit, 'o' quiet hit, '.' rest; 16 characters = one bar. */
const YT = id => 'https://www.youtube.com/watch?v=' + id;
const VID = { start: 'Q3DzJ2t6p68', play: 'C4ebrbybcpI', usb: 'YPvWi6L0o6s', chop: 'k3yKwSJjKfw', seq: '1vMGz735pe8', edit: 'SojM-PAZ8iY', step: 'wUOQ_pbrAVE' };

const BOOM = { kick: 'x......x..x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' };

const UNITS = [
{ id: 'u1', name: 'Meet the machine', goal: 'Turn it on, find your way around and load your own sounds.', color: 'caramel',
  who: 'Gorillaz', dig: 'The beat of "Clint Eastwood" started as a preset called Rock 1 on a toy-like instrument, the Suzuki Omnichord. Damon Albarn pressed one button and heard a song. Great ideas can start with the first sound you find.',
  lessons: [
  { id: 'l1', name: 'Wake it up', about: 'Power, volume, play, stop', vid: VID.start, steps: [
    { t: 'say', h: 'Hey, I\'m {dog}. I run this studio.', p: 'The MPC Sample is a **sampler**. It grabs any sound (a drum, a voice, a dog bark, hi) and puts it on a pad. Then you play the pads like an instrument.\n\nPeople have made records on MPCs since 1988. Now you have one.' },
    { t: 'say', h: 'This is what a beat is made of', p: 'Press the button. **Kick** is the low boom. **Snare** is the crack. **Hi-hat** is the tick-tick on top. By the end of the next unit you\'ll build this yourself.', demo: { bpm: 88, swing: 58, t: { ...BOOM, bass: 'C2 . . . . . . C2 . . Eb2 . . . . .' } } },
    { t: 'find', q: 'You switched it on and a demo project loaded. Which button makes it go?', want: ['PLAY'], done: 'Yep. The pads light up as each sound fires.' },
    { t: 'find', q: 'Dinner time. Stop the beat.', want: ['STOP'], done: 'Press [[STOP]] twice fast and every sound cuts off at once. Handy when things get loud.' },
    { t: 'quiz', q: 'You plug in headphones and the built-in speaker goes silent. What happened?', o: ['That\'s normal: headphones turn the speaker off', 'The speaker broke', 'You need to restart it', 'The battery ran out'], why: 'Plugging into the PHONES jack switches the speaker off on purpose. Late-night beats, nobody wakes up.' },
    { t: 'real', h: 'Your turn on the real thing', list: ['Press [[POWER]] and wait for the demo project', 'Turn MAIN VOLUME up a little', 'Press [[PLAY]] and watch which pads light up', 'Press [[STOP]], then tap those same pads by hand', 'Find your favorite pad and hit it ten times'] }
  ] },
  { id: 'l2', name: 'Pads and banks', about: '16 pads, 8 banks, 128 sounds', vid: VID.play, steps: [
    { t: 'say', h: 'Sixteen pads, eight layers', p: 'Pad 1 is at the **bottom left**. They count up to 16 at the top right.\n\nThose 16 pads are one **bank**. There are eight banks, A to H. 16 times 8 is 128 sounds, all in one project.' },
    { t: 'find', q: 'Hit pad 1.', want: ['PAD 1'], done: 'Bottom left. Lots of producers keep the kick near here.' },
    { t: 'find', q: 'Now pad 13.', want: ['PAD 13'], done: 'Top left corner. You\'ve got the layout.' },
    { t: 'find', q: 'You filled bank A. Which button gets you to the next 16 pads?', want: ['PAD BANK'], done: 'Shortcut: hold [[PAD BANK]] and press pads 1 to 8 to jump straight to banks A to H.' },
    { t: 'tap', h: 'Warm up those fingers', p: 'Kick on every beat. Listen to four clicks, then tap the pad each time the light reaches a mark.', bpm: 80, lanes: { kick: 'x...x...x...x...' } },
    { t: 'real', h: 'Finger workout', list: ['Tap pads 1 to 16 in order', 'Hit one pad softly, then hard. Hear the difference?', 'Press [[PAD BANK]] and see what\'s hiding in bank B', 'Play any three pads as a pattern, four times without stopping'] }
  ] },
  { id: 'l3', name: 'The secret SHIFT layer', about: 'Every button has a second job', steps: [
    { t: 'say', h: 'Hold SHIFT, unlock level two', p: 'Look closely at the machine and you\'ll see small extra words by the buttons and pads. Those are **second jobs**. Hold [[SHIFT]], then press the button.\n\nYou don\'t need to memorize them. You just need to know they\'re there.' },
    { t: 'find', q: 'Oops, bad take. Undo is SHIFT plus the minus button. Press both.', want: ['SHIFT', '-'], done: 'Undo. The most important move in music. [[SHIFT]] and [[+]] brings it back.' },
    { t: 'find', q: 'You want to save. The Project menu is SHIFT and pad 16.', want: ['SHIFT', 'PAD 16'], done: 'Turn the encoder to Save Project and press it. The MPC also saves by itself in the background, but naming your beats is how you find them later.' },
    { t: 'find', q: 'Turn on the metronome: SHIFT and TAP TEMPO.', want: ['SHIFT', 'TAP TEMPO'], done: 'Each press steps through Off, On and Record. Record means it only clicks while you record.' },
    { t: 'quiz', q: 'What does SHIFT and LOOP do?', o: ['Plays the sample backward', 'Deletes the sample', 'Makes it louder', 'Changes the bank'], why: 'REVERSE. Try it on a cymbal. It turns into a whoosh that sucks you into the next bar.' },
    { t: 'real', h: 'Make a save file', list: ['Hold [[SHIFT]] and press [[PAD 16]]', 'Turn the encoder to Save Project, press it, and give it a name', 'Tap a pad with a long sound, then press [[SHIFT]] and [[LOOP]]', 'Play it backward. Then press them again to put it back'] }
  ] },
  { id: 'l4', name: 'Pick your sounds', about: 'Browse, preview, load a kit', vid: VID.play, steps: [
    { t: 'say', h: 'Choosing is half the job', p: 'The same pattern sounds like four different songs with four different kits. Producers call hunting for sounds **digging**.' },
    { t: 'ear', q: 'Which one sounds warmer and deeper, like a dub record?', a: [{ kit: 'dub', bpm: 84, t: BOOM }, { kit: 'robot', bpm: 84, t: BOOM }], right: 0, why: 'Long, low kick and a loose snare. The other one is tight and snappy, more robot disco.' },
    { t: 'order', q: 'Put a new sound on pad 2. What order?', o: ['Tap pad 2', 'Press SAMPLE SELECT', 'Turn the encoder to a folder and press it', 'Turn to hear each sound', 'Press the encoder to load it'] },
    { t: 'find', q: 'Which button opens the sound library?', want: ['SAMPLE SELECT'], done: 'Every sound plays as you scroll past it, so use your ears and ignore the names.' },
    { t: 'real', h: 'Build your first kit', list: ['Hold [[SHIFT]], press [[PAD 16]], choose New Project', 'Pad 1: find a kick you love', 'Pad 2: find a snare that cracks', 'Pad 3: a closed hi-hat (short tick)', 'Pad 4: an open hi-hat (long tssss)', 'Pads 5 to 8: anything weird. Go wild', 'Save it. This is your kit now'], rec: 'Record your four best pads into your Crate' }
  ] } ] },

{ id: 'u2', name: 'Drums that knock', goal: 'Kick, snare and hats: play them, record them, build your own.', color: 'red',
  who: 'A Tribe Called Quest', dig: 'Listen to "Can I Kick It?" and count along: 1, 2, 3, 4. The snare lands on 2 and 4. Your head nods there without asking you first.',
  lessons: [
  { id: 'l5', name: 'Count to four', about: 'Beats, bars and BPM', steps: [
    { t: 'say', h: 'Music counts to four, over and over', p: 'Four beats make one **bar**. Speed is measured in **BPM**, beats per minute.\n\nA lot of jazzy hip-hop sits around 85 to 100. Dance music lives around 120.', demo: { bpm: 92, t: { rim: 'x...x...x...x...', hat: 'x.x.x.x.x.x.x.x.' } } },
    { t: 'ear', q: 'Which one is faster?', a: [{ bpm: 84, t: BOOM }, { bpm: 122, t: { kick: 'x...x...x...x...', clap: '....x.......x...', hat: '..x...x...x...x.' } }], right: 1, why: '122 BPM with a kick on every beat. That\'s called four on the floor. Daft Punk country.' },
    { t: 'quiz', q: 'One bar is 4 beats. Each beat splits into 4 tiny steps. How many steps in a bar?', o: ['16', '8', '4', '32'], why: '16 steps. That\'s why drum grids have 16 boxes, and why you\'ll see 1/16 on the MPC screen.' },
    { t: 'find', q: 'You\'ve got a song in your head. Which button can you tap along on to set the speed?', want: ['TAP TEMPO'], done: 'Tap steadily and the MPC works out the BPM. Or hold it and turn the encoder.' },
    { t: 'tap', h: 'Backbeat', p: 'Snare on beats **2** and **4**. Wait for it. The space before is what makes it hit.', bpm: 84, lanes: { snare: '....x.......x...' }, bed: { hat: 'x.x.x.x.x.x.x.x.' } },
    { t: 'real', h: 'Be a BPM detective', list: ['Play a song you like on a phone', 'Tap [[TAP TEMPO]] along with it and read the BPM', 'Do it for three songs', 'Write the numbers in a note below'] }
  ] },
  { id: 'l6', name: 'Boom bap', about: 'Your first real beat', steps: [
    { t: 'say', h: 'Boom. Bap.', p: 'Say it out loud: **boom**, bap, boom-boom, bap. That\'s kick, snare, kick-kick, snare. If you can beatbox it, you can program it.', demo: { bpm: 90, swing: 58, t: BOOM } },
    { t: 'build', h: 'Kick and snare first', p: 'Put the snare on beats 2 and 4 (steps 5 and 13) and a kick on step 1. Then add at least one more kick where you feel it.', bpm: 90, swing: 56, tracks: ['snare', 'kick'], need: { kick: [0], snare: [4, 12] }, min: { kick: 2 } },
    { t: 'build', h: 'Now the hats', p: 'Hats keep time. Try one every two steps, then take one or two away. **Holes are cool.**', bpm: 90, swing: 56, tracks: ['hat', 'snare', 'kick'], start: { kick: 'x......x..x.....', snare: '....x.......x...' }, need: { kick: [0], snare: [4, 12] }, min: { hat: 5 } },
    { t: 'tap', h: 'Two hands', p: 'Kick with one hand, snare with the other. Slow and steady wins.', bpm: 76, lanes: { snare: '....x.......x...', kick: 'x.......x.......' } },
    { t: 'real', h: 'Play it on the pads', list: ['Load your kit from lesson 4', 'Turn on the metronome ([[SHIFT]] and [[TAP TEMPO]])', 'Play kick, snare, kick, snare until it feels boring', 'Add the hat with a third finger'], rec: 'Record 10 seconds of you playing it' }
  ] },
  { id: 'l7', name: 'Hit record', about: 'Sequences and overdubbing', vid: VID.seq, steps: [
    { t: 'say', h: 'A sequence remembers what you play', p: 'A **sequence** is a loop of your pad hits. You record one sound, it comes back around, and you add the next one on top. That\'s **overdubbing**.\n\nYou don\'t have to play everything at once. Nobody does.' },
    { t: 'order', q: 'Record a new sequence. What order?', o: ['Press SEQ', 'Tap a dim pad (an empty sequence)', 'Press SEQ RECORD', 'Press PLAY', 'Play your pads'] },
    { t: 'find', q: 'Which button turns the pads into sequence launchers?', want: ['SEQ'], done: 'Dim pads are empty, so they\'re safe to record into.' },
    { t: 'find', q: 'You\'ve recorded enough but want the loop to keep playing. Press...', want: ['SEQ RECORD'], done: 'It stops recording and keeps playing. [[STOP]] would end both.' },
    { t: 'quiz', q: 'Record Quantize is on. You hit the snare a tiny bit late. What happens?', o: ['It snaps to the nearest step', 'The note is deleted', 'It gets louder', 'The tempo changes'], why: 'Quantize is a magnet for timing. [[B3]] turns it on or off in Sequence Mode. Robots leave it on. J Dilla famously turned it off.' },
    { t: 'real', h: 'Record your first sequence', list: ['Press [[SEQ]] and tap a dim pad', 'Hold [[B1]] and turn the encoder to 90 BPM', 'Turn K1 to 2 bars, and K2 to 1/16', 'Press [[SEQ RECORD]], then [[PLAY]]', 'First time around: only kick', 'Next time around: snare. Then hats', 'Press [[SEQ RECORD]] to stop recording and let it roll', 'Messed up? Hold [[SHIFT]] and press [[-]]'], rec: 'Record your loop into the Crate' }
  ] },
  { id: 'l8', name: 'Four on the floor', about: 'A dance beat, built from scratch', steps: [
    { t: 'say', h: 'Same drums, different planet', p: 'Move the kick to **every beat** and speed it up. Put an open hat in the gaps. Now nobody\'s nodding, they\'re dancing.', demo: { kit: 'robot', bpm: 122, t: { kick: 'x...x...x...x...', clap: '....x.......x...', ohat: '..x...x...x...x.', bass: 'A1 . . A1 . . A1 . C2 . . C2 . . D2 .' } } },
    { t: 'build', h: 'Build the floor', p: 'Kick on 1, 5, 9 and 13. Clap on 5 and 13. Open hat halfway between the kicks.', kit: 'robot', bpm: 122, tracks: ['ohat', 'clap', 'kick'], need: { kick: [0, 4, 8, 12], clap: [4, 12], ohat: [2, 6, 10, 14] }, exact: true },
    { t: 'ear', q: 'One of these is boom bap and one is four on the floor. Tap the four on the floor.', a: [{ bpm: 96, swing: 60, t: BOOM }, { kit: 'robot', bpm: 118, t: { kick: 'x...x...x...x...', ohat: '..x...x...x...x.', clap: '....x.......x...' } }], right: 1, why: 'Kick on every single beat gives it away.' },
    { t: 'quiz', q: 'Daft Punk\'s "Harder, Better, Faster, Stronger" is built on a sample. Of what?', o: ['A 1970s funk record', 'A video game', 'A drum machine demo', 'Their own voices'], why: 'It samples "Cola Bottle Baby" by Edwin Birdsong, from 1979. Play the two back to back.' },
    { t: 'real', h: 'Flip your own beat', list: ['Copy your boom bap idea into a new sequence, but at 120 BPM', 'Kick on every beat', 'Add an open hat between the kicks', 'Press [[SEQ]] and tap between your two sequences while they play. You\'re DJing yourself'] }
  ] } ] },

{ id: 'u3', name: 'Find the pocket', goal: 'Swing, soft hits and rolls: what makes a beat feel human.', color: 'teal',
  who: 'De La Soul', dig: 'De La Soul rap on "Feel Good Inc." with Gorillaz. Then go back to their 1989 album, 3 Feet High and Rising, and count how many different sounds you hear in one song.',
  lessons: [
  { id: 'l9', name: 'Swing it', about: 'Late on purpose', vid: VID.seq, steps: [
    { t: 'say', h: 'Straight is a ruler. Swing is a skateboard.', p: 'Swing pushes every second little step **a bit late**. The beat starts to lean and roll. Jazz drummers did it first, and hip-hop never gave it back.', demo: { bpm: 92, swing: 64, t: { ...BOOM, hat: 'xoxoxoxoxoxoxoxo' } } },
    { t: 'ear', q: 'Which one swings?', a: [{ bpm: 92, t: { ...BOOM, hat: 'xxxxxxxxxxxxxxxx' } }, { bpm: 92, swing: 66, t: { ...BOOM, hat: 'xxxxxxxxxxxxxxxx' } }], right: 1, why: 'Hear the hats go daa-da-daa-da? The other one goes da-da-da-da.' },
    { t: 'ear', q: 'Trickier. Which one swings?', a: [{ bpm: 96, swing: 60, t: { kick: 'x..x......x..x..', snare: '....x.......x...', hat: 'x.xxx.x.x.xxx.x.' } }, { bpm: 96, t: { kick: 'x..x......x..x..', snare: '....x.......x...', hat: 'x.xxx.x.x.xxx.x.' } }], right: 0, why: 'A little swing goes a long way. Most people can feel it before they can explain it.' },
    { t: 'quiz', q: 'In Sequence Mode, which knob changes the swing while the beat plays?', o: ['K3', 'K1', 'MAIN VOLUME', 'REC GAIN'], why: 'K3 is RT Swing, for real time. It only changes how it plays back, so you can\'t break anything.' },
    { t: 'real', h: 'Find your number', list: ['Play your boom bap sequence', 'In Sequence Mode, turn K3 slowly', 'Stop when your head starts nodding by itself', 'Write that swing number in a note below. That\'s your pocket'] }
  ] },
  { id: 'l10', name: 'Ghosts and rolls', about: 'Quiet hits and Note Repeat', steps: [
    { t: 'say', h: 'The hits you almost can\'t hear', p: '**Ghost notes** are super quiet snare taps between the big ones. You don\'t notice them until someone takes them away.', demo: { bpm: 90, swing: 60, t: { ...BOOM, snare: '....x..o.o..x..o' } } },
    { t: 'ear', q: 'Which one has ghost notes?', a: [{ bpm: 90, swing: 60, t: { ...BOOM, snare: '....x..o.o..x..o' } }, { bpm: 90, swing: 60, t: BOOM }], right: 0, why: 'Little whispers around the snare. It sounds like a person now.' },
    { t: 'find', q: 'Hold a pad and get perfect fast hats, like a machine gun of ticks. Which button?', want: ['NOTE REPEAT'], done: 'Hold it, then hold a pad. [[B1]], [[B2]] and [[B3]] pick how fast. Add [[SHIFT]] for triplets.' },
    { t: 'build', h: 'Haunt this beat', p: 'Tap a box **twice** for a quiet hit. Add at least two ghost snares around the big ones.', bpm: 90, swing: 60, tracks: ['hat', 'snare', 'kick'], start: BOOM, need: { snare: [4, 12], kick: [0] }, ghosts: 2 },
    { t: 'real', h: 'Soft hands', list: ['Hold [[NOTE REPEAT]] and your hat pad. Press harder and softer', 'Record a hat roll at the end of bar 2', 'Add ghost snares by tapping really gently', 'Compare: press [[MUTE]], then the hat pad, to hear it without'], rec: 'Record the haunted version' }
  ] },
  { id: 'l11', name: 'Edit like a surgeon', about: 'Step Edit, mute, copy, erase', vid: VID.step, steps: [
    { t: 'say', h: 'Fix one hit, keep the rest', p: 'You played something great with one bad note in it. Don\'t redo it. **Step Edit** lets you move through the beat and fix that single hit.' },
    { t: 'find', q: 'Open Step Edit: SHIFT and SEQ.', want: ['SHIFT', 'SEQ'], done: 'Turn the encoder to travel through the steps. The fader nudges a hit earlier or later, and K3 sets how hard it hits.' },
    { t: 'quiz', q: 'You want to hear the beat without the snare for a second. Best move?', o: ['MUTE, then the snare pad', 'Erase the snare', 'Turn the volume down', 'Start a new project'], why: 'Muted pads light red and nothing is lost. Dropping drums out and slamming them back in is a real performance trick.' },
    { t: 'order', q: 'Make a beat grow. What order works best?', o: ['Hats alone', 'Add the kick', 'Add the snare', 'Drop everything out', 'Everything back in, loud'] },
    { t: 'build', h: 'Fix this mess', p: 'Somebody put the snares in the wrong place. Move them to steps 5 and 13 and leave the rest alone.', bpm: 92, swing: 56, tracks: ['hat', 'snare', 'kick'], start: { ...BOOM, snare: '...x.........x..' }, need: { kick: [0, 7, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] }, exact: true },
    { t: 'real', h: 'Checkpoint: beat number one', list: ['Pick your best sequence', 'Fix one hit in Step Edit', 'Add swing until it feels right', 'Perform it: mute and unmute pads for a whole minute', 'Save the project with a proper name'], rec: 'Record your one-minute performance' }
  ] } ] },

{ id: 'u4', name: 'Steal sounds from real life', goal: 'Record anything, trim it, loop it, and make it yours.', color: 'caramel',
  who: 'Beastie Boys', dig: 'Paul\'s Boutique (1989) is packed with samples, made with the Dust Brothers. Pick one song, and write down every sound you recognize. Then find out where one of them came from.',
  lessons: [
  { id: 'l12', name: 'Your house is a drum kit', about: 'Record with the built-in mic', steps: [
    { t: 'say', h: 'Everything is an instrument', p: 'A sample is just a recording on a pad. A door slam is a kick. Keys are a shaker. A skateboard tail pop is the best snare in this house and I will not be taking questions.' },
    { t: 'order', q: 'Record your voice onto a pad. What order?', o: ['Press SAMPLE RECORD', 'Turn K1 to Mic', 'Tap an empty pad to start', 'Make the noise', 'Tap the pad again to stop'] },
    { t: 'find', q: 'Which button gets you ready to record a sample?', want: ['SAMPLE RECORD'], done: 'K1 picks where the sound comes from. **Mic** is the built-in one.' },
    { t: 'quiz', q: 'Your recording sounds crunchy and broken. Why?', o: ['It was too loud, so back up or turn it down', 'It was too quiet', 'The pad is broken', 'You recorded in mono'], why: 'That\'s clipping. The sound was bigger than the box it had to fit in. Leave a bit of space at the top of the meter.' },
    { t: 'quiz', q: 'Somebody just said something hilarious near the mic and you weren\'t recording. Now what?', o: ['SHIFT and SAMPLE RECORD: Recall', 'It\'s gone forever', 'SHIFT and STOP', 'Ask them to be funny again'], why: 'RECALL grabs roughly the last 25 seconds the MPC heard while its input is on. It\'s basically a time machine.' },
    { t: 'real', h: 'Sound safari', list: ['Find a KICK: something low (a box, a door, your chest)', 'Find a SNARE: something sharp (skateboard, book slap, clap)', 'Find a HAT: something tiny (keys, a zipper, "ts")', 'Find one mystery sound', 'Record all four onto empty pads', 'Play your boom bap with your house'], rec: 'Put your best house sound in the Crate' }
  ] },
  { id: 'l13', name: 'Trim, tune, flip', about: 'Turn a recording into an instrument', vid: VID.edit, steps: [
    { t: 'say', h: 'Cut the silence', p: 'If there\'s a tiny gap before the sound, the pad will always feel **late**. Trimming the start is the difference between messy and tight.' },
    { t: 'find', q: 'Where do you go to edit the sound on a pad?', want: ['SAMPLE'], done: 'You see the waveform. K1 moves the Start. K2 moves the End.' },
    { t: 'quiz', q: 'You turn a sample\'s tuning way down. What happens?', o: ['It gets lower and heavier', 'It gets louder', 'It plays backward', 'It gets shorter'], why: 'Pitch a voice down and it\'s a monster. Pitch a glass clink down and it\'s a church bell.' },
    { t: 'find', q: 'One sound, played as notes across all 16 pads. Which button?', want: ['16 LEVELS'], done: 'Hold [[SHIFT]] and press it to choose Tune. Now one hum is a whole keyboard.' },
    { t: 'real', h: 'One sound, one song', list: ['Hum or whistle one long note onto a pad', 'Press [[SAMPLE]], then turn K1 until the start is tight', 'Hold [[SHIFT]] and press [[16 LEVELS]] until it says Tune', 'Press [[16 LEVELS]] and play a melody with your own voice', 'Save the good ones: [[SHIFT]] and [[SAMPLE SELECT]]'], rec: 'Record your voice melody' }
  ] },
  { id: 'l14', name: 'The perfect loop', about: 'Find the seam, hide the seam', steps: [
    { t: 'say', h: 'A good loop has no edges', p: 'Pick a start on **beat one**. End right before the **next** beat one. If it hiccups, one of those is wrong.\n\nMasego and FKJ built "Tadow" by jamming loops on top of each other in a room. Same skill.' },
    { t: 'ear', q: 'One of these loops trips over itself. Tap the smooth one.', a: [{ bpm: 92, swing: 58, len: 15, t: BOOM }, { bpm: 92, swing: 58, t: BOOM }], right: 1, why: 'The bad one is one step too short. Your body noticed before your brain did.' },
    { t: 'find', q: 'Make the current pad loop round and round.', want: ['LOOP'], done: 'Tap the pad to start the loop, and tap again to stop it.' },
    { t: 'quiz', q: 'Want to sample a song from the iPad with a cable? On the MPC, the source should be...', o: ['USB', 'Mic', 'Resample', 'Rear'], why: 'Plug in USB-C and set K1 to USB in Sample Record. **Rear** is for the big jacks on the back, and **Resample** records the MPC itself.' },
    { t: 'real', h: 'Loop hunt', list: ['Pick an instrumental with an adult: jazz works great', 'Connect the iPad with USB-C, press [[SAMPLE RECORD]], set K1 to USB', 'Record about 10 seconds', 'Trim the start to beat one, and the end to just before beat one', 'Press [[LOOP]]. Adjust until you can\'t hear the join', 'Play drums on top'], rec: 'Record your loop with drums' }
  ] } ] },

{ id: 'u5', name: 'Low end and melody', goal: 'Bass lines, chords and tunes that sit on your drums.', color: 'red',
  who: 'Masego', dig: 'Masego calls his style TrapHouseJazz and plays sax over his own loops. Listen for the moment the melody stops and leaves room. The rests matter as much as the notes.',
  lessons: [
  { id: 'l15', name: 'Bass follows the kick', about: 'Lock the low end', steps: [
    { t: 'say', h: 'Best friends: kick and bass', p: 'Easiest bass trick ever: play a bass note **when the kick hits**. They punch together and sound huge.\n\nJazz legend Ron Carter played upright bass on A Tribe Called Quest\'s album The Low End Theory. It\'s right there in the title.', demo: { bpm: 90, swing: 60, t: { ...BOOM, bass: 'C2 . . . . . . C2 . . Eb2 . . . F2 .' } } },
    { t: 'ear', q: 'In which one are the kick and bass locked together?', a: [{ bpm: 88, t: { ...BOOM, bass: '. . C2 . . G2 . . . . . . . Eb2 . .' } }, { bpm: 88, t: { ...BOOM, bass: 'C2 . . . . . . C2 . . Eb2 . . . . .' } }], right: 1, why: 'Every bass note lands with a kick. Solid.' },
    { t: 'build', h: 'Write a bass line', p: 'Pick a note, then tap boxes on the bass row. Start with C on step 1, copy the kicks, then add one surprise.', bpm: 90, swing: 60, tracks: ['bass', 'snare', 'kick'], start: { kick: 'x......x..x.....', snare: '....x.......x...' }, notes: { bass: ['C2', 'Eb2', 'F2', 'G2', 'Bb2'] }, need: { bass: [0] }, min: { bass: 4 }, bed: { hat: 'x.x.x.x.x.x.x.x.' } },
    { t: 'quiz', q: 'Your bass notes smear into each other and get muddy. What helps?', o: ['Set the pad to Mono, so each note cuts off the last', 'Turn everything up', 'Add more bass', 'Make it reverse'], why: 'In Sample Mode press [[B2]] to reach the Play page. K1 is Polyphony: Mono or Poly.' },
    { t: 'real', h: 'Bass on the pads', list: ['Load a bass sound onto an empty pad', 'Use [[16 LEVELS]] set to Tune', 'Play your boom bap sequence and find 3 notes that work', 'Record it into the sequence', 'Play less than you want to. Then take one more out'], rec: 'Record drums plus bass' }
  ] },
  { id: 'l16', name: 'Five magic notes', about: 'A scale with no wrong notes', steps: [
    { t: 'say', h: 'The cheat code: minor pentatonic', p: 'Five notes. **C, Eb, F, G, Bb.** They all get along, so you can mash them in any order and it sounds like you meant it.\n\nHalf the riffs you love live in here.', demo: { bpm: 88, swing: 60, t: { ...BOOM, bass: 'C2 . . . . . . C2 . . F2 . . . . .', lead: 'G4 . . F4 . . Eb4 . C4 . . . Bb3 . C4 .' } } },
    { t: 'ear', q: 'Which melody leaves space to breathe?', a: [{ bpm: 88, swing: 58, t: { ...BOOM, lead: 'C4 Eb4 F4 G4 Bb4 G4 F4 Eb4 C4 Eb4 F4 G4 Bb4 G4 F4 Eb4' } }, { bpm: 88, swing: 58, t: { ...BOOM, lead: 'G4 . . F4 . . . . Eb4 . C4 . . . . .' } }], right: 1, why: 'Four notes and a rest. You could sing it. That\'s the test: can someone hum it back?' },
    { t: 'build', h: 'Write a hook', p: 'Use at least 4 notes and at least 3 different ones. Leave gaps. Then sing it.', bpm: 88, swing: 60, tracks: ['lead', 'bass'], start: { bass: 'C2 . . . . . . C2 . . F2 . . . . .' }, notes: { lead: ['C4', 'Eb4', 'F4', 'G4', 'Bb4', 'C5'], bass: ['C2', 'Eb2', 'F2', 'G2', 'Bb2'] }, min: { lead: 4, bass: 2 }, max: { lead: 10 }, vary: { lead: 3 }, bed: BOOM },
    { t: 'quiz', q: 'You wrote a great 1-bar hook. What usually makes it even better?', o: ['Repeat it, then change the ending', 'Never play it again', 'Add 20 more notes', 'Play it faster each time'], why: 'Repeat so they learn it. Change so they stay. That works for songs, jokes and skate lines.' },
    { t: 'real', h: 'Hook hunt', list: ['Put a keys, sax or melodica sound on a pad', 'Set [[16 LEVELS]] to Tune', 'Jam over your drums and bass for five minutes. Don\'t record yet', 'Now record the one bit you keep going back to', 'Copy the sequence ([[SHIFT]] and [[ERASE]]) and change only the ending'], rec: 'Record the hook with everything playing' }
  ] },
  { id: 'l17', name: 'Jazzy chords', about: 'Sevenths, ninths and why they feel warm' },
  { id: 'l18', name: 'Call and answer', about: 'Two melodies having a conversation' } ] },

{ id: 'u6', name: 'The chop shop', goal: 'Slice a loop into pieces and play it as something new.', color: 'teal',
  who: 'Mr. Cutts', dig: 'Mr Cutts\' Chop Shop is a series where Owen Cutts takes a song apart and rebuilds it on camera. Watch one twice: once for fun, once with your hands on the pads.',
  lessons: [
  { id: 'l19', name: 'First cuts', about: 'Chop Mode: 4, 8 or 16 slices', vid: VID.chop }, { id: 'l20', name: 'Cut by hand', about: 'Manual chops on the fly', vid: VID.chop },
  { id: 'l21', name: 'Flip a drum break', about: 'Same hits, brand new order' }, { id: 'l22', name: 'Flip a melody', about: 'Rearrange, repitch, surprise', vid: VID.edit } ] },
{ id: 'u7', name: 'Dub and dirt', goal: 'Echo, filters and Flex Beat, used like an instrument.', color: 'caramel',
  who: 'Gorillaz', dig: 'Laika Come Home is a whole album of Gorillaz songs remade as dub. Pick one and compare it with the original. What got taken away?',
  lessons: [
  { id: 'l23', name: 'Pad FX', about: 'Press harder, get weirder' }, { id: 'l24', name: 'Echo chamber', about: 'Knob FX and dub throws' },
  { id: 'l25', name: 'Flex Beat', about: 'Stutters, stops and scratches' }, { id: 'l26', name: 'Resample it', about: 'Record the MPC into itself' } ] },
{ id: 'u8', name: 'From loop to song', goal: 'Intro, verse, hook, ending. Finish something.', color: 'red',
  who: 'Enny', dig: '"Peng Black Girls" was produced by Paya and samples a 1970s jazz-fusion group, The Jeff Lorber Fusion. Listen for what changes when the hook arrives.',
  lessons: [
  { id: 'l27', name: 'Make a B part', about: 'Copy, change one thing', vid: VID.seq }, { id: 'l28', name: 'Drops and builds', about: 'Take away to add power' },
  { id: 'l29', name: 'Song Mode', about: 'Line up your sequences' }, { id: 'l30', name: 'Export and share', about: 'Mix it down and play it for people' } ] },
{ id: 'u9', name: 'Weird science', goal: 'Skits, characters, strange sounds and rules worth breaking.', color: 'teal',
  who: 'Handsome Boy Modeling School', dig: 'That\'s Prince Paul, who produced De La Soul, and Dan the Automator, who produced the first Gorillaz album. Two halves of your record collection in one group.',
  lessons: [
  { id: 'l31', name: 'Off the grid', about: 'Turn quantize off and live there' }, { id: 'l32', name: 'Record a skit', about: 'Voices, characters, dialogue' },
  { id: 'l33', name: 'Wrong tempo', about: 'Half speed, double speed, warp' }, { id: 'l34', name: 'Make a robot sing', about: 'Tuned vocal chops' } ] },
{ id: 'u10', name: 'Your record', goal: 'Three finished beats, cover art and a listening party.', color: 'caramel',
  who: 'You', dig: 'By now you know who you like and why. Write down three things your music does that nobody else\'s does.',
  lessons: [
  { id: 'l35', name: 'Find your sound', about: 'Your kit, your rules' }, { id: 'l36', name: 'Beat one', about: 'Start to finish' },
  { id: 'l37', name: 'Collab beat', about: 'Two producers, one project' }, { id: 'l38', name: 'Release day', about: 'Name it, export it, play it loud' } ] }
];
const LESSONS = UNITS.flatMap(u => u.lessons.map(l => Object.assign(l, { unit: u })));
