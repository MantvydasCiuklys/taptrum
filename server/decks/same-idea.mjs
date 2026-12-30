// Different words for one thing, so In Sync counts them as the same answer.
// Each row is one idea, written without spaces, accents or capitals. Leave out
// words that mean something else in another country, such as chips or football.
export const ideas = [
  ['mom', 'mum', 'mother', 'mommy', 'mummy'], ['dad', 'father', 'daddy'],
  ['grandma', 'grandmother', 'granny', 'nana', 'gran'], ['grandpa', 'grandfather', 'granddad', 'grandad'],
  ['kid', 'child', 'children'], ['police', 'policeman', 'policeofficer', 'cop'],
  ['christmas', 'xmas'], ['newyear', 'newyearseve', 'newyearsday', 'nye'],
  ['usa', 'us', 'america', 'unitedstates', 'unitedstatesofamerica'],
  ['uk', 'unitedkingdom', 'greatbritain', 'britain'], ['newyork', 'newyorkcity', 'nyc', 'ny'], ['losangeles', 'la'],
  ['movie', 'film'], ['photo', 'photograph', 'picture', 'pic'], ['tv', 'television', 'telly'],
  ['phone', 'mobile', 'mobilephone', 'cellphone', 'smartphone', 'iphone', 'telephone'], ['charger', 'phonecharger'],
  ['laptop', 'computer', 'pc'], ['remote', 'remotecontrol', 'tvremote'],
  ['candy', 'sweets', 'sweet'], ['soda', 'softdrink', 'fizzydrink'], ['coke', 'cocacola', 'cola'],
  ['veggies', 'vegetables', 'veg'], ['fries', 'frenchfries'], ['pepperoni', 'pepperonipizza'],
  ['autumn', 'fall'], ['vacation', 'holiday'], ['present', 'gift'], ['trash', 'garbage', 'rubbish'],
  ['trashcan', 'garbagecan', 'rubbishbin', 'bin'], ['pajamas', 'pjs'], ['sneakers', 'trainers'], ['sweater', 'jumper', 'pullover'],
  ['swimsuit', 'bathingsuit', 'swimmingsuit', 'swimwear'], ['sunscreen', 'suncream', 'suntanlotion', 'sunblock'],
  ['glasses', 'eyeglasses', 'spectacles'], ['sunglasses', 'shades'], ['umbrella', 'brolly'], ['raincoat', 'rainjacket'],
  ['toilet', 'loo', 'wc'], ['toiletpaper', 'looroll', 'toiletroll'], ['couch', 'sofa', 'settee'],
  ['blanket', 'duvet', 'comforter'], ['tap', 'faucet'], ['flashlight', 'torch'], ['cutlery', 'silverware'],
  ['subway', 'metro', 'underground'], ['truck', 'lorry'], ['car', 'automobile'], ['gas', 'gasoline', 'petrol'],
  ['cat', 'kitty', 'kitten'], ['dog', 'puppy', 'doggy'], ['rabbit', 'bunny'], ['bee', 'bumblebee', 'honeybee'], ['money', 'cash'],
  ['exam', 'test'], ['doctor', 'physician'], ['wifi', 'internet'], ['selfie', 'selfportrait'],

  // Keep regional names together, without making guesses such as “chips”
  // stand for both crisps and fries. The host can decide ambiguous cases.
  ['flavor', 'flavour'], ['yogurt', 'yoghurt'], ['ketchup', 'catsup'], ['mayonnaise', 'mayo'],
  ['barbecue', 'barbeque', 'bbq'], ['cottoncandy', 'candyfloss'], ['gummybear', 'gummibear'],
  ['crisps', 'potatocrisp', 'potatochip', 'potatochips'], ['cannedfood', 'tinnedfood'],
  ['bellpepper', 'capsicum'], ['eggplant', 'aubergine'], ['zucchini', 'courgette'],
  ['tshirt', 'teeshirt'], ['teddybear', 'teddy'], ['stuffedtoy', 'softtoy', 'plushtoy'],
  ['stuffedanimal', 'plushanimal'], ['tictactoe', 'noughtsandcrosses'], ['soccer', 'associationfootball'],
  ['cinema', 'movietheater', 'movietheatre'], ['advertisement', 'advert', 'ad', 'ads'],
  ['electricaloutlet', 'poweroutlet', 'powersocket', 'wallsocket'], ['stickytape', 'scotchtape'],
  ['parkinglot', 'carpark'], ['gasstation', 'petrolstation'], ['crosswalk', 'pedestriancrossing'],
  ['trainstation', 'railwaystation', 'railroadstation'], ['stoplight', 'trafficlight'],
  ['mailcarrier', 'lettercarrier', 'postman', 'mailman'], ['mailbox', 'postbox'],
  ['birthday', 'bday'], ['halloween', 'allhallowseve'],
  ['walk', 'goforwalk', 'takewalk'], ['run', 'goforrun'], ['jog', 'goforjog'],
  ['nap', 'takenap'], ['sleep', 'gotosleep'], ['shower', 'takeshower'], ['bath', 'takebath'],
]

// Words for doing something, so swim, swimming and going swimming agree.
export const doing = ['bake', 'brush', 'camp', 'clap', 'clean', 'climb', 'cook', 'cough', 'cry', 'cycle', 'dance', 'draw',
  'drink', 'drive', 'eat', 'fish', 'hike', 'hug', 'jump', 'knit', 'laugh', 'paint', 'pay', 'play', 'read', 'run', 'scream',
  'shave', 'shop', 'shout', 'shower', 'sing', 'skate', 'ski', 'sleep', 'smile', 'sneeze', 'snore', 'stretch', 'surf',
  'swim', 'talk', 'travel', 'wait', 'walk', 'wash', 'wave', 'work', 'write', 'yawn',
  'call', 'cheer', 'exercise', 'fly', 'jog', 'listen', 'nap', 'open', 'pack', 'race', 'ride', 'roll',
  'sketch', 'smell', 'take', 'type', 'watch', 'whistle']
