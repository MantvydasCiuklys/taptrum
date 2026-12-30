// Display and timing metadata is shared. Secrets and prompts only live on the server.
export const games = {
  frame: {
    title:'Frame Job',min:3,duration:'6 min',seconds:75,rounds:0,lengths:[],
    tags:['Bluffing','Creative','Social'],color:'#ffc65c',
    line:'Draw something odd. Fool everyone about its title.',
    rules:'Draw the strange title on your phone. Then invent believable titles for up to three drawings by other players. When each drawing goes on show, vote for the title its artist was given.',
    scoring:'Get 500 points for spotting the real title. The artist gets 250 for everyone who spots it, and you get 250 for every vote your fake title wins.',
  },
  echo: {
    title:'No Echo',min:4,duration:'6 min',seconds:45,rounds:0,lengths:[],
    tags:['Guessing','Words','Quick play'],color:'#86d4ff',
    line:'One-word clues. If two match, both vanish.',
    rules:'Everyone but the guesser sees the word and writes a one-word clue. Matching clues vanish. If every clue matches, Taptrum gives one rescue clue. Everyone guesses once. Groups of eight or more guess in pairs.',
    scoring:'A correct guess is worth 300 points and earns 200 for the writer of each clue that survived. With two guessers, each correct guess earns the writers 100.',
  },
  flip: {
    title:'Flip It',min:2,duration:'5 min',seconds:60,rounds:0,lengths:[],
    tags:['Guessing','Words','Social','Quick play'],color:'#ff9d48',
    line:'Guess the word on your forehead before time runs out.',
    rules:'Pass one phone around or join with your own. Hold the screen facing out at your forehead. Friends give clues without saying the word. Tilt the screen down for a hit or up to pass, then bring it upright. Friends can tap instead.',
    scoring:'One point per correct guess. Passing is free. With 3+ players, the guesser can give 2 bonus points for the best clues. The highest score wins.',
  },
  wake: {
    title:'Wake Race',min:2,duration:'3 min',seconds:20,rounds:5,lengths:[3,4,5],
    tags:['Quick play','Skill','Guessing'],color:'#74d7fa',
    line:'Slip behind another boat and ride its wake.',
    rules:'Pick a speed. Everyone moves at once. Stop one space behind a moving boat to sail 12 spaces total. On ferry legs, one of two equally likely stops is drawn after you lock in. Each speed can be used once. Go farthest to win.',
    scoring:'Earn 100 points per space or 1,200 for a wake. Only each boat’s first stop counts. You can catch one wake per leg.',
  },
  callback: {
    title:'Callback',min:3,duration:'5 min',seconds:25,rounds:8,lengths:[6,8,10,12],
    tags:['Creative','Guessing','Social'],color:'#62e4cd',
    line:'Describe a scene. Later, someone else mimes it.',
    rules:'Give one sentence without naming the animal or prop. Everyone else taps the scene. Remember who did what! Halfway through, the scenes return in a new order. Mime just the action in silence so friends can pick the animal.',
    scoring:'Earn 500 points for a correct guess. The clue giver earns 500 if more than half the guesses are right.',
  },
  alibi: {
    title:'Alibi',min:3,duration:'6 min',seconds:20,rounds:6,lengths:[3,4,6,8],
    tags:['Guessing','Social','Skill'],color:'#ff9aba',
    line:'Two suspects. One story. Can they both remember the details?',
    rules:'Two suspects secretly study six details. Detectives vote for three to test. A lone detective chooses all three. Suspects answer separately in silence while detectives predict whether both will get each one right.',
    scoring:'Suspects earn 100 per correct answer and 200 more if both got it. Detectives earn 300 per correct prediction. Score 900 for a perfect round and get 100 extra.',
  },
  auction: {
    title:'The Auction',min:2,duration:'4 min',seconds:30,rounds:5,lengths:[3,5,7,10],
    tags:['Bluffing','Skill','Quick play'],color:'#ffcf73',
    line:'Bid live on mystery boxes and real auction finds. Know when to walk away.',
    rules:'Your range includes the true price. Raise by 1, 3 or 5 steps or pass for good. The top bid wins at the time or price limit, or when all rivals pass. A late bid gives at least 3 seconds to respond.',
    scoring:'Earn 100 points per step of profit. Each step is one coin or the smallest dollar raise. Break even and nobody scores. Overpay and rivals get 300 each. All bids use play money.',
  },
  story: {
    title:'One Word Story',min:3,duration:'4 min',seconds:12,rounds:1,lengths:[1,2,3],
    tags:['Creative','Words','Social'],color:'#98bbff',
    line:'Build a story together. Slip in your secret word without getting caught.',
    rules:'Add one word per turn. You can draft ahead, then send it on your turn. You get three chances to slip in your secret word. At the end, guess another writer’s secret. They might have left it out!',
    scoring:'Using your word earns 400. Earn 300 more if someone guessed and nobody caught you. A correct guess earns another 300.',
  },
  brain: {
    title:'Same Brain',min:3,duration:'5 min',seconds:35,rounds:0,lengths:[],
    tags:['Words','Creative','Guessing'],color:'#c4a4ff',
    line:'Match your friends’ clues to help one player guess a secret word.',
    rules:'One player guesses. Everyone else writes two different one-word clues without using the answer. Only clues that match another player’s make it through. If none match, one random clue slips through. The guesser gets one try and can ask for the first letter.',
    scoring:'A correct guess earns 1,000 points, or 750 with a hint. Each writer earns 500 per matching clue if the guess is right.',
  },
  receipt: {
    title:'Odd Receipt',min:3,duration:'5 min',seconds:30,rounds:5,lengths:[3,5,7,10],
    tags:['Bluffing','Guessing','Trivia'],color:'#7ce7ba',
    line:'Make up a price convincing enough to pass for the real thing.',
    rules:'Invent a believable price for a real purchase. Then pick the real price from the bluffs. Matching prices share a spot. Taptrum fills any gaps to give you at least six choices.',
    scoring:'Earn 500 points for spotting the real price and 250 per player you fool. Matching bluffs earn the same points. Naming the exact price in the first step earns a 500-point bonus.',
  },
  potato: {
    title:'Hot Potato',min:2,duration:'3 min',seconds:25,rounds:5,lengths:[3,5,7,10],
    tags:['Quick play','Words','Skill'],color:'#ffaa61',
    line:'Tap the matching word to pass the potato before time runs out.',
    rules:'Pick the matching word to pass the potato. A wrong tap freezes your buttons for a moment. Only the holder can pass. While you wait, play along privately for fun. Keep passing until the timer runs out.',
    scoring:'Each pass earns 100 points. Pass at least once and end the round without the potato for 200 more.',
  },
  link: {
    title:'Link the Pair',min:2,duration:'6 min',seconds:45,rounds:4,lengths:[2,4,6,8],
    tags:['Words','Creative','Guessing'],color:'#ff98c6',
    line:'One clue. Four places. Which two go together?',
    rules:'Write a short clue for your secret pair of places. Salt might link a kitchen and a beach. Leave out the place names. Then match up to two clues from other players.',
    scoring:'Score 500 points for each pair you find and another 500 if anyone solves your clue.',
  },
  bid: {
    title:'Sealed Bids',min:2,duration:'5 min',seconds:40,rounds:5,lengths:[3,5,7,10],
    tags:['Bluffing','Skill','Quick play'],color:'#f5c368',
    line:'Three mystery lots. Ten coins. Outbid your friends.',
    rules:'Use your private tip to split 10 coins between three items. Bid zero to skip one. The highest bids win when the values are revealed. Each round starts with 10 new coins.',
    scoring:'Win an item and earn 100 points per coin of profit. Bid 6 on an item worth 11 to score 500. Overpay and you get zero. Larger groups get more copies. Ties for the last copies split the profit.',
  },
  beacon: {
    title:'The Beacon',min:2,duration:'4 min',seconds:50,rounds:4,lengths:[2,4,6,8],
    tags:['Teamwork','Skill','Quick play'],color:'#73e5d4',team:true,
    line:'Aim your mirrors together to light the star.',
    rules:'Guide the beam from the sun to the star. Find the letters on your phone and choose a diagonal for each mirror. Follow the glow to see who goes next. A crossing won’t bend the beam.',
    scoring:'Light the star on your first settings for 3 stars, or earn 2 after any changes. Guide the beam correctly through at least half the mirrors for 1 star.',
  },
  bags: {
    title:'Baggage Check',min:2,duration:'4 min',seconds:40,rounds:4,lengths:[2,4,6,8],
    tags:['Teamwork','Skill','Quick play'],color:'#61dddc',team:true,
    line:'Different rules. One belt. Tag the right bags.',
    rules:'Each phone has a rule. Tap bags that fit yours until your cart is full. Only one person can tag each bag. If a friend needs yours, tap it again to release it and take another.',
    scoring:'Fill every cart for 3 stars, or 2 if anyone tagged a wrong bag. You get 1 star for filling at least half the spots. Releasing a bag is free.',
  },
  parcel: {
    title:'After Hours',min:5,duration:'6 min',seconds:30,rounds:2,lengths:[1,2,3,5],
    tags:['Social','Bluffing','Guessing'],color:'#69eac2',
    line:'Three missing parcels. Who’s behind it?',
    rules:'Check your role. A rogue steals on their route each shift. Pick a route to see up to two companions, get a headcount or spot someone on another route. After three shifts, compare clues and vote for a rogue. At 8+ players, two rogues take turns.',
    scoring:'If one rogue tops the vote, crew get 500 each. A tie or miss earns each rogue 1,000. Crew get 250 extra for naming a rogue. Only voters score.',
  },
  bank: {
    title:'Bank Shot',min:2,duration:'4 min',seconds:30,rounds:5,lengths:[3,5,7,10],
    tags:['Quick play','Skill'],color:'#ffb968',
    line:'Bounce your puck closest to the target.',
    rules:'Tap or drag to aim. Set your power and lock in one shot. Bounce off the rails and bumpers. All pucks slide together and pass through each other. See a star? Try a route through it.',
    scoring:'Start at 1,000 points and lose 5 per centimeter from center, down to zero. Closest earns 250 extra, including ties. Cross a star with the center of your puck and stop inside the target for 200 extra.',
  },
  lift: {
    title:'Last Lift',min:3,duration:'3 min',seconds:20,rounds:5,lengths:[3,5,7,10],
    tags:['Quick play','Bluffing','Social'],color:'#c3a1ff',
    line:'Pick a floor. Dodge the crowd.',
    rules:'Secretly pick a floor. Go over its rider limit and everyone there gets zero. The lobby is always safe. After the first ride, look for a bonus for riding alone, filling a floor or packing the lobby.',
    scoring:'Each rider who fits gets the amount shown, plus any bonus they earned. The last ride pays double, already included in the prices and bonuses. Most points wins.',
  },
  picture: {
    title:'Same Picture?',min:2,duration:'5 min',seconds:50,rounds:0,lengths:[],
    tags:['Teamwork','Creative','Guessing'],color:'#c6b0ff',team:true,
    line:'Can everyone rebuild a picture from one voice?',
    rules:'Take turns as guide. Describe your hidden grid aloud using colors, shapes and positions. Keep the object names secret. Everyone else taps pieces into place and locks their picture.',
    scoring:'Earn one point together for each piece in the right square. Match every piece on every board for a perfect round.',
  },
  mood: {
    title:'Mood Map',min:2,duration:'4 min',seconds:30,rounds:0,lengths:[],
    tags:['Social','Guessing','Quick play'],color:'#78d6ff',
    line:'Guess where a friend will place a pin.',
    rules:'One player rates a situation on two scales with a single pin. Everyone else secretly predicts where it will land. Compare your pins, then take turns in the spotlight.',
    scoring:'Only guesses score. Land within 6 steps for 1,000 points, 16 for 750, 28 for 500 or 42 for 250. Each side of the map is 100 steps.',
  },
  quiz: {
    title: 'Trivia Rush', min: 1, duration: '5 min', seconds: 20, rounds: 7, lengths:[5,7,10,15],
    tags: ['Trivia', 'Quick play'], color:'#b69afa',
    line:'Beat the clock on a mix of trivia questions.',
    rules: 'Choose one of four answers on your phone. See the correct choice once everyone answers.',
    scoring: 'Earn 500–1,000 points for a correct answer. Faster answers earn more. The final question counts double.',
  },
  imposter: {
    title: 'Imposter', min: 3, duration: '8 min', seconds: 120, rounds: 3, lengths:[1,3,5],
    tags:['Social', 'Bluffing'], color:'#ff776e',
    line:'Give a clue. Spot who’s bluffing.',
    rules:'One imposter sees just the category. Everyone else gets the word. Give a clue each, discuss, then vote. If caught, the imposter can guess the word.',
    scoring:'If the imposter tops the vote, insiders get 500 each. If they guess the word, they get 500 and insiders get 250 each. A tie or wrong vote gives the imposter 1,000.',
  },
  draw: {
    title:'Sketch It', min:2, duration:'10 min', seconds:60, rounds:0, lengths:[],
    tags:['Creative', 'Guessing'], color:'#ffcb68',
    line:'Sketch a secret word for the room to guess.',
    rules:'Take turns drawing on your phone. The artist picks a secret word before the clock starts. Everyone else types their guesses. No letters or numbers.',
    scoring:'A quick guess earns up to 1,000 points. The artist earns 500 per correct guess.',
  },
  identity: {
    title:'Who Am I?', min:2, duration:'6 min', seconds:60, rounds:4, lengths:[2,4,6],
    tags:['Guessing','Trivia'], color:'#72b4ff',
    line:'Race to uncover your secret identity.',
    rules:'Ask friends yes-or-no questions about your secret identity. Need help? Open a private clue or wait until it’s free. Keep guessing on your phone until you get it.',
    scoring:'Earn up to 1,000 for speed, +300 for solving first and +200 for using no clues. Each early clue takes 100 off a correct guess.',
  },
  likely: {
    title:'Most Likely', min:3, duration:'5 min', seconds:25, rounds:5, lengths:[3,5,8,12],
    tags:['Social','Quick play'], color:'#69e6cb',
    line:'Find out how well you know your friends.',
    rules:'Read the prompt, then vote on your phone for the person who fits it best. You can pick yourself. Votes stay hidden until the reveal.',
    scoring:'Earn 500 points for picking the most popular answer. Ties count too.',
  },
  estimate: {
    title:'Close Enough', min:1, duration:'5 min', seconds:25, rounds:6, lengths:[3,6,9,12],
    tags:['Trivia','Guessing'], color:'#ff94cf',
    line:'The closest number wins.',
    rules:'Estimate the answer to a numerical question. Enter a whole number on your phone before the timer runs out. You can go over or under.',
    scoring:'Closest wins 1,000 points, including ties. Playing solo, get within 5% to earn 1,000. Other guesses within 10% earn 500, or 250 within 25%. The final question counts double.',
  },
  dilemma:{
    title:'Split Decision',min:3,duration:'4 min',seconds:20,rounds:6,lengths:[3,6,9,12],
    tags:['Social','Quick play'], color:'#8adff5',
    line:'Pick a side and try to read the room.',
    rules:'Which option would you choose? Tap one on your phone. See how the group split once everyone decides.',
    scoring:'Score 500 points for picking the more popular side. If the vote splits evenly, everyone who voted scores.',
  },
  timeline:{
    title:'Time Warp',min:1,duration:'6 min',seconds:35,rounds:5,lengths:[3,5,8],
    tags:['Trivia','Quick play'],color:'#ffad78',
    line:'Put four moments in chronological order.',
    rules:'Tap the events from earliest to latest. Tap an event again to remove it. Lock in your order before time runs out.',
    scoring:'Earn 250 points for each event in the right position. The final round counts double.',
  },
  readroom:{
    title:'Read the Room',min:3,duration:'5 min',seconds:18,rounds:5,lengths:[3,5,8],
    tags:['Social','Guessing'],color:'#d2ff54',
    line:'Guess how many friends said yes.',
    rules:'Answer a “Have you ever…?” question on your phone. With at least 3 answers, everyone predicts how many said yes, including you. Only the total and the predictions are shown.',
    scoring:'An exact prediction earns 1,000 points. Get within one to earn 500.',
  },
  punchline:{
    title:'Punchline',min:3,duration:'8 min',seconds:45,rounds:5,lengths:[3,5,8],
    tags:['Creative','Social'],color:'#ed85ec',
    line:'Write a one-liner. Win the room.',
    rules:'Write a funny reply on your phone. The replies appear in random order without names. Vote for your favorite. You can’t pick your own.',
    scoring:'Every vote for your reply earns you 500 points.',
  },
  whosaid:{
    title:'Who Said It?',min:3,duration:'6 min',seconds:60,rounds:0,lengths:[],
    tags:['Social','Guessing'],color:'#7ebaff',
    line:'Match an anonymous fact to a friend.',
    rules:'Write a surprising fact about yourself, or two with three or four players. The group guesses who wrote each fact. When yours appears, tap any name to keep your cover.',
    scoring:'Earn 500 points for each correct guess. Your vote on your own fact stays hidden and doesn’t count.',
  },
  mime:{
    title:'Act It Out',min:2,duration:'8 min',seconds:60,rounds:0,lengths:[],
    tags:['Creative','Guessing'],color:'#ffbd71',
    line:'A fast round of silent charades.',
    rules:'Take turns acting out the prompts on your phone. No talking or spelling. Everyone else shouts out guesses. Tap the name of whoever guesses it, or pass to get another prompt.',
    scoring:'The actor and the guesser each get 250 points per correct guess. Everyone gets the same number of turns. Passing is free.',
  },
  sync:{
    title:'In Sync',min:2,duration:'4 min',seconds:20,rounds:5,lengths:[3,5,8,12],
    tags:['Social','Quick play','Words'],color:'#76e3d6',
    line:'Think of the same word as your friends.',
    rules:'Read the category and type one short answer in secret. Try to match your friends. At reveal, the host can group answers that mean the same thing.',
    scoring:'You get 250 points for each person who matches you. Small slips, plurals and capital letters don’t matter.',
  },
  describe:{
    title:'Off Limits',min:2,duration:'8 min',seconds:60,rounds:0,lengths:[],
    tags:['Words','Guessing','Creative'],color:'#ff968f',
    line:'Give clues without the obvious words.',
    rules:'Describe the secret word without saying it or the three banned words. Everyone else guesses out loud. Tap the name of whoever gets it. With four or more players, a referee sees the banned words and buzzes any slip.',
    scoring:'The speaker and the guesser each earn 250 points per correct guess. Everyone gets the same number of turns. Passing is free.',
  },
  relay:{
    title:'Sketch Relay',min:3,duration:'7 min',seconds:60,rounds:4,lengths:[2,4,6],
    tags:['Creative','Social','Guessing'],color:'#ba94fc',
    line:'Pass a sketch. Watch the story change.',
    rules:'Draw the scene on your phone. Someone else gets your sketch and writes a caption. Keep passing drawings and captions until the final reveal.',
    scoring:'Play for laughs. Watch each story unfold one drawing or caption at a time.',
  },
  signal:{
    title:'Signal Swap',team:true,min:2,duration:'4 min',seconds:20,rounds:6,lengths:[3,6,9,12],
    tags:['Teamwork','Quick play'],color:'#64e5d7',
    line:'Call out clues. Get every signal through.',
    rules:'Say the name and signal on your phone out loud. Listen for your name, then tap the matching button. Everyone plays at once. Later calls add a color or a second symbol. Say both words and still tap just once.',
    scoring:'Work as one team. Each correct tap delivers a signal. Get every signal through for a perfect round.',
  },
  interval:{
    title:'Hold It',min:1,duration:'3 min',seconds:22,rounds:5,lengths:[3,5,8,12],
    tags:['Quick play','Skill'],color:'#ff9dcc',
    line:'Can you feel exactly five seconds?',
    rules:'Press and hold the button on your phone. Let go when you think the target time has passed. You have one attempt per round.',
    scoring:'Closest wins 1,000 points, including ties. Playing solo, get within 0.10 seconds to earn 1,000. Other times within 0.25 seconds earn 500, or 250 within half a second.',
  },
  recall:{
    title:'Afterglow',min:1,duration:'4 min',seconds:28,rounds:5,lengths:[3,5,8],
    tags:['Quick play','Skill'],color:'#85b2ff',
    line:'Remember the pattern as it lights up.',
    rules:'Watch the numbered tiles light up. Once they go dark, tap the same sequence on your phone and lock it in. The pattern gets longer as you go.',
    scoring:'Get 150 points for each tile in the right place and 300 extra for a perfect sequence.',
  },
  market:{
    title:'Meeting Point',min:2,duration:'5 min',seconds:50,rounds:4,lengths:[2,4,6,8],
    tags:['Teamwork','Guessing'],color:'#88e5bd',team:true,
    line:'Combine private clues to meet at one stall.',
    rules:'Read your clue out loud. Only one stall fits all the clues. Agree on a meeting point, then everyone pins it on their phone. Larger groups share some clues.',
    scoring:'Work as one team. Get every pin right to solve the map. A wrong pin gives the team one more try if everyone submits before time runs out.',
  },
  circuit:{
    title:'Word Circuit',min:1,duration:'4 min',seconds:40,rounds:4,lengths:[2,4,6,8],
    tags:['Words','Skill','Quick play'],color:'#ffdc65',
    line:'Chain nine words, one letter at a time.',
    rules:'Start anywhere. Each word must start with the last letter of the previous one. Use each tile once. If you get stuck, tap an earlier word to rewind or lock in a shorter chain.',
    scoring:'Earn 100 per link and 200 for using all nine tiles. With two or more submissions, each link only you found adds 50.',
  },
  edit:{
    title:'One Edit',min:2,duration:'8 min',seconds:40,rounds:0,lengths:[],
    tags:['Bluffing','Social','Trivia'],color:'#ff9d75',
    line:'Change one detail in a true story. Sell the lie.',
    rules:'The storyteller changes one detail in a true story, using a suggestion or their own bluff. Everyone else sees three blanks. Read the edited story out loud, then let the room vote on which detail is false.',
    scoring:'Earn 500 points for spotting the edit. The storyteller earns 500 per person fooled. If time runs out, Taptrum makes the edit and only voters can score.',
  },
  mix:{
    title:'Missing Mix',min:1,duration:'4 min',seconds:35,rounds:5,lengths:[3,5,8,12],
    tags:['Music','Guessing','Quick play'],color:'#bea4ff',
    line:'Listen twice. Which instrument dropped out?',
    rules:'Turn up the volume on the host’s device. Listen to the full band, then the same loop with one part missing. Pick the missing instrument on your phone. The host can replay both mixes.',
    scoring:'One guess per player. Each correct answer earns 1,000 points. Listen to the missing part on its own after the reveal.',
  },
  spotlight:{
    title:'Spotlight',min:2,duration:'5 min',seconds:35,rounds:0,lengths:[],
    tags:['Social','Guessing'],color:'#6bd9f7',
    line:'Who knows you best? Put it to the room.',
    rules:'Take turns in the spotlight. Pick your honest answer and predict how many friends will guess it. Everyone else secretly picks what they think you chose. Save the discussion for the reveal.',
    scoring:'Earn 500 points for reading a friend correctly. On your turn, earn 500 for predicting the exact number of matches.',
  },
  atlas:{
    title:'City Drop',min:1,duration:'5 min',seconds:40,rounds:5,lengths:[3,5,8,12],
    tags:['Trivia','Guessing','Skill'],color:'#ffac85',
    line:'Drop a pin as close to the city as you can.',
    rules:'Find the city on your phone. Tap the map to drop a pin, then zoom in or drag the map to refine your guess. Lock it in to compare distances. Everyone sees their own pin until the reveal.',
    scoring:'Within 50 km earns 1,000 points. Every additional 2,000 km halves your score. Only distance counts.',
  },
  jobs:{
    title:'Odd Jobs',min:2,duration:'7 min',seconds:45,rounds:0,lengths:[],
    tags:['Creative','Social','Guessing'],color:'#92bfff',
    line:'Give a familiar object an unlikely sales pitch.',
    rules:'Sell a nearby object for the new purpose on your phone. Pitch it aloud without saying the underlined words. Listeners can ask a question from their phone. Open guesses when you finish. Everyone else picks from three possible uses.',
    scoring:'A correct guess earns 500 points. The seller gets 250 points per correct guess.',
  },
  press:{
    title:'Double Duty',min:1,duration:'4 min',seconds:40,rounds:4,lengths:[2,4,6,8],
    tags:['Skill','Quick play','Teamwork'],color:'#84f0cb',
    line:'Share a phone and copy the pattern, stamp by stamp.',
    rules:'Copy the highlighted stamp solo or in pairs. One picks the shape. The other sets the arrow and ink. Match the dots to check color. Both tap Ready to print. Tap a stamp to fix it. Swap roles each round.',
    scoring:'Earn 200 per correct stamp. Finish a perfect row quickly for up to 500 extra. You share one score per phone.',
  },
  train:{
    title:'Last Train',min:2,duration:'7 min',seconds:35,rounds:3,lengths:[1,3,5,8],
    tags:['Teamwork','Guessing','Social'],color:'#c0aeff',team:true,
    line:'Four passengers. One mystery. Compare your clues.',
    rules:'Read your witness clue. Inspect one passenger for a second clue. Then share what you know out loud and agree on the only ticket that fits. Each person casts a final vote.',
    scoring:'Solve a case when more than half the votes are correct. Get a perfect round when every player votes correctly. Inspections stay private and never count as votes.',
  },
  table:{
    title:'Table Talk',min:4,duration:'5 min',seconds:75,rounds:3,lengths:[1,3,5],
    tags:['Social','Bluffing','Teamwork'],color:'#ff8eb4',
    line:'Make a deal to get the right neighbors.',
    rules:'You and your allies share a secret seating goal. Tap a guest to preview a swap. Talk it over and make an offer. Accepting a swap locks both seats. You can also choose Stay here to lock your own seat. Only the final arrangement counts.',
    scoring:'Everyone on your side earns 1,000 points if your pair ends up where you wanted. The first and last seats are neighbors.',
  },
  vault:{
    title:'Bank It',min:2,duration:'6 min',seconds:25,rounds:6,lengths:[4,6,8,10],
    tags:['Trivia','Teamwork','Social'],color:'#ffe075',team:true,
    line:'Back a friend’s answer. Bank the points or risk it all.',
    rules:'Answer privately. Then vote for the player you trust most on that subject, even if it’s you. The group uses their answer. If two tie, one of them is picked at random.',
    scoring:'If the chosen player is right, 500 points go in the pot. Before each new answer, vote to bank the pot and keep it safe, or risk it for 1,000 more. A wrong answer empties the pot. A tied vote banks it. The last pot is banked for you.',
  },
  mosaic:{
    title:'Mosaic',min:1,duration:'Untimed',seconds:0,rounds:1,lengths:[1],
    tags:['Teamwork','Skill'],color:'#6edcd1',team:true,
    line:'Piece together a scene. Drop in whenever you like.',
    rules:'Tap a piece, then tap where it belongs. The pieces swap if either one fits. Hold See picture for a quick look, or select a piece and tap Show row for a hint. Anyone can join.',
    scoring:'Correct pieces lock for everyone. Take as long as you like. If every swap fits, it’s a clean solve. Hints are free.',
  },
  museum:{
    title:'Curio',min:2,duration:'6 min',seconds:50,rounds:3,lengths:[1,3,5,7],
    tags:['Bluffing','Creative','Trivia'],color:'#ffa183',
    line:'Invent a use for a mystery object. Spot the real one.',
    rules:'Write a convincing fake label for an unusual museum piece. Your label joins everyone else’s, one house bluff and the real description. Vote for the real one.',
    scoring:'Get 500 points for spotting the real label and 250 for every vote your bluff gets.',
  },
  spotted:{
    title:'Spotted',min:1,duration:'Untimed',seconds:0,rounds:1,lengths:[1],
    tags:['Social','Teamwork'],color:'#ffbb7a',team:true,
    line:'Spot everyday moments as the party unfolds.',
    rules:'Keep an eye out for the nine moments on your card. Tap one when it happens, or tap again to undo. Phrases in any language count. Swap one unmarked square if it doesn’t suit your group.',
    scoring:'Three in a row, across, down or diagonally, makes a line for the room. Put your phone down between sightings. Anyone can join until the host finishes.',
  },
  setlist:{
    title:'On Repeat',min:2,duration:'4 min',seconds:60,rounds:3,lengths:[1,3,5],
    tags:['Music','Teamwork','Quick play'],color:'#9bb5ff',team:true,
    line:'Name or hum a song the room will recognize.',
    rules:'Tap either cue and name or hum a song that fits. Any language works. Other players have 15 seconds to tap “I know it” if they recognize a match. You can pass once per round.',
    scoring:'Each song someone else recognizes adds one to the group total. Use a different song each time. You can join in just by listening and tapping.',
  },
  plot:{
    title:'Plot Twist',min:2,duration:'3 min',seconds:30,rounds:1,lengths:[],
    tags:['Creative','Teamwork','Social'],color:'#ef9cc9',team:true,
    line:'Tell a story. Let the room choose the next twist.',
    rules:'Start a story out loud with both pictures. Each storyteller gets a private idea to use or ignore. Listeners vote for the next picture. Pass the story on when you’re ready or let the timer run out.',
    scoring:'Tell each chapter in any language. The last storyteller wraps it up. Then use the final picture to add one last line together.',
  },
  buzzer:{
    title:'Open Floor',min:1,duration:'Untimed',seconds:0,rounds:1,lengths:[1],
    tags:['Trivia','Social'],color:'#ff996c',
    line:'Ask your own questions. Turn phones into buzzers.',
    rules:'The host asks a question out loud and opens the buzzers. Tap once to get in line. When your name comes up, say your answer. Share a phone to play as a team.',
    scoring:'The room takes buzzes in the order they arrive. Correct earns one point and ends the question. Pass gives the next person a chance. The host can adjust scores at any time.',
  },
  shelf:{
    title:'Lost & Found',min:1,duration:'3 min',seconds:14,rounds:3,lengths:[1,3,5],
    tags:['Skill','Teamwork','Quick play'],color:'#89d6fa',team:true,
    line:'Remember the shelf. Piece it back together.',
    rules:'Look closely at the nine objects and their spaces. When the shelf disappears, everyone gets a different question. Talk it over if you like, then tap your answer.',
    scoring:'Every correct answer adds one point to the group total. Get every question right for a perfect round.',
  },
  tales: {
    title:'Tall Tales', min:2, duration:'8 min', seconds:75, rounds:1, lengths:[],
    tags:['Social','Bluffing','Guessing'], color:'#fcab77',
    line:'Tell two truths and a lie. Who can spot the lie?',
    rules:'When it’s your turn, check the order on your phone. Say three things about yourself aloud, making one up. Everyone else listens and votes for the lie. Pick an idea or use your own. You can always pass.',
    scoring:'Earn 500 points for spotting a lie. When you’re telling the story, earn 500 for each person you fool.',
  },
  lens:{ 
    title:'Under Glass',min:1,duration:'Untimed',seconds:0,rounds:1,lengths:[1],
    tags:['Teamwork','Skill','Guessing'],color:'#8aebbc',team:true,
    line:'Identify close-ups, shadows and sideways objects together.',
    rules:'Open any picture on your phone and choose the matching object. A miss removes that choice for everyone and gives a new clue. Shadows gain color, sideways pictures turn upright and close-ups zoom out.',
    scoring:'Each picture is worth 3 stars. Every miss costs one. Reveal the whole board together or let the host end the game early.',
  },
  bill:{
    title:'Double Bill',min:4,duration:'6 min',seconds:40,rounds:4,lengths:[2,4,6],
    tags:['Creative','Guessing','Teamwork'],color:'#ffbd63',
    line:'Two crews. Six posters. Match both movie titles.',
    rules:'Each director gets a secret poster. Write a movie title or use a suggestion. Avoid picture names, colors and numbers. Everyone matches both titles to posters. Directors only guess the other crew’s.',
    scoring:'Your crew gets 2 points if at least half its guesses match your own poster, plus 1 if at least half match the other crew’s. Directors rotate each round.',
  },
  rank:{
    title:'Second Thoughts',min:3,duration:'6 min',seconds:35,rounds:3,lengths:[1,3,5],
    tags:['Social','Creative'],color:'#6ce1ce',team:true,
    line:'Rank four objects. Can you change anyone’s mind?',
    rules:'Tap the objects in order, best to worst. Debate the one that divided the room. Keep your ranking or change it. If you all agree, you can skip the debate.',
    scoring:'Each ballot gives 3, 2, 1 and 0 points in order. See what moved up, what fell and how many people changed their minds. Only group results appear.',
  },
  sky:{
    title:'Star Chart',min:2,duration:'5 min',seconds:40,rounds:3,lengths:[1,3,5],
    tags:['Teamwork','Skill','Quick play'],color:'#a6adff',team:true,
    line:'Play three cards in silence. Match the sky together.',
    rules:'Play in silence. Tap a card for the highlighted column, or choose a column first. The highest number in each column decides its symbol. Miss one and everyone gets a clue for a second try.',
    scoring:'Each matching symbol on the final try earns a point. Match all three for a perfect round. Lock in after two cards to fill the last spot. If no order arrives, your cards play as dealt or repeat your first try.'
  },
  cross:{
    title:'Word Crossing',min:2,duration:'5 min',seconds:18,rounds:14,lengths:[14],
    tags:['Teamwork','Words','Quick play'],color:'#ff8c7b',
    line:'Name a word aloud. Claim three squares in a row.',
    rules:'Take turns picking squares. Say a new word that fits the letter and category. For C and Animals, try cat. Your team can help. A player on the other team checks each word.',
    scoring:'An accepted word wins the square. Make a line of three in any direction to win. If the board fills or 14 turns pass, the team with more squares wins.',
  },
  poll:{
    title:'Beat the Poll',min:1,duration:'4 min',seconds:30,rounds:5,lengths:[3,5,7,10],
    tags:['Trivia','Social','Guessing','Quick play'],color:'#72acff',
    line:'Guess how real people answered a poll.',
    rules:'Read the question. Tap four answers from most to least popular, then lock in your order. Compare your picks with the room and the published results.',
    scoring:'Earn 100 points for each pair in the right order. All six pairs correct earns 600 points.',
  },
  taxi:{
    title:'Backseat Drivers',min:2,duration:'4 min',seconds:22,rounds:6,lengths:[3,6,9,12],
    tags:['Teamwork','Skill','Quick play'],color:'#ffbe52',team:true,
    line:'Share one taxi. Talk your way across town.',
    rules:'The navigator calls out the destination. The driver checks the map, calls out the street and steers. Everyone else sets their own control for that street. Swap jobs at the next junction.',
    scoring:'Get 75% of the controls right across the trip to catch your flight. Match every control for a perfect junction.',
  },
  soundbooth:{
    title:'Sound Booth',min:3,duration:'5 min',seconds:50,rounds:3,lengths:[1,3,5,7],
    tags:['Creative','Social'],color:'#ff9979',
    line:'Make a three-second sound effect. Vote for the best take.',
    rules:'Record a sound for the scene or mix up to five sound pads. Tap the bank name for more sounds. Try an effect, preview your take and share it with the room or pass. Listen and vote for a favorite.',
    scoring:'Earn 100 points per vote. You can pass and still vote. Names appear after voting. The server discards clips after the round.',
  },
  photo:{
    title:'Photo Finish',min:3,duration:'6 min',seconds:75,rounds:3,lengths:[1,3,5],
    tags:['Creative','Social'],color:'#4de1c1',
    line:'Find a photo for the prompt. Vote for a favorite.',
    rules:'Pick a photo you have permission to share. Cover private details and check the preview, then share it with the whole room or pass. Swipe through the photos and vote for your favorite. Names appear after voting.',
    scoring:'Each vote earns the owner 100 points. You can pass on sharing and still vote. Photos leave the server after the round.',
  },
  dub:{
    title:'Dub the Scene',min:3,duration:'5 min',seconds:45,rounds:3,lengths:[1,3,5,7],
    tags:['Creative','Social','Words'],color:'#bb9cff',
    line:'Give a silent scene a new punchline.',
    rules:'Watch the scene, then write the missing line. Pick a sound effect to go with someone else’s line. Listen on the host’s device or read the captions, then vote for the funniest take.',
    scoring:'Earn 100 points per vote. You can’t vote for your own line.',
  },
  intro:{
    title:'Name That Intro',min:1,duration:'4 min',seconds:30,rounds:5,lengths:[3,5,7,10],
    tags:['Music','Guessing','Trivia','Quick play'],color:'#ff857c',
    line:'Recognize a tune from the first few notes.',
    rules:'Turn up the host’s sound. Play built-in melodies or add your own songs in the lobby. Pick one of four titles. Wait for a longer clip if you need a hint. You get one guess.',
    scoring:'A correct answer earns 1,000 points on the first clip, 700 on the second and 400 on the last.',
  },
  shop:{
    title:'Pop-Up Shop',min:2,duration:'4 min',seconds:20,rounds:3,lengths:[1,3,5],
    tags:['Skill','Quick play'],color:'#ffb77b',
    line:'Keep one item. Pass the tray. Build the best shop.',
    rules:'Pick one item and pass the rest to your neighbor. Everyone chooses at once. Fill your shop with three items each round. If time runs out, you get the item that adds the most points now.',
    scoring:'Add the prices. Get 3 extra points for two items in the same category, or 9 extra for all three. The highest total wins.',
  },
}

// The last question counts double, so nobody is out of the running early.
const bigFinish = new Set(['quiz','estimate','timeline'])
export function countsDouble(id,round,total){ return bigFinish.has(id) && total>2 && round===total }

export function isTeam(id){ return games[id]?.team === true }

const accuracyScoring = {
  intro:'Every correct answer earns 1,000 points, even after the last clip.',
  quiz:'Every correct answer earns 1,000 points. You have the whole round to decide. The final question counts double.',
  draw:'Every correct guess earns 1,000 points. The artist earns 500 per correct guess.',
  identity:'Every correct guess earns 1,000 points. All clues are free from the start.',
  press:'Earn 200 points per match and another 500 for a perfect row. You share one score per phone.',
}
export function hasSpeedBonus(id){ return Object.hasOwn(accuracyScoring,id) }
export function scoringFor(id,accuracyOnly=false,options={}){
  if(options.players?.length===1){
    if(id==='interval')return 'Get within 0.10 seconds for 1,000 points, 0.25 seconds for 500, or half a second for 250.'
    if(id==='estimate')return 'Get within 5% for 1,000 points, 10% for 500, or 25% for 250. The final question counts double.'
    if(id==='circuit')return 'Each link earns 100 points. Use all nine tiles to get a 200-point bonus and reach 1,000.'
  }
  if(id==='flip'&&options.teamRelay)return 'Each correct guess adds one point to your team, including steals. Passing is free. Both teams get the same number of turns.'
  if(id==='punchline'&&options.playoffs)return 'Every vote for your line earns you 500 points. Both ballots count, even if your line misses the playoff.'
  if(id==='dilemma'&&options.debate)return 'Win 500 points if your final side wins or ties. If you skip the second vote, your first pick stands.'
  if(id==='imposter'){
    const steal=options.lastChance!==false
    if(options.duo&&!options.closeWords)return 'Catch either imposter for 500 points per insider.'+
      (steal?' If they name the word, each imposter earns 500 and each insider earns 250.':'')+
      ' A tie or a wrong pick gives each imposter 1,000.'
    if(!steal)return 'Catch the imposter with the most votes for 500 points each. A tie or a wrong pick gives the imposter 1,000.'
  }
  return accuracyOnly&&hasSpeedBonus(id)?accuracyScoring[id]:games[id].scoring
}

export function resultHeading(id){
  if(id==='relay')return 'The gallery'
  if(id==='plot')return 'The ending'
  if(id==='rank')return 'How the room decides'
  if(id==='mosaic')return 'Finishing the puzzle'
  if(id==='spotted')return 'Making a line'
  return isTeam(id)?'Group goal':'Scoring'
}
