// Keep the answer beside its three alternatives. The dealer randomizes the positions.
function cards(category, level, block) {
  return block.trim().split('\n').map(line => [category, level, ...line.split('|')])
}

export const partySounds = [
  ...cards('Albums', 'easy', `
A beam enters a prism on Pink Floyd’s The Dark Side of the Moon cover. What comes out?|A rainbow of colors|A flock of birds|A bolt of lightning|A paper plane|The design team took inspiration from a photograph in a physics book.
Ed Sheeran called one album Plus and another Multiply. Which class ties his titles together?|Math|Geography|Biology|Art|He finished the sequence with Subtract in 2023.
Which fruit inspired the sugary title of a chart-topping song on Harry Styles’s Fine Line?|Watermelon|Pineapple|Mango|Pear|The video for “Watermelon Sugar” features a fruit buffet on the beach.
What would you need to copy the cover pose of Taylor Swift’s album Red at a sunny picnic?|A hat with a brim|A guitar|Heart-shaped glasses|A necktie|The brim casts a shadow across her eyes, leaving her red lipstick in the light.
Which artist put on a white suit and posed with a tiger cub for the Thriller photo shoot?|Michael Jackson|Elvis Presley|Frank Sinatra|Bob Dylan|The cub appears inside the original foldout sleeve.
Whose 2024 album BRAT turned a shade of lime green into a summer fashion statement?|Charli xcx|Adele|Madonna|Enya|The deluxe edition flipped the cover to white and squeezed a whole sentence onto it.
Which Beyoncé album arrived with an hour-long film and shares its name with a citrus drink?|Lemonade|Orange Juice|Pink Grapefruit|Lime Soda|Beyoncé premiered the visual album on HBO in 2016.
What would you hop into to recreate the underwater look of Billie Eilish’s Hit Me Hard and Soft cover?|A swimming pool|A ball pit|A hot-air balloon|A photo booth|She wore clothes and weights to sink for the shoot.
Which color became the nickname for the Beatles’ almost completely blank 1968 double album?|White|Blue|Yellow|Pink|Pop artist Richard Hamilton designed the sleeve and early copies had serial numbers.
What flavor would match Olivia Rodrigo’s debut album title if you turned it into a bag of candy?|Sour|Sweet|Salty|Smoky|She posed with stickers on her face for the cover.
Which band put a swimming baby on its Nevermind album cover?|Nirvana|The Beach Boys|ABBA|Queen|The shoot took place at a pool in Pasadena, California.
What kind of animal is Beyoncé riding on the cover of Cowboy Carter?|Horse|Elephant|Lion|Dolphin|Her previous album Renaissance also had a horse on the cover, that time a glittering one.
Adele gets a call from the past on the opening track of 25. What’s its one-word title?|Hello|Goodbye|Maybe|Sorry|The video caused a stir for its use of a flip phone.
Which colorful body part did the Rolling Stones put on the cover of GRRR! in place of a gorilla’s own?|Tongue and lips|Spiky hair|Purple ears|Green eyes|Artist Walton Ford paired the band’s mouth logo with a giant gorilla.
Lady Gaga named her debut The Fame. What creature did she add to the title for her follow-up release?|Monster|Dragon|Unicorn|Mermaid|The Fame Monster included “Bad Romance” and “Telephone”.
`),
  ...cards('Albums', 'medium', `
A real inflatable pig broke loose during a Pink Floyd cover shoot. What building was it flying over?|A power station|A football stadium|A royal palace|A library|The pig escaped over Battersea Power Station and landed in a field in Kent.
Which band gave millions of people an unwanted surprise in their iTunes libraries in 2014?|U2|One Direction|Coldplay|Imagine Dragons|Apple released a special tool to remove Songs of Innocence after complaints.
What does the zipper on early copies of the Rolling Stones’ Sticky Fingers actually do?|Opens and closes|Plays a hidden song|Glows in the dark|Tunes a radio|The working zip could dent other records, so it was moved partway down for shipping.
What did Coldplay spin for the blurry cover photo on Parachutes?|A globe|A beach ball|An orange|A disco ball|The band captured the image with a disposable camera.
The cover of Drake’s Views makes him look tiny on top of which Toronto landmark?|CN Tower|Space Needle|Eiffel Tower|Empire State Building|The tower confirmed the seated figure was added digitally.
What kind of picture frames Taylor Swift’s face on the original US cover of 1989?|A Polaroid|An X-ray|A fresco|A passport stamp|The deluxe packages came with sets of collectible instant-photo prints.
Which album title did David Bowie represent with a single dark star on the cover?|Blackstar|Heroes|Low|Let’s Dance|The smaller star fragments below it spell BOWIE.
Look closely at the middle of the waveform on an Arctic Monkeys album cover. Which letters are hiding there?|AM|FM|DJ|UK|Those letters are both the album title and the band’s initials.
Which singer’s 2020 album title could be the feeling you get missing tomorrow?|Dua Lipa|Katy Perry|Rihanna|Lorde|Future Nostalgia mixed disco sounds with modern pop production.
What did Eminem put on the front of both Marshall Mathers LP albums?|His childhood home|A sports car|A giant cassette|His high school|The house was in Detroit, on Dresden Street.
`),
  ...cards('Albums', 'hard', `
Jack White hid a song on the paper label of Lazaretto. What other trick does side A pull?|It plays inside out|It needs two needles|It plays at 90 rpm|It has no grooves|The Ultra LP also features a spinning angel hologram.
What did Radiohead initially let fans pick when downloading In Rainbows in 2007?|The price|The running order|The album title|The last guitar solo|Fans could enter zero for a digital copy.
Which album cover casts Clash bassist Paul Simonon in the act of smashing his instrument?|London Calling|Combat Rock|Sandinista!|Give ’Em Enough Rope|Photographer Pennie Smith thought the iconic shot was too blurry.
What unusual item was packaged in early copies of the Velvet Underground’s debut with Nico?|A peelable banana|A paper crown|A miniature compass|A cinema ticket|Peeling Andy Warhol’s yellow sticker revealed a pink banana underneath.
What did the band Spiritualized make a special edition of their 1997 album look like?|Medicine packaging|A lunar map|A boarding pass|A cereal box|One edition held 12 miniature CDs, one per track, in blister packs.
Beck’s 2012 release Song Reader came without recordings. How did fans hear the songs?|Play the sheet music|Decode barcodes|Develop photos|Tune in at midnight|The package contained 20 compositions for listeners to perform themselves.
`),
  ...cards('Bands', 'easy', `
Which band would you get by combining the first letters of Agnetha, Björn, Benny and Anni-Frid?|ABBA|AC/DC|BTS|NSYNC|A Swedish seafood company already had that name and let the group use it.
Who was the famous mustached frontman of Queen at Live Aid?|Freddie Mercury|Elvis Presley|Prince|David Bowie|Queen packed six songs into a set of roughly 20 minutes.
Which boy band launched Harry Styles into pop stardom?|One Direction|Backstreet Boys|Take That|Westlife|The five members auditioned separately on The X Factor before forming a group.
Which city could claim all four Beatles as locally born lads?|Liverpool|New York|Paris|Sydney|The city’s airport now bears John Lennon’s name.
Fans of which group call themselves ARMY?|BTS|Metallica|The Beatles|Coldplay|The K-pop group debuted as a seven-member act in 2013.
What face shape would you make to copy the Rolling Stones’ famous red logo?|Stick your tongue out|Close both eyes|Puff out your cheeks|Wink|Designer John Pasche was still a student when Mick Jagger approached him.
Which rock band sounds like it could be named after a florist’s most dangerous bouquet?|Guns N’ Roses|Twisted Sister|Green Day|The Police|It combined parts of two earlier band names, Hollywood Rose and L.A. Guns.
Which group was Beyoncé in before going solo with “Crazy in Love”?|Destiny’s Child|Little Mix|Fifth Harmony|TLC|Her former bandmates joined her onstage at the 2013 Super Bowl halftime show.
Who would you find behind the drum kit in the Beatles’ classic lineup?|Ringo Starr|John Lennon|George Harrison|Paul McCartney|He was born Richard Starkey and collected rings.
Which trio of brothers features Nick, Joe and Kevin?|Jonas Brothers|Bee Gees|Hanson|The Beach Boys|They also have a younger brother, Franklin, outside the group.
Which group could a chef accidentally order by asking for spicy red vegetables?|Red Hot Chili Peppers|The Cranberries|The Smashing Pumpkins|The Black Eyed Peas|Bassist Flea’s real name is Michael Balzary.
Which band does Chris Martin front when he’s leading stadiums full of glowing wristbands?|Coldplay|Maroon 5|Oasis|Green Day|The wristbands can light up in coordinated patterns across the entire crowd.
Which band had a lead singer named Bono and a guitarist called The Edge?|U2|Green Day|Queen|Foo Fighters|The Edge’s actual name is David Evans.
What shape do dancers make with their arms first when they spell out “Y.M.C.A.” at a party?|A wide V overhead|A circle at the waist|An X across the chest|Two straight lines|The Village People hit has been getting crowds to act out letters for decades.
Which band name is also a way to write the two types of electrical current?|AC/DC|R.E.M.|UB40|BTS|The Young brothers’ sister spotted the letters on a sewing machine.
`),
  ...cards('Bands', 'medium', `
What instrument did Foo Fighters frontman Dave Grohl play in Nirvana?|Drums|Bass|Trumpet|Keyboards|He recorded most of the instruments on the first Foo Fighters album himself.
Which ex-Beatle later took flight with a band called Wings?|Paul McCartney|Ringo Starr|George Harrison|John Lennon|His wife Linda played keyboards and sang in the group.
The White Stripes kept their public look to red, white and what other color?|Black|Blue|Pink|Silver|Even the cover of Elephant sticks to their signature palette.
What did Brian May use as a guitar pick on many Queen recordings?|A coin|A shirt button|A bottle cap|A postage stamp|He favored a British sixpence for its serrated edge.
Which group shares its name with the eye movements associated with vivid dreams?|R.E.M.|Run-DMC|ELO|TLC|Singer Michael Stipe found the abbreviation while leafing through a dictionary.
What was the setting for the Beatles’ last public performance together in 1969?|An office rooftop|A football stadium|A subway platform|A private beach|They played from the roof of their company Apple Corps on Savile Row in London.
Which band’s drummer Phil Collins took over lead vocals after Peter Gabriel left?|Genesis|Journey|Fleetwood Mac|The Police|Collins helped audition other singers before taking the job.
Which rock band’s members became known for black-and-white face paint and giant platform boots?|Kiss|The Beach Boys|Eagles|Blur|They took off their makeup for a televised appearance on MTV in 1983.
What was unusual about the family ties of the four members of ABBA at the height of their fame?|They were two couples|They were quadruplets|All were cousins|All shared a father|Both couples married and later divorced.
Which band’s guitarists included both Eric Clapton and, later, Jimmy Page?|The Yardbirds|The Who|The Kinks|The Doors|Jeff Beck also passed through the band between their stints.
`),
  ...cards('Bands', 'hard', `
Which household name did the band formerly called On a Friday borrow from a Talking Heads song?|Radiohead|Oasis|Weezer|The Strokes|Their old name came from the day of their school rehearsals.
What inspired the name of the British band UB40?|An unemployment form|A submarine route|A radio frequency|A bus service|The band reproduced the British benefits card on its debut cover.
Before making disco history, which country did the Bee Gees’ Gibb family move to from England in 1958?|Australia|United States|Canada|New Zealand|The brothers started building their career in Queensland before returning to Britain.
Fleetwood Mac got both halves of its name from which two roles?|Drummer and bassist|Singer and guitarist|Producer and manager|Two keyboardists|Mick Fleetwood and John McVie were the rhythm section.
Which band borrowed its name from an Aldous Huxley book whose title mentions perception?|The Doors|The Kinks|The Who|The Animals|Huxley’s title The Doors of Perception was itself a reference to William Blake.
Why did Blink add 182 to its name in the 1990s?|A name clash|A new drum tempo|They had 182 songs|A flight number|The other Blink was an Irish pop band.
`),
  ...cards('Chart hits', 'easy', `
Which dance move made the whole world look like it was riding an invisible horse in 2012?|Gangnam Style|The Twist|The Macarena|The Floss|Psy named the song after a district of Seoul.
Which big-screen disaster sent Céline Dion’s “My Heart Will Go On” up the charts?|Titanic|Twister|Armageddon|Deep Impact|The recording used in the film came from an early demo session.
What item of rain gear did Rihanna turn into a massive 2007 hit with Jay-Z?|Umbrella|Poncho|Rain boots|Bucket hat|The song spent ten consecutive weeks at No. 1 in the UK.
Which Rihanna hit would make the best request for a DJ about to end the party early?|Don’t Stop the Music|Wake Me Up|Bad Romance|Rolling in the Deep|It samples a vocal hook from Michael Jackson’s “Wanna Be Startin’ Somethin’”.
Which Queen hit would make the most obvious victory song after you win this game?|We Are the Champions|Under Pressure|Radio Ga Ga|Bicycle Race|It originally came out on the same single as “We Will Rock You”.
What would you need to join Taylor Swift’s costume changes in the “Shake It Off” video?|A ballet tutu|A space suit|A chef’s hat|A snorkel|She also tries her hand at cheerleading and rhythmic gymnastics in the video.
Which artist made the moonwalk a TV sensation while performing “Billie Jean”?|Michael Jackson|Bruno Mars|Usher|Prince|The famous performance was taped for Motown’s 25th anniversary special.
Which musical greeting from Adele pairs neatly with Lionel Richie’s hit of the same name?|Hello|Good Morning|Hey Ya!|Welcome|Richie reached No. 1 in the US with his “Hello” more than 30 years before Adele.
Which Beyoncé hit famously came with a black-and-white video and a hand-twisting dance?|Single Ladies|Halo|Crazy in Love|Formation|The choreography drew inspiration from a 1969 routine by Bob Fosse.
What animal would best fit the jungle sound that gives a 2013 Katy Perry anthem its one-word title?|Lion|Duck|Mouse|Bee|The video for “Roar” puts the singer on an adventure after a plane crash.
Which singer’s 1994 Christmas hit finally made US No. 1 a quarter of a century later?|Mariah Carey|Britney Spears|Ariana Grande|Lady Gaga|“All I Want for Christmas Is You” first topped the US Hot 100 in 2019.
What dance usually involves putting your arms out, touching your head and ending with a jump turn?|Macarena|Moonwalk|Tango|Waltz|Los del Río’s hit took 14 weeks at the top of the US Hot 100 in 1996.
Which singer turned a breakup into a 2023 hit about buying her own flowers?|Miley Cyrus|Adele|Shania Twain|Billie Eilish|“Flowers” earned Cyrus her first Grammy win.
Which music star’s stage name sounds like Saturday and Sunday together?|The Weeknd|The Kid LAROI|Post Malone|Bad Bunny|The Canadian singer was born Abel Tesfaye.
What kind of ball did Miley Cyrus ride in the video for her 2013 chart-topper?|Wrecking ball|Disco ball|Beach ball|Football|It was her first US Hot 100 No. 1.
`),
  ...cards('Chart hits', 'medium', `
What gave “Running Up That Hill” a second chart life almost four decades after its release?|Stranger Things|A Bond film|A shampoo ad|The Olympics|Kate Bush finally took the UK No. 1 spot with the song in 2022.
Which OK Go song got a music video of four bandmates dancing on moving treadmills?|Here It Goes Again|Uptown Funk|Happy|Bad Guy|The band used eight treadmills to shoot the routine in one continuous take.
Which duo released “Get Lucky” with Pharrell Williams on vocals and Nile Rodgers on guitar?|Daft Punk|The Chainsmokers|Pet Shop Boys|Disclosure|Rodgers also played guitar on the disco classic “Le Freak”.
Which Swedish act got a second wave of fans through the musical Mamma Mia!?|ABBA|Roxette|Ace of Base|Aqua|The stage show opened in London in 1999, well before the movie.
What was the 24-hour video for Pharrell Williams’s “Happy” designed to show?|People dancing|A growing flower|A live orchestra|A train journey|The interactive version let you jump to the time of day you wanted to watch.
Which ABBA hit has a title that reads the same backward as forward, just like the band name?|SOS|Waterloo|Dancing Queen|Fernando|Rihanna also had a hit with those same three letters in 2006.
What instrument is at the center of the big riff in the White Stripes’ “Seven Nation Army”?|An electric guitar|A bass guitar|A bassoon|A double bass|Jack White used a pedal to send his guitar down an octave.
What would you be asking for at a filling station if you used the title of Daddy Yankee’s “Gasolina”?|Gasoline|A tire check|A car wash|Directions|The 2004 single helped carry reggaeton into mainstream clubs around the world.
Who did Eminem invite to sing the hook on his chart hit “Love the Way You Lie”?|Rihanna|Beyoncé|Lady Gaga|P!nk|Rihanna later put her own follow-up, Part II, on her album Loud.
Whose “Under Pressure” bass line returned in Vanilla Ice’s “Ice Ice Baby”?|Queen and David Bowie|ABBA and Cher|U2 and Green Day|Prince and Madonna|The two hits arrived nine years apart.
`),
  ...cards('Chart hits', 'hard', `
What makes “Tequila” by the Champs an easy karaoke pick if you forget lyrics?|One word to remember|Zero vocals|It’s ten seconds long|It’s just counting|The title is called out three times in the original recording.
Which artist made the same recording a US No. 1 in both 1960 and 1962 thanks to a dance craze?|Chubby Checker|Little Richard|Elvis Presley|Ray Charles|“The Twist” inspired dancers to turn their feet like they were putting out a cigarette.
What inspired the name of Nena’s hit “99 Luftballons”?|Balloons at a concert|A train platform|A bicycle race|A birthday cake|Guitarist Carlo Karges saw balloons released at a Rolling Stones show in West Berlin.
Which song was still called “Scrambled Eggs” while Paul McCartney was working out its words?|Yesterday|Let It Be|Hey Jude|Penny Lane|McCartney said he woke up with the melody already in his head.
Which of these songs was the first download-only single to top the UK singles chart?|Crazy|Poker Face|Clocks|Toxic|Gnarls Barkley hit No. 1 before the physical version went on sale in 2006.
What product helped give Nirvana’s “Smells Like Teen Spirit” its title?|Deodorant|Chewing gum|Orange soda|Shampoo|Kathleen Hanna wrote the name on Kurt Cobain’s wall. He initially missed the reference.
`),
  ...cards('Music', 'easy', `
A karaoke host hands you a microphone. Which part of the song are you expected to supply?|Lead vocals|Bass line|Drum solo|Lighting cues|Some karaoke machines can even change the pitch of the backing track to suit your voice.
A friend claims to play a mean air guitar. What instrument do you need to lend them?|Nothing|A ukulele|A banjo|A bass drum|Oulu in Finland has hosted an Air Guitar World Championships event since 1996.
A marching band hands you cymbals and a snare drum. What section have you joined?|Percussion|Strings|Woodwinds|Brass|A percussionist can play a whole collection of instruments in a single piece.
What does the DJ do when they “drop the beat” after a long electronic build-up?|Bring the rhythm in|Unplug the speakers|Cut the power|Cancel the show|A brief silence before a drop can make the return of the bass feel much bigger.
What do you call two singers sharing one song as a pair?|A duet|A solo|A trio|A quartet|The word comes from the Italian duetto.
Which of these would a pianist normally press with their feet?|Pedals|Strings|Music stand|Sheet music|The sustain pedal lets notes keep ringing after the fingers lift.
You have a bow, four strings and an instrument held beneath your chin. Which is it?|Violin|Cello|Harp|Mandolin|The bow traditionally uses hair from a horse’s tail.
What’s the name for that sudden piercing squeal when a microphone gets too close to a speaker?|Feedback|A remix|A key change|A fade-out|The microphone picks up its own amplified sound again and again.
What does a singer do in a lip-sync contest?|Mouth recorded vocals|Write sheet music|Tune a guitar|Conduct a choir|Some performers learn the backing parts too, switching between voices for comic effect.
A classic disco ball breaks light into tiny moving spots thanks to hundreds of what?|Small mirrors|Soap bubbles|Prisms full of water|Magnets|Early versions were already lighting up dance halls before the disco era.
Which gadget do you put on a vinyl record to start hearing the music?|A stylus|A tuning fork|A drum key|A guitar capo|The tip can be made from a tiny diamond.
A band introduces the next song as a “cover”. What are you about to hear?|Another act’s song|Only a drum roll|A weather forecast|The credits|Some covers become much bigger hits than the first recording.
What should you clap along to if you want to stay in time with a song?|The beat|The title|The key signature|The album art|A song running at 120 beats per minute gives you two beats every second.
Which instrument do you play by shaking a pair of seed-filled rattles?|Maracas|Bongos|Panpipes|Bagpipes|Traditional versions can be made from dried gourds.
What do you call the part of a concert when one guitarist steps forward to steal the show alone?|Solo|Chorus|Duet|Overture|A solo can be improvised on the spot, even in a song the band has played for years.
`),
  ...cards('Music', 'medium', `
Why do DJs sometimes wear headphones over just one ear?|To cue the next track|To block all sound|To amplify the bass|To change the key|One ear can follow the room while the other previews a track nobody else hears yet.
At a gig, what does the sound engineer mean by “the house”?|The audience area|The dressing room|The tour bus|The record label|The front-of-house desk mixes the sound that reaches the crowd.
What are you most likely to be asked to do in a silent disco?|Put on headphones|Take off your shoes|Hold your breath|Dance in the dark|Two people dancing together can be listening to completely different DJs.
A guitarist says a song is in drop D tuning. What did they usually change?|One string’s pitch|The body shape|The number of strings|The volume knob|The lowest string is dropped a whole step from E to D.
If you sing the same note an octave higher, what happens to its frequency?|It doubles|It halves|It triples|It stays the same|Concert A at 440 Hz becomes another A at 880 Hz.
What do the five black keys in one piano octave play by themselves?|A pentatonic scale|A major scale|A chromatic scale|A drum pattern|Try using only those notes to improvise over a backing track in F-sharp major.
In a song, which section usually provides a contrast before the last chorus?|Bridge|Intro|Count-in|Fade-out|A short bridge is sometimes called a middle eight.
What is a musician doing when they sight-read?|Playing unseen music|Tuning by ear|Copying a recording|Singing in a mirror|It asks your eyes to stay ahead of what your hands or voice are doing.
Which part of a standard six-string guitar gets shorter when you press down on a fret?|The vibrating length|The neck|The tuning peg|The sound hole|Halving the vibrating length raises the pitch by one octave.
A producer asks for a track’s stems. What should the artist send?|Groups of audio parts|The album artwork|The tour schedule|Broken drumsticks|Having vocals and drums separately makes it much easier to build a remix.
`),
  ...cards('Music', 'hard', `
Which machine gets an orchestral solo in a Leroy Anderson piece using its keys, carriage and bell?|A typewriter|A paper shredder|A rubber stamp|A fountain pen|The orchestra’s percussionist is usually the person who performs the typing.
How do you change the pitch of a timpani drum during an orchestral performance?|Press a pedal|Rotate the sticks|Close a valve|Strike the rim|The pedal changes the tension of the drumhead.
What odd instruction is printed in Erik Satie’s score for Vexations?|Repeat 840 times|Use one finger|Play underwater|Turn away to play|A team of pianists took over 18 hours to play the repetitions in New York in 1963.
A composer asks for col legno. What should the violinist use to strike the strings?|The wood of the bow|The bow hair|Their fingertips|A tuning peg|The Italian phrase means “with the wood”. It can create an eerie rattling sound.
What would a glass harmonica player most likely do with their fingers before a performance?|Wet them|Cover them in chalk|Tape them together|Put on wool gloves|Benjamin Franklin designed a version with spinning glass bowls in the 1760s.
Which instrument has a name that means “soft-loud” in Italian?|Pianoforte|Clarinet|Trombone|Viola|Its hammer action let players control volume through touch far more than a harpsichord could.
`),
  ...cards('Books', 'easy', `
If you open a book before the story starts, which page might say “To Mum, who believed in me”?|Dedication|Index|Glossary|Title page|A dedication can be as short as a single name or take up a whole page.
What’s a bookworm doing if you mean the human kind?|Reading a lot|Eating paper|Binding pages|Selling shelves|Real bookworms can be the larvae of beetles that tunnel through paper.
Which device did Amazon design especially for carrying a library in your bag?|Kindle|Echo Dot|Fire TV Stick|AirTag|The first version had a full physical keyboard below the screen.
An author is touring with a new memoir. What are you likely to hear about?|Their own experiences|A city’s street names|Cooking temperatures|Train schedules|A memoir often focuses on just one period or theme in the writer’s life.
You’d like to resume a novel where you left off without creasing the page. What goes between the pages?|Bookmark|Bookend|Spine|Paperweight|Some hardcovers come with a ribbon permanently attached to the binding.
Which edition of a novel could you finish with your eyes shut on a long flight?|Audiobook|Signed hardcover|Paperback|Large print|Some recordings use an entire cast to voice different parts.
A book club picks a whodunit. What will everyone be trying to figure out?|Who did the crime|How to bake bread|Where to travel|What to wear|The name is a playful spelling of a question you might ask a detective.
What are you getting if you buy a paperback instead of a hardcover?|A flexible cover|Blank pages|Only illustrations|A shorter story|Mass-market paperbacks helped make books cheap enough to sell at railway stations.
An author promises a trilogy. How many books should you leave space for?|Three|Two|Four|Five|The term was first used for sets of three ancient Greek tragedies.
If someone spoils a novel’s big twist in the group chat, what did they share?|A spoiler|A dedication|A footnote|An autograph|Some reading apps let reviewers hide spoilers until you tap to reveal them.
What would you mainly expect to find in a Guinness World Records book?|Record-breaking feats|Pub menus|Lists of castles|Sports schedules|The book began as a way to settle arguments in pubs.
Which comfort food gave a best-selling series of true stories its title when paired with “for the Soul”?|Chicken soup|Hot chocolate|Apple pie|Mashed potatoes|The series began with a collection of 101 stories in 1993.
What kind of book would be most useful if you needed to find Peru on a map?|Atlas|Thesaurus|Memoir|Anthology|Mapmaker Gerardus Mercator helped popularize this name for a book of maps.
Which part of a closed book usually faces you when it’s standing on a shelf?|Spine|Front cover|Title page|Back cover|Spines can be flat or rounded depending on the binding.
Which of these places is famous for lending books to the public for free?|Library|Auction house|Publishing house|Bookshop|Some public libraries also lend out musical instruments, tools and even cake pans.
`),
  ...cards('Books', 'medium', `
Where would you usually look for a book’s blurb when deciding whether to buy a paperback?|Back cover|Page 42|Last chapter|Footnotes|Humorist Gelett Burgess helped popularize “blurb” with a fake endorsement in 1907.
What do you call a printed book whose pages are in the right order but still have joined edges?|Unopened|Abridged|Illustrated|Out of print|Some older books needed a paper knife before their owners could read every page.
A publisher asks for a new ISBN. What does the S in those initials stand for?|Standard|Sales|Series|Stock|An International Standard Book Number can identify a particular edition and format.
A ghostwriter helped with a celebrity memoir. What did that person do?|Wrote in their voice|Designed the cover|Read it onstage|Printed the pages|A ghostwriter can contribute entire chapters without appearing on the cover.
A library labels a book 641.5 in the Dewey Decimal System. What’s probably inside?|Recipes|Poetry|Travel maps|Ghost stories|The broader 640 section deals with home and family management.
What is a “dog-ear” in a well-loved paperback?|A folded page corner|An author portrait|A torn cover|A handwritten review|The little folded triangle supposedly resembles a dog’s floppy ear.
What’s a prequel designed to tell you about?|Earlier events|The author’s tour|The final sequel|The reader’s opinions|A prequel comes out later even though its story takes place earlier.
Why might a publisher put a book out under a pen name?|To use another name|To hide half the text|To avoid page numbers|To remove the title|Samuel Clemens published his best-known work as Mark Twain.
You accidentally buy an abridged audiobook. What’s different about your copy?|It’s shortened|It plays backward|It has no narrator|It’s translated|An unabridged recording aims to include the full text.
A book collector gets excited about marginalia. What have they spotted?|Notes in the margins|Gold on the spine|An extra chapter|A second dust jacket|Some libraries preserve the penciled comments famous readers left in their own copies.
`),
  ...cards('Books', 'hard', `
Tiny pictures printed along a book’s page edges appear when you fan the pages. What is this art called?|Fore-edge painting|Marbling|Letterpress|Blind embossing|Some books hide two different scenes depending on which way you bend the pages.
A bibliophile buys a book in tête-bêche format. What happens when they flip it upside down?|A second book starts|The ink changes color|Page numbers vanish|The cover comes off|Two works share one binding, with a front cover at each end.
What did Gutenberg’s printing process let a printer rearrange and reuse for the next page?|Metal letters|Wooden bindings|Entire paper sheets|Ink signatures|Korean printers had used movable metal type centuries before Gutenberg’s European press.
What do collectors mean by a book’s “foxing”?|Brown spots on pages|A false title page|Secret annotations|A furry cover|It tends to appear on older paper, sometimes in clusters near the edges.
Which part of a book does the binder call a signature?|Folded pages|Author’s autograph|A publisher’s logo|A ribbon marker|Several signatures can be sewn together to create a book block.
What are you looking at if a book has a deckle edge?|Rough, uneven pages|A silver spine|A fabric bookmark|A curved cover|The rough edges come from traditional papermaking and are sometimes imitated deliberately.
`),
  ...cards('Literature', 'easy', `
Which playwright would you thank for Romeo and Juliet and Macbeth?|William Shakespeare|Charles Dickens|Mark Twain|Oscar Wilde|The first collected edition of his plays appeared seven years after he died.
In which country did Jane Austen set Pride and Prejudice?|England|Egypt|Japan|Brazil|She originally called the novel First Impressions.
Who wrote the famous diary while hiding in Amsterdam during World War II?|Anne Frank|Agatha Christie|Jane Austen|Virginia Woolf|She received the red-and-white checked diary for her thirteenth birthday.
An author begins “Once upon a time”. What type of story does that opening traditionally signal?|Fairy tale|Memoir|Recipe|Travel diary|The Turkish equivalent can be translated as “once there was, once there wasn’t”.
Which holiday does Dickens’s tale of three visiting spirits famously celebrate?|Christmas|Easter|Halloween|Valentine’s Day|The first printing of A Christmas Carol sold out before Christmas in 1843.
Which author made a name writing murder mysteries such as Murder on the Orient Express?|Agatha Christie|Jane Austen|Beatrix Potter|Louisa May Alcott|She worked in a hospital dispensary during the First World War.
What do you call a comparison like “as quiet as a mouse”?|Simile|Palindrome|Spoiler|Rhyme|A simile often uses “like” or “as” to connect two ideas.
Which of these words rhymes with “night” in a poem?|Kite|Knit|Note|Net|Rhyme depends on sound, so matching spelling is optional.
What do we call a story handed down by word of mouth across generations?|A folktale|A shopping list|A job posting|A timetable|Different tellers often give the same folktale surprisingly different endings.
A novelist ends a chapter with a door opening just a crack. What makes you turn the page?|A cliffhanger|A footnote|A dedication|A bibliography|Weekly serials used this trick to keep readers coming back for the next installment.
In which language was The Little Prince originally written?|French|Arabic|Danish|Russian|The first French and English editions were both published in New York in 1943.
What makes “wild winds whistle” an example of alliteration?|Matching first sounds|A question at the end|It mentions weather|It has three words|The tongue twister “Peter Piper” works the same way.
If someone writes an ode to pizza, what are they doing?|Praising it in verse|Listing its price|Banning it by law|Drawing an advert|The poet Pablo Neruda wrote odes to everyday foods including tomatoes and onions.
Which genre is the natural home for a novel about astronauts discovering a new galaxy?|Science fiction|Historical biography|Cookbook|Memoir|Works like those of H. G. Wells were once known as “scientific romances”.
Which novel’s title looks like a year someone might type into a time machine?|Nineteen Eighty-Four|Animal Farm|Great Expectations|War and Peace|George Orwell published it in 1949.
`),
  ...cards('Literature', 'medium', `
What challenge from Lord Byron helped Mary Shelley come up with the idea for Frankenstein?|Write a ghost story|Compose a love song|Invent a new language|Solve a murder puzzle|She was 18 when she began work on the story near Lake Geneva.
What did Lewis Carroll teach at Oxford when he wasn’t writing fantastical stories?|Mathematics|Music|Surgery|Painting|He published mathematics under his real name, Charles Lutwidge Dodgson.
Which profession did Arthur Conan Doyle train for before turning to detective fiction?|Doctor|Architect|Accountant|Chef|A medical teacher known for close observation helped inspire his detective stories.
Which epic poem is largely about a long journey home after the Trojan War?|The Odyssey|The Iliad|Paradise Lost|The Raven|Its title became an everyday English word for a long, eventful journey.
Which city was home to Shakespeare’s outdoor Globe Theatre?|London|Venice|Rome|Athens|A modern reconstruction opened near the original site in 1997.
If a poet writes a traditional English sonnet, how many lines do they need?|14|8|12|20|A Shakespearean sonnet usually ends with two rhyming lines.
The Brontë sisters first published under names that shared which surname?|Bell|Smith|Wood|Reed|Charlotte, Emily and Anne used Currer, Ellis and Acton to preserve their initials.
Which novelist worked in a factory pasting labels onto pots of shoe polish as a child?|Charles Dickens|Leo Tolstoy|J. R. R. Tolkien|Oscar Wilde|He was 12 when his father was sent to a debtors’ prison.
Which animal is the uninvited visitor in the title of Edgar Allan Poe’s famous poem?|Raven|Crow|Owl|Bat|Poe initially considered a parrot for its ability to imitate human speech.
What did the word “utopia” originally mean in the Greek wordplay of Thomas More’s title?|No place|Happy place|Free land|Secret city|It sounds like another Greek expression meaning “good place”.
`),
  ...cards('Literature', 'hard', `
Which single letter did Georges Perec avoid throughout the French novel La Disparition?|E|Z|Q|X|Gilbert Adair kept the same constraint when translating it into English as A Void.
Which writer’s 1969 novel was sold as loose sections in a box so readers could shuffle them?|B. S. Johnson|James Joyce|Italo Calvino|Kurt Vonnegut|Only the first and last parts of The Unfortunates have fixed positions.
The alternate route through Julio Cortázar’s Hopscotch sends readers to which chapter first?|Chapter 73|Chapter 1|Chapter 3|Chapter 99|Following this route, readers then jump all the way back to Chapter 1.
Which device did Samuel Richardson use to tell the story of his 1740 novel Pamela?|Letters|Court transcripts|Newspaper headlines|A single monologue|A novel told through letters is called an epistolary novel.
Which poet gave the world the expression “willing suspension of disbelief”?|S. T. Coleridge|John Keats|Walt Whitman|William Blake|He used the phrase in Biographia Literaria while discussing supernatural stories.
The 18th-century novel Tristram Shandy includes a page printed completely black. What does it mark?|A death|A solar eclipse|A printing mistake|The end of the book|Laurence Sterne also used a blank page to let readers supply their own portrait.
`),
  ...cards('Culture', 'easy', `
What do people in Spain traditionally try to eat in time with the twelve New Year’s Eve chimes?|Grapes|Olives|Strawberries|Almonds|Each grape is linked with good luck for one month of the coming year.
What gift do travelers often leave at Rome’s Trevi Fountain in hopes of returning to the city?|A coin|A pair of sunglasses|A postcard|A train ticket|The coins collected from the fountain help fund charitable work.
What colorful substance do friends traditionally toss at one another during Holi?|Powder|Pasta|Paintbrushes|Confetti cannons|The spring festival is also known as the Festival of Colors.
What do you light inside a traditional jack-o’-lantern to make its face glow?|A candle|An ice cube|A feather|A spoon|In Ireland and Scotland, people carved turnips long before pumpkins became the favorite.
Which city’s museum would you visit to see the Mona Lisa behind protective glass?|Paris|Madrid|London|Athens|The Louvre was a royal palace before it opened as a public museum.
Which artist spent years painting the ceiling of the Sistine Chapel?|Michelangelo|Rembrandt|Monet|Picasso|He stood on scaffolding and tilted his head back to paint the ceiling.
In which country would you join the traditional cherry blossom viewing parties called hanami?|Japan|Morocco|Greece|Peru|Blossom forecasts help people time their outdoor picnics.
What do children usually hope to find when a birthday piñata breaks open?|Sweets and treats|Homework|Laundry|Cooking utensils|Traditional Mexican star-shaped piñatas often have seven points.
What do people hang by the fireplace for small Christmas gifts in many English-speaking homes?|Stockings|Umbrellas|Belts|Neckties|Some families put an orange in the toe as a traditional treat.
What do many guests receive at Lunar New Year inside a lucky red envelope?|Money|Tea leaves|Postage stamps|A tiny umbrella|In Mandarin these envelopes are called hóngbāo.
Which event traditionally features a bouquet toss and a first dance?|Wedding reception|Graduation ceremony|Job interview|Parliamentary debate|Some couples now toss a second, smaller bouquet so they can keep the original.
Which dance style is most associated with pointe shoes and tutus?|Ballet|Breakdance|Salsa|Tap|The stiff box in a pointe shoe is often made from layers of fabric and paste.
Which annual event sees people dress up and ask neighbors for “trick or treat”?|Halloween|Valentine’s Day|New Year’s Day|April Fools’ Day|Earlier European traditions involved going door to door in costume and performing for food.
What’s traditionally hidden for children to hunt at Easter in many countries?|Eggs|Pinecones|Candles|Hats|The White House lawn has hosted a public Easter Egg Roll since 1878.
What would spectators in Venice expect to see people wearing for Carnival?|Elaborate masks|Ice skates|Diving suits|Football helmets|Some traditional Venetian masks were designed to let wearers eat while disguised.
`),
  ...cards('Culture', 'medium', `
In Denmark, what spice might friends shower you with if you’re unmarried on your 25th birthday?|Cinnamon|Paprika|Turmeric|Nutmeg|There’s a related pepper tradition at age 30.
Which color do people traditionally wear for good luck on New Year’s Eve in much of Brazil?|White|Purple|Orange|Brown|At the beach, some people jump over seven waves and make wishes.
Why might a Scottish New Year’s visitor bring coal to your door?|To wish you warmth|To ask for work|To end the party|To mark a wedding|The custom of the first guest crossing the threshold is known as first-footing.
During a Thai Songkran street celebration, what are you most likely to get covered in?|Water|Flour|Flower petals|Glitter|The water festivities have roots in rituals of cleansing for the new year.
Which country holds a famously muddy annual competition to carry a spouse over obstacles in Sonkajärvi?|Finland|France|Canada|Australia|The winners have traditionally received the carried partner’s weight in beer.
What is rolled down Cooper’s Hill in England as competitors chase after it?|A wheel of cheese|A whisky barrel|A pumpkin|A giant coin|The traditional cheese is Double Gloucester.
What do the dancers in the traditional Māori haka often do with their feet?|Stamp in unison|Balance on tiptoes|Tap ice skates|Stand on chairs|Haka can express welcome, grief, celebration and many other emotions.
What color flowers are the marigolds typically used to mark paths for Mexico’s Day of the Dead?|Orange|Blue|White|Purple|Their scent and bright petals are said to help guide spirits home.
Where did the first modern Oktoberfest begin as a celebration of a royal wedding?|Munich|Vienna|Berlin|Zurich|The original festivities in 1810 included a horse race.
An artist is working “en plein air”. Where have they put their easel?|Outdoors|In a cellar|Behind a screen|In a theater|Portable paint tubes helped make painting landscapes on location more convenient.
A Japanese maneki-neko figure raises a paw in a shop window. What is it doing?|Inviting good luck|Saying goodbye|Warning of rain|Asking for food|Its name translates to “beckoning cat”.
In the flamenco world, what’s a tablao?|A performance venue|A shoe buckle|A folding fan|A style of hat|The name comes from the wooden boards that help amplify footwork.
What does the French fashion term prêt-à-porter mean?|Ready to wear|Handmade|One of a kind|Made of silk|The term describes clothes made in standard sizes before the customer arrives.
Which city stages the arts festival called the Fringe each August alongside its international festival?|Edinburgh|Dublin|Amsterdam|Lisbon|It began in 1947 when eight theater companies turned up without invitations.
What are you meant to do with a Swedish fika break?|Chat over coffee|Run around the block|Dance in a circle|Take a silent exam|A cinnamon bun is a popular companion to the coffee.
`),
  ...cards('Culture', 'hard', `
Which city holds the annual Night of the Radishes, where vegetables become elaborate sculptures?|Oaxaca|Kyoto|Bruges|Seville|The Mexican carving competition is held on December 23.
Which material is applied to Indonesian batik cloth to stop the dye reaching parts of a design?|Wax|Salt water|Chalk dust|Charcoal|Artists can repeat the wax and dye stages to build up several colors.
What does the Japanese custom of shinrin-yoku invite you to do?|Be among trees|Take a cold shower|Paint a folding fan|Read poetry at dawn|The expression is usually translated as “forest bathing”.
What does an Italian opera audience mean when it calls out “bis”?|Do it again|Please be quiet|Play faster|Lower the lights|The word comes from Latin for “twice”.
What do guests at a traditional Cypriot money dance do with banknotes?|Pin them to clothes|Balance them on heads|Roll them downhill|Trade wallets|As the newlyweds dance, their outfits can disappear under strings of notes.
In the Czech Easter tradition, what are elaborately decorated eggs called?|Kraslice|Pierogi|Kroje|Koláče|Some designs use layers of beeswax to preserve patterns between dye baths.
Which city holds a festival where giant figures called ninots are put on display before most are burned?|Valencia|Florence|Lyon|Oslo|Visitors vote to save selected figures from the flames during Las Fallas.
What unusual gift do Catalans traditionally exchange alongside books on Sant Jordi’s Day?|Roses|Olives|Straw hats|Painted stones|Barcelona fills with book and flower stalls for the celebration on April 23.
During the Welsh Mari Lwyd custom, what might a visitor at your door be carrying?|A horse skull|A carved wooden spoon|A bundle of wheat|A giant paper star|The visitors and household may trade improvised verses before the party comes inside.
Which craft uses a wooden tool called a shuttle to pass thread back and forth?|Weaving|Glassblowing|Papermaking|Pottery|It carries the weft across the lengthwise threads called the warp.
What is the Mexican craft called papel picado made by cutting into intricate patterns?|Sheets of paper|Silver foil|Dried palm leaves|Animal hides|Skilled makers can cut many layers at once with chisels.
What were the models in artist Yves Klein’s Anthropometries famously used as?|Living paintbrushes|Human camera stands|Choir conductors|Pottery wheels|The models made prints on paper using the artist’s signature blue pigment.
Which art technique gives Georges Seurat’s best-known park scene a speckled surface?|Pointillism|Woodcut|Collage|Fresco|Small dots of different colors blend together when viewed from a distance.
What are the painted horses called Dala horses traditionally carved from in Sweden?|Wood|Soap|Ice|Ivory|The horses take their name from the Dalarna region.
What would a visitor bring to exchange at the Icelandic Christmas custom called Jólabókaflóð?|Books|Candles|Hand-knit socks|Chocolate coins|The name means “Christmas book flood”, after the rush of new titles before the holidays.
`),
  ...cards('General knowledge', 'easy', `
A pizza is cut into eight slices. If you grab three and a friend takes two, what fraction is left?|Three eighths|A quarter|Half|Five eighths|Five are gone and three remain. Sharing those last slices equally might be trickier.
A friend writes the word MOM in block capitals. Which other word also reads the same backward?|RADAR|MIRROR|PAPER|REEF|Words and phrases that read the same in both directions are called palindromes.
What color do you get when blue and yellow school paints mix in equal amounts?|Green|Purple|Orange|Pink|Pigments remove colors from reflected light, so mixing paint works differently from mixing lights.
A party starts at 11:30 p.m. and lasts an hour. When does it finish?|12:30 a.m.|12:30 p.m.|11:45 p.m.|1:30 a.m.|You spend half the party today and half tomorrow.
What does the little blue dot on most navigation apps usually show?|Your location|The nearest café|The weather|Your phone’s battery|A circle around the dot can indicate how uncertain the location is.
A pair of dice shows two sixes. What would a backgammon player call that roll?|Double six|Snake eyes|A straight|A flush|Backgammon gives you four moves of the same size when you roll doubles.
What should you put into airplane mode before your plane takes off?|Your phone|Your boarding pass|Your suitcase|Your passport|Wi-Fi can often be turned back on separately if the airline offers it.
Six guests clink their glasses, each pair just once. How many clinks would a microphone pick up?|15|6|30|36|It works out as five new partners for the first person, four for the next, then three, two and one.
What shape is a standard red STOP sign in most countries?|Octagon|Triangle|Square|Circle|Its eight sides make it easy to recognize even when snow covers the words.
What are you most likely to find inside an unopened fortune cookie?|A slip of paper|A playing card|A tea bag|A sugar cube|The paper goes in while the thin cookie is still warm enough to fold.
How many wheels does a unicycle have when it’s ready for a circus act?|One|Two|Three|Four|Uni comes from a Latin word meaning “one”.
Which classic party game challenges you to put a hand on one colored spot and a foot on another?|Twister|Bingo|Dominoes|Chess|A spinner tells players which hand or foot to move and the color to reach for.
What’s missing from a standard deck of cards if you have clubs, diamonds and hearts but no fourth suit?|Spades|Stars|Crowns|Moons|Each of the four suits contains 13 cards, counting the ace.
What do you call a photo you take of yourself with your phone?|Selfie|Landscape|Panorama only|Still life|Oxford Dictionaries chose selfie as its Word of the Year in 2013.
A baker promises a baker’s dozen of cupcakes. How many guests can get one each?|13|10|12|14|The extra item gave bakers a safety margin when bread was sold under strict weight rules.
`),
  ...cards('General knowledge', 'medium', `
Why is the small arrow beside the fuel-pump symbol on many car dashboards handy?|Marks the fuel side|Points north|Warns of oil leaks|Shows the fast lane|It saves you from guessing which way to pull up in a rental car.
What did a typist named Bette Nesmith Graham invent after watching sign painters cover mistakes?|Correction fluid|Carbon paper|A pencil sharpener|A ballpoint pen|She mixed her first batches of the paint-like liquid at home.
Why does a classic glass ketchup bottle work better after a good shake?|Ketchup flows better|The glass expands|The sugar melts|More gas dissolves|Ketchup gets less thick when you put it under stress. Scientists call this shear thinning.
What does the lowercase “i” in the name of the original iMac stand for in its main selling point?|Internet|Ink|Infrared|Invoice|Steve Jobs also listed individual, instruct, inform and inspire at its launch.
What do the brass-colored bands around a traditional pencil eraser hold together?|Eraser and pencil|Two layers of lead|Graphite and paint|Wood and paper|That little metal collar is called a ferrule.
What was the first product scanned at a US supermarket checkout using a UPC barcode?|Chewing gum|Orange juice|Chocolate|Toothpaste|A pack of Wrigley’s Juicy Fruit made checkout history in Ohio in 1974.
When you pop a champagne cork, what pushes the stopper out of the bottle?|Carbon dioxide|Helium|Steam|Nitrogen|The pressure inside a champagne bottle can exceed twice that in a car tire.
Why does the top of a soda can have a tiny rivet next to the opening?|Hold the tab in place|To mark the fill line|To let out gas|To add a flavor|The rivet is formed from the lid’s own metal, keeping the can sealed.
What’s the familiar loop on the back of a button-down shirt collar area often called?|Locker loop|Halo stitch|Pocket hook|Tail strap|The loop lets you hang the shirt without a clothes hanger.
At a standard British pub, you order a pint. Compared with a US liquid pint, what do you get?|More liquid|Less liquid|Exactly the same|Half as much|An imperial pint is about 568 mL, compared with about 473 mL in a US liquid pint.
Which household machine used to be marketed as a time-saver under the name “Radarange”?|Microwave oven|Vacuum cleaner|Dishwasher|Electric iron|Early commercial models were roughly the height of a person.
Which finger do you normally use to hit the space bar in traditional touch typing?|Thumb|Index finger|Ring finger|Little finger|Using a thumb frees the other fingers to stay near the letter keys.
What does the letter K mean when someone describes a crowd as “10K people”?|Thousand|Hundred|Million|Dozen|It comes from kilo, the same prefix used in kilogram and kilometer.
If you’re using a French AZERTY keyboard, which key sits where Q is on a US QWERTY keyboard?|A|Z|W|X|Both layouts get their names from the first six letters of the top letter row.
Why does a roly-poly toy pop back up after you knock it over?|Heavy base|Tiny parachute|A battery-powered fan|A gyroscope|Tilting the toy lifts its center of mass, so gravity pulls it upright again.
`),
  ...cards('General knowledge', 'hard', `
What’s the small circular patch of grass in the middle of a roundabout called in traffic engineering?|Central island|Median strip|Shoulder|Chicane|The raised apron around some islands gives large vehicles extra room to turn.
What is a “punt” if you’re talking about a bottle of wine?|The dip in the base|Foil over the cork|The label seam|The cork’s top|A deeper punt alone tells you very little about the quality of the wine.
In a hotel, what was the original practical point of a revolving entrance door?|Limit drafts|Count guests|Slow down deliveries|Clean shoe soles|The rotating panels let people pass while limiting the exchange of indoor and outdoor air.
What does a typographer call the space enclosed inside the letter O?|Counter|Bowl|Stem|Ascender|A lowercase e also has a counter, even though its shape is different.
What material was used for the case of the first working computer mouse?|Wood|Rubber|Glass|Aluminum|Bill English built the prototype with two wheels to measure movement.
A waiter brings you an amuse-bouche. What’s its French name promising to amuse?|Your mouth|Your eyes|Your wallet|Your host|It’s usually a bite-sized surprise from the chef before the main meal.
What was a “paternoster” in early office buildings, with open compartments that never stopped moving?|A looping elevator|A paper shredder|A mail chute|A rotary fan|The cabins move slowly in a continuous loop, up one side of the shaft and down the other.
What was the name of the first human-made object to travel beyond the solar wind’s heliopause?|Voyager 1|Sputnik 1|Pioneer 10|Apollo 11|It crossed that boundary in 2012, about 35 years after launch.
Without using “and”, which letter first appears at 1,000 as you spell out English counting numbers?|A|E|T|O|From one to nine hundred ninety-nine there’s no A. Then along comes one thousand.
Which country issued the Penny Black, the first adhesive postage stamp used in a public postal system?|United Kingdom|United States|France|Italy|It went on sale in 1840 with a profile portrait of Queen Victoria.
What’s the small knob on the side of a wristwatch used for setting the time called?|Crown|Bezel|Lug|Clasp|A screw-down version can help keep water out when it’s secured.
What part of a standard wooden barrel does a cooper call a stave?|A curved wooden plank|A metal hoop|The stopper|The small hole|A cooper shapes the staves so the assembled barrel can hold liquid.
Which snack’s tubular container was patented by chemist Fred Baur to protect a stack of curved chips?|Pringles|Doritos|Cheetos|Fritos|The curved chips nest tightly and their shape is called a hyperbolic paraboloid.
A restaurant’s “86” list is getting longer. What belongs on it?|Unavailable dishes|Regular customers|Daily discounts|Table reservations|In American restaurant slang, to eighty-six something can mean to take it off the menu.
What do the letters YKK on millions of zippers identify?|The manufacturer|The zipper length|The type of metal|A washing instruction|They come from Yoshida Kōgyō Kabushikigaisha, the Japanese company’s former name.
`),
  ...cards('Albums', 'medium', `
What did artist Sølve Sundsbø scan to create the cover image used on A Rush of Blood to the Head?|A human head|A stadium|A city skyline|A shell|The image began as a fashion magazine project before Coldplay picked it up.
What’s unusual about the living room Harry Styles stands in on the cover of Harry’s House?|It’s upside down|It’s underwater|It’s full of mirrors|It’s made of ice|Look up toward the ceiling to find the sofa.
Which famous hotel is lit up on the front of the Eagles’ Hotel California?|Beverly Hills Hotel|The Ritz Paris|The Plaza|Burj Al Arab|The picture was shot at sunset from a cherry picker across the street.
Some CD copies of Katy Perry’s Teenage Dream came with what extra surprise for your nose?|Cotton candy scent|Fresh coffee scent|Pine scent|Peppermint scent|The music video for “California Gurls” also put Perry in a world of sweets.
What did Lil Wayne add to the childhood portrait on his Tha Carter III cover?|Face tattoos|A fake moustache|A graduation cap|A large crown|He revisited the idea with a cap and gown on the cover of Tha Carter IV.
`),
  ...cards('Albums', 'hard', `
Which rock band’s debut sleeve shows the Hindenburg airship?|Led Zeppelin|Deep Purple|Black Sabbath|The Who|The band’s name came from a joke about a proposed group going down like a lead balloon.
Which album’s cover features the radio waves of a spinning star repeated in white against black?|Unknown Pleasures|Closer|Disintegration|London Calling|Joy Division’s artwork uses stacked traces of signals from a pulsar.
Which reptile hides in the lower right corner of the cover of Metallica’s 1991 Black Album?|A snake|A lizard|A turtle|A crocodile|The image echoes the coiled rattlesnake on the Gadsden flag.
Which Miles Davis album takes its title from a color and opens with the track “So What”?|Kind of Blue|Blue Train|The Black Saint|Green River|The musicians had only brief sketches of the music when they arrived to record it.
What animals are the Beach Boys feeding on the cover of Pet Sounds?|Goats|Penguins|Tigers|Zebras|The animals lived in the petting area at the San Diego Zoo.
Blind Melon put a little girl in a bee costume on its debut cover. Whose relative was she?|The drummer’s sister|The manager’s mother|The singer’s daughter|The bassist’s aunt|A different girl in a similar costume starred in the “No Rain” video.
What was hidden after a long silence on many CD copies of Nirvana’s Nevermind?|An extra song|A band interview|A weather report|A telephone number|A mastering error left the hidden song “Endless, Nameless” off the first pressing.
What could fans use to bring color to the inner sleeve of Led Zeppelin’s In Through the Out Door?|Water|Sunlight|A freezer|A magnet|Brushing water on the black-and-white drawing activated hidden pigments.
The title of Fiona Apple’s second album is so long fans shorten it to When the Pawn. What is the full title?|A poem|A street address|A grocery list|A train timetable|The title runs to 90 words and fills the album’s front cover.
`),
  ...cards('Bands', 'medium', `
Which half of Wham! went on to wear a famous leather jacket and play guitar in the “Faith” video?|George Michael|Andrew Ridgeley|Boy George|Billy Idol|Wham! played their farewell concert at Wembley Stadium in 1986.
Which member of the Police got a stage name from a striped sweater that made him look like a bee?|Sting|Bono|Flea|Slash|His birth name is Gordon Sumner.
Which singer went from a 2009 American Idol finalist to fronting Queen on tour?|Adam Lambert|Harry Styles|Justin Bieber|Bruno Mars|He first performed with Brian May and Roger Taylor during the TV show’s finale.
Which group’s four members are named Jisoo, Lisa, Jennie and Rosé?|BLACKPINK|Little Mix|Fifth Harmony|Destiny’s Child|They became the first K-pop act to headline Coachella.
Which American rock group was named after a term pilots used for mysterious lights in the sky?|Foo Fighters|Eagles|The Killers|Green Day|Dave Grohl came across the term while reading about unidentified flying objects.
`),
  ...cards('Bands', 'hard', `
What did Pink Floyd members Roger Waters, Nick Mason and Richard Wright all study in London?|Architecture|Fashion|Medicine|Philosophy|The three future rock stars met at Regent Street Polytechnic.
Depeche Mode took its name from a French magazine. What did that magazine cover?|Fashion|Motoring|Cooking|Football|Vocalist Dave Gahan spotted the title and suggested it as a new band name.
Which rock band began with an advertisement placed by teenage drummer Larry Mullen Jr. at his school?|U2|The Smiths|Oasis|The Cure|The first rehearsal took place at the Mullen family home in Dublin.
What facial feature did both guitarists sport that ZZ Top’s drummer Frank Beard famously lacked?|A long beard|A pointed goatee|A pencil moustache|A pierced eyebrow|Drummer Frank Beard usually wore a moustache alongside his very bearded bandmates.
What did Joey Santiago reportedly consult to pick the name of the Pixies?|A dictionary|A cookbook|An atlas|A phone book|He liked the way the word looked and the idea of mischievous little creatures.
Which band included two members who went on to make music videos as the duo Godley & Creme?|10cc|Roxy Music|Duran Duran|The Human League|They directed the music video for the Police’s “Every Breath You Take”.
What did Black Sabbath guitarist Tony Iommi fashion from a melted plastic bottle after a factory accident?|Fingertip caps|Picks|Tuning pegs|A guitar strap|He also used lighter strings to make fretting notes easier.
Which Talking Heads musician also wrote a book about exploring cities by bicycle?|David Byrne|Tina Weymouth|Chris Frantz|Jerry Harrison|Bicycle Diaries describes rides through cities including Berlin and Buenos Aires.
Which band spent its early days playing for hours on end in Hamburg clubs before it made it big back home?|The Beatles|The Clash|Oasis|Blur|Stints in Germany helped the Liverpool group build a huge live repertoire.
`),
  ...cards('Chart hits', 'medium', `
Who rode from country into pop by joining Lil Nas X on the “Old Town Road” remix?|Billy Ray Cyrus|Garth Brooks|Willie Nelson|Keith Urban|The remix helped the song spend a record-breaking 19 consecutive weeks atop the US Hot 100.
What snack did Kelis turn into a hit that inspired countless diner jokes in 2003?|Milkshake|Ice cream|Doughnut|Waffle|The Neptunes produced the track, which earned a Grammy nomination.
What was “Mambo No. 5” before Lou Bega added a long list of names to it?|A dance instrumental|An opera|A radio soap|A football chant|Cuban bandleader Pérez Prado recorded the original version in 1949.
What kind of retro TV show do two masked performers invade in the “Cheap Thrills” lyric video?|Dance contest|Cooking show|Weather forecast|Sports broadcast|The black-and-white video accompanied Sia’s collaboration with Sean Paul.
Which company pulled a Madonna commercial after her “Like a Prayer” video caused a stir?|Pepsi|Nike|McDonald’s|Ford|The ad and the music video used the same song but had very different stories.
`),
  ...cards('Chart hits', 'hard', `
Whose voice did Mark Ronson pair with a horn section for his cover of the Zutons’ “Valerie”?|Amy Winehouse|Duffy|Lily Allen|Adele|The Zutons’ original was written about a makeup artist in Florida.
What everyday object became part of the percussion on the opening of Pink Floyd’s “Money”?|A cash register|An alarm clock|A kettle|A typewriter|Roger Waters assembled a tape loop using recordings of coins and other money sounds.
Who dances through an empty hotel in Spike Jonze’s award-winning 2001 Fatboy Slim music video?|Christopher Walken|Jeff Goldblum|Bill Murray|Kevin Bacon|Walken had trained as a dancer before becoming known for his screen roles.
What does the Verve’s Richard Ashcroft keep doing in the video for “Bitter Sweet Symphony”?|Walking straight on|Dancing backward|Jumping on cars|Riding a unicycle|The singer walked along a real East London pavement for the clip.
Which surprise guest plays the guitar solo on Michael Jackson’s “Beat It”?|Eddie Van Halen|Eric Clapton|Prince|Carlos Santana|He recorded his contribution without charging a fee.
What distinctive everyday sound kicks off the Beatles’ recording of “Back in the U.S.S.R.”?|A jet aircraft|A ringing phone|A baseball crowd|A doorbell|Aircraft noises also return at the end of the song.
Why did Don McLean’s “American Pie” occupy both sides of the original US single?|The track was so long|It had two languages|One side was a demo|It had two endings|The full song lasts more than eight minutes.
Which artist recorded the hit “Paper Planes” using a sample of the Clash’s “Straight to Hell”?|M.I.A.|Nelly Furtado|Gwen Stefani|Nicki Minaj|The song featured in the trailer for the film Pineapple Express.
Which group first released “Nothing Compares 2 U” before Sinéad O’Connor’s hit?|The Family|The Time|The Revolution|Vanity 6|Prince wrote the song for the group’s self-titled 1985 album.
`),
  ...cards('Music', 'medium', `
When a drummer plays a hi-hat, what two objects can they bring together with a foot pedal?|A pair of cymbals|Two sticks|Two chimes|A pair of snare drums|Hold the pedal down for a tight click or open it up for a longer splash.
Why might a singer ask for a song to be moved down a key or two at karaoke?|To reach high notes|To add extra verses|To shorten the song|To change the tempo|Changing key moves all the pitches together, keeping the melody’s shape.
What does the lead singer want when they hold out a microphone to the crowd for a call-and-response?|A sung reply|Silence|A phone number|A costume change|The same back-and-forth pattern can also be played by two instruments.
What happens to the pitch of a sound as a tape recording is played faster?|It rises|It falls|It stays the same|It disappears|Double the playback speed and the notes rise by an octave.
What sort of piano would you expect to hear in a saloon if its keys seemed to play themselves?|Player piano|Toy piano|Prepared piano|Electric organ|Classic models read holes punched into a roll of paper.
`),
  ...cards('Music', 'hard', `
What is the long curved tube called that connects a bassoon reed to its wooden body?|Bocal|Mute|Crook key|Tailpiece|Bassoonists sometimes switch these metal tubes to adjust the instrument’s response.
Which composer asked musicians to leave the stage one by one in the Farewell Symphony?|Joseph Haydn|Franz Schubert|Johann Strauss II|Gustav Mahler|It’s said to have been a hint to his employer that the musicians wanted to go home.
Why might a pianist place screws or bits of rubber between a grand piano’s strings?|Change its tone|Speed up the music|Fix sticky keys|Keep it in tune|John Cage used this “prepared piano” technique to make one player sound like a percussion group.
Which brass instrument did Louis Armstrong play before switching to the trumpet?|Cornet|Tuba|French horn|Sousaphone|He learned it while living at a children’s home in New Orleans.
How does an orchestral percussionist make a lion’s roar drum growl?|Pull on a cord|Blow across a hole|Strike two plates|Spin a handle|The animal sound comes from friction on a cord that runs through the drumhead.
What does “rubato” let a pianist bend while performing a melody?|The timing|The tuning pins|The keyboard|The written key|The Italian word means “stolen”, as though time could be borrowed from nearby beats.
What event inspired Handel to write Music for the Royal Fireworks?|A peace celebration|A coronation|A wedding|A comet sighting|A London rehearsal in 1749 drew so many spectators that traffic jammed on London Bridge.
Which voice quality do singers create with especially slow, sometimes irregular vocal-fold pulses?|Vocal fry|Falsetto|Whistle register|Vibrato|It can sound a bit like a door creaking slowly open.
How should a musician respond to the instruction “D.C. al Fine” on sheet music?|Restart, play to Fine|Turn to the last page|Repeat one note|Play a drum fill|D.C. stands for da capo, Italian for “from the head”.
`),
  ...cards('Books', 'medium', `
A reviewer calls a book a doorstopper. What should you expect to carry home?|A very thick book|A tiny booklet|A book with a lock|A signed photograph|The joke is that the book weighs enough to prop open a door.
Which side is the spine usually on when you look at the front cover of an Arabic book?|Right|Left|Top|Bottom|The binding matches the direction of the writing, which runs right to left.
Your friend has written a novel for NaNoWriMo. In which month was the challenge traditionally held?|November|January|June|September|The original challenge was to write 50,000 words within a single month.
A reader posts a photo of a towering “TBR pile”. What do those letters mean to book lovers?|To be read|Titles being returned|Total books reviewed|To be recycled|The stack can keep growing even while you’re finishing one book a week.
What’s special about a novel marketed as a “standalone” in the middle of a long series?|It can be read alone|It has only one page|It comes with a stand|It’s all one chapter|The plot is meant to make sense even if you have missed every earlier installment.
`),
  ...cards('Books', 'hard', `
Why might an antiquarian bookseller use the abbreviation “ex-lib” in a listing?|Former library copy|Extra illustrations|Missing last chapter|An author’s signature|Look for a stamp, a card pocket or a call number on the spine.
Which of these is a “leaf” in a bookbinder’s workshop?|Two pages on a sheet|A loose thread|A gilded title|An entire volume|The front and back faces of a leaf are called recto and verso.
What does a bookbinder do when they “tool” the cover of a leather book?|Stamp a design|Count the pages|Wash it in water|Punch stitching holes|Gold tooling uses heated tools to press gold leaf into the leather.
What was the original material behind the word “vellum” in a medieval book?|Calfskin|Palm leaves|Cotton|Birch bark|It’s a fine form of parchment. Modern paper sold as vellum can be plant-based.
What is a “catchword” at the foot of a page in an early printed book?|Next page’s opening|Printer’s surname|Price of the book|Chapter summary|It helped readers and binders check that the pages were in the right order.
What did a medieval rubricator usually add to a manuscript?|Red headings|Leather straps|Page corners|A metal lock|The job title comes from the Latin ruber, meaning red.
What do you call a specially made box with one open side that protects a deluxe book?|Slipcase|Colophon|Gutter|Frontispiece|The open side usually leaves the book’s spine visible.
What’s unusual about a book with a dos-à-dos binding?|Shared cover board|It folds into a hat|It has four spines|It lacks a back cover|The books face opposite ways with their spines on opposite sides.
When historians call a European printed book an incunable, what’s the cutoff date for printing?|End of 1500|End of 1600|End of 1700|End of 1800|The Latin root refers to a cradle, in this case the infancy of European printing.
`),
  ...cards('Literature', 'medium', `
How many novels did Oscar Wilde publish during his lifetime?|One|Four|Seven|Twelve|He wrote several celebrated plays but The Picture of Dorian Gray was his only published novel.
What sort of poem is famous for a five-line AABBA rhyme pattern and a punchline?|Limerick|Haiku|Sonnet|Epic|Its name is shared with a city in Ireland.
Where does F. Scott Fitzgerald set the lavish house parties in The Great Gatsby?|Long Island|Miami Beach|Beverly Hills|New Orleans|He had lived in Great Neck, New York, before writing the book.
How long did Jules Verne give his globe-trotting travelers to make it around the world in his novel’s title?|80 days|100 days|40 days|365 days|Journalist Nellie Bly later made the trip in just 72 days.
Where would you usually see a playwright’s instructions to actors on how to enter or exit?|Stage directions|Ticket stubs|Curtain calls|Press reviews|One famous Shakespeare direction calls for an actor to exit pursued by a bear.
`),
  ...cards('Literature', 'hard', `
What desk did Ian Fleming run at The Sunday Times before publishing his spy novels?|Foreign news|Restaurant reviews|Children’s puzzles|Sports scores|His work for the paper allowed him an annual stretch of writing time in Jamaica.
Which poet wrote The Waste Land while working at a London bank?|T. S. Eliot|Ezra Pound|W. B. Yeats|Robert Frost|He worked at Lloyds Bank before moving into publishing.
What structure did author George Orwell compare good prose to in his essay “Why I Write”?|A window pane|A spiral staircase|A garden wall|A lighthouse|The comparison suggests that readers should be able to see through the writing to its subject.
What unusual constraint did French writer Raymond Queneau impose in Exercises in Style?|One tale, 99 ways|One word per page|Every sentence rhymes|No letter A|The basic incident involves a passenger on a crowded Paris bus.
Which author wrote at a tall desk early in her career, much like her painter sister working at an easel?|Virginia Woolf|Jane Austen|Emily Brontë|George Eliot|Her sister Vanessa Bell later designed covers for several of Woolf’s books.
Which literary term describes a story that begins in the middle of the action?|In medias res|Deus ex machina|Carpe diem|Tabula rasa|The Latin phrase means “into the middle of things”.
Which Nobel Prize poet’s birth name was Ricardo Eliécer Neftalí Reyes Basoalto?|Pablo Neruda|Rudyard Kipling|W. B. Yeats|T. S. Eliot|The Chilean poet took his pen name as a teenager and later made it his legal name.
What did Marcel Proust line the walls of his Paris bedroom with to soften noise while he wrote?|Cork|Lead|Silk|Marble|The room has been reconstructed at the Musée Carnavalet in Paris.
Which city was the setting for Thomas Mann’s tale of four generations of the Buddenbrook family?|Lübeck|Prague|Zurich|Vienna|The author drew on the experience of his own merchant family in the Baltic port city.
`),
]
