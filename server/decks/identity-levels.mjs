// Everyone gets a different identity, so a name that only fans know is bad
// luck for one person. A mixed deal leaves these until the rest run out.
// Choosing one of these categories still deals from it straight away.
const specialist = new Set(['Film Directors', 'Olympians'])

export const lesserKnown = new Set([
  'Marie Tharp', 'Benjamin Banneker', 'Hypatia', 'William Herschel', 'Tycho Brahe', 'Barbara McClintock', 'Lise Meitner', 'Mary Anning',
  'Srinivasa Ramanujan', 'Carl Friedrich Gauss', 'John Dalton', 'André-Marie Ampère', 'Edward Jenner', 'Eli Whitney', 'Rachel Carson',
  'Alexander von Humboldt', 'Katherine Johnson', 'Margaret Hamilton', 'Grace Hopper', 'Linus Torvalds', 'Dian Fossey',
  'Toussaint Louverture', 'Hatshepsut', 'Emmeline Pankhurst', 'Haile Selassie', 'Ashoka', 'Zheng He', 'Hannibal Barca',
  'Jonas Vingegaard', 'Tadej Pogačar', 'Allyson Felix', 'Sha’Carri Richardson', 'Shelly-Ann Fraser-Pryce', 'Armand Duplantis',
  'Katie Ledecky', 'Eliud Kipchoge', 'Connor McDavid', 'Rohit Sharma', 'Shane Warne', 'Aaron Judge', 'Joe Montana',
  'Alexia Putellas', 'Aitana Bonmatí', 'Sam Kerr', 'Domantas Sabonis', 'Shai Gilgeous-Alexander', 'Jaylen Brown', 'Draymond Green',
  'Hoyeon Jung', 'Taraji P. Henson', 'Hannah Waddingham', 'Edie Falco', 'Ty Burrell', 'Irrfan Khan', 'Donnie Yen', 'Song Kang-ho',
  'Zedd', 'Kygo', 'Steve Aoki', 'Georges Seurat', 'Keith Haring', 'Ansel Adams', 'Annie Leibovitz', 'Marcel Duchamp', 'Chinua Achebe',
  'Isabel Allende', 'Kazuo Ishiguro', 'Rabindranath Tagore', 'Pablo Neruda', 'Anansi', 'Marques Brownlee', 'Emma Chamberlain',
  'Hephaestus', 'Osiris', 'Horus', 'Freya', 'Gilgamesh', 'Quetzalcoatl',
])

export const isWidelyKnown = ({ name, category }) => !specialist.has(category) && !lesserKnown.has(name)
