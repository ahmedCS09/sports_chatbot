// Small built-in knowledge base, used when no API key is configured.
// Each entry: [category, title, keywords, answer]. Add your own to grow it.
const ENTRIES = [
  // Rules
  ['Rules', 'Football (soccer) rules', ['football', 'soccer'],
    '- 11 players per side, one of them the goalkeeper\n- Two halves of 45 minutes plus stoppage time\n- Only goalkeepers may handle the ball, and only inside their own penalty area\n- Yellow card is a caution; two yellows or a straight red means sent off\n- A foul by a defender inside their penalty area gives a penalty kick'],
  ['Rules', 'The offside rule', ['offside'],
    'A player is in an offside position if they are in the opponent\'s half and nearer to the goal line than both the ball and the second-last defender when a teammate plays the ball. It is only an offence if they get involved in play.\n\nThere is no offside from a throw-in, goal kick or corner kick.'],
  ['Rules', 'Cricket rules', ['cricket'],
    '- 11 players per side\n- One team bats while the other bowls and fields\n- An over is 6 legal deliveries\n- Common dismissals: bowled, caught, LBW, run out, stumped\n- Main formats: Test (up to 5 days), ODI (50 overs a side), T20 (20 overs a side)'],
  ['Rules', 'LBW (leg before wicket)', ['lbw', 'leg before'],
    'A batter can be given out LBW if the ball would have hit the stumps but struck their body first. The delivery must not be a no-ball, must not pitch outside leg stump, and the ball must not hit the bat first. If the batter played a shot, the impact must be in line with the stumps.'],
  ['Rules', 'Basketball rules', ['basketball'],
    '- 5 players per side on court\n- Four quarters (12 minutes in the NBA, 10 in FIBA)\n- 2 points inside the arc, 3 beyond it, 1 per free throw\n- Dribble to move with the ball; no travelling or double dribble\n- 24-second shot clock'],
  ['Rules', 'Tennis rules', ['tennis'],
    '- Singles or doubles\n- Points go 15, 30, 40, game; at 40-40 (deuce) you must win two points in a row\n- First to 6 games with a 2-game lead wins a set, usually with a tiebreak at 6-6\n- Matches are best of 3 or 5 sets\n- A server gets two attempts per point'],
  ['Rules', 'Badminton rules', ['badminton'],
    '- Singles or doubles\n- Rally scoring: every rally wins a point\n- Games to 21, win by 2, capped at 30\n- Best of 3 games\n- The serve must be hit below 1.15 m'],
  ['Rules', 'Field hockey rules', ['hockey'],
    '- 11 players per side\n- Four quarters of 15 minutes\n- Only the flat side of the stick may be used\n- Goals count only if touched by an attacker inside the shooting circle\n- Field players may not use their feet'],

  // Events
  ['Events', 'Olympic Games', ['olympic', 'olympics'],
    'A multi-sport event held every four years, with Summer and Winter editions staggered two years apart. The modern Games began in Athens in 1896. The next Summer Games are in Los Angeles in 2028.'],
  ['Events', 'FIFA World Cup', ['fifa', 'world cup football', 'football world cup'],
    'The international football championship, held every four years since 1930. Brazil has the most titles (5). The 2026 edition, hosted by the USA, Canada and Mexico, was the first with 48 teams.'],
  ['Events', 'Cricket World Cup', ['cricket world cup', 'world cup cricket'],
    'The ODI (50-over) world championship, first held in 1975 and usually every four years. Australia has the most titles. There is also a separate T20 World Cup, started in 2007.'],
  ['Events', 'Wimbledon', ['wimbledon', 'grand slam'],
    'The oldest tennis tournament (since 1877), played on grass in London each summer. It is one of four Grand Slams, with the Australian Open, French Open and US Open.'],

  // Players
  ['Players', 'Lionel Messi', ['messi'],
    'Argentine forward, born 1987. Long-time Barcelona star, captain of the 2022 World Cup winners and an 8-time Ballon d\'Or winner.'],
  ['Players', 'Cristiano Ronaldo', ['ronaldo', 'cr7'],
    'Portuguese forward, born 1985. Has starred for Manchester United, Real Madrid and Juventus, won 5 Ballon d\'Or awards and led Portugal to Euro 2016.'],
  ['Players', 'Virat Kohli', ['kohli', 'virat'],
    'Indian batter, born 1988. A former India captain, known for run chases and for holding the record for most ODI centuries.'],
  ['Players', 'Babar Azam', ['babar'],
    'Pakistani batter, born 1994. A former Pakistan captain known for elegant strokeplay and for reaching No. 1 in the ICC ODI batting rankings.'],
  ['Players', 'Serena Williams', ['serena'],
    'American tennis player, born 1981. Winner of 23 Grand Slam singles titles and four Olympic gold medals.'],
  ['Players', 'LeBron James', ['lebron'],
    'American basketball player, born 1984. A 4-time NBA champion and the NBA\'s all-time leading scorer.'],

  // Teams
  ['Teams', 'Real Madrid', ['real madrid'],
    'Spanish football club founded in 1902, playing at the Santiago Bernabéu. The most successful club in the European Cup / Champions League.'],
  ['Teams', 'Manchester United', ['manchester united', 'man united', 'man utd'],
    'English football club based at Old Trafford, with 20 English league titles. Known as the Red Devils.'],
  ['Teams', 'Pakistan cricket team', ['pakistan'],
    'Known as the Men in Green. Major titles include the 1992 World Cup, the 2009 T20 World Cup and the 2017 Champions Trophy.'],
  ['Teams', 'India cricket team', ['india', 'indian team'],
    'Known as the Men in Blue. Major titles include the 1983 and 2011 ODI World Cups and the 2007 and 2024 T20 World Cups.'],
  ['Teams', 'Los Angeles Lakers', ['lakers'],
    'NBA team with 17 championships. Famous players include Magic Johnson, Kareem Abdul-Jabbar, Kobe Bryant and Shaquille O\'Neal.'],

  // Training
  ['Training', 'Warming up', ['warm up', 'warm-up', 'warmup', 'stretch', 'stretching'],
    '1. 5 minutes of light jogging or skipping\n2. Dynamic stretches: leg swings, arm circles, walking lunges\n3. A few sport-specific movements, building up intensity\n\nSave long static stretches for after the session.'],
  ['Training', 'Building stamina', ['stamina', 'endurance', 'running', 'cardio'],
    '- Train 3 days a week to start\n- Keep most sessions at a pace where you can still talk\n- Add one interval session, such as 1 minute fast and 2 minutes easy, 6 times\n- Increase weekly volume gradually, around 10%'],
  ['Training', 'Strength basics', ['strength', 'gym', 'muscle', 'weights'],
    '- Train 2 to 3 days a week with a rest day between\n- Focus on squats, hinges, pushes, pulls and core\n- Start with 3 sets of 8 to 12 reps\n- Learn good form before adding weight'],
  ['Training', 'Speed and agility', ['speed', 'agility', 'faster', 'sprint'],
    '- Short sprints of 10 to 30 m with full rest\n- Ladder and cone drills\n- Jumps and bounds for power\n- Do speed work while fresh, early in the session'],

  // General guidance
  ['Guidance', 'Food and hydration', ['diet', 'nutrition', 'food', 'eat', 'hydration', 'water'],
    '- Eat carbohydrates and some protein 2 to 3 hours before training\n- Drink water regularly, more in heat\n- Have protein and carbohydrates afterwards\n- Whole foods matter more than supplements'],
  ['Guidance', 'Injuries and recovery', ['injury', 'injured', 'pain', 'sprain', 'recovery', 'sore'],
    'Stop playing if something hurts sharply. For a minor sprain, rest, ice, compress and elevate. See a doctor or physiotherapist for severe pain, swelling, a head knock or anything that does not improve. Get 7 to 9 hours of sleep to recover well.'],
  ['Guidance', 'Choosing a sport', ['choose', 'which sport', 'beginner', 'start playing', 'new to'],
    'Think about what you enjoy:\n- **Team play:** football, cricket, basketball\n- **One-on-one:** tennis, badminton\n- **Solo fitness:** running, swimming, cycling\n\nTry a few sessions at a local club before buying much equipment.'],
]

function matches(text, keyword) {
  // Whole words only, so "eat" does not match "great".
  return new RegExp(`\\b${keyword}\\b`).test(text)
}

export function answerOffline(question) {
  const text = question.toLowerCase().replace(/[’']s\b/g, '')

  const scored = ENTRIES.map((entry) => ({
    entry,
    // Longer keywords are more specific, so they count for more.
    score: entry[2].reduce((sum, k) => sum + (matches(text, k) ? k.length : 0), 0),
  }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)

  if (!scored.length) {
    const topics = ['Rules', 'Events', 'Players', 'Teams', 'Training', 'Guidance']
      .map((category) => {
        const titles = ENTRIES.filter((e) => e[0] === category).map((e) => e[1])
        return `- **${category}:** ${titles.join(', ')}`
      })
      .join('\n')
    return `I don't have that in my offline notes. Here is what I can answer:\n\n${topics}\n\nAdd an API key (see the README) to ask about anything in sport.`
  }

  const [, title, , answer] = scored[0].entry
  return `### ${title}\n\n${answer}`
}
