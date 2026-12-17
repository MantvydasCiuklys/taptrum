// Append only. The first choice is correct in the source. gradedQuiz assigns
// its storage slot, then the dealer shuffles all four choices for the room.
function night(category, easy, medium, hard) {
  return [
    ...easy.map(row => [category, 'easy', ...row]),
    ...medium.map(row => [category, 'medium', ...row]),
    ...hard.map(row => [category, 'hard', ...row]),
  ]
}

export const partyNight = [
  ...night('Movies', [
    ['In Speed, what has to stay above 50 miles per hour for much of the movie?', 'A bus', 'A train', 'A ferry', 'A taxi', 'That’s about 80 km/h. A traffic jam is a very big problem.'],
    ['In Home Alone, where does the family fly without one of the kids?', 'Paris', 'Sydney', 'Rome', 'Tokyo', 'The mix-up starts in Chicago on the way to a Christmas vacation.'],
  ], [
    ['What food does the critic taste right before a childhood flashback in Ratatouille?', 'A vegetable dish', 'An omelet', 'A fruit tart', 'A cheese soufflé', 'The vegetables come in thin overlapping slices, a fancy spin on a rustic dish.'],
    ['In The Devil Wears Prada, what shade of blue gets a whole fashion lecture?', 'Cerulean', 'Cobalt', 'Sapphire', 'Turquoise', 'A blue sweater sets off a tour of the fashion industry, all the way from runways to bargain bins.'],
  ], [
    ['Which US state stood in for Pennsylvania in most of Groundhog Day?', 'Illinois', 'Oregon', 'Colorado', 'Massachusetts', 'Woodstock, Illinois played Punxsutawney. The production scouted dozens of towns first.'],
    ['Which opera do the leads go to see in Moonstruck?', 'La bohème', 'Carmen', 'Aida', 'The Magic Flute', 'The trip to the Metropolitan Opera doubles as a very complicated date.'],
  ]),
  ...night('Directors', [
    ['A film comes back with the filmmaker’s preferred scenes restored. What cut is it?', 'Director’s cut', 'Rough cut', 'Jump cut', 'Match cut', 'A director’s cut can be shorter than the version that played in theaters.'],
    ['When a director wants actors to do a scene again, what do they ask for?', 'Another take', 'A new trailer', 'A call sheet', 'A voice-over', 'Take numbers help the editor track down the best version of a scene.'],
  ], [
    ['What did Peter Jackson do on camera during his cameo in The Fellowship of the Ring?', 'Ate a carrot', 'Kicked a ball', 'Lit a candle', 'Rode a donkey', 'Look for a very wet, bearded man in the streets of Bree.'],
    ['What did Alfred Hitchcock frequently sneak into his own thrillers?', 'Himself', 'A cartoon short', 'A musical number', 'A cooking lesson', 'He even managed to appear in Lifeboat in a newspaper advertisement.'],
  ], [
    ['Before directing Barbie, Greta Gerwig starred in low-budget films with what chatty nickname?', 'Mumblecore', 'New Wave', 'Cinéma vérité', 'Film noir', 'Mumblecore films often feature improvised dialogue and friends playing the leads.'],
    ['Which directing duo made the video for “Turn Down for What” before winning a directing Oscar?', 'Kwan and Scheinert', 'The Coen brothers', 'The Russo brothers', 'Lord and Miller', 'The two Daniels won for Everything Everywhere All at Once.'],
  ]),
  ...night('TV shows', [
    ['What do the judges on Dancing with the Stars usually hold up to score a performance?', 'Numbered paddles', 'Colored flags', 'Giant playing cards', 'Glittery stars', 'A row of tens is the sight every couple wants.'],
    ['What do contestants on The Amazing Race travel around to win?', 'The world', 'One shopping mall', 'A movie set', 'A single island', 'Teams follow clues from one destination to the next, racing to each pit stop.'],
  ], [
    ['On The Office US, what does the Scranton branch sell?', 'Paper', 'Vacuum cleaners', 'Insurance', 'Office chairs', 'Its rival in one episode is a tiny family-run firm called Prince Family Paper.'],
    ['What’s the signature two-word reply to an order in the kitchen on The Bear?', 'Yes, Chef', 'Aye, Captain', 'Roger that', 'You bet', 'Even cooks at the same level call each other chef as a mark of respect.'],
  ], [
    ['In the opening credits of The Sopranos, what is the driver doing as the song ends?', 'Getting out at home', 'Paying a toll', 'Filling up the car', 'Ordering a coffee', 'The drive takes viewers from the Lincoln Tunnel into suburban New Jersey.'],
    ['On Taskmaster UK, who personally sets the points for the most subjective tasks?', 'Greg Davies', 'Alex Horne', 'Jimmy Carr', 'Richard Ayoade', 'Alex Horne created the show, then gave himself the job of assistant.'],
  ]),
  ...night('Oscars', [
    ['An actor wins for playing a smaller role in a film. Which award fits?', 'Supporting Actor', 'Production Design', 'Original Song', 'Film Editing', 'Supporting awards have no fixed limit on the number of minutes on screen.'],
    ['An Oscar-winning makeup artist could win for work on which other feature in the same category?', 'Hairstyles', 'Lighting', 'Shoes', 'Music', 'The full award name pairs makeup with hairstyling.'],
  ], [
    ['Which musical instrument did Holly Hunter play herself in an Oscar-winning role?', 'Piano', 'Flute', 'Violin', 'Cello', 'The instrument doubles as the title of the film, The Piano.'],
    ['A bagel has cosmic powers in a Best Picture winner. Which business does the family run?', 'A laundromat', 'A pizza place', 'A car wash', 'A bakery', 'Everything Everywhere All at Once also won three of the four acting prizes that night.'],
  ], [
    ['Stevie Wonder won an Oscar for a song about making what kind of call?', 'A love confession', 'A job offer', 'A dinner reservation', 'A prank', '“I Just Called to Say I Love You” came from the film The Woman in Red.'],
    ['A winner at the Oscars for City Slickers got down on the floor and did what?', 'One-armed push-ups', 'A cartwheel', 'A breakdance spin', 'Yoga poses', 'Jack Palance was in his seventies when he accepted the supporting actor prize.'],
  ]),
  ...night('Screen', [
    ['A horror scene goes very quiet. Something suddenly lunges into view. What just got you?', 'A jump scare', 'A cold open', 'A fade-out', 'A flash-forward', 'The sudden blast of sound is often doing as much work as the picture.'],
    ['A film studio takes money to put a specific soft drink in the hero’s hand. What’s that called?', 'Product placement', 'Screen testing', 'Method acting', 'Cross-cutting', 'A brand might also supply cars or clothes in exchange for an appearance on screen.'],
  ], [
    ['A cooking show cuts from the chef to a close-up of sizzling onions. What might editors call that shot?', 'B-roll', 'A screen test', 'A cold open', 'A blooper', 'Editors can layer extra detail shots over the audio from the main take.'],
    ['A sign at a movie studio warns you this is a “hot set.” What should you do?', 'Leave things in place', 'Look out for flames', 'Put on sunglasses', 'Turn up the AC', 'The next shot needs everything in its place. Even a half-empty mug has a job.'],
  ], [
    ['A sound editor calls for a “Wilhelm.” What are you about to hear?', 'A scream', 'A creaking door', 'A thunderclap', 'A train whistle', 'The reused scream gets its nickname from a soldier in The Charge at Feather River.'],
    ['A filmmaker wants the action to look faster when played at normal speed. How can they shoot it?', 'Fewer frames per second', 'More frames per second', 'A longer lens', 'A wider aperture', 'This is undercranking. Early camera operators could literally turn a crank more slowly.'],
  ]),
  ...night('Video games', [
    ['In Minesweeper, what does a 3 on an open square tell you?', 'Three nearby mines', 'Three lives left', 'Three safe moves', 'Three minutes left', 'The count includes the squares that touch only at the corners.'],
    ['You’re playing pinball. What do the buttons on the sides of the cabinet usually control?', 'Flippers', 'Score display', 'Tilt sensor', 'Ball launcher', 'The flippers let you hit the ball back up the playfield just before it drains away.'],
  ], [
    ['A game tells you to hit a button right in the middle of a movie-like scene. What’s that called?', 'Quick time event', 'Speedrun', 'Fast travel', 'Respawn', 'Miss the prompt and the scene may play out very differently.'],
    ['A teammate types “AFK” in the middle of a game and stops moving. What does AFK stand for?', 'Away from keyboard', 'All foes killed', 'Ask for keys', 'Aiming for knockout', 'Players also say AFK on consoles where nobody is holding a keyboard.'],
  ], [
    ['In the original arcade Pac-Man, what fruit appears on the very first maze?', 'Cherries', 'Strawberry', 'Orange', 'Apple', 'The cherries are worth 100 points. A key on later levels is worth 5,000.'],
    ['Which game made the phrase “a winner is you” famous on the NES?', 'Pro Wrestling', 'Punch-Out!!', 'Ice Hockey', 'Track & Field', 'The unusual victory message took on a second life as an internet joke.'],
  ]),
  ...night('Famous people', [
    ['Which singer’s fans collectively call themselves the BeyHive?', 'Beyoncé', 'Lady Gaga', 'Lorde', 'Lizzo', 'Fans lean into the bee theme by calling the singer Queen Bey.'],
    ['Which billionaire bought Twitter and later renamed it X?', 'Elon Musk', 'Jeff Bezos', 'Bill Gates', 'Mark Cuban', 'X.com was also the name of an online bank he helped launch years earlier.'],
  ], [
    ['Which actor plays bass in a band called Dogstar?', 'Keanu Reeves', 'Brad Pitt', 'Tom Cruise', 'George Clooney', 'He was touring with the band before The Matrix hit theaters.'],
    ['Who recorded a cover of “Space Oddity” while actually orbiting Earth?', 'Chris Hadfield', 'Buzz Aldrin', 'Neil Armstrong', 'John Glenn', 'The Canadian astronaut played a guitar aboard the International Space Station.'],
  ], [
    ['Which pop singer played a vampire countess on American Horror Story and won a Golden Globe?', 'Lady Gaga', 'Katy Perry', 'Miley Cyrus', 'Demi Lovato', 'Her Golden Globe for acting came before her Oscar for songwriting.'],
    ['Which pop star played a pint-sized Elvis impersonator in the movie Honeymoon in Vegas?', 'Bruno Mars', 'Justin Timberlake', 'Usher', 'Nick Jonas', 'He was performing as Elvis in Hawaii long before he was headlining stadiums.'],
  ]),
  ...night('Born the same year', [
    ['Which singer shares a birth year with fellow Disney Channel star Selena Gomez?', 'Miley Cyrus', 'Zendaya', 'Hilary Duff', 'Olivia Rodrigo', 'Gomez was born in July 1992. Cyrus followed in November.'],
    ['Which pop star was born the very day Apollo 11 splashed back down on Earth?', 'Jennifer Lopez', 'Beyoncé', 'Lady Gaga', 'Britney Spears', 'Lopez arrived in the Bronx on July 24, 1969. The astronauts landed in the Pacific.'],
  ], [
    ['Which singer was born just eight days before Adele?', 'Lizzo', 'Britney Spears', 'Shakira', 'Selena Gomez', 'Lizzo arrived on April 27, 1988. Adele followed on May 5.'],
    ['The Wizard of Oz premiered in the same year which rock singer was born?', 'Tina Turner', 'Cher', 'Stevie Nicks', 'Patti Smith', 'The film reached theaters in 1939. Tina Turner was born that November.'],
  ], [
    ['Which singer-songwriter shares a birth year with US senator Bernie Sanders?', 'Bob Dylan', 'Bruce Springsteen', 'Paul McCartney', 'David Bowie', 'Dylan and Sanders were both born in 1941. Dylan was a few months older.'],
    ['Which novelist shares a birth year with the very first modern Olympic Games?', 'F. Scott Fitzgerald', 'J.R.R. Tolkien', 'George Orwell', 'Ernest Hemingway', 'Athens hosted the Games in 1896. The Great Gatsby’s author was born that September.'],
  ]),
  ...night('Albums', [
    ['A new album has a sticker warning of “explicit content.” What might you hear?', 'Swear words', 'A long silence', 'A live audience', 'Unfinished demos', 'Radio edits sometimes replace swear words with a sound effect or a tiny patch of silence.'],
    ['You buy an artist’s “greatest hits” album. What’s the main attraction?', 'Past favorites', 'Only unreleased songs', 'Everything in one take', 'A new artist’s debut', 'Some artists throw a brand-new single into the collection to tempt longtime fans.'],
  ], [
    ['What sticks out of Bruce Springsteen’s back pocket on Born in the U.S.A.?', 'A red cap', 'A bandana', 'A cassette', 'A tiny flag', 'The cap is easy to mistake for a bandana against a backdrop of red and white stripes.'],
    ['How many US number-one singles came off Michael Jackson’s album Bad?', 'Five', 'Two', 'Three', 'Seven', 'Katy Perry later matched the feat with Teenage Dream.'],
  ], [
    ['Which natural wonder provided the rocky setting for Led Zeppelin’s Houses of the Holy cover?', 'Giant’s Causeway', 'Grand Canyon', 'Uluru', 'Table Mountain', 'The cover is a collage made from photographs taken in Northern Ireland.'],
    ['Stevie Wonder’s Songs in the Key of Life came on two LPs. What else was in the package?', 'A four-song EP', 'A harmonica', 'A cassette single', 'A concert pass', 'The extra record was a seven-inch disc called A Something’s Extra.'],
  ]),
  ...night('Bands', [
    ['What do the Jackson 5, the Jonas Brothers and Hanson all have in common?', 'They include brothers', 'All have five members', 'All formed in Canada', 'All started on TV', 'Hanson and the Jonas Brothers each broke through with a trio of siblings.'],
    ['You’re the only member of a rock band sitting on a “throne.” Which instrument do you probably play?', 'Drums', 'Bass', 'Lead guitar', 'Keyboards', 'A drummer’s adjustable stool is called a throne. Height makes a big difference to pedal control.'],
  ], [
    ['A beehive hairstyle helped inspire which party band’s name?', 'The B-52s', 'The Cure', 'The Supremes', 'The Police', 'The hairdo was said to resemble the nose of a B-52 bomber.'],
    ['Which band took its name from a made-up band in a New Order video?', 'The Killers', 'The Strokes', 'Oasis', 'Blur', 'New Order’s “Crystal” also inspired parts of the set for “Somebody Told Me.”'],
  ], [
    ['Which Beatle shared the stage with Eric Clapton in a one-off band called the Dirty Mac?', 'John Lennon', 'Paul McCartney', 'George Harrison', 'Ringo Starr', 'Keith Richards played bass and Mitch Mitchell played drums for the TV special.'],
    ['In This Is Spinal Tap, which job in the band comes with a risk of spontaneous combustion?', 'Drummer', 'Bassist', 'Lead singer', 'Keyboard player', 'One former drummer leaves behind little more than a green globule.'],
  ]),
  ...night('Chart hits', [
    ['Where do Macklemore and Ryan Lewis go bargain hunting in the title of a hit?', 'A thrift shop', 'A yard sale', 'A flea market', 'An outlet mall', 'Thrift Shop took secondhand shopping to number one on the US Hot 100.'],
    ['What does Carly Rae Jepsen hand over in the chorus of “Call Me Maybe”?', 'Her number', 'Her sunglasses', 'Her house keys', 'Her concert ticket', 'In the music video, the ending turns the exchange of numbers into a joke.'],
  ], [
    ['Which hit video pulls a café customer into a pencil-drawn comic book?', 'Take On Me', 'Africa', 'Never Gonna Give You Up', 'Sweet Dreams', 'Animators traced live-action footage to make the drawings move.'],
    ['Who dances alone through an apartment in Sia’s “Chandelier” video?', 'Maddie Ziegler', 'Britney Spears', 'Sia', 'JoJo Siwa', 'Ziegler was only eleven when the video was made.'],
  ], [
    ['Which former Beatle’s solo album inspired the title of Oasis’s “Wonderwall”?', 'George Harrison', 'John Lennon', 'Ringo Starr', 'Paul McCartney', 'The album Wonderwall Music was a soundtrack for a film called Wonderwall.'],
    ['Which pop star’s team received a demo of “Umbrella” before Rihanna scored a hit with it?', 'Britney Spears', 'Avril Lavigne', 'Pink', 'Kelly Clarkson', 'The writers had Spears in mind while she was working on Blackout.'],
  ]),
  ...night('Music', [
    ['Your friend is singing karaoke and the words have changed color. What’s that for?', 'Timing the lyrics', 'Rating the voice', 'Changing the language', 'Choosing a new song', 'The highlight can move syllable by syllable on a long note.'],
    ['What does a beatboxer mainly use to imitate a full drum kit?', 'Their mouth', 'Their feet', 'Two sticks', 'A keyboard', 'A kick drum, snare and hi-hat can all come from one performer with a microphone.'],
  ], [
    ['A band races through short bits of six different hits without a break. What are you hearing?', 'A medley', 'A soundcheck', 'A solo', 'A reprise', 'In a medley you hear one tune after another. A mashup can layer several at once.'],
    ['A producer says the lead guitar is panned hard left. Where will you hear it on stereo headphones?', 'The left ear only', 'Both ears equally', 'Alternating ears', 'The right ear only', 'Panning places sounds across the stereo field. The name comes from “panorama.”'],
  ], [
    ['What might a drummer put inside a bass drum to make the sound less boomy?', 'A pillow', 'A metal tray', 'A bell', 'A tambourine', 'Soft padding damps vibrations and shortens the ringing sound.'],
    ['What does a pianist do when the score says glissando up the keyboard?', 'Slides across the keys', 'Holds a single note', 'Plays only chords', 'Lifts both feet', 'A trombone player can get a beautifully smooth glissando with the slide.'],
  ]),
  ...night('Books', [
    ['A library book has a due date. What should you do by then if you want to keep reading?', 'Renew it', 'Dedicate it', 'Illustrate it', 'Translate it', 'Another reader’s reservation can stop a renewal.'],
    ['You buy a mystery novel in a bookshop’s “blind date with a book” display. What’s hidden?', 'The cover', 'The last chapter', 'Every other page', 'The price tag', 'Shops wrap the book and offer clues so readers pick by description.'],
  ], [
    ['A novel has a quote on a page all by itself before chapter one. What is it called?', 'An epigraph', 'An epilogue', 'A glossary', 'An index', 'The right borrowed line can set the mood before the author writes a word.'],
    ['Your mystery novel has both a prologue and an epilogue. Which should you encounter first?', 'The prologue', 'The epilogue', 'The bibliography', 'The index', 'The Greek roots of prologue mean “before” and “speech.”'],
  ], [
    ['What does a bibliophile put in a book to show it belongs to them?', 'An ex libris plate', 'A dust jacket', 'A colophon', 'A flyleaf', 'Ex libris means “from the books of.” Some owners have personal plates designed by artists.'],
    ['In publishing, what is an ARC that a bookseller might read before release?', 'An advance copy', 'A sales forecast', 'A rights contract', 'An author’s outline', 'An advance reader copy can still contain mistakes fixed in the final edition.'],
  ]),
  ...night('Literature', [
    ['A story gives you clues to a crime, then asks you to name the culprit. Which genre fits best?', 'Detective fiction', 'A memoir', 'A travelogue', 'An epic poem', 'A fair-play mystery gives the reader the clues needed to solve the crime.'],
    ['A talking fox learns a lesson in a very short story. What kind of tale does that sound like?', 'A fable', 'A memoir', 'A travelogue', 'A sonnet', 'Aesop’s animal stories often finish by spelling out a moral.'],
  ], [
    ['A story starts “Dear diary” every morning. Which point of view would you expect?', 'First person', 'Second person', 'Third person', 'An all-knowing narrator', 'The person writing can tell you what they think but still get the story wrong.'],
    ['In which story does a man wake up as a giant bug and worry about getting to work?', 'The Metamorphosis', 'The Trial', 'The Stranger', 'The Plague', 'Franz Kafka makes an alarming transformation compete with a very ordinary work problem.'],
  ], [
    ['Which playwright introduced the word “robot” to audiences with R.U.R.?', 'Karel Čapek', 'Bertolt Brecht', 'Samuel Beckett', 'Eugène Ionesco', 'Čapek credited his brother Josef with suggesting the word while he was writing the play.'],
    ['In Bram Stoker’s Dracula, what cutting-edge device does a doctor use to record his diary?', 'A phonograph', 'A wire recorder', 'A typewriter', 'A telegraph', 'Dr. Seward dictates his notes onto cylinders. Other parts of the book arrive as letters and clippings.'],
  ]),
  ...night('Culture', [
    ['At a quinceañera, what birthday has the guest of honor reached?', '15th', '16th', '18th', '21st', 'The Spanish word quince means fifteen. Traditions differ across Latin America and beyond.'],
    ['A traditional Scottish kilt comes with a pouch called a sporran. Where does it hang?', 'In front at the waist', 'Over one shoulder', 'Around your neck', 'Beside your ankle', 'A sporran is handy for carrying things when your outfit lacks pockets.'],
  ], [
    ['When an audience shouts “brava!” after an Italian opera aria, who is the traditional recipient?', 'A female soloist', 'A male soloist', 'The whole orchestra', 'The stage crew', 'Bravo, brava, bravi and brave change with who is being applauded.'],
    ['What shape are the decorated sugar calaveras made for Mexico’s Day of the Dead?', 'Skulls', 'Butterflies', 'Marigolds', 'Candles', 'A sugar skull can bear a person’s name across its forehead.'],
  ], [
    ['In the Spanish tradition of castells, what is the tower made of?', 'People', 'Wine barrels', 'Clay pots', 'Woven reeds', 'The top of a Catalan human tower is usually reached by a child wearing a helmet.'],
    ['At a Hawaiian celebration, what are you doing if you’re playing a pahu?', 'Drumming', 'Singing a duet', 'Blowing a conch', 'Strumming strings', 'Traditional pahu drums can accompany hula.'],
  ]),
  ...night('General knowledge', [
    ['Six identical full cans hold two liters of soda in total. Roughly how much is in each one?', '333 milliliters', '200 milliliters', '500 milliliters', '750 milliliters', 'Two liters is 2,000 milliliters. Six 330 ml cans would come to just under that.'],
    ['What can a guest do at a multichannel silent disco that’s hard to do at a regular club?', 'Switch the DJ they hear', 'Dance with friends', 'Take a group photo', 'Order a drink', 'Different headphone colors can reveal who’s hearing the same song.'],
  ], [
    ['Which of these is a regulation target score in a game of darts where you count down to zero?', '501', '512', '525', '555', 'A perfect leg of 501 can be finished in nine darts.'],
    ['In a standard English-pattern deck, how many kings are in profile with one eye visible?', 'One', 'Two', 'Three', 'Four', 'The one-eyed king is the king of diamonds. Two of the jacks are also in profile.'],
  ], [
    ['A ship flies the single international signal flag O, split diagonally red and yellow. What happened?', 'Person overboard', 'Engine failure', 'Running out of fuel', 'Pilot on board', 'The flag’s name in the spelling alphabet is Oscar.'],
    ['How many pieces on a standard 3×3 Rubik’s Cube carry exactly two colors each?', '12', '6', '8', '24', 'Each edge piece has two colors. The eight corner pieces each have three.'],
  ]),
  ...night('Formula 1', [
    ['When an F1 driver pulls the visor down, what are they covering?', 'Their eyes', 'Their ears', 'Their knees', 'Their hands', 'Drivers can pull off a transparent outer layer if the visor gets dirty during a race.'],
    ['The F1 leader catches a slower rival a full lap behind. What’s passing that car called?', 'Lapping', 'Undercutting', 'Boxing', 'Slipstreaming', 'Drivers shown a blue flag in this situation are expected to let the leader through.'],
  ], [
    ['What must an F1 driver do to serve a drive-through penalty?', 'Drive down the pit lane', 'Make a tire change', 'Park for ten seconds', 'Start the race over', 'The pit lane speed limit costs the driver time even without a stop.'],
    ['Which breed was Lewis Hamilton’s famous paddock companion Roscoe?', 'Bulldog', 'Beagle', 'Greyhound', 'Poodle', 'Roscoe had his own social media following and often got a ride around the paddock.'],
  ], [
    ['F1 stewards can disqualify a car if a plank wears too thin. Where is the plank?', 'Under the car', 'Behind the seat', 'Inside the front wing', 'Above the engine', 'Running close to the track can improve performance but risks scraping away too much material.'],
    ['At Monaco, what stood on the site of the hotel by the famous hairpin before it was built?', 'A railway station', 'A lighthouse', 'A theater', 'A swimming pool', 'The slow turn used to be known as the Station Hairpin.'],
  ]),
  ...night('Football', [
    ['A crowd of football fans stands with both arms stretched up, holding what between their hands?', 'A team scarf', 'A corner flag', 'A goal net', 'A referee’s card', 'Scarves can turn an entire stand into a wall of club colors.'],
    ['A footballer jumps backward and kicks the ball over their head. What’s the move?', 'Bicycle kick', 'Toe poke', 'Slide tackle', 'Throw-in', 'The scissoring motion of the legs looks a little like pedaling in midair.'],
  ], [
    ['Why might a footballer lie down behind teammates lined up for a free kick?', 'To block a low shot', 'To signal offside', 'To force a replay', 'To keep the grass flat', 'If the wall jumps, the defender on the ground guards the gap.'],
    ['During a throw-in, which part of each foot must touch the ground?', 'Any part', 'Only the heel', 'Only the toes', 'The whole sole', 'Part of each foot must be on the touchline or on the ground outside it when the ball is delivered.'],
  ], [
    ['A penalty hits only the post and bounces back in normal play. Who can’t touch it next?', 'The original kicker', 'The goalkeeper', 'The defending captain', 'The kicker’s teammate', 'The kicker must wait until another player touches the ball. A goalpost doesn’t count.'],
    ['Willie, the mascot of the 1966 men’s World Cup, was what animal?', 'Lion', 'Bulldog', 'Fox', 'Badger', 'World Cup Willie wore a Union Jack jersey and was the tournament’s first official mascot.'],
  ]),
  ...night('NBA', [
    ['An NBA fan waves two inflatable sticks together. What’s the usual goal?', 'Distract a free thrower', 'Ask for a replay', 'Call a timeout', 'Signal a substitution', 'You’ll often see these behind the basket the visiting team is shooting at.'],
    ['What changes for each NBA team at halftime?', 'The basket they attack', 'The height of the hoop', 'The number of starters', 'The value of a free throw', 'Each team gets a half shooting at each end of the court.'],
  ], [
    ['Where on an NBA court is the three-point line closest to the basket?', 'In the corners', 'At the top of the arc', 'Halfway along the arc', 'It’s the same all round', 'The line runs 22 feet from the hoop in the corners. The top of the arc is 23 feet 9 inches away.'],
    ['Which NBA team would you be watching if a giant mascot called The Coyote was on its home floor?', 'San Antonio Spurs', 'Phoenix Suns', 'Houston Rockets', 'Dallas Mavericks', 'The Coyote is known for stunts that can leave his big green eyes popping off.'],
  ], [
    ['Which city’s fans counted out loud during Giannis’s free throws in the 2021 NBA Finals?', 'Phoenix', 'Miami', 'Brooklyn', 'Atlanta', 'Milwaukee met Phoenix in the Finals. The fans wanted a ten-second violation.'],
    ['Which NBA player was nicknamed “The Custodian” for his willingness to do the dirty work?', 'Brian Cardinal', 'Shane Battier', 'Boris Diaw', 'Matt Bonner', 'He helped Dallas win its first NBA title in 2011.'],
  ]),
  ...night('Olympics', [
    ['In Olympic doubles table tennis, how many players are there at one table?', 'Four', 'Two', 'Six', 'Eight', 'Partners have to alternate shots. You can’t let the stronger player take every ball.'],
    ['In an Olympic dressage event, what animal accompanies the human athlete?', 'Horse', 'Dog', 'Camel', 'Llama', 'In a dressage freestyle, horse and rider perform a routine set to music.'],
  ], [
    ['Which Olympic running race includes a water jump that can leave athletes with soggy shoes?', 'Steeplechase', '400 m hurdles', '4 × 100 m relay', '800 m', 'The 3,000-meter race includes seven jumps over the water pit.'],
    ['In Olympic weightlifting, what’s the other lift besides the snatch?', 'Clean and jerk', 'Deadlift', 'Bench press', 'Overhead squat', 'First the bar goes to the shoulders. Then the lifter drives it overhead.'],
  ], [
    ['Which Pacific island nation made its Winter Olympic debut in 2014 with a luger named after underwear?', 'Tonga', 'Fiji', 'Samoa', 'Vanuatu', 'The athlete legally changed his name to Bruno Banani, also the name of a German underwear brand.'],
    ['In Olympic fencing, which weapon allows a valid hit on an opponent’s shoe?', 'Épée', 'Foil', 'Sabre', 'All three', 'Épée makes the whole body a target. A well-timed toe touch can earn a point.'],
  ]),
  ...night('Sport', [
    ['A tennis serve clips the net and lands in. The umpire calls “let.” What happens now?', 'Replay that serve', 'The server loses a point', 'Change ends', 'The receiver has won', 'Clipping the net during an ordinary rally is fine if the ball lands in.'],
    ['You’ve just bowled a spare. How many pins are still standing?', 'None', 'One', 'Two', 'Five', 'A spare clears all ten pins in two rolls. A strike does it in one.'],
  ], [
    ['What do you need to do to score a try in rugby union?', 'Ground the ball in goal', 'Kick between the posts', 'Catch a high kick', 'Win a scrum', 'Crossing the line alone doesn’t do it. The ball must be grounded.'],
    ['A baseball commentator calls a pitch an “eephus.” What made it stand out?', 'A slow, high arc', 'A sudden sideways break', 'A triple-digit speed', 'A fast, straight flight', 'It looks so easy to hit that the batter can swing much too early.'],
  ], [
    ['In snooker, how many points do you score for potting the blue ball legally?', 'Five', 'Four', 'Six', 'Seven', 'The blue sits at the center spot. Pink is worth six and black seven.'],
    ['A cricket scorecard says a batter was out for a golden duck. How many balls did they face?', 'One', 'Zero', 'Two', 'Six', 'A golden duck means getting out on the first ball faced without scoring.'],
  ]),
  ...night('History', [
    ['At an old drive-in movie, where did the little speaker on a cord go?', 'On the car window', 'Under the front seat', 'On the antenna', 'Under the hood', 'Drivers had to remember to return the speaker before pulling away.'],
    ['What did a telephone operator once do by plugging cords into a switchboard?', 'Connect two callers', 'Tune a radio station', 'Record voice messages', 'Print a phone bill', 'You’d tell the operator the number and let them put the call through by hand.'],
  ], [
    ['In the 1800s, what would you see at a “moving panorama” show?', 'A scrolling painting', 'Dancers in silhouette', 'A spinning mirror', 'A mechanical puppet', 'A long painted scene unwound between rollers, letting seated viewers travel down a river.'],
    ['On an old steel building site, what did a “catcher” catch in a bucket high above the street?', 'Red-hot rivets', 'Spare bolts', 'Tools on cords', 'Welding rods', 'A teammate tossed the rivets straight from the heater so the crew could hammer them into place hot.'],
  ], [
    ['Which household chore did Josephine Cochrane’s invention help automate?', 'Washing dishes', 'Ironing shirts', 'Making the bed', 'Vacuuming rugs', 'Her design held dishes in wire racks while water sprayed over them.'],
    ['What did a Victorian “penny-farthing” bicycle get its name from?', 'Two different-sized coins', 'A race prize', 'Two inventors’ surnames', 'The cost of a rental', 'The enormous front wheel and tiny back wheel looked like a penny beside a farthing.'],
  ]),
  ...night('World', [
    ['Which line do you cross on a direct flight from London to Cape Town?', 'The equator', 'The Arctic Circle', 'The date line', 'The Antarctic Circle', 'Cape Town is in the Southern Hemisphere, so its beach weather arrives around Christmas.'],
    ['If you flew from Spain to Japan, which direction would you normally shift your watch?', 'Forward', 'Backward', 'Leave it alone', 'Change only the minutes', 'Japan starts each day several hours ahead of mainland Spain.'],
  ], [
    ['Which country shares a land border with both France and Spain high in the Pyrenees?', 'Andorra', 'Monaco', 'Malta', 'Luxembourg', 'Its two co-princes are the president of France and the bishop of Urgell.'],
    ['A map labels a patch of land “the Horn of Africa.” Which coast are you looking at?', 'East', 'West', 'Northwest', 'Southwest', 'Somalia sticks out into the Indian Ocean like the point of a horn.'],
  ], [
    ['Which pair of countries found they had almost identical flags at the 1936 Olympics?', 'Haiti and Liechtenstein', 'Italy and Mexico', 'France and Russia', 'Germany and Belgium', 'Liechtenstein added a crown to the blue stripe the following year.'],
    ['At Africa’s Cape Agulhas, which ocean officially meets the Atlantic?', 'Indian', 'Pacific', 'Southern', 'Arctic', 'The boundary runs south from the cape along the 20° east meridian.'],
  ]),
  ...night('Internet domains', [
    ['In a typical web address, which character goes between the domain and a page name?', 'Slash /', 'Comma ,', 'Exclamation mark !', 'At sign @', 'In example.com/menu the domain is example.com and /menu points to a page.'],
    ['You register a name ending in .com. Someone owns the matching .net. What happens to their domain?', 'It stays theirs', 'It becomes yours', 'You share ownership', 'It expires immediately', 'Matching names with different endings can belong to entirely different people.'],
  ], [
    ['What is the job of DNS when you type a website’s name?', 'Look up its address', 'Translate its text', 'Compress its images', 'Block all ads', 'DNS stands for Domain Name System. It’s often compared to a giant address book.'],
    ['An online store switches from .com to .co.uk. Which suffix is the top-level domain of its new address?', '.uk', '.co', '.co.uk', '.com', 'Read the name from right to left to find the biggest group first.'],
  ], [
    ['The HTTP code 418 is an old internet joke. What appliance did the server claim to be?', 'A teapot', 'A toaster', 'A blender', 'A washing machine', 'It came from an April Fools’ specification for controlling coffee pots.'],
    ['When you visit localhost in your browser, which computer are you normally asking for a page?', 'Your own device', 'Your router', 'The nearest web server', 'Your provider’s computer', 'Developers can run a website on the same laptop they use to test it.'],
  ]),
  ...night('Airports', [
    ['At an airport, what are passengers on standby waiting for?', 'An available seat', 'A checked bag', 'A passport stamp', 'A rental car', 'A last-minute cancellation can turn an anxious wait at the gate into a trip.'],
    ['The airport board shows “Last call” beside your flight. What are passengers being asked to do?', 'Board right away', 'Check in tomorrow', 'Collect their bags', 'Leave the plane', 'The gate can close several minutes before the plane is due to leave.'],
  ], [
    ['When an airport has a jet bridge, what can passengers avoid on the way onto the plane?', 'Going outside', 'Showing a boarding pass', 'Finding their seat', 'Taking their bags', 'The enclosed tunnel can move to match the position and height of a plane door.'],
    ['At a busy airport, why might the gate staff be calling for volunteers on an overbooked flight?', 'To take a later flight', 'To serve drinks', 'To check passports', 'To choose a new route', 'The airline may offer money or travel credit in exchange for a seat.'],
  ], [
    ['Vancouver’s airport installed a tank to display which creatures to passengers waiting for flights?', 'Jellyfish', 'Manatees', 'Otters', 'Seals', 'The airport worked with the Vancouver Aquarium on exhibits featuring local marine life.'],
    ['What’s special about the hotel called Nine Hours beside Tokyo Narita’s Terminal 2?', 'You sleep in a capsule', 'It’s in an aircraft', 'You sleep in a train', 'There are no beds', 'The sleeping pods can also be booked for a daytime nap between flights.'],
  ]),
  ...night('Capitals', [
    ['In which capital would you watch the Changing of the Guard outside Buckingham Palace?', 'London', 'Dublin', 'Amsterdam', 'Madrid', 'Many of the guards wear tall black bearskin caps with a colored plume at the side.'],
    ['In which capital can you watch an early morning tuna auction at Toyosu Market?', 'Tokyo', 'Seoul', 'Bangkok', 'Manila', 'The wholesale fish market moved across the water from Tsukiji in 2018.'],
  ], [
    ['Which capital can turn a stretch of the Rideau Canal into a long skating rink?', 'Ottawa', 'Stockholm', 'Helsinki', 'Oslo', 'On a good ice day skaters can travel between downtown and Dow’s Lake.'],
    ['What animal is the star of a riverside park in Bern and appears on the city’s flag?', 'Bear', 'Lynx', 'Stag', 'Wolf', 'The park lets the bears roam a wooded slope beside the River Aare.'],
  ], [
    ['Which capital city lies around 28 meters below sea level on the Caspian coast?', 'Baku', 'Tbilisi', 'Yerevan', 'Astana', 'The Caspian Sea is landlocked, so its surface needn’t match the ocean’s.'],
    ['Which European capital has a weather vane shaped like a soldier nicknamed Old Thomas?', 'Tallinn', 'Riga', 'Vilnius', 'Prague', 'A figure of Old Thomas has stood watch over the town hall since the 1500s.'],
  ]),
  ...night('Islands', [
    ['Which island in New York Harbor has a national immigration museum in its former inspection station?', 'Ellis Island', 'Liberty Island', 'Manhattan', 'Staten Island', 'Over twelve million immigrants passed through the inspection halls on Ellis Island.'],
    ['The Greek island of Crete is linked to a legendary maze. What was said to live in it?', 'The Minotaur', 'A phoenix', 'A unicorn', 'A mermaid', 'A ball of thread helped the hero trace his way back out.'],
  ], [
    ['What do people in Bali traditionally do on Nyepi, the Day of Silence?', 'Stay at home', 'Race boats', 'Set off fireworks', 'Ring temple bells all day', 'Even the island’s airport normally pauses passenger flights for the occasion.'],
    ['The island village of Koh Panyee in Thailand ran out of flat ground. Where did the kids play football?', 'On a floating pitch', 'On a hotel roof', 'Inside a cave', 'On an old runway', 'The players built a platform from scraps. The village itself stands on stilts over the water.'],
  ], [
    ['Which Irish island has stone huts shaped like beehives high above the Atlantic?', 'Skellig Michael', 'Inishmore', 'Achill Island', 'Rathlin Island', 'Monks built a settlement on its steep slopes, reached by long stone stairways.'],
    ['What covered the spot where Iceland’s island of Surtsey rose above the surface in 1963?', 'Open ocean', 'A glacier', 'A lava plain', 'A black sand beach', 'The eruption began on the seafloor. Scientists have tracked the arrival of plants and animals ever since.'],
  ]),
  ...night('Landmarks', [
    ['What are the four giant stone men outside Helsinki’s main railway station holding?', 'Round lamps', 'Train wheels', 'Clocks', 'Suitcases', 'Known as the Lantern Bearers, the figures have starred in Finnish railway ads.'],
    ['How do visitors usually get from the second floor of the Eiffel Tower to the top?', 'An elevator', 'An escalator', 'A funicular train', 'A spiral staircase', 'There are public stairs to the second floor. The rest of the ride is by lift.'],
  ], [
    ['In Barcelona, which huge basilica has a façade covered in scenes of the Nativity?', 'Sagrada Família', 'Sacré-Cœur', 'Santa Croce', 'St. Paul’s', 'Antoni Gaudí’s design includes tree-like columns branching out inside.'],
    ['At the famous Knights of Malta keyhole in Rome, what can you spy through the opening?', 'St. Peter’s dome', 'The Colosseum', 'Trevi Fountain', 'The Spanish Steps', 'A tunnel of neatly clipped greenery frames the view from the Aventine Hill.'],
  ], [
    ['Which measurement of the Gateway Arch in St. Louis is exactly the same as its height?', 'Width at the base', 'Length along the curve', 'Width at the top', 'Depth of its foundation', 'It’s 630 feet tall and 630 feet across at ground level.'],
    ['What does the clock on the façade of Prague’s Old Town Hall show besides the time?', 'The Moon’s phase', 'The river’s depth', 'The wind speed', 'The air temperature', 'One half of a small lunar sphere is bright and the other dark. Rotation reveals the phases.'],
  ]),
  ...night('Mountains & lakes', [
    ['A sign says to follow the cairns up the mountain. What are you looking for?', 'Piles of stones', 'Fallen logs', 'Red flags', 'Animal tracks', 'Some marked trails use rock piles where there are no trees to paint signs on.'],
    ['On a ski mountain, which machine carries people uphill with their feet dangling?', 'Chairlift', 'Snowplow', 'Snowmobile', 'Funicular', 'Skiers usually keep their skis on during the ride.'],
  ], [
    ['What do visitors traditionally ring for good luck on the island in Lake Bled?', 'A church bell', 'A bicycle bell', 'A doorbell', 'A dinner gong', 'The island church in Slovenia is famous for its wishing bell.'],
    ['Why can glacial lakes look as if someone poured turquoise paint into them?', 'Fine rock particles', 'Reflected pine trees', 'Dissolved sea salt', 'Blue mineral crystals', 'Glaciers grind rock into fine flour. Suspended particles scatter light.'],
  ], [
    ['Which gas does Rwanda extract from deep in Lake Kivu to generate electricity?', 'Methane', 'Oxygen', 'Nitrogen', 'Helium', 'Pressure keeps huge amounts of gas dissolved in the deep water between Rwanda and DR Congo.'],
    ['Why do climbers call the highest part of Everest the “death zone”?', 'Too little oxygen', 'Constant lightning', 'Frequent rockfalls', 'Lack of sunlight', 'Above roughly 8,000 meters the air pressure is too low for the body to adapt long term.'],
  ]),
  ...night('World cities', [
    ['What’s unusual about the crosswalk at Tokyo’s Shibuya Scramble?', 'You can cross diagonally', 'It’s open only at night', 'You need a train ticket', 'It floats on water', 'Cars stop in every direction so crowds can cross the intersection together.'],
    ['In which city can you ride double-decker trams nicknamed “ding dings”?', 'Hong Kong', 'Vancouver', 'Cape Town', 'Singapore', 'The nickname comes from the sound the tram makes to warn people it’s coming.'],
  ], [
    ['In which city does a dragon statue near Wawel Castle actually breathe fire?', 'Kraków', 'Prague', 'Brno', 'Gdańsk', 'The metal dragon stands beside a cave connected to an old Polish legend.'],
    ['In which Austrian city can you visit Mozart’s birthplace on Getreidegasse?', 'Salzburg', 'Vienna', 'Linz', 'Innsbruck', 'The Mozart family rented an apartment in the yellow house for more than two decades.'],
  ], [
    ['Which Lithuanian city has two short historic funiculars on the hills of Aleksotas and Žaliakalnis?', 'Kaunas', 'Vilnius', 'Klaipėda', 'Šiauliai', 'Both hillside railways opened in the 1930s and still offer a quick way uphill.'],
    ['Which French city’s fountain turns into a giant mirror across from the Place de la Bourse?', 'Bordeaux', 'Nice', 'Lyon', 'Strasbourg', 'The Miroir d’eau goes from reflecting pool to cloud of mist and back again.'],
  ]),
  ...night('World travel', [
    ['A “red-eye” flight usually means you’ll do what in the air?', 'Spend the night', 'Cross the equator', 'Change planes', 'Fly through fog', 'An overnight flight can put you in town before the hotel is ready to check you in.'],
    ['At a hotel, what might you find after “turndown service”?', 'A bed ready for sleep', 'An empty minibar', 'A canceled booking', 'A lower room rate', 'A chocolate on the pillow is an optional extra.'],
  ], [
    ['You order “un café allongé” in Paris. What makes it different from a standard espresso?', 'More water', 'Cold milk', 'Whipped cream', 'A dash of salt', 'Allongé means lengthened. Expect a longer coffee in the cup.'],
    ['Your Italian train ticket says “binario 6.” What should you look for?', 'Track 6', 'Carriage 6', 'Seat 6', 'Zone 6', 'On a station board, the track number may appear only shortly before departure.'],
  ], [
    ['In a Swiss train station, which sign points you toward the luggage lockers?', 'Schliessfächer', 'Ausgang', 'Fahrplan', 'Gleis', 'In German-speaking Switzerland, Ausgang is the exit, Fahrplan is the timetable and Gleis is the track.'],
    ['On a Lisbon restaurant bill you spot a “couvert.” Which part of the meal might it cover?', 'Bread and olives', 'An after-dinner coffee', 'The main course', 'A dessert wine', 'Small dishes set out before a meal can carry a charge if you eat them.'],
  ]),
  ...night('US cities', [
    ['What comes down a pole above New York’s Times Square at midnight on New Year’s Eve?', 'A glowing ball', 'A giant clock', 'A glass slipper', 'A silver star', 'The first Times Square ball had a frame of iron and wood.'],
    ['Which US city is home to a famously cracked bell you can visit across from Independence Hall?', 'Philadelphia', 'New Orleans', 'Boston', 'Baltimore', 'Workers widened a crack to try to stop it spreading. That repair left the Liberty Bell’s familiar gap.'],
  ], [
    ['Which city has a hotel where ducks ride an elevator to a red carpet and march to a lobby fountain?', 'Memphis', 'Seattle', 'Chicago', 'Minneapolis', 'At the Peabody, a Duckmaster leads the birds on their walk each day.'],
    ['Which city connects dozens of downtown blocks with enclosed pedestrian bridges called skyways?', 'Minneapolis', 'Phoenix', 'San Antonio', 'New Orleans', 'The second-story walkways are especially useful in a Minnesota winter.'],
  ], [
    ['Which American city has a museum displaying both historic cars and a bus that Rosa Parks rode?', 'Dearborn', 'Montgomery', 'Atlanta', 'Memphis', 'The Henry Ford museum in Michigan preserves the bus from the 1955 protest in Montgomery, Alabama.'],
    ['Which US city has a public park with a former gas plant turned into a giant industrial sculpture?', 'Seattle', 'Miami', 'New Orleans', 'Atlanta', 'Gas Works Park sits on the north shore of Lake Union.'],
  ]),
  ...night('Animals', [
    ['A black-and-white mammal lifts its tail and aims a very smelly spray at you. What just ruined your day?', 'Skunk', 'Panda', 'Zebra', 'Lemur', 'A striped skunk may stamp its feet before spraying. That’s your cue to back away.'],
    ['Which cat holds the land-speed crown over a short sprint?', 'Cheetah', 'Lion', 'Tiger', 'Leopard', 'Its long tail helps it balance when it changes direction at speed.'],
  ], [
    ['What color is the head of a young bald eagle when it first leaves the nest?', 'Dark brown', 'White', 'Bright yellow', 'Red', 'The familiar white head and tail take about five years to develop.'],
    ['When a flying fish leaves the sea, what do its large side fins do?', 'Act like glider wings', 'Flap like bird wings', 'Spin like propellers', 'Fold flat for speed', 'It can dip its tail back into the water and beat it to launch into another glide.'],
  ], [
    ['Why might an African jacana crossing a lily pad appear to have ten legs?', 'It’s carrying chicks', 'It wears reeds as decoys', 'It has extra limbs', 'It’s caught a crab', 'A father can tuck chicks under his wings. Their little legs hang down next to his.'],
    ['How does a velvet worm catch a meal from a distance?', 'Shoots sticky slime', 'Spits venom', 'Throws a web of silk', 'Fires a barbed tooth', 'Two openings near its mouth spray glue-like threads that trap the prey.'],
  ]),
  ...night('Dogs', [
    ['A dog brings over a slobbery rope and hangs on tight. Which game is it asking for?', 'Tug-of-war', 'Hide-and-seek', 'Hopscotch', 'Tag', 'Many dogs will bring the rope straight back even after they win.'],
    ['Which dog breed’s name hints that it was bred to bring things back?', 'Golden retriever', 'Bulldog', 'Chihuahua', 'Pug', 'Retrievers were bred to return game to hunters without damaging it.'],
  ], [
    ['A skier is striding along a cross-country trail with a dog pulling out front. What’s the sport?', 'Skijoring', 'Dock diving', 'Canicross', 'Lure coursing', 'The skier helps with poles and leg power while the dog runs in a snug harness.'],
    ['In Australia, what job did Wally Conron want his first Labradoodles to do?', 'Guide blind people', 'Herd sheep', 'Sniff out truffles', 'Hunt ducks', 'He hoped for a guide dog that could live with someone who had dog allergies.'],
  ], [
    ['A Cavalier King Charles spaniel has a coat known as Blenheim. What colors are you looking at?', 'Chestnut and white', 'Black and tan', 'All red', 'Black, tan and white', 'The pattern shares a name with Blenheim Palace, where the Duke of Marlborough kept spaniels.'],
    ['At a dog show, what is “stacking” a dog?', 'Posing it for the judge', 'Layering its coat', 'Placing it in a crate', 'Entering several classes', 'A handler may arrange the feet by hand or train the dog to pose on its own.'],
  ]),
  ...night('Nature', [
    ['A wall of snow rushes down a mountainside. What are you watching?', 'An avalanche', 'A blizzard', 'A glacier', 'A snowdrift', 'In a slab avalanche a whole sheet of snow breaks loose together.'],
    ['Your shoes are soaked after a sunrise walk through grass. It didn’t rain. What’s on the grass?', 'Dew', 'Pollen', 'Sleet', 'Mist in the air', 'Water vapor can condense on blades of grass as they cool overnight.'],
  ], [
    ['A leaf floats into an eddy just behind a large rock in a river. Which path is it likely to take?', 'A loop', 'A straight line', 'A zigzag downstream', 'A dive to the riverbed', 'Behind an obstacle, some of the flow curls back upstream. The leaf can pass the same spot twice.'],
    ['Why do towering thunderclouds often flatten out at the top like anvils?', 'Rising air spreads out', 'Hail weighs them down', 'Lightning dries them out', 'A vacuum forms above', 'Rising air reaches a stable layer high in the atmosphere and begins flowing sideways.'],
  ], [
    ['Look up at mammatus clouds. What shapes are hanging underneath them?', 'Rounded pouches', 'Long thin ropes', 'Stacked saucers', 'Feathery streaks', 'Most often spotted under a thunderstorm’s anvil, the pouches give the cloud a quilted look.'],
    ['In a polar sea, a brinicle is a bit like an underwater icicle. What flows down the middle?', 'Extra-salty water', 'Liquid oxygen', 'Hot volcanic water', 'Fresh meltwater', 'Dense, bitterly cold brine sinks and freezes a tube of seawater around itself.'],
  ]),
  ...night('Plants & materials', [
    ['Which garden plant might leave a familiar smell on your hands after you brush its purple flower spikes?', 'Lavender', 'Aloe vera', 'Bamboo', 'Ivy', 'Small glands on the plant hold the fragrant oils.'],
    ['Which crop gives us both popcorn at the movies and polenta at dinner?', 'Corn', 'Barley', 'Rice', 'Wheat', 'Popcorn comes from a type with a particularly tough shell. Polenta is usually made with cornmeal.'],
  ], [
    ['A single tree grows six varieties of apple. How did the gardener pull that off?', 'Grafting branches', 'Mixing seeds', 'Rotating fertilizers', 'Cross-pollinating flowers', 'Each new branch keeps the genes of the tree it came from and produces that variety of fruit.'],
    ['Which part of the cotton plant supplies the fibers in a cotton T-shirt?', 'Hairs on the seeds', 'Roots', 'Flower petals', 'Leaves', 'A cotton gin separates the long fibers from the seeds.'],
  ], [
    ['Which early plastic connects old ping-pong balls and reels of early movie film?', 'Celluloid', 'Bakelite', 'Silicone', 'Neoprene', 'The search for a substitute for ivory billiard balls helped drive the development of early plastics.'],
    ['What makes the black keys of many antique pianos naturally dark?', 'Ebony wood', 'Hornbeam wood', 'Bleached bone', 'Black marble', 'A modern keyboard usually gets those contrasting colors from plastic.'],
  ]),
  ...night('Science', [
    ['You draw a smiley on the bathroom mirror after a hot shower. What’s coating the glass?', 'Tiny drops of water', 'A film of soap', 'Hot air bubbles', 'Loose dust', 'When humid air meets cooler glass, water vapor can condense into visible droplets.'],
    ['You flick a ruler hanging off a desk. What can you do to the free end to make the note higher?', 'Shorten it', 'Lengthen it', 'Add a weight', 'Flick it harder', 'A shorter overhang vibrates faster. Flicking harder mostly changes the volume.'],
  ], [
    ['Which part of sunlight darkens most traditional photochromic eyeglass lenses?', 'Ultraviolet', 'Infrared', 'Visible red', 'Visible green', 'That’s why some lenses barely darken in a car. The windshield blocks much of the UV.'],
    ['Stare at a waterfall for a minute, then look at nearby rocks. Which way might they seem to move?', 'Up', 'Down', 'Left', 'Right', 'Your brain adapts to seeing downward motion. The illusion is called the waterfall effect.'],
  ], [
    ['In a five-ball Newton’s cradle, you release two balls together. How many swing out at the far end?', 'Two', 'One', 'Three', 'Four', 'Two balls leaving at roughly the incoming speed carry away both the energy and the momentum.'],
    ['A uniform block of wax floats in water. Cut it in half. What fraction of each half sits underwater?', 'The same as before', 'Half as much', 'Twice as much', 'All of it', 'Each half weighs half as much and displaces half as much water. The proportions stay the same.'],
  ]),
  ...night('Human body', [
    ['What leaves the skin under a bruise looking blue or purple after a bump?', 'Leaked blood', 'Trapped sweat', 'Stretched muscle', 'Extra skin pigment', 'Tiny blood vessels can break while the skin stays intact. The color changes as the blood breaks down.'],
    ['To whistle without using your fingers, which part of your face do you normally purse?', 'Lips', 'Eyebrows', 'Eyelids', 'Cheeks', 'Changing your tongue position helps change the pitch of the whistle.'],
  ], [
    ['In a flash photo, where does the light that causes red-eye bounce back from?', 'The back of the eye', 'The edge of the eyelid', 'The surface of the lens', 'The colored iris', 'With your pupils wide in a dim room, the camera can pick up light from blood-rich tissue inside.'],
    ['What can make someone with the aptly named ACHOO syndrome sneeze?', 'Bright sunlight', 'Loud music', 'Cold feet', 'Sudden silence', 'The photic sneeze reflex can run in families. It sometimes kicks in when you step out of a dark room.'],
  ], [
    ['Which of your toes usually has one fewer bone than each of the others?', 'The big toe', 'The second toe', 'The middle toe', 'The fourth toe', 'The big toe has two phalanges. Most of the other toes have three.'],
    ['What keeps your windpipe from collapsing when you breathe in?', 'C-shaped cartilage rings', 'Tiny floating bones', 'A spiral of muscle only', 'Air pockets in the wall', 'The opening in each C leaves space behind the windpipe for the food pipe to expand.'],
  ]),
  ...night('Chemistry', [
    ['You heat plain white sugar until it’s amber and smells like toffee. What’s happening?', 'Caramelization', 'Fermentation', 'Crystallization', 'Carbonation', 'Heating sugar creates a mix of new compounds with different colors and flavors.'],
    ['A bath bomb hits water and starts fizzing like soda. Which gas fills the bubbles?', 'Carbon dioxide', 'Oxygen', 'Hydrogen', 'Helium', 'Water lets an acid and baking soda react. They release the same gas that gives soda its fizz.'],
  ], [
    ['You squeeze lemon into warm milk and it goes lumpy. What has clumped together?', 'Proteins', 'Sugars', 'Water molecules', 'Salt crystals', 'The acid makes milk proteins less able to repel each other. That’s one way to start making paneer.'],
    ['What happens to the pH of stomach acid as an ordinary antacid tablet neutralizes some of it?', 'It goes up', 'It goes down', 'It stays constant', 'It drops to zero', 'A higher pH means a less acidic solution. A move of one unit is a tenfold change in acidity.'],
  ], [
    ['A chef drops alginate fruit juice into a bath to make popping pearls. Which ions gel the skin?', 'Calcium', 'Sodium', 'Potassium', 'Lithium', 'Calcium links the strands of alginate together. The middle of each pearl can stay runny.'],
    ['A jeweler calls gold “18 karat.” What fraction of the alloy by weight is gold?', 'Three quarters', 'One half', 'Two thirds', 'Nine tenths', 'The karat scale divides the whole into 24 parts. Eighteen out of 24 is 75%.'],
  ]),
  ...night('Nobel Prizes', [
    ['Which rechargeable battery, common in smartphones, earned its developers a Chemistry Nobel?', 'Lithium-ion', 'Lead-acid', 'Nickel-cadmium', 'Nickel-metal hydride', 'The 2019 prize recognized a battery light enough to change what we carry in our pockets.'],
    ['Which explosive did the man behind the Nobel Prizes patent?', 'Dynamite', 'Gunpowder', 'TNT', 'Nitroglycerin', 'Alfred Nobel made liquid nitroglycerin easier to handle by mixing it with a porous material.'],
  ], [
    ['The 2014 Physics Nobel honored LEDs of which color, key to creating efficient white lights?', 'Blue', 'Red', 'Green', 'Orange', 'Red and green LEDs had been around for years before bright blue caught up.'],
    ['Which animal gave scientists the glowing green protein behind the 2008 Chemistry Nobel?', 'Jellyfish', 'Firefly', 'Glowworm', 'Anglerfish', 'Scientists can attach the protein to another protein to see where it goes inside a living cell.'],
  ], [
    ['What did chemist George de Hevesy do to hide two Nobel medals during World War II?', 'Dissolved them', 'Baked them into bread', 'Sank them in a lake', 'Painted them black', 'The gold was recovered after the war and used to make new medals.'],
    ['Which percussion instrument did physics laureate Richard Feynman famously play?', 'Bongos', 'Timpani', 'Steel pan', 'Triangle', 'Feynman sometimes played hand drums in the pit orchestra for musicals.'],
  ]),
  ...night('Food', [
    ['What started life as a fresh cucumber before a long soak in brine?', 'A dill pickle', 'A green olive', 'A caper', 'A jalapeño', 'Small, bumpy varieties of cucumber are grown especially for pickling.'],
    ['Which gooey campfire treat sandwiches a toasted marshmallow and chocolate between crackers?', 'A s’more', 'A cinnamon roll', 'A whoopie pie', 'A macaron', 'The name is short for “some more,” often the first request after a bite.'],
  ], [
    ['Why would a baker fill an empty pie crust with dry beans before it goes in the oven?', 'To weigh it down', 'To give it a nutty taste', 'To soak up butter', 'To keep it cold', 'Blind baking cooks the crust before the filling goes in. Weights stop the bottom puffing up.'],
    ['What does a chef want to see when they ask you to julienne a carrot?', 'Thin matchsticks', 'Small cubes', 'Wide ribbons', 'Round coins', 'Cut those sticks crosswise into tiny cubes and you’re on your way to a brunoise.'],
  ], [
    ['What does most of the work of inflating a cream puff in the oven?', 'Steam', 'Yeast', 'Baking soda', 'Whipped egg whites', 'The wet choux dough puffs up as the water turns to steam, leaving space for the cream.'],
    ['Which part of butter actually browns when you make nutty-smelling brown butter?', 'Milk solids', 'Pure butterfat', 'Water', 'Added salt', 'The little brown specks at the bottom of the pan carry a lot of that toasted flavor.'],
  ]),
  ...night('World food', [
    ['You order classic French onion soup. What usually comes bubbling on top of the bread?', 'Melted cheese', 'Mashed potato', 'Meringue', 'Whipped cream', 'The final blast of heat browns the cheese while the bread soaks up the broth.'],
    ['Your Japanese noodle order comes with thick, chewy white strands. Which did you get?', 'Udon', 'Soba', 'Somen', 'Rice vermicelli', 'Udon and somen both use wheat. Somen is the skinny one.'],
  ], [
    ['What spills out when you cut open a fresh ball of Italian burrata?', 'Cream and cheese shreds', 'Olive oil and herbs', 'Egg yolk', 'Tomato sauce', 'The creamy filling is called stracciatella. The name also shows up in soup and gelato.'],
    ['British cooks turn leftover potatoes and cabbage into a dish named after noises. Which one?', 'Bubble and squeak', 'Bangers and mash', 'Toad in the hole', 'Cullen skink', 'The name is usually traced to the sounds the leftovers make as they fry.'],
  ], [
    ['What inspired the name of the big oval potato dumplings called cepelinai in Lithuania?', 'Airships', 'Fishing boats', 'Pinecones', 'Rugby balls', 'The name comes from their resemblance to a Zeppelin. They’re often stuffed with minced meat.'],
    ['A Roman cook is making cacio e pepe. Which cheese would traditionally go into the pan?', 'Pecorino Romano', 'Gorgonzola', 'Scamorza', 'Asiago', 'The recipe pairs sharp sheep’s milk cheese with black pepper and starchy pasta water.'],
  ]),
  ...night('Everyday objects', [
    ['Which spring-loaded tool can grab hot spaghetti and lift it out of the pot?', 'Tongs', 'Whisk', 'Peeler', 'Ladle', 'Scalloped ends help many kitchen tongs hold on to slippery food.'],
    ['What’s the tiny plastic table in the middle of a delivery pizza there for?', 'Holding up the lid', 'Marking the first slice', 'Absorbing oil', 'Keeping sauce warm', 'It’s called a pizza saver. It keeps the box from taking your cheese with it.'],
  ], [
    ['A suitcase is advertised as a “spinner.” Which part does the spinning?', 'Swiveling wheels', 'Telescoping handle', 'Combination lock', 'The whole shell', 'Many spinners have four wheels that turn through 360 degrees so a bag can roll sideways.'],
    ['On a manual rearview mirror, what’s the small lever underneath for?', 'Reducing glare', 'Heating the mirror', 'Locking its position', 'Magnifying the image', 'Flipping it at night brings a dimmer reflection into view so headlights dazzle you less.'],
  ], [
    ['Turn the little metal plate on some staplers around. What changes on the next staple?', 'The ends bend outward', 'Two staples come out', 'It cuts the paper', 'The legs get shorter', 'This temporary fastening is called pinning. You can usually slide the staple out by hand.'],
    ['What part of a climbing carabiner might be straight, bent or made of wire?', 'Gate', 'Spine', 'Basket', 'Nose', 'The gate is the spring-loaded piece you push open to clip in a rope.'],
  ]),
  ...night('Jobs', [
    ['Your keys are on the sofa, you’re in the hallway and the door just clicked shut. Who can help?', 'Locksmith', 'Glazier', 'Upholsterer', 'Chimney sweep', 'A locksmith can often get a door open without replacing the lock.'],
    ['Who might shine a little light down an aisle to help latecomers find their theater seats?', 'Usher', 'Director', 'Conductor', 'Understudy', 'Ushers work front of house, the part of the theater the audience sees before the show.'],
  ], [
    ['A chef shouts “Where’s my sous-chef?” Who are they looking for in a traditional kitchen brigade?', 'Second in command', 'Head baker', 'New apprentice', 'Head waiter', 'Sous means “under” in French. The sous-chef can run the kitchen when the boss steps away.'],
    ['Which job might have you working with a peacock, a mannequin and a pair of glass eyes?', 'Taxidermist', 'Animal trainer', 'Birdwatching guide', 'Pet groomer', 'A taxidermist often fits a preserved skin over a specially shaped form.'],
  ], [
    ['When a musical’s cast list includes a “swing,” what’s that performer ready to do?', 'Cover several roles', 'Play the dance music', 'Operate the fly system', 'Lead the warm-up', 'A swing may learn several performers’ movements, songs and costume changes for a single show.'],
    ['A film set has a dolly grip. What are they in charge of moving during a take?', 'The camera platform', 'The boom microphone', 'The cue cards', 'The light reflectors', 'The grip can lay track and push the platform so the camera glides alongside an actor.'],
  ]),
  ...night('Puzzles', [
    ['There are 15 dancers. Everyone pairs up except one. How many couples are dancing?', '7', '6', '8', '14', 'Fourteen people have partners. Count each pair once and you get seven couples.'],
    ['Mia arrives before Ben but after Ana. Of the three, who got to the party first?', 'Ana', 'Ben', 'Mia', 'It’s a tie', 'Read it as a queue. Ana, then Mia, then Ben.'],
  ], [
    ['The DJ has a 17-minute slot. Songs last 3 or 4 minutes. What’s the fewest whole songs to fill it?', '5', '4', '6', 'It’s impossible', 'Four songs give at most 16 minutes. Two fours and three threes make exactly 17.'],
    ['Twelve guests vote for pizza, tacos or both. Pizza gets 8 votes and tacos get 7. How many chose both?', '3', '2', '4', '5', 'Fifteen votes from twelve guests means three people must have voted twice.'],
  ], [
    ['You flip a fair coin three times. What’s the chance you saw both heads and tails?', '3 in 4', '1 in 2', '2 in 3', '7 in 8', 'Of eight equally likely sequences, only all heads and all tails fail. Six out of eight is 75%.'],
    ['You can turn one digit of 2025 into any other digit. How many different larger numbers can you get?', '27', '26', '28', '36', 'The four positions allow 7, 9, 7 and 4 increases. Add those counts because only one digit changes.'],
  ]),
  ...night('Vocabulary', [
    ['Your cousin arrives at a party without an invite. What’s the word for that guest?', 'Gatecrasher', 'Headliner', 'Chaperone', 'Host', 'The image is of someone forcing their way past a gate. Real gates are optional.'],
    ['A singer dives onto a sea of raised hands and gets carried over the audience. What’s that called?', 'Crowd surfing', 'Body popping', 'Breakdancing', 'Beatboxing', 'The jump can be called a stage dive. The ride on all those hands is crowd surfing.'],
  ], [
    ['A whole train station breaks into the same rehearsed dance and then disperses. What did you see?', 'A flash mob', 'A dress rehearsal', 'A standing ovation', 'A curtain call', 'A flash mob is planned in advance so it can look spontaneous to everyone else.'],
    ['The music just gave you a sudden, delicious shiver. Which word fits that feeling?', 'Frisson', 'Friction', 'Finesse', 'Fatigue', 'Frisson came into English from the French word for a shiver.'],
  ], [
    ['“He took his coat and my advice.” What’s the trick of making one verb work in two different senses?', 'Zeugma', 'Anaphora', 'Metonymy', 'Alliteration', 'The name comes from a Greek word for a yoke. One verb links two very different objects.'],
    ['“She’s the pineapple of politeness!” You meant “pinnacle.” What have you just committed?', 'A malapropism', 'A tautology', 'An anagram', 'A euphemism', 'Mrs. Malaprop in the play The Rivals had a knack for choosing the wrong similar-sounding word.'],
  ]),
  ...night('Language', [
    ['A guest in Paris says “merci” when you refill their glass. What did they just say?', 'Thank you', 'Good evening', 'Excuse me', 'Cheers', 'A common answer is “de rien,” much like “you’re welcome.”'],
    ['You ask a Mexican band for “una canción más.” How many more songs are you asking for?', 'One', 'Two', 'Three', 'Ten', 'Una is the feminine form of “one.” In Spanish, canción is a feminine noun.'],
  ], [
    ['You see “pain” above a shop counter in France. What’s for sale?', 'Bread', 'Medicine', 'Paint', 'Fresh fruit', 'A whole-grain loaf might be marked “pain complet.”'],
    ['A menu in Milan offers “latte caldo.” Which drink should you expect?', 'Hot milk', 'Iced coffee', 'Hot chocolate', 'Cold tea', 'In Italian, latte means milk. Add caffè to the order if you’d like coffee in it.'],
  ], [
    ['A Swedish friend sees your new haircut and says “jättebra!” How did it go?', 'Really well', 'A little too short', 'Badly', 'Exactly as expected', 'Jätte means “giant.” As a prefix it turns bra, meaning “good,” into “great.”'],
    ['At a German picnic someone asks “Wo ist mein Handy?” What have they misplaced?', 'Cell phone', 'Napkin', 'Glove', 'Pocketknife', 'Handy looks like an English adjective, but German uses it as a noun for a mobile phone.'],
  ]),
  ...night('Word meanings', [
    ['A server says the dessert is “on the house.” What will it add to your bill?', 'Nothing', 'Double the price', 'A service charge', 'Half its price', 'The “house” is the business treating you to dessert.'],
    ['Your dance partner claims to have “two left feet.” What should you expect?', 'Clumsy dancing', 'A fancy spin', 'A fast routine', 'A surprise costume', 'People often say this just before someone drags them onto the dance floor.'],
  ], [
    ['A teammate gets “cold feet” just before singing a solo. What’s happened?', 'They’ve lost their nerve', 'They’ve lost their voice', 'They’ve lost the lyrics', 'They’ve lost the beat', 'The phrase is often used when someone is tempted to back out at the last minute.'],
    ['A contestant “throws in the towel” halfway through a challenge. What are they doing?', 'Giving up', 'Asking for a hint', 'Claiming victory', 'Calling a timeout', 'In boxing, a fighter’s corner can throw a towel into the ring to signal surrender.'],
  ], [
    ['Someone calls the band’s surprise set its “swan song.” What makes it significant?', 'It’s their final act', 'It’s their first hit', 'It’s a tribute', 'It’s unrehearsed', 'An old legend has a swan singing beautifully once, at the end of its life.'],
    ['You miss out on a prize and say it looked awful anyway. Why might a friend say “sour grapes”?', 'You’re covering a letdown', 'You’re being too honest', 'You spotted a trick', 'You won last time', 'In Aesop’s fable, a fox dismisses the grapes it can’t reach as sour.'],
  ]),
]
