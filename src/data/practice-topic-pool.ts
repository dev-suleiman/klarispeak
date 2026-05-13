/**
 * Large pool of concrete practice prompts (each ≤120 chars for API).
 * Mix: high school → university → early career → corporate → leadership / civic / gigs.
 */
export const PRACTICE_TOPIC_POOL: readonly string[] = [
	// School & student life
	"Convince your teacher to push back the test by one day",
	"Tell your group chat why you bailed on the project — and actually own it",
	"Run for student council and say something that isn't total fluff",
	"Tell your parents you're changing your major — without a meltdown",
	"Ask your professor for a deadline extension and make it land",
	"Explain to your team why you missed the group meeting",
	"Pitch your school why the vending machines need a healthier option",
	"Give your little sibling actual college advice — not just clichés",
	"Congratulate a friend who got into a school you didn't",
	"Tell your parents about the grade before they see the report card",
	"Talk your friend out of dropping a class they can still pass",
	"Convince your roommate to actually do the dishes",
	"Pitch your teacher on why your essay deserves a second look",
	"Welcome freshmen to your school like a real person, not a brochure",
	"Give your team a pep talk after you're down at halftime",
	"Explain to your coach why you've been off your game lately",
	"Thank the one teacher who actually changed how you think",
	"Tell your study group how to fix your group dynamic — without drama",
	"Defend your club's budget to the student council",
	"Convince your school to add a mental health day to the calendar",
  
	// Early jobs & work life
	"Tell your manager you need more help before you burn out",
	"Explain to a customer why there's a wait — and keep them calm",
	"Give your coworker feedback on something they keep getting wrong",
	"Ask for a raise six months into your first real job",
	"Explain to your boss why you're leaving — and keep it professional",
	"Tell your team the deadline got moved up and hold the room together",
	"Welcome a new coworker on their first day like a real human",
	"Convince your manager to let you try a new way of doing things",
	"Handle an angry customer on the phone without losing your cool",
	"Explain a mistake you made to your boss — take responsibility, offer a fix",
	"Pitch yourself at a job fair in 30 seconds and make it stick",
	"Give a toast at your coworker's going-away lunch",
	"Tell your team you're taking over while the manager is out",
	"Explain to a client why the project is running late",
	"Ask for a day off during the busiest week of the year",
	"Introduce yourself on your first day of a new job",
	"Tell your coworker their idea won't work — and offer an alternative",
	"Convince your team to adopt a tool they're skeptical about",
	"Explain to a customer what the return policy actually means",
	"Walk your replacement through everything before your last day",
  
	// Career & professional growth
	"Pitch yourself in an interview when you have a gap on your résumé",
	"Explain why you're switching careers to someone who thinks it's risky",
	"Give a five-minute presentation you found out about an hour ago",
	"Disagree with your boss in a meeting without making it weird",
	"Ask someone senior for advice without wasting their time",
	"Tell a recruiter why this job fits you — specifically, not generically",
	"Introduce yourself at a networking event when you know nobody there",
	"Follow up after a job interview without sounding desperate",
	"Give a colleague credit in front of leadership — and mean it",
	"Explain your career path to someone who keeps asking why you chose it",
	"Pitch your side project to someone who could actually fund it",
	"Defend a decision your team made when someone pushes back",
	"Thank a mentor who helped you land your current role",
	"Talk to HR about something uncomfortable at work",
	"Convince leadership to not cut your team's project",
	"Explain your job to someone at a family dinner who has no idea what you do",
	"Tell your team what went wrong on a project — without blame",
	"Get a room of strangers excited about something you're working on",
	"Reject a job offer professionally — and leave the door open",
	"Ask for a promotion and actually make the case for it",
  
	// Leadership moments
	"Tell your team the project is changing direction — again",
	"Give difficult feedback to someone who really doesn't want to hear it",
	"Run a meeting that keeps getting derailed by one person",
	"Tell your team layoffs are coming and you don't have all the answers",
	"Explain to your team why the process needs to change — right now",
	"Motivate a team that's clearly exhausted and over it",
	"Set ground rules for a meeting without sounding like a hall monitor",
	"Handle a public disagreement between two team members",
	"Tell your team the timeline slipped and keep morale intact",
	"Give a performance review to someone who's struggling",
	"Defend your team's work to a stakeholder who doesn't get it",
	"Explain why one team member is getting a different opportunity",
	"Ask your team to do more with less — and have them believe it's possible",
	"Welcome a new hire to a team that's been through a lot",
	"Announce a decision the team won't be happy about",
  
	// Everyday real life
	"Tell your landlord the apartment has a problem that needs fixing — now",
	"Explain to your neighbor why their music is too loud — without starting a war",
	"Talk to your doctor about a symptom you've been ignoring",
	"Tell your family at dinner you've made a big life decision",
	"Stand up for yourself when someone talks over you in a meeting",
	"Call your bank to dispute a charge and actually get somewhere",
	"Explain a complicated situation to a relative who keeps misunderstanding",
	"Tell a friend you can't lend them money — and keep the friendship",
	"Talk to your partner about a problem before it becomes a fight",
	"Tell someone their behavior hurt you without making it a huge thing",
	"Decline a social invitation without a fake excuse",
	"Ask for help with something you're embarrassed to admit you need",
	"Tell your parents you're not coming home for the holidays",
	"Convince your family to change a tradition they've had for years",
	"Thank someone who helped you at the exact right time",
  
	// Community & civic life
	"Speak at a town hall about a problem in your neighborhood",
	"Convince your HOA that the new rule is unnecessary",
	"Argue against a local decision at a community meeting",
	"Welcome volunteers at a food drive without sounding corporate",
	"Get a room of strangers to care about a local issue",
	"Ask your community to donate time, not just money",
	"Explain a policy change to neighbors who are upset about it",
	"Thank donors at a fundraiser without putting everyone to sleep",
	"Introduce a guest speaker no one in the room has heard of",
	"Make a case for your neighborhood at a city council meeting",
  
	// Ceremonies & life events
	"Give a wedding speech that actually makes people laugh and cry",
	"Toast your best friend at their engagement party",
	"Eulogy for a grandparent — capture who they really were",
	"Introduce your partner to your whole family for the first time",
	"Give a graduation speech that doesn't sound like every other graduation speech",
	"Toast your team after finishing a really hard project",
	"Welcome people to a celebration you organized",
	"Roast your friend at their birthday in a way that lands",
	"Say something meaningful at a retirement party",
	"Thank everyone who helped you through a hard year",
  
	// Health & personal conversations
	"Tell your doctor what's really been going on — not the short version",
	"Explain to a friend why you're taking a break from drinking",
	"Tell someone you care about that you're worried about them",
	"Talk to your therapist about the thing you've been avoiding",
	"Explain a health decision to a family member who disagrees with it",
	"Tell a friend you need space without making them feel rejected",
	"Have an honest conversation about money with your partner",
	"Explain why you're setting a boundary — and hold it",
	"Ask for support without feeling like you're burdening someone",
	"Tell someone you love what you actually need from them",
  
	// Side hustles & creator economy
	"Pitch your freelance services to a potential client in 60 seconds",
	"Explain to a client why the price went up",
	"Handle a bad review of your small business publicly",
	"Convince someone to hire you instead of the cheaper option",
	"Tell your Etsy buyers why orders are delayed — and keep them",
	"Pitch your content idea to a brand for a sponsorship",
	"Explain what you do online to someone who doesn't get it",
	"Tell a client no to scope creep — without losing the contract",
	"Promote your own work without feeling like you're bragging",
	"Handle a refund request from a customer you know is wrong",
  
	// Tough conversations
	"Tell your parents their advice, this time, isn't helpful",
	"Break bad news to someone who wasn't expecting it at all",
	"Confront a friend who's been flaky for months",
	"Tell a colleague they're taking credit for work that isn't theirs",
	"Explain to someone why their joke wasn't okay",
	"Talk to your teenager about something they don't want to discuss",
	"Apologize to someone you hurt — and actually mean it",
	"Tell someone the truth when a lie would be easier",
	"Have the money conversation you've been avoiding with your family",
	"Tell a close friend their partner is bad news",
  
	// Fun & low-stakes
	"Convince your friends your movie pick is worth watching",
	"Settle a debate at dinner about something nobody can agree on",
	"Explain a sport to someone who has never watched it",
	"Defend your unpopular opinion about a popular thing",
	"Tell a story that happened to you so it's actually entertaining",
	"Convince the group to try the restaurant none of them wanted",
	"Give a toast at a casual backyard hangout without overthinking it",
	"Explain a meme to someone who doesn't get it — without losing them",
	"Make a case for your hometown to someone who's never been",
	"Sell a friend on joining a hobby you love",
  
	// School-specific real scenarios
	"Explain to the class president why your idea is worth trying",
	"Defend the book you actually liked in English class",
	"Tell your lab partner the experiment isn't working — and pivot",
	"Pitch your science project idea to a skeptical teacher",
	"Moderate a class debate without losing control of the room",
	"Give feedback on a classmate's presentation without being harsh",
	"Explain your college essay topic to your counselor",
	"Tell your teammates the game plan before the big match",
	"Motivate your study group the night before finals",
	"Present your research to people outside your field",
  
	// Tech & workplace specifics
	"Explain a technical problem to someone non-technical — without dumbing it down",
	"Present a product demo that goes off-script",
	"Convince your team to change how they give status updates",
	"Walk a client through a deliverable that isn't quite what they asked for",
	"Explain why a feature got cut from the product",
	"Give feedback on a colleague's design they're really proud of",
	"Explain the outage to a customer who's losing money because of it",
	"Pitch a process improvement to a team that hates change",
	"Tell a stakeholder the data doesn't support their assumption",
	"Give a project update when things are behind and you don't have answers yet",
  
	// Parenting & family
	"Tell your kid they didn't make the team — tonight",
	"Explain to your child why the plan changed at the last minute",
	"Have the money talk with your teenager before they go to college",
	"Tell your parents how you actually want to raise your kids",
	"Explain to your child why someone in the family is sick",
	"Set rules with your kid that stick — and explain the why",
	"Convince your partner on a big parenting decision you disagree on",
	"Talk to another parent about their child's behavior toward yours",
	"Explain a hard news story to your kid at the right level",
	"Thank your own parent for something specific — out loud",
  
	// Just for practice — pure speaking skill builders
	"Explain something you're an expert in to a complete beginner",
	"Tell a true story from your life in under two minutes",
	"Summarize a book in one minute so someone wants to read it",
	"Give someone directions to a place you know well — only using words",
	"Describe your dream job to someone who's never heard of the field",
	"Explain a law, rule, or policy in plain language",
	"Pitch an idea you came up with on the spot",
	"Introduce a stranger at an event based only on what they just told you",
	"Tell someone why they should visit your city",
	"Explain your morning routine in a way that's actually interesting",
  ];

/** Fisher–Yates shuffle then take `count` unique topics. */
export function pickRandomPracticeTopics(
	pool: readonly string[],
	count: number,
): string[] {
	const copy = [...pool];
	for (let i = copy.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[copy[i], copy[j]] = [copy[j]!, copy[i]!];
	}
	return copy.slice(0, Math.min(count, copy.length));
}

/** One random line (e.g. Gemini fallback). */
export function randomPracticeTopic(
	pool: readonly string[] = PRACTICE_TOPIC_POOL,
): string {
	return pool[Math.floor(Math.random() * pool.length)]!;
}
