// Original questions based on the historical records at nba.com/news/history-all-time-awards,
// history-nba-champions, history-draft, history-slam-dunk-contest and history-3-point-contest.
// Years refer to the end of the season. Append new cards after these to preserve saved IDs.
export const nbaTrivia = []

function add(question, answer, wrong, fact) {
  const choices = wrong.slice()
  const correct = nbaTrivia.length % 4
  choices.splice(correct, 0, answer)
  nbaTrivia.push({ category: 'NBA', question, choices, correct, fact })
}

// Choose plausible alternative winners from the surrounding years of the same event.
// Repeat winners get one question covering the whole run, including nonconsecutive wins.
function records(data, render) {
  const entries = data.trim().split('\n').map(line => line.split('|'))
  entries.forEach(([answer, years, teams, note], i) => {
    const [question, fact] = render(answer, years, teams, note)
    const nearby = [i-1, i+1, i%2 ? i-2 : i+2, i-2, i+2, i-3, i+3]
    const wrong = [...new Set(nearby.map(j => entries[j]?.[0]).filter(Boolean))].slice(0, 3)
    add(question, answer, wrong, fact)
  })
}


function award(trophy, data) {
  records(data, (winner, years, teams, prompt) =>
    [prompt, `${winner} won ${trophy} with the ${teams} in ${years}.`])
}
award('Finals MVP', `
Jerry West|1969|Lakers|Who was named Finals MVP in 1969 despite losing the series to Boston?
Willis Reed|1970 and 1973|Knicks|Which Knicks captain won Finals MVP twice against the Lakers in the 1970s?
Kareem Abdul-Jabbar|1971 and 1985|Bucks and Lakers|Who earned Finals MVP awards 14 years apart with Milwaukee and Los Angeles?
Wilt Chamberlain|1972|Lakers|Which center won Finals MVP for the Lakers in 1972 after helping them win 33 straight that season?
John Havlicek|1974|Celtics|Which Celtic won Finals MVP in 1974 after a seven-game battle with the Bucks?
Rick Barry|1975|Warriors|Which underhand free-throw shooter was Finals MVP when Golden State swept Washington in 1975?
Jo Jo White|1976|Celtics|Who played 60 minutes in the triple-overtime Game 5 and won Finals MVP for Boston in 1976?
Bill Walton|1977|Trail Blazers|Which bearded center won Finals MVP for Portland in 1977?
Wes Unseld|1978|Bullets|Which Washington big man was named Finals MVP after a Game 7 win in Seattle in 1978?
Dennis Johnson|1979|SuperSonics|Who was Seattle’s 1979 Finals MVP before winning two more rings with the Celtics?
Magic Johnson|1980, 1982, and 1987|Lakers|Which rookie scored 42 in a title-clinching Game 6 and won Finals MVP in 1980?
Cedric Maxwell|1981|Celtics|In 1981, which Celtic beat out teammate Larry Bird for Finals MVP?
Moses Malone|1983|76ers|Who was Finals MVP when Philadelphia swept the Lakers in 1983?
Larry Bird|1984 and 1986|Celtics|Which Celtics forward was Finals MVP against the Lakers in 1984 and the Rockets in 1986?
James Worthy|1988|Lakers|Which Laker secured Finals MVP with a 36-point triple-double in Game 7 against Detroit in 1988?
Joe Dumars|1989|Pistons|Which Pistons guard was Finals MVP in the 1989 sweep of the Lakers?
Isiah Thomas|1990|Pistons|Who replaced teammate Joe Dumars as Finals MVP when Detroit repeated in 1990?
Michael Jordan|1991, 1992, 1993, 1996, 1997, and 1998|Bulls|Which player won Finals MVP on both of Chicago’s three-peats, taking home all six awards?
Hakeem Olajuwon|1994 and 1995|Rockets|Which center won Finals MVP against Patrick Ewing’s Knicks and then Shaq’s Magic?
Tim Duncan|1999, 2003, and 2005|Spurs|Which Spurs star took Finals MVP honors against the Knicks, Nets and Pistons?
Shaquille O’Neal|2000, 2001, and 2002|Lakers|Which center won three straight Finals MVP awards under Phil Jackson in Los Angeles?
Chauncey Billups|2004|Pistons|Which Detroit point guard won Finals MVP against the star-studded Lakers in 2004?
Dwyane Wade|2006|Heat|Who averaged nearly 35 points per game to win Finals MVP for Miami in 2006?
Tony Parker|2007|Spurs|Which French point guard won Finals MVP when San Antonio swept Cleveland in 2007?
Paul Pierce|2008|Celtics|Which member of Boston’s Big Three took home Finals MVP in 2008?
Kobe Bryant|2009 and 2010|Lakers|Who won Finals MVP against Orlando in 2009 and Boston in 2010?
Dirk Nowitzki|2011|Mavericks|Who was Finals MVP in the 2011 Mavericks upset of Miami’s Big Three?
LeBron James|2012, 2013, 2016, and 2020|Heat, Cavaliers, and Lakers|Who earned Finals MVP honors with three different teams in Miami, Cleveland and Los Angeles?
Kawhi Leonard|2014 and 2019|Spurs and Raptors|Which player picked up Finals MVP trophies in San Antonio and Toronto?
Andre Iguodala|2015|Warriors|Which Warrior moved into the starting lineup in Game 4 and won Finals MVP in 2015?
Kevin Durant|2017 and 2018|Warriors|Who won back-to-back Finals MVP awards against LeBron’s Cavaliers in 2017 and 2018?
Giannis Antetokounmpo|2021|Bucks|Which Bucks star won Finals MVP after scoring 50 in the 2021 title clincher?
Stephen Curry|2022|Warriors|Which Warriors guard had to wait until his fourth title in 2022 for a Finals MVP?
Nikola Jokić|2023|Nuggets|Who became Denver’s first Finals MVP in 2023?
Jaylen Brown|2024|Celtics|Which Celtic won both Eastern Conference finals MVP and Finals MVP in 2024?
Shai Gilgeous-Alexander|2025|Thunder|Who took Finals MVP honors after Oklahoma City beat Indiana in a seven-game series in 2025?
`)

award('regular-season MVP', `
Bill Russell|1958, 1961, 1962, 1963, and 1965|Celtics|Which Celtics center won five MVPs but never averaged 20 points in a season?
Wilt Chamberlain|1960, 1966, 1967, and 1968|Warriors and 76ers|Who won MVP with the Philadelphia Warriors as a rookie, then three straight with the 76ers?
Oscar Robertson|1964|Royals|Which Cincinnati Royals guard broke Boston’s three-year hold on the MVP in 1964?
Wes Unseld|1969|Bullets|Which Baltimore Bullets rookie won league MVP in 1969?
Willis Reed|1970|Knicks|Which Knicks center earned regular-season MVP and All-Star Game MVP in 1970?
Kareem Abdul-Jabbar|1971, 1972, 1974, 1976, 1977, and 1980|Bucks and Lakers|Which center won three league MVP awards with the Bucks and three with the Lakers?
Dave Cowens|1973|Celtics|Who won regular-season MVP for the 68-win Celtics in 1973?
Bob McAdoo|1975|Braves|Who won the MVP while averaging 34.5 points per game for the Buffalo Braves in 1975?
Bill Walton|1978|Trail Blazers|Which Portland center won MVP in 1978 despite playing just 58 regular-season games?
Moses Malone|1979, 1982, and 1983|Rockets and 76ers|Who won consecutive league MVPs with Houston in 1982 and Philadelphia in 1983?
Julius Erving|1981|76ers|Which former ABA superstar won his only NBA regular-season MVP with Philadelphia in 1981?
Larry Bird|1984, 1985, and 1986|Celtics|Who took home three consecutive league MVPs for Boston from 1984 to 1986?
Magic Johnson|1987, 1989, and 1990|Lakers|Which Lakers guard won three MVP awards in four seasons starting in 1987?
Michael Jordan|1988, 1991, 1992, 1996, and 1998|Bulls|Who won the league MVP the same years Chicago won 72 games and then 62 games in 1996 and 1998?
Charles Barkley|1993|Suns|Which star won league MVP in his first season in Phoenix in 1993?
Hakeem Olajuwon|1994|Rockets|Which Houston center won MVP, Defensive Player of the Year and Finals MVP in 1994?
David Robinson|1995|Spurs|Which Spurs center won the scoring title in 1994 and the regular-season MVP a year later?
Karl Malone|1997 and 1999|Jazz|Which Utah star won the MVP twice in the last three seasons of the 1990s?
Shaquille O’Neal|2000|Lakers|Who fell one first-place vote short of a unanimous MVP in 2000 while playing for the Lakers?
Allen Iverson|2001|76ers|Who won MVP with Philadelphia in 2001 while leading the league in points and steals per game?
Tim Duncan|2002 and 2003|Spurs|Which Spurs big man won consecutive league MVP awards just before Kevin Garnett?
Kevin Garnett|2004|Timberwolves|Who became Minnesota’s first regular-season MVP in 2004?
Steve Nash|2005 and 2006|Suns|Who won the league MVP in his first two seasons back in Phoenix after leaving Dallas?
Dirk Nowitzki|2007|Mavericks|Which player won MVP in 2007 after helping Dallas rack up 67 wins?
Kobe Bryant|2008|Lakers|Which Laker won his only regular-season MVP award in 2008, two seasons after scoring 81 in a game?
LeBron James|2009, 2010, 2012, and 2013|Cavaliers and Heat|Who won two regular-season MVPs with Cleveland and two with Miami?
Derrick Rose|2011|Bulls|Who became the youngest NBA MVP at age 22 in 2011?
Kevin Durant|2014|Thunder|Which Thunder scorer called his mom “the real MVP” when accepting the award in 2014?
Stephen Curry|2015 and 2016|Warriors|Who was the first unanimous MVP, winning all 131 first-place votes in 2016?
Russell Westbrook|2017|Thunder|Who took MVP honors in 2017 after averaging a triple-double for Oklahoma City?
James Harden|2018|Rockets|Who won MVP after powering the Rockets to 65 wins in 2018?
Giannis Antetokounmpo|2019 and 2020|Bucks|Which Milwaukee player won consecutive MVPs nearly 50 years after Kareem did it for the Bucks?
Nikola Jokić|2021, 2022, and 2024|Nuggets|Which center won his third league MVP for Denver in 2024?
Joel Embiid|2023|76ers|Who beat Nikola Jokić to the MVP in 2023 after averaging 33.1 points per game for Philadelphia?
Shai Gilgeous-Alexander|2025|Thunder|Which Canadian led the league in scoring and won regular-season MVP in 2025?
`)

records(`
Magic Johnson|1979|Lakers|Which Michigan State point guard went first overall to the Lakers in 1979?
Joe Barry Carroll|1980|Warriors|Who did the Warriors take first after trading Robert Parish and the No. 3 pick to Boston in 1980?
Mark Aguirre|1981|Mavericks|Which DePaul star became the first No. 1 overall pick in Dallas Mavericks history in 1981?
James Worthy|1982|Lakers|Which North Carolina forward did the defending champion Lakers draft first overall in 1982?
Ralph Sampson|1983|Rockets|Which 7-foot-4 Virginia center went to Houston at No. 1 in 1983?
Hakeem Olajuwon|1984|Rockets|Who did the Rockets choose with the top pick in the 1984 draft ahead of Sam Bowie and Michael Jordan?
Patrick Ewing|1985|Knicks|Which Georgetown center was the grand prize in the first NBA draft lottery in 1985?
Brad Daugherty|1986|Cavaliers|Which future NASCAR team owner went first overall to the Cavaliers in 1986?
David Robinson|1987|Spurs|Who did the Spurs pick first in 1987 knowing he still had a Navy commitment?
Danny Manning|1988|Clippers|Who led Kansas to the NCAA title and then went first to the Clippers in 1988?
Pervis Ellison|1989|Kings|Which Louisville center did the Kings take first in the 1989 draft?
Derrick Coleman|1990|Nets|Who did the New Jersey Nets draft No. 1 out of Syracuse in 1990?
Larry Johnson|1991|Hornets|Which UNLV star went to Charlotte one pick ahead of Kenny Anderson in 1991?
Shaquille O’Neal|1992|Magic|Which LSU center went first overall just ahead of Alonzo Mourning in 1992?
Chris Webber|1993|Magic|Who went first in 1993 before Orlando traded his draft rights for Penny Hardaway and future picks?
Glenn Robinson|1994|Bucks|Which Purdue star went to Milwaukee ahead of Jason Kidd and Grant Hill in 1994?
Joe Smith|1995|Warriors|Who did Golden State draft first overall out of Maryland in 1995?
Allen Iverson|1996|76ers|Which Georgetown guard went to the 76ers at No. 1 in the same draft as Kobe Bryant?
Tim Duncan|1997|Spurs|Which Wake Forest big man did San Antonio land with the top pick in 1997?
Michael Olowokandi|1998|Clippers|Who did the Clippers draft first overall out of the University of the Pacific in 1998?
Elton Brand|1999|Bulls|Which Duke player did the Bulls take first overall in 1999, the year they also drafted Ron Artest?
Kenyon Martin|2000|Nets|Which University of Cincinnati forward went first to the Nets in the 2000 draft?
Kwame Brown|2001|Wizards|Who became the first high school player selected No. 1 overall when Washington picked him in 2001?
Yao Ming|2002|Rockets|Who did the Rockets draft first in 2002 from the Shanghai Sharks?
LeBron James|2003|Cavaliers|Whom did Cleveland select from St. Vincent–St. Mary High School to open the 2003 draft?
Dwight Howard|2004|Magic|Which high school center did Orlando take first ahead of Emeka Okafor in 2004?
Andrew Bogut|2005|Bucks|Which Australian from the University of Utah went first to Milwaukee in 2005?
Andrea Bargnani|2006|Raptors|Who became the first European player drafted No. 1 overall when Toronto chose him in 2006?
Greg Oden|2007|Trail Blazers|Who did Portland pick one spot ahead of Kevin Durant in 2007?
Derrick Rose|2008|Bulls|Which Memphis point guard went first to his hometown Bulls in 2008?
Blake Griffin|2009|Clippers|Which Oklahoma forward went to the Clippers at No. 1 in the same draft as Stephen Curry?
John Wall|2010|Wizards|Which Kentucky point guard did Washington select first overall in 2010?
Kyrie Irving|2011|Cavaliers|Which Duke guard went to Cleveland at No. 1 after playing just 11 college games?
Anthony Davis|2012|Hornets|Who did the New Orleans Hornets take first overall after Kentucky won the 2012 NCAA title?
Anthony Bennett|2013|Cavaliers|Which Canadian from UNLV was Cleveland’s surprise No. 1 pick in 2013?
Andrew Wiggins|2014|Cavaliers|Which No. 1 pick did Cleveland send to Minnesota in the 2014 Kevin Love trade?
Karl-Anthony Towns|2015|Timberwolves|Which Kentucky center did Minnesota draft just ahead of D’Angelo Russell in 2015?
Ben Simmons|2016|76ers|Which LSU forward went first overall to Philadelphia ahead of Brandon Ingram in 2016?
Markelle Fultz|2017|76ers|Which Washington guard did Philadelphia trade up to take ahead of Lonzo Ball in 2017?
Deandre Ayton|2018|Suns|Which Arizona center went first overall in the draft featuring Luka Dončić and Trae Young?
Zion Williamson|2019|Pelicans|Which Duke forward did the Pelicans take first overall ahead of Ja Morant in 2019?
Anthony Edwards|2020|Timberwolves|Who did Minnesota draft first overall out of Georgia ahead of James Wiseman in 2020?
Cade Cunningham|2021|Pistons|Which Oklahoma State guard did Detroit take with the top pick in 2021?
Paolo Banchero|2022|Magic|Which Duke forward did Orlando pick ahead of Chet Holmgren in 2022?
Victor Wembanyama|2023|Spurs|Which French prospect from Metropolitans 92 went No. 1 to the Spurs in 2023?
Zaccharie Risacher|2024|Hawks|Who went first to Atlanta just ahead of fellow Frenchman Alex Sarr in 2024?
Cooper Flagg|2025|Mavericks|Which Duke freshman did Dallas take with the first pick in 2025?
`, (player, year, team, question) => [question, `The ${team} selected ${player} first overall in the ${year} NBA Draft.`])

award('Rookie of the Year', `
Phil Ford|1979|Kings|Which point guard won Rookie of the Year for the Kansas City Kings in 1979?
Larry Bird|1980|Celtics|Which Celtics newcomer beat Magic Johnson to Rookie of the Year in 1980?
Darrell Griffith|1981|Jazz|Which Utah rookie won the 1981 award a year after leading Louisville to an NCAA title?
Buck Williams|1982|Nets|Which New Jersey Nets forward won Rookie of the Year averaging over 12 rebounds in 1982?
Terry Cummings|1983|Clippers|Who was Rookie of the Year for the San Diego Clippers, one season before they moved to LA?
Ralph Sampson|1984|Rockets|Which Houston rookie won the 1984 award the season before Hakeem Olajuwon arrived?
Michael Jordan|1985|Bulls|Which Rookie of the Year averaged 28.2 points a game for Chicago in 1985?
Patrick Ewing|1986|Knicks|Which Knicks center won Rookie of the Year in 1986 despite missing 32 games?
Chuck Person|1987|Pacers|Which Pacers forward nicknamed “The Rifleman” won Rookie of the Year in 1987?
Mark Jackson|1988|Knicks|Which future Warriors coach won Rookie of the Year as a Knicks point guard in 1988?
Mitch Richmond|1989|Warriors|Which member of Golden State’s Run TMC won Rookie of the Year in 1989?
David Robinson|1990|Spurs|Who was unanimously named Rookie of the Year for the Spurs in 1990, three years after his draft?
Derrick Coleman|1991|Nets|Which Nets power forward won Rookie of the Year in 1991, the year before teammate Kenny Anderson arrived?
Larry Johnson|1992|Hornets|Who won Rookie of the Year for Charlotte in 1992 before teaming up with Alonzo Mourning?
Shaquille O’Neal|1993|Magic|Who led Orlando to a 20-win improvement as Rookie of the Year in 1993?
Chris Webber|1994|Warriors|Which member of Michigan’s Fab Five won Rookie of the Year in 1994 for Golden State?
Damon Stoudamire|1996|Raptors|Which Toronto point guard became the first Raptor to win Rookie of the Year in 1996?
Allen Iverson|1997|76ers|Which Philly guard crossed over Michael Jordan on his way to Rookie of the Year in 1997?
Tim Duncan|1998|Spurs|Which Spurs star earned Rookie of the Year and a spot on the All-NBA First Team in 1998?
Vince Carter|1999|Raptors|Which future dunk champion won Rookie of the Year for Toronto in the shortened 1999 season?
Mike Miller|2001|Magic|Which former Florida Gator won Rookie of the Year while playing alongside Tracy McGrady in 2001?
Pau Gasol|2002|Grizzlies|Which Spaniard was named Rookie of the Year in the Grizzlies’ first season in Memphis?
Amar’e Stoudemire|2003|Suns|Which Phoenix big man beat Yao Ming for Rookie of the Year in 2003?
LeBron James|2004|Cavaliers|Who beat Carmelo Anthony in the voting for Rookie of the Year in 2004?
Emeka Okafor|2005|Bobcats|Which UConn product became Rookie of the Year in the Charlotte Bobcats’ first season?
Chris Paul|2006|Hornets|Who won Rookie of the Year when the Hornets played most of their home games in Oklahoma City?
Brandon Roy|2007|Trail Blazers|Which Portland guard earned Rookie of the Year in 2007 after four seasons at Washington?
Kevin Durant|2008|SuperSonics|Who was Rookie of the Year in Seattle’s last season with the SuperSonics?
Derrick Rose|2009|Bulls|Which Chicago guard won Rookie of the Year in 2009 and went on to win MVP two seasons later?
Tyreke Evans|2010|Kings|Which Sacramento Rookie of the Year averaged at least 20 points, five assists and five boards in 2010?
Blake Griffin|2011|Clippers|Which Clippers forward won Rookie of the Year in 2011 after missing an entire season with a knee injury?
Kyrie Irving|2012|Cavaliers|Which Cleveland point guard won Rookie of the Year in the lockout-shortened 2011–12 season?
Damian Lillard|2013|Trail Blazers|Which Weber State alum won Rookie of the Year unanimously in 2013?
Michael Carter-Williams|2014|76ers|Which 76er nearly had a quadruple-double on his NBA debut before winning Rookie of the Year in 2014?
Andrew Wiggins|2015|Timberwolves|Who was Minnesota’s first Rookie of the Year, winning it one season before Karl-Anthony Towns?
Karl-Anthony Towns|2016|Timberwolves|Which big man followed teammate Andrew Wiggins as Rookie of the Year in 2016?
Malcolm Brogdon|2017|Bucks|Which second-round pick beat Joel Embiid and Dario Šarić to Rookie of the Year in 2017?
Ben Simmons|2018|76ers|Which 76er won the much-debated Rookie of the Year race against Donovan Mitchell in 2018?
Luka Dončić|2019|Mavericks|Which former EuroLeague MVP won NBA Rookie of the Year in 2019?
Ja Morant|2020|Grizzlies|Which Grizzlies guard edged out Kendrick Nunn and Zion Williamson for Rookie of the Year in 2020?
LaMelo Ball|2021|Hornets|Which former Illawarra Hawks player won Rookie of the Year with Charlotte in 2021?
Scottie Barnes|2022|Raptors|Which Raptor beat Cleveland’s Evan Mobley in the 2022 Rookie of the Year vote?
Paolo Banchero|2023|Magic|Which Orlando forward averaged exactly 20 points per game on his way to Rookie of the Year in 2023?
Victor Wembanyama|2024|Spurs|Which Spurs center led the league in blocks per game as Rookie of the Year in 2024?
Stephon Castle|2025|Spurs|Which Spurs guard followed teammate Victor Wembanyama as Rookie of the Year in 2025?
`)

award('Defensive Player of the Year', `
Sidney Moncrief|1983 and 1984|Bucks|Who won the NBA’s first two Defensive Player of the Year awards with Milwaukee?
Mark Eaton|1985 and 1989|Jazz|Which 7-foot-4 center won defensive honors twice in Utah in the 1980s?
Alvin Robertson|1986|Spurs|Who set an NBA record with 301 steals while winning Defensive Player of the Year in 1986?
Michael Cooper|1987|Lakers|Which member of the Showtime Lakers won Defensive Player of the Year in 1987?
Michael Jordan|1988|Bulls|Who led the league in both scoring and steals while winning Defensive Player of the Year in 1988?
Dennis Rodman|1990 and 1991|Pistons|Which “Bad Boy” won consecutive Defensive Player of the Year awards with Detroit in 1990 and 1991?
David Robinson|1992|Spurs|Who averaged 4.5 blocks per game en route to Defensive Player of the Year with the Spurs in 1992?
Hakeem Olajuwon|1993 and 1994|Rockets|Which Houston center won defensive honors two years running in the early 1990s?
Dikembe Mutombo|1995, 1997, 1998, and 2001|Nuggets, Hawks, and 76ers|Who picked up NBA defensive honors with Denver, Atlanta and Philadelphia?
Gary Payton|1996|SuperSonics|Which Seattle star was the only point guard to win Defensive Player of the Year in the 1990s?
Alonzo Mourning|1999 and 2000|Heat|Which Miami center won back-to-back defensive awards in 1999 and 2000?
Ben Wallace|2002, 2003, 2005, and 2006|Pistons|Which undrafted Detroit center won four Defensive Player of the Year awards in five seasons?
Ron Artest|2004|Pacers|Which Pacers forward interrupted Ben Wallace’s run of defensive awards in 2004?
Marcus Camby|2007|Nuggets|Which Denver center averaged over three blocks per game as Defensive Player of the Year in 2007?
Kevin Garnett|2008|Celtics|Who won Defensive Player of the Year and a title in his first season in Boston in 2008?
Dwight Howard|2009, 2010, and 2011|Magic|Who was the first to win three straight Defensive Player of the Year awards, all with Orlando?
Tyson Chandler|2012|Knicks|Which center won the NBA’s top defensive award with New York the year after winning a title in Dallas?
Marc Gasol|2013|Grizzlies|Which member of the “Grit and Grind” Grizzlies was named Defensive Player of the Year in 2013?
Joakim Noah|2014|Bulls|Which Bulls center won Defensive Player of the Year in 2014, following Michael Jordan’s 1988 win?
Kawhi Leonard|2015 and 2016|Spurs|Which Spurs wing earned the NBA’s top defensive award in both 2015 and 2016?
Draymond Green|2017|Warriors|Which Warrior led the league in steals per game and won Defensive Player of the Year in 2017?
Rudy Gobert|2018, 2019, 2021, and 2024|Jazz and Timberwolves|Who won three Defensive Player of the Year trophies in Utah before adding a fourth in Minnesota?
Giannis Antetokounmpo|2020|Bucks|Who became the third player to win league MVP and Defensive Player of the Year in the same season in 2020?
Marcus Smart|2022|Celtics|Which Celtics guard won Defensive Player of the Year in 2022, ending a long run by forwards and centers?
Jaren Jackson Jr.|2023|Grizzlies|Which Memphis big man averaged three blocks per game on his way to the 2023 defensive award?
Evan Mobley|2025|Cavaliers|Who became Cleveland’s first Defensive Player of the Year in 2025?
`)

award('Sixth Man of the Year', `
Bobby Jones|1983|76ers|Who won the first Sixth Man award as part of Philadelphia’s 1983 championship team?
Kevin McHale|1984 and 1985|Celtics|Which Boston big man took home consecutive Sixth Man awards before becoming a full-time starter?
Bill Walton|1986|Celtics|Which former NBA MVP won Sixth Man of the Year as Robert Parish’s backup in 1986?
Ricky Pierce|1987 and 1990|Bucks|Which Milwaukee bench scorer won Sixth Man in 1987 and again three seasons later?
Roy Tarpley|1988|Mavericks|Which Dallas forward averaged a double-double on his way to Sixth Man honors in 1988?
Eddie Johnson|1989|Suns|Who won Sixth Man of the Year while averaging over 21 points for Phoenix in 1989?
Detlef Schrempf|1991 and 1992|Pacers|Who won consecutive Sixth Man awards with Indiana before joining Seattle in 1993?
Clifford Robinson|1993|Trail Blazers|Which headband-wearing Portland forward was the NBA’s top reserve in 1993?
Dell Curry|1994|Hornets|Which Charlotte shooter won Sixth Man 21 years before his son won his first regular-season MVP?
Anthony Mason|1995|Knicks|Which hard-nosed Knicks forward was the league’s top reserve in 1995 under Pat Riley?
Toni Kukoč|1996|Bulls|Which Croatian earned Sixth Man honors for Chicago’s 72-win team?
John Starks|1997|Knicks|Which former Knicks starting guard picked up Sixth Man honors in 1997 after Allan Houston arrived?
Danny Manning|1998|Suns|Which former No. 1 overall pick won Sixth Man with Phoenix a decade after his draft?
Darrell Armstrong|1999|Magic|Which Magic guard won Sixth Man of the Year during Orlando’s 33-win lockout season?
Rodney Rogers|2000|Suns|Which Suns forward won Sixth Man in 2000 while playing alongside Jason Kidd and Penny Hardaway?
Aaron McKie|2001|76ers|Who was the NBA’s top reserve during Allen Iverson’s run to the 2001 Finals?
Corliss Williamson|2002|Pistons|Which bench scorer nicknamed “Big Nasty” won Sixth Man for Detroit in 2002?
Bobby Jackson|2003|Kings|Which Kings guard won Sixth Man in 2003 while backing up Mike Bibby?
Antawn Jamison|2004|Mavericks|Who won Sixth Man of the Year in his lone season with Dallas in 2004?
Ben Gordon|2005|Bulls|Which Bulls guard became the first rookie to win Sixth Man of the Year in 2005?
Mike Miller|2006|Grizzlies|Which Grizzlies sharpshooter won Sixth Man in 2006, five years after winning Rookie of the Year?
Leandro Barbosa|2007|Suns|Which Brazilian guard won Sixth Man of the Year for Phoenix’s fast-paced offense in 2007?
Manu Ginóbili|2008|Spurs|Which Argentine won Sixth Man for the Spurs while averaging a career-high 19.5 points in 2008?
Jason Terry|2009|Mavericks|Which Dallas guard, known for his airplane celebration, won Sixth Man in 2009?
Jamal Crawford|2010, 2014, and 2016|Hawks and Clippers|Who was the first three-time Sixth Man winner, with one award in Atlanta and two in LA?
Lamar Odom|2011|Lakers|Which left-handed Laker won Sixth Man in 2011 after two straight championships?
James Harden|2012|Thunder|Who won Sixth Man with Oklahoma City in 2012 before joining the Rockets that fall?
J.R. Smith|2013|Knicks|Which Knicks guard was the league’s top reserve in Carmelo Anthony’s 2013 scoring-title season?
Lou Williams|2015, 2018, and 2019|Raptors and Clippers|Who won Sixth Man with Toronto and then twice more with the Clippers in 2018 and 2019?
Eric Gordon|2017|Rockets|Which Houston guard claimed both Sixth Man and the Three-Point Contest title in 2017?
Montrezl Harrell|2020|Clippers|Which Clippers big man succeeded teammate Lou Williams as Sixth Man of the Year in 2020?
Jordan Clarkson|2021|Jazz|Who became the first Utah Jazz player to win Sixth Man of the Year in 2021?
Tyler Herro|2022|Heat|Which Miami guard won Sixth Man in 2022 while averaging over 20 points per game?
Malcolm Brogdon|2023|Celtics|Which former Rookie of the Year won Sixth Man in his only season with Boston in 2023?
Naz Reid|2024|Timberwolves|Which Minnesota big man won Sixth Man in 2024 behind Karl-Anthony Towns and Rudy Gobert?
Payton Pritchard|2025|Celtics|Which Celtics guard won Sixth Man in 2025 after making over 250 three-pointers?
`)

award('Coach of the Year', `
Hubie Brown|1978 and 2004|Hawks and Grizzlies|Who was named Coach of the Year with Atlanta in 1978 and again in Memphis 26 years later?
Cotton Fitzsimmons|1979 and 1989|Kings and Suns|Which coach won the NBA’s top coaching award with the Kansas City Kings and the Phoenix Suns?
Bill Fitch|1980|Celtics|Who was Coach of the Year in Larry Bird’s rookie season with the Celtics?
Jack McKinney|1981|Pacers|Which Pacers coach won NBA Coach of the Year in 1981, two seasons after starting out with the Lakers?
Gene Shue|1982|Bullets|Who won Coach of the Year with the Washington Bullets in 1982 after winning with Baltimore in 1969?
Don Nelson|1983, 1985, and 1992|Bucks and Warriors|Who won Coach of the Year twice with Milwaukee and once with the Run TMC Warriors?
Frank Layden|1984|Jazz|Who won Coach of the Year when Utah made its first playoff appearance in 1984?
Mike Fratello|1986|Hawks|Which future broadcaster won Coach of the Year in 1986 with Dominique Wilkins’ Hawks?
Mike Shuler|1987|Trail Blazers|Who replaced Jack Ramsay in Portland and won Coach of the Year in his debut season in 1987?
Doug Moe|1988|Nuggets|Which Denver coach won the award after leading the Nuggets to 54 wins in 1988?
Pat Riley|1990, 1993, and 1997|Lakers, Knicks, and Heat|Who won Coach of the Year with the Lakers, Knicks and Heat during the 1990s?
Don Chaney|1991|Rockets|Who earned Coach of the Year in Houston in 1991 before Rudy Tomjanovich took over the following season?
Lenny Wilkens|1994|Hawks|Which former Seattle championship coach won Coach of the Year with Atlanta in 1994?
Del Harris|1995|Lakers|Who won Coach of the Year with the 1995 Lakers before Shaq and Kobe joined the team?
Phil Jackson|1996|Bulls|Who won Coach of the Year as the Bulls set a then-record 72 victories in 1996?
Larry Bird|1998|Pacers|Which three-time league MVP became Coach of the Year in his first season leading Indiana?
Mike Dunleavy|1999|Trail Blazers|Who won Coach of the Year after Portland finished the shortened 1999 season at 35–15?
Doc Rivers|2000|Magic|Who won Coach of the Year despite Orlando missing the playoffs with a 41–41 record in 2000?
Larry Brown|2001|76ers|Who coached the 76ers to the 2001 Finals while winning Coach of the Year?
Rick Carlisle|2002|Pistons|Which future Dallas title-winning coach won Coach of the Year in his first year in Detroit?
Gregg Popovich|2003, 2012, and 2014|Spurs|Which coach earned all three of his NBA Coach of the Year awards with San Antonio?
Mike D’Antoni|2005 and 2017|Suns and Rockets|Which coach won the award with Steve Nash’s Suns and later with James Harden’s Rockets?
Avery Johnson|2006|Mavericks|Which former Spurs point guard was named Coach of the Year while taking Dallas to the 2006 Finals?
Sam Mitchell|2007|Raptors|Who became Toronto’s first Coach of the Year when the Raptors won the Atlantic Division in 2007?
Byron Scott|2008|Hornets|Which former Showtime Laker was Coach of the Year for Chris Paul’s Hornets in 2008?
Mike Brown|2009 and 2023|Cavaliers and Kings|Who won Coach of the Year in Cleveland in 2009 and in Sacramento 14 years later?
Scott Brooks|2010|Thunder|Who won Coach of the Year after the Thunder jumped from 23 to 50 wins in 2010?
Tom Thibodeau|2011 and 2021|Bulls and Knicks|Who won Coach of the Year with Derrick Rose’s Bulls and ten years later with the Knicks?
George Karl|2013|Nuggets|Who won Coach of the Year after Denver went 38–3 at home in 2013?
Mike Budenholzer|2015 and 2019|Hawks and Bucks|Who led Atlanta and Milwaukee to 60 wins apiece in his two Coach of the Year seasons?
Steve Kerr|2016|Warriors|Who won Coach of the Year when Golden State broke the regular-season win record in 2016?
Dwane Casey|2018|Raptors|Which Raptors coach was fired in 2018 before being announced as that season’s Coach of the Year?
Nick Nurse|2020|Raptors|Who won Coach of the Year in Toronto the season after Kawhi Leonard left for LA?
Monty Williams|2022|Suns|Which Phoenix coach won the award in 2022 as the Suns posted a 64–18 record?
Mark Daigneault|2024|Thunder|Who earned Coach of the Year in 2024 after leading the Thunder to the West’s top seed?
Kenny Atkinson|2025|Cavaliers|Who won Coach of the Year in his first Cleveland season with a 64–18 record in 2025?
`)

award('Most Improved Player', `
Alvin Robertson|1986|Spurs|Which San Antonio guard took home the first NBA Most Improved Player award in 1986?
Dale Ellis|1987|SuperSonics|Who won Most Improved after moving from the Mavericks to Seattle and nearly tripling his scoring in 1987?
Kevin Duckworth|1988|Trail Blazers|Which Portland center won Most Improved in 1988 before making two All-Star teams?
Kevin Johnson|1989|Suns|Which point guard won Most Improved in 1989 after Cleveland traded him to Phoenix?
Rony Seikaly|1990|Heat|Which center became Miami’s first Most Improved Player in 1990?
Scott Skiles|1991|Magic|Who set an NBA single-game assists record on his way to Most Improved for Orlando in 1991?
Pervis Ellison|1992|Bullets|Which former No. 1 overall pick won Most Improved with the Washington Bullets in 1992?
Mahmoud Abdul-Rauf|1993|Nuggets|Which Denver guard won Most Improved in 1993 after being drafted under the name Chris Jackson?
Don MacLean|1994|Bullets|Which former UCLA scoring star won Most Improved for Washington in 1994?
Dana Barros|1995|76ers|Which Philadelphia point guard won Most Improved and made his only All-Star team in 1995?
Gheorghe Mureșan|1996|Bullets|Which 7-foot-7 Romanian won Most Improved with Washington in 1996?
Isaac Austin|1997|Heat|Which Miami reserve center won Most Improved in 1997 while backing up Alonzo Mourning?
Alan Henderson|1998|Hawks|Who won Most Improved for the Atlanta Hawks in 1998 after being drafted out of Indiana?
Darrell Armstrong|1999|Magic|Which Orlando guard won both Most Improved and Sixth Man in 1999?
Jalen Rose|2000|Pacers|Which former Michigan Fab Five guard won Most Improved on the way to the 2000 Finals with Indiana?
Tracy McGrady|2001|Magic|Who won Most Improved in his first Orlando season after leaving Toronto in 2000?
Jermaine O’Neal|2002|Pacers|Which big man won Most Improved in 2002 after going from a Portland reserve to an Indiana All-Star?
Gilbert Arenas|2003|Warriors|Who won Most Improved as a Warrior in 2003 before signing with the Wizards?
Zach Randolph|2004|Trail Blazers|Which left-handed Portland forward won Most Improved after averaging a double-double in 2004?
Bobby Simmons|2005|Clippers|Which Clippers wing won Most Improved in 2005 before joining the Milwaukee Bucks?
Boris Diaw|2006|Suns|Which French forward won Most Improved for Phoenix after arriving in the Joe Johnson trade?
Monta Ellis|2007|Warriors|Which guard was Most Improved on the 2007 “We Believe” Warriors?
Hedo Türkoğlu|2008|Magic|Which Turkish forward was Orlando’s Most Improved Player in 2008?
Danny Granger|2009|Pacers|Who won Most Improved for Indiana in 2009 after averaging more than 25 points per game?
Aaron Brooks|2010|Rockets|Which Houston point guard won Most Improved in 2010 after making over 200 threes?
Kevin Love|2011|Timberwolves|Which Minnesota big man won Most Improved after recording a 30-point, 30-rebound game in 2010?
Ryan Anderson|2012|Magic|Who won Most Improved with Orlando in 2012 before moving to New Orleans?
Paul George|2013|Pacers|Which Indiana wing earned his first All-Star selection and Most Improved in 2013?
Goran Dragić|2014|Suns|Which Slovenian point guard won Most Improved with the Suns in 2014?
Jimmy Butler|2015|Bulls|Which Chicago wing won Most Improved in 2015 after his scoring jumped to 20 points per game?
C.J. McCollum|2016|Trail Blazers|Which Lehigh alum won Most Improved with the Trail Blazers in 2016?
Giannis Antetokounmpo|2017|Bucks|Who became the first Most Improved winner to later win MVP, picking up Most Improved in 2017?
Victor Oladipo|2018|Pacers|Which Pacers guard won Most Improved after coming over in the Paul George trade?
Pascal Siakam|2019|Raptors|Who won Most Improved and an NBA title with Toronto in 2019?
Brandon Ingram|2020|Pelicans|Which New Orleans forward took Most Improved in 2020 after joining the Pelicans in a trade for Anthony Davis?
Julius Randle|2021|Knicks|Who led the Knicks back to the playoffs in 2021 while winning Most Improved?
Ja Morant|2022|Grizzlies|Which Grizzlies point guard won Most Improved two seasons after winning Rookie of the Year?
Lauri Markkanen|2023|Jazz|Which Finnish forward won Most Improved in his first season with Utah?
Tyrese Maxey|2024|76ers|Who picked up Most Improved in 2024 after stepping into a bigger role in Philadelphia’s backcourt?
Dyson Daniels|2025|Hawks|Which Australian won Most Improved after leading the league in steals for Atlanta in 2025?
`)

records(`
George Gervin|1980|Spurs|Who won All-Star MVP in 1980 despite the East beating his West squad in overtime?
Tiny Archibald|1981|Celtics|Which Celtics guard won All-Star MVP when the game was played in the Cleveland area in 1981?
Larry Bird|1982|Celtics|Which Celtics forward scored 19 points to earn All-Star MVP at New Jersey’s Meadowlands in 1982?
Julius Erving|1983|76ers|Who was All-Star MVP at the Forum in 1983, months before winning a title with Philadelphia?
Isiah Thomas|1984 and 1986|Pistons|Which Pistons point guard took All-Star MVP honors in both Denver in 1984 and Dallas in 1986?
Ralph Sampson|1985|Rockets|Which 7-foot-4 Rocket won All-Star MVP in Indianapolis in 1985?
Tom Chambers|1987|SuperSonics|Who won All-Star MVP in front of his own Seattle fans as an injury replacement in 1987?
Michael Jordan|1988, 1996, and 1998|Bulls|Who became All-Star MVP with 40 points on his home court in Chicago in 1988?
Karl Malone|1989|Jazz|Which Jazz forward won All-Star MVP in Houston in 1989 before sharing the honor in Utah in 1993?
Magic Johnson|1990 and 1992|Lakers|Which retired Lakers guard returned to win All-Star MVP in Orlando in 1992?
Charles Barkley|1991|76ers|Which 76er grabbed 22 rebounds to win All-Star MVP in Charlotte in 1991?
Scottie Pippen|1994|Bulls|Which Bulls star wore red sneakers while winning All-Star MVP during Jordan’s baseball stint?
Mitch Richmond|1995|Kings|Which Kings guard won All-Star MVP in Phoenix in 1995 with 23 points off the bench?
Glen Rice|1997|Hornets|Who scored 20 points in the third quarter on his way to All-Star MVP in Cleveland in 1997?
Allen Iverson|2001 and 2005|76ers|Which 76ers guard won All-Star MVP in Washington in 2001 and Denver in 2005?
Kobe Bryant|2002, 2007, and 2011|Lakers|Which Laker won All-Star MVP in Philadelphia in 2002 despite boos from his hometown crowd?
Kevin Garnett|2003|Timberwolves|Who scored 37 points in the double-overtime 2003 All-Star Game to earn MVP honors?
Shaquille O’Neal|2004|Lakers|Which Lakers center was All-Star MVP in Los Angeles in 2004 before being traded to Miami?
LeBron James|2006, 2008, and 2018|Cavaliers|Who became the youngest All-Star Game MVP in 2006 at age 21?
Dwyane Wade|2010|Heat|Which Miami guard won All-Star MVP in front of over 100,000 fans at Cowboys Stadium in 2010?
Kevin Durant|2012 and 2019|Thunder and Warriors|Who won All-Star MVP in 2012 for the Thunder and again in 2019 as a Warrior?
Chris Paul|2013|Clippers|Which Clippers point guard added 15 assists to 20 points and won All-Star MVP in 2013?
Kyrie Irving|2014|Cavaliers|Which Cleveland guard shot 14 for 17 to win All-Star MVP in New Orleans in 2014?
Russell Westbrook|2015 and 2016|Thunder|Who won consecutive All-Star MVPs in New York and Toronto in 2015 and 2016?
Anthony Davis|2017|Pelicans|Which Pelicans star scored 52 in front of a New Orleans crowd to win All-Star MVP in 2017?
Kawhi Leonard|2020|Clippers|Who won the first All-Star Game MVP award named for Kobe Bryant in 2020?
Giannis Antetokounmpo|2021|Bucks|Who made all 16 of his shots on the way to All-Star MVP in Atlanta in 2021?
Stephen Curry|2022 and 2025|Warriors|Who hit 16 threes to earn All-Star MVP in Cleveland in 2022?
Jayson Tatum|2023|Celtics|Which Celtic won All-Star MVP after scoring 55 points in Salt Lake City in 2023?
Damian Lillard|2024|Bucks|Who followed up his 2024 Three-Point Contest win by claiming All-Star Game MVP in Indianapolis?
`, (player, years, teams, question) => [question, `${player} earned All-Star MVP honors in ${years}, representing the ${teams}.`])

records(`
Larry Nance|1984|Suns|Which Suns forward won the NBA’s first Slam Dunk Contest in Denver in 1984?
Dominique Wilkins|1985 and 1990|Hawks|Who won dunk titles in 1985 and 1990 and lost a famous 1988 duel in Chicago?
Spud Webb|1986|Hawks|Which 5-foot-7 Hawks guard beat his teammate Dominique Wilkins to win the 1986 dunk crown?
Michael Jordan|1987 and 1988|Bulls|Who took off from the free-throw line to win the 1988 dunk contest in front of his Chicago fans?
Kenny Walker|1989|Knicks|Which Knicks forward nicknamed “Sky” won the 1989 dunk contest in Houston?
Dee Brown|1991|Celtics|Which Celtic pumped up his sneakers before winning with a no-look dunk in 1991?
Cedric Ceballos|1992|Suns|Who used a blindfold in the winning dunk of the 1992 contest?
Harold Miner|1993 and 1995|Heat|Which Miami guard nicknamed “Baby Jordan” won two NBA dunk contests in the 1990s?
Isaiah Rider|1994|Timberwolves|Which Minnesota rookie put the ball between his legs to win the 1994 dunk contest?
Brent Barry|1996|Clippers|Which Clippers guard won the 1996 dunk contest in a warm-up jacket?
Kobe Bryant|1997|Lakers|Which 18-year-old Lakers rookie won the 1997 dunk contest in Cleveland?
Vince Carter|2000|Raptors|Who hung from the rim by his elbow on his way to the 2000 dunk title in Oakland?
Desmond Mason|2001|SuperSonics|Which SuperSonics rookie won the 2001 dunk contest one year after Vince Carter?
Jason Richardson|2002 and 2003|Warriors|Who won consecutive dunk crowns with the Warriors in Philadelphia in 2002 and Atlanta in 2003?
Fred Jones|2004|Pacers|Which Pacers guard beat defending champ Jason Richardson for the 2004 dunk title?
Josh Smith|2005|Hawks|Which Hawks rookie wore a Dominique Wilkins throwback during his winning dunk contest in 2005?
Nate Robinson|2006, 2009, and 2010|Knicks|Who leapt over Spud Webb in 2006 on the way to becoming the first three-time NBA dunk champ?
Gerald Green|2007|Celtics|Which Celtic leapt over defending champ Nate Robinson during the 2007 dunk contest?
Dwight Howard|2008|Magic|Who put on a Superman cape on the way to winning the 2008 dunk contest?
Blake Griffin|2011|Clippers|Which Clipper jumped over a car’s hood to win the 2011 dunk contest?
Jeremy Evans|2012|Jazz|Who dunked two balls while leaping over teammate Gordon Hayward on his way to the 2012 dunk title?
Terrence Ross|2013|Raptors|Which Toronto rookie paid tribute to Vince Carter on his way to winning the 2013 dunk contest?
Zach LaVine|2015 and 2016|Timberwolves|Who edged Aaron Gordon in Toronto in 2016 to defend his NBA dunk title?
Glenn Robinson III|2017|Pacers|Which Pacer jumped over a line of people to win the 2017 dunk contest in New Orleans?
Donovan Mitchell|2018|Jazz|Which Jazz rookie put on a Vince Carter jersey and won the 2018 dunk contest?
Hamidou Diallo|2019|Thunder|Who vaulted over Shaq and flashed a Superman shirt while winning the 2019 dunk title?
Derrick Jones Jr.|2020|Heat|Which Miami wing beat Aaron Gordon in a controversial 2020 dunk contest in Chicago?
Anfernee Simons|2021|Trail Blazers|Which Portland guard moved in for a kiss on the rim while winning the 2021 dunk contest?
Obi Toppin|2022|Knicks|Which Knicks forward won the 2022 dunk contest after finishing second the previous year?
Mac McClung|2023, 2024, and 2025|76ers and Magic|Who won three straight NBA dunk contests from 2023 to 2025?
`, (player, years, teams, question) => [question, `${player} captured the NBA dunk title in ${years}, representing the ${teams}.`])

records(`
Larry Bird|1986, 1987, and 1988|Celtics|Which Celtic won the first three NBA Three-Point Contests?
Dale Ellis|1989|SuperSonics|Who became the first Three-Point Contest champion after Larry Bird’s winning streak?
Craig Hodges|1990, 1991, and 1992|Bulls|Which Bulls guard matched Larry Bird by winning three straight Three-Point Contests in the early 1990s?
Mark Price|1993 and 1994|Cavaliers|Which Cavaliers guard won back-to-back Three-Point Contests in 1993 and 1994?
Glen Rice|1995|Heat|Who beat Reggie Miller to claim the 1995 Three-Point Contest title for Miami?
Tim Legler|1996|Bullets|Which future ESPN analyst won the 1996 Three-Point Contest as a Washington Bullet?
Steve Kerr|1997|Bulls|Which Bulls guard won the Three-Point Contest in 1997, months before hitting a title-winning shot?
Jeff Hornacek|1998 and 2000|Jazz|Who won the Three-Point Contest in both 1998 and 2000, on either side of a lockout?
Ray Allen|2001|Bucks|Which future Celtics and Heat champion won the Three-Point Contest while playing for Milwaukee in 2001?
Peja Stojaković|2002 and 2003|Kings|Which Serbian Kings forward won consecutive Three-Point Contests in 2002 and 2003?
Voshon Lenard|2004|Nuggets|Which Denver guard stopped Peja Stojaković from winning a third straight Three-Point Contest?
Quentin Richardson|2005|Suns|Which Phoenix shooter won the 2005 Three-Point Contest in Denver?
Dirk Nowitzki|2006|Mavericks|Which 7-foot Maverick won the Three-Point Contest in Houston in 2006?
Jason Kapono|2007 and 2008|Heat and Raptors|Who won three-point titles in consecutive years while representing Miami and then Toronto?
Daequan Cook|2009|Heat|Which Miami Heat guard beat Rashard Lewis in a shootout tiebreaker in 2009?
Paul Pierce|2010|Celtics|Which Celtics captain won the 2010 Three-Point Contest in Dallas two years after a Finals MVP?
James Jones|2011|Heat|Which Heat forward beat Celtics Paul Pierce and Ray Allen in the 2011 Three-Point Contest final?
Kevin Love|2012|Timberwolves|Which Timberwolves big man beat Kevin Durant in a tiebreaker at the 2012 Three-Point Contest?
Kyrie Irving|2013|Cavaliers|Which Cavaliers guard beat Matt Bonner to win the 2013 Three-Point Contest?
Marco Belinelli|2014|Spurs|Which Italian won the 2014 Three-Point Contest before winning a championship with San Antonio?
Stephen Curry|2015 and 2021|Warriors|Which Warrior won the Three-Point Contest in New York in 2015 and Atlanta in 2021?
Klay Thompson|2016|Warriors|Who beat fellow Splash Brother Stephen Curry in Toronto’s 2016 Three-Point Contest?
Eric Gordon|2017|Rockets|Which Rockets guard beat Kyrie Irving in overtime at the 2017 Three-Point Contest?
Devin Booker|2018|Suns|Which young Suns guard scored 28 in the final to take the 2018 Three-Point Contest?
Joe Harris|2019|Nets|Which Nets shooter beat both Curry brothers to the 2019 Three-Point Contest title?
Buddy Hield|2020|Kings|Who beat Devin Booker by a single point to win the 2020 Three-Point Contest for Sacramento?
Karl-Anthony Towns|2022|Timberwolves|Which Minnesota center beat Trae Young and Luke Kennard for the 2022 Three-Point Contest crown?
Damian Lillard|2023 and 2024|Trail Blazers and Bucks|Who won back-to-back Three-Point Contests for two different teams in 2023 and 2024?
Tyler Herro|2025|Heat|Which Heat shooter won the 2025 Three-Point Contest in San Francisco?
`, (player, years, teams, question) => [question, `${player} won the NBA Three-Point Contest in ${years} for the ${teams}.`])
