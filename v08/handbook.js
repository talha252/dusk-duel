// Fighters, skills and arenas follow roster, roster[i].skills and venues respectively.
const handbook = {
  fighters: [
    { // Kaien
      plan: 'Reflect a shot, then close the gap with Flash Cut. Save Mountain Cleave for a rival who keeps blocking.',
      defend: 'Hold your shot until Mirror Edge fades. Dodge sideways when Kaien raises his sword overhead.',
      skills: [
        'Send incoming arrows back at the shooter for 1.2 seconds.',
        'Dash straight ahead and slash. Start when your rival is moving toward you.',
        'Bring the blade down for 34 damage. Even a timed parry fails against this blow.'
      ],
      finish: 'A flaming overhead cut breaks through Guard. Stay close until the blade falls.'
    },
    { // Yura
      plan: 'Set Snare on your retreat path. Draw your bow while your rival runs into the trap.',
      defend: 'Circle around the trap or jump over it. Sidestep once the arrow leaves the bow.',
      skills: [
        'Fire three arrows in a fan. The middle one hits hardest and the outer two cover sidesteps.',
        'Leap back and shoot at the top of the jump. Leave room behind you.',
        'Set a trap ahead. It arms after 0.38 seconds and holds a rival in place for 1.6 seconds.'
      ],
      finish: 'Leap back and fire an ice arrow. Use the new distance to draw your bow again.'
    },
    { // Ren
      plan: 'Slip past a slow swing with Veil Step. Close in for Twin Fangs while the rival recovers.',
      defend: 'Back away when Ren starts spinning. If you stay close, guard through all three cuts.',
      skills: [
        'Land two quick cuts at close range, each worth 13 damage.',
        'Hold left or right to slip through attacks in a cloud of smoke for 0.44 seconds.',
        'Spin through three cuts in all directions. Catch a rival circling behind you.'
      ],
      finish: 'Cross your blades for two hits. A rival who drops Guard after the first can still take the second.'
    },
    { // Merve
      plan: 'Use Promotion, then mark the ground with Deadline. Fire Quarterly Targets as your rival moves.',
      defend: 'Leave the marked circle immediately. Keep moving sideways until the fourth arrow passes.',
      skills: [
        'Shoot four arrows in sequence. Each one takes aim again just before it flies.',
        'Spend 10 stamina, then regain 20 when the crown appears. Deal 20% more damage for four seconds.',
        'Mark the ground under a rival within 9 m. The blast comes 1.2 seconds later. A hit pins them for one second.'
      ],
      finish: 'Jump back and fire a golden arrow. Finish the combo before Promotion wears off.'
    },
    { // Talha
      plan: 'Use Drift against a held Guard. Save Rollback for a big hit while your old position is still safe.',
      defend: 'Tap Guard less than 190 ms before Drift hits. Jump before Bass Drop lands. Watch where Talha stood two seconds ago.',
      skills: [
        'Steer left or right to circle past a held Guard. A well-timed parry can still stop you.',
        'Return to your position two seconds ago. Escape a snare and recover up to 20 HP lost since then.',
        'Leap and slam both blades into the ground. The shockwave reaches 4.3 m in every direction.'
      ],
      finish: 'Slash twice with crossed blades. Start the third swing close enough to land both cuts.'
    },
    { // Enes
      plan: 'Deflect a strike with Still Water and tap Strike to counter. Chase a retreat with Two Moves Ahead.',
      defend: 'Feint to draw out Still Water, then wait for it to end. Dodge or parry as Enes reappears.',
      skills: [
        'Deflect one attack, regain 15 stamina and open a brief chance to counter with Strike.',
        'Teleport behind a rival within 7.5 m and cut. From farther away you only travel 5 m.',
        'Cut from three angles in quick succession. Hold left or right to pick the starting side.'
      ],
      finish: 'A heavy blow from above breaks Guard. Wait for your rival to spend their last dodge before committing.'
    },
    { // Ferit
      plan: 'Set fire to the ground behind your rival, then kick them back into it with Zip Line. Heal at Campfire while they keep away.',
      defend: 'Step out of the flames, because Guard does not stop them. Run at Campfire to stamp it out. Block or sidestep the kick.',
      skills: [
        'Shoot a burning arrow for 12 damage. The ground where it lands burns for 4 more every half second, for three seconds.',
        'Light a fire just ahead of you. Stay within 2.2 m to regain 2 HP every half second, up to 20 in total.',
        'Hook a rival within 8 m and swing in with both boots for 20 damage. You fly over low attacks on the way.'
      ],
      finish: 'Leap back and fire a distress flare. Use the distance to set up Firestarter again.'
    },
    { // Ahmet Hakan
      plan: 'Drag a rival in with Riptide and start your combo. Put up Unsinkable when they answer.',
      defend: 'Jump over the wave or step aside. Guard as the current turns. Back away from Unsinkable until it wears off.',
      skills: [
        'Send a wave straight ahead for 20 damage. It throws your rival about two metres back.',
        'Take half damage, keep your footing and stay above zero health for three seconds. A broken guard still stuns you.',
        'Pull a rival in from up to 8 m away for 12 damage. They land in sword range, still off balance.'
      ],
      finish: 'Cross both blades and call down lightning with each cut. Start close enough to land both.'
    },
    { // Haluk
      plan: 'Let them come to you. Turn an attack aside with Called It, then hit harder while it lasts. Stick them to the floor with Secret Sauce and nap when they keep away.',
      defend: 'Do not swing into Called It. Walk around him until it ends. A hit or a full arrow wakes him from Power Nap. Dodge the low sweep, because Guard does not stop it.',
      skills: [
        'Stand and wait for 0.7 seconds. Turn the next blade or arrow aside, stun a swordsman and hit 20% harder for three seconds.',
        'Lie down for almost two seconds and regain 4 HP four times. Anything that staggers you ends the nap.',
        'Step in and sweep for 24 damage. It breaks Guard and holds a rival who is hit in place for 1.2 seconds.'
      ],
      finish: 'A slow blow from above that breaks Guard. Land it on a rival who is stuck in the sauce.'
    },
    { // Arda
      plan: 'Look harmless and stay close. Open with Crescendo, slip False Note past a guard, then play the better of the two again with Encore.',
      defend: 'Step out of Crescendo before the third cut, which hits hardest. Start Guard late against False Note. After an Encore he has little stamina left.',
      skills: [
        'Three cuts for 7, 11 and 18 damage. Stay close enough for the last one.',
        'A fake, then a cut for 24 damage from the other side. For a moment during the fake nothing can hit you. A held guard does not stop the cut, a timed parry does.',
        'Play Crescendo or False Note again, whichever you used last, even while it recharges. Before either, it plays Crescendo.'
      ],
      finish: 'Cross both blades for the last chord. Start close enough to land both cuts.'
    }
  ],
  controls: [
    {action:'Switch target',key:'T / Tab',touch:'Target',help:'In Team Duel, tap or click an enemy’s health bar to select them. Gold marks your target. Press Target to switch opponents. If your target falls, aim switches automatically.'},
    {action:'Move',key:'WASD / ↑ ← ↓ →',touch:'Stick',
     help:'Move toward, away from or around your rival. Drag the left stick on touchscreens.'},
    {action:'Strike',key:'J / Left click',touch:'Strike',
     help:'Tap once in sword range. Release between strikes. Rapid taps during combat keep the camera steady.'},
    {action:'Finisher',key:'J ×3',touch:'Strike ×3',
     help:'Tap again each time the next diamond lights up.'},
    {action:'Bow',key:'K / Right click',touch:'Bow',
     help:'Hold to draw, release to fire. A full draw is the fastest and strongest. Quick shots do little damage.'},
    {action:'Guard & parry',key:'F / L / Middle click',touch:'Guard',
     help:'Hold to block. Start just before impact to parry.'},
    {action:'Feint',key:'J → (F / L)',touch:'Strike → Guard',
     help:'Tap Guard as the first swing starts. Release any previous Guard first.'},
    {action:'Dodge',key:'Shift',touch:'Dodge',
     help:'Pick a direction or stand still to dodge backward. Spend one of three charges, even at zero stamina. Recover one every 3 seconds.'},
    {action:'Counter',key:'Shift → J',touch:'Dodge → Strike',
     help:'Dodge just before a hit. Tap Strike when Counter appears.'},
    {action:'Combo breaker',key:'Shift + (F / L)',touch:'Guard + Dodge',
     help:'Press both together during hitstun. On a phone, use two fingers.'},
    {action:'Jump',key:'Space',touch:'Jump',
     help:'Spend 12 stamina to jump over a trap or shockwave.'},
    {action:'Skills',key:'Q E R / 1 2 3',touch:'Q · E · R',
     help:'Tap a skill icon while on the ground. The three icons follow Q, E, R from left to right.'},
    {action:'Pause',key:'Esc',touch:'Ⅱ',
     help:'Open the game menu. In a duel with a friend, this pauses play for both of you.'},
    {action:'Sound',key:'M',touch:'Ⅱ → Mute sound',
     help:'Toggle sound in a fight. The home screen also has sound and fullscreen buttons.'}
  ],
  topics: [
    {title:'Combat',rows:[
      {title:'Win a round',
       body:'Knock your rival out or lead on health percentage after 75 seconds. A draw gives neither player a point.'},
      {title:'Read the bars',
       body:'Your bars are on the left. The top bar shows health, the gold bar shows stamina. Diamonds beside your name count rounds won.'},
      {title:'Manage stamina',
       body:'You have 100 stamina. Ease off attacks and Guard to regain 25 per second after a short pause. You can keep moving.'},
      {title:'Choose a range',
       body:'The camera and bow follow your rival. Drawing costs 17 stamina. Sidestep after an arrow leaves the bow or a sword swing starts.'},
      {title:'Make arrows count',
       body:'A quick shot does 15% of a full draw. Full draws keep their damage up to 4 m, or 8 m for Yura, Merve and Ferit, and lose half of it over the next 7 m. Plain arrows never interrupt a skill.'},
      {title:'Time the third strike',
       body:'Tap Strike on each “Strike again” cue. The three hits cost 11, 9 and 15 stamina. A missed finisher leaves a half-second opening.'},
      {title:'Draw out a parry',
       body:'Tap Guard during the first 200 ms of an opening Strike. Holding Guard beforehand won’t feint. You spend 11 stamina and need 200 ms to recover. Only a normal opener can feint.'},
      {title:'Block or parry',
       body:'Holding Guard costs 4 stamina per second. Blocking a blade costs 24 and an arrow costs 16. Start Guard within 190 ms before impact to parry and stun a sword attacker.'},
      {title:'Dodge charges',
       body:'Watch the three cyan segments below stamina. Wait 0.45 seconds between dodges. Using another charge keeps the current refill going. Guard + Dodge during hitstun uses only the breaker.'},
      {title:'Perfect dodge',
       body:'Dodge less than 100 ms before impact to regain 12 stamina. Press Strike while Counter is lit to spend those 12 on a fast reply.'},
      {title:'Escape a combo',
       body:'Rapid hits stun you for less time. Release Guard and tap Dodge when Dodge now appears in the last 150 ms of stun. Dodge queued confirms your roll. You need one charge, a ready Dodge and no snare.'},
      {title:'Break free immediately',
       body:'When a hit stuns you, press Guard + Dodge together to break free and push nearby rivals back. Costs 50 stamina. Recharges in 12 seconds.'},
      {title:'Read the buttons',
       body:'A timer counts down to a skill’s next use. Low means you need stamina. Held means a snare blocks that move. Touch buttons fade for the same reasons and turn mint when you should press them now. You can still guard or strike while snared.'},
      {title:'Study a move',
       body:'Open Fighters & moves and pick a move. Drag to rotate the view. Slow the replay or slide through it to see when the blow lands.'}
    ]},
    {title:'Modes',rows:[
      {title:'Team Duel · 2v2',body:'Choose an AI partner, co-op against bots or four players. Blue fights Red. Knock out both rivals to win a round. Attacks pass through allies. If you fall, watch your partner until the next round.'},
      {title:'Victory animations',body:'Win the match to see your fighter celebrate. Both winning teammates appear together, even if one fell. Open Fighters & moves → Victory to replay a celebration or drag the timeline.'},
      {title:'Career',body:'Finish matches to earn player and fighter XP. Use skills to level them up. At rank 3 choose faster recovery or lower stamina cost. At rank 5 gain an extra cooldown bonus. Equip unlocked items in Career.'},
      {title:'Landscape',body:'Turn your phone sideways or tap the phone icon to request landscape fullscreen. Use the left stick to move and the right buttons to fight.'},
      {title:'Classic Duel',
       body:'Choose Practice for a computer rival or Host duel for a friend. Stay in one arena. Win two rounds to take the match.'},
      {title:'World Tour',
       body:'Solo takes you through five of the nine arenas against five rivals. Win once per stop and start the next at full health. After a loss choose Retry this stop. A draw repeats the stop.'},
      {title:'Survival',
       body:'Face all nine rivals in turn, again and again, in solo play. Keep your remaining health and regain up to 20 HP per win. One loss ends the run. Sign in to sync your best streak across devices.'},
      {title:'Pick your first rival',
       body:'Solo World Tour and Survival follow roster order, skipping your fighter. As Kaien, start with Merve to face Talha, Enes, Ferit and Ahmet Hakan next.'},
      {title:'Choose the scenery',
       body:'Choose a country and drag the preview to look around. Solo routes wrap from Korea to Türkiye. Scenery and music change, but all nine arenas share the same boundaries and rules.'}
    ]},
    {title:'Play online',rows:[
      {title:'1 · Find a match',
       body:'Open Duel lobby → Open matches and press Join. Pick a different fighter. In World Tour choose a different home arena too.'},
      {title:'2 · Host a match',
       body:'Choose Host duel or World Tour → Online. Pick a fighter and arena, then Host public match. Anyone can join from the lobby.'},
      {title:'3 · Start the match',
       body:'Everyone presses Ready to fight. First to two wins. In World Tour you visit both home arenas and, if needed, a neutral arena.'},
      {title:'Private invitations',body:'Select Private match, then Create match link. Use Copy link and send it privately. You can switch apps to send it, but keep this tab open. Open the invitation and press Join match, or paste it in Duel lobby → Private link.'},
      {title:'Team Duel',body:'Choose Co-op or Four players. Host publicly or create a private team link. Guests can take an open seat or request a swap. Each player presses Ready.'},
      {title:'Live stats',body:'Open Duel lobby → Live stats to see public scores, arenas, and median round-trip delay. The server saves anonymous daily start and finish totals for seven days. Private and solo matches stay out.'},
      {title:'Upgrades',body:'Online play defaults to Balanced. Both sides use base stats and earn progression. Enable Full upgrades when creating a room to use earned ranks and equipped gear.'},
      {title:'Direct or relay',
       body:'Public matches and Team Duel use the relay. Private 1v1 tries a direct connection and uses the relay if needed.'},
      {title:'Rematch',
       body:'Select Rematch to play again in the same room. Team Duel shows how many players are ready. Once everyone agrees, the score resets and you keep your fighters and sides. World Tour rotates the neutral arena.'},
      {title:'Reconnect',
       body:'Keep your tab open. A lost connection in a 1v1 or 2v2 match pauses play for up to 15 seconds. You rejoin automatically. Leaving or refreshing means you need a new invitation.'},
      {title:'Fighter statistics',get body(){
       return 'Finished matches add up to totals for each fighter: results, length, buttons used, hits and blocks. Solo and private matches count too. Names, accounts and single matches are never stored. See the totals in Duel lobby → Live stats.'+statsSwitch()}}
    ]}
  ],
  arenas: [
    'Watch ferries cross the Bosphorus below the suspension bridge at sunset.',
    'Moscow’s colorful domes rise above a snow-covered square at twilight.',
    'Look for the windmills behind the wooden storefronts of the Old West.',
    'Morning mist hangs over the arched bridge and steep limestone peaks.',
    'Cherry blossoms frame the shrine gates in the foothills of Mount Fuji.',
    'Balloons rise over the fairy chimneys of Göreme as the sun comes up.',
    'Fire bowls light a temple court. The pyramids stand behind a veil of sand.',
    'Longships lie at anchor between snowy cliffs under the northern lights.',
    'Rain falls on a helipad high above the neon signs of Seoul.'
  ]
};
