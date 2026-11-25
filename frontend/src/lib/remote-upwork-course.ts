import type { Chapter, L } from '@/lib/remote-sites'

/**
 * The Upwork course: the pages between "Create your account" and "Get paid". Built from Abel Adisu's own Upwork
 * sessions ("Get Started on Upwork" slides and "Get Active on Upwork: One-Hour Session", both downloadable below).
 * Upwork's fees, Connects prices and rules change: keep this in line with the PDFs and Upwork's help centre.
 */

export const UPWORK_FILES: { title: L; note: L; href: string }[] = [
  {
    title: { en: 'Get Started on Upwork: session slides', am: 'በUpwork ይጀምሩ፦ የስልጠና ስላይዶች' },
    note: { en: '14 pages, by Abel Adisu. From zero to your first proposal.', am: '14 ገጽ፣ በአቤል አዲሱ። ከዜሮ እስከ የመጀመሪያ ማመልከቻዎ።' },
    href: '/guides/upwork-get-started-slides.pdf',
  },
  {
    title: { en: 'Get Active on Upwork: one-hour session with worksheet', am: 'በUpwork ንቁ ይሁኑ፦ የአንድ ሰዓት ስልጠና ከመለማመጃ ጋር' },
    note: { en: '12 pages, by Abel Adisu. Profile, job scoring, proposals, pricing and a 7-day plan.', am: '12 ገጽ፣ በአቤል አዲሱ። ፕሮፋይል፣ ስራ መምረጥ፣ ማመልከቻ፣ ዋጋና የ7 ቀን እቅድ።' },
    href: '/guides/upwork-one-hour-session.pdf',
  },
]

export const UPWORK_COURSE: Chapter[] = [
  {
    slug: 'choose-your-lane',
    title: { en: 'Choose your skill lane', am: 'የችሎታ መስመርዎን ይምረጡ' },
    lead: { en: 'Clients hire for problems, not skills. A clear, narrow offer beats a vague one.', am: 'ደንበኞች የሚቀጥሩት ለችግር እንጂ ለችሎታ አይደለም። ግልጽና ጠባብ አቅርቦት ከአጠቃላዩ ይበልጣል።' },
    blocks: [
      {
        kind: 'compare',
        left: { title: { en: 'Too broad', am: 'በጣም ሰፊ' }, items: [{ en: '"I am a web developer."', am: '"የድረ-ገጽ ገንቢ ነኝ።"' }, { en: '"I can do any design."', am: '"ማንኛውንም ዲዛይን እሰራለሁ።"' }] },
        right: {
          title: { en: 'Better', am: 'የተሻለ' },
          items: [
            { en: '"Java Spring Boot developer for small business APIs and admin dashboards."', am: '"ለትናንሽ ንግዶች API እና የአስተዳደር ዳሽቦርድ የሚሰራ Java Spring Boot ገንቢ።"' },
            { en: '"Logo and social media design for cafés and shops."', am: '"ለካፌዎችና ሱቆች የሎጎና የሶሻል ሚዲያ ዲዛይን።"' },
          ],
        },
      },
      {
        kind: 'steps',
        title: { en: 'Your lane has three parts', am: 'መስመርዎ ሶስት ክፍሎች አሉት' },
        items: [
          { en: 'Two or three skills you can prove.', am: 'ማረጋገጥ የሚችሏቸው ሁለት ወይም ሶስት ችሎታዎች።' },
          { en: 'One kind of client problem you can solve.', am: 'የሚፈቱት አንድ አይነት የደንበኛ ችግር።' },
          { en: 'A job size you can finish in 1 to 4 weeks.', am: 'በ1 እስከ 4 ሳምንት የሚጨርሱት የስራ መጠን።' },
        ],
      },
      {
        kind: 'checks',
        title: { en: 'Write three lanes, then pick the one with 4 "yes" answers', am: 'ሶስት መስመሮችን ይጻፉ፣ ከዚያ 4 "አዎ" ያገኘውን ይምረጡ' },
        items: [
          { en: 'Can I show a finished project (even a school or free one) with these skills?', am: 'በእነዚህ ችሎታዎች የተሰራ የተጠናቀቀ ፕሮጀክት (የትምህርት ቤት ወይም በነጻ የተሰራም ቢሆን) ማሳየት እችላለሁ?' },
          { en: 'Are there Upwork job posts asking for this? (Search it now.)', am: 'ይህን የሚጠይቁ የUpwork ስራዎች አሉ? (አሁኑኑ ይፈልጉ።)' },
          { en: 'Could I finish a small job of this type in 1 to 2 weeks?', am: 'የዚህን አይነት ትንሽ ስራ በ1 እስከ 2 ሳምንት መጨረስ እችላለሁ?' },
          { en: 'Do I enjoy this enough to do it again next week?', am: 'በሚቀጥለው ሳምንት እንደገና ለመስራት እስኪያስደስተኝ ድረስ እወደዋለሁ?' },
        ],
      },
      { kind: 'tip', text: { en: 'Only put a skill in your title when you can point to a finished project that uses it.', am: 'በርዕስዎ ውስጥ ችሎታ የሚያስገቡት ያንን ችሎታ የተጠቀመ የተጠናቀቀ ፕሮጀክት ማሳየት ሲችሉ ብቻ ነው።' } },
    ],
  },
  {
    slug: 'profile',
    title: { en: 'Build a profile that gets clicks', am: 'የሚመረጥ ፕሮፋይል ይስሩ' },
    lead: { en: 'Your profile is a shop window. A client decides in about 5 seconds from your photo, title and first lines.', am: 'ፕሮፋይልዎ የሱቅ መስኮት ነው። ደንበኛ ከፎቶዎ፣ ከርዕስዎና ከመጀመሪያ መስመሮችዎ በ5 ሰከንድ ገደማ ይወስናል።' },
    blocks: [
      {
        kind: 'table',
        head: [{ en: 'Part', am: 'ክፍል' }, { en: 'What to write', am: 'ምን እንደሚጻፍ' }],
        rows: [
          [{ en: 'Photo', am: 'ፎቶ' }, { en: 'A clear face photo, good light, plain background. No group photo, no logo.', am: 'ፊትዎ በግልጽ የሚታይ፣ ጥሩ ብርሃን፣ ቀላል ዳራ። የቡድን ፎቶ ወይም ሎጎ አይሁን።' }],
          [{ en: 'Title', am: 'ርዕስ' }, { en: 'Your lane in one line with your top 2 skills, e.g. "Full-Stack Developer | Java Spring Boot".', am: 'መስመርዎ በአንድ መስመር ከ2 ዋና ችሎታዎች ጋር፤ ለምሳሌ "Full-Stack Developer | Java Spring Boot"።' }],
          [{ en: 'Overview', am: 'መግለጫ' }, { en: 'Who you help, what you deliver, one piece of proof. Short paragraphs, plain words.', am: 'ማንን እንደሚረዱ፣ ምን እንደሚያቀርቡ፣ አንድ ማስረጃ። አጭር አንቀጾች፣ ቀላል ቃላት።' }],
          [{ en: 'Skills', am: 'ችሎታዎች' }, { en: 'Only skills you can really do, the ones clients search for.', am: 'በእውነት የሚችሏቸውን ብቻ፤ ደንበኞች የሚፈልጓቸውን።' }],
          [{ en: 'Portfolio', am: 'የስራ ናሙና' }, { en: '2 or 3 projects: a picture, the problem, what you built, the result.', am: '2 ወይም 3 ፕሮጀክቶች፦ ፎቶ፣ ችግሩ፣ የሰሩት፣ ውጤቱ።' }],
          [{ en: 'Rate', am: 'ዋጋ' }, { en: 'A starting rate you can defend. You raise it after your first reviews.', am: 'ሊከላከሉት የሚችሉት መነሻ ዋጋ። ከመጀመሪያ ግምገማዎች በኋላ ይጨምሩታል።' }],
          [{ en: 'Verification', am: 'ማረጋገጫ' }, { en: 'Finish ID and phone verification before you send your first proposal.', am: 'የመጀመሪያ ማመልከቻዎን ከመላክዎ በፊት የመታወቂያና የስልክ ማረጋገጫ ይጨርሱ።' }],
        ],
      },
      {
        kind: 'template',
        title: { en: 'Overview template (fill the brackets)', am: 'የመግለጫ ቅጽ (ቅንፎቹን ይሙሉ)' },
        text: `I help [type of client] with [specific problem] using [your 2 or 3 skills].

Recent work:
- [Project 1]: [what you built] in [time]. [Result or feedback].
- [Project 2]: [what you built] in [time].

How I work: I reply within [X] hours, share progress every [period],
and write down the scope before I start.`,
      },
      {
        kind: 'bullets',
        title: { en: 'No work history yet? Build 2–3 portfolio pieces first', am: 'እስካሁን የስራ ታሪክ የለዎትም? መጀመሪያ 2–3 የስራ ናሙናዎችን ይስሩ' },
        items: [
          { en: 'A class project with a clear problem and result.', am: 'ግልጽ ችግርና ውጤት ያለው የትምህርት ፕሮጀክት።' },
          { en: 'A small job for a local shop or a friend\'s club in Sodo (agree in writing what you will build).', am: 'በሶዶ ላለ ሱቅ ወይም የጓደኛ ክበብ ትንሽ ስራ (የሚሰሩትን በጽሑፍ ይስማሙ)።' },
          { en: 'An open-source fix, with the code on GitHub and a working demo.', am: 'የopen-source ማስተካከያ፣ ኮዱ GitHub ላይ ከሚሰራ ማሳያ ጋር።' },
        ],
      },
      { kind: 'tip', text: { en: 'Never use other people\'s work as your own. One honest small project beats ten copied ones.', am: 'የሌሎችን ስራ የራስዎ አድርገው በፍጹም አያቅርቡ። አንድ እውነተኛ ትንሽ ፕሮጀክት ከአስር የተቀዱ ይበልጣል።' } },
    ],
  },
  {
    slug: 'find-jobs',
    title: { en: 'Find and score jobs', am: 'ስራዎችን ይፈልጉና ይመዝኑ' },
    lead: { en: 'Use search and filters, not random scrolling. Score each job before you spend Connects on it.', am: 'በዘፈቀደ ከመሸብለል ይልቅ ፍለጋና ማጣሪያ ይጠቀሙ። Connects ከማውጣትዎ በፊት እያንዳንዱን ስራ ይመዝኑ።' },
    blocks: [
      {
        kind: 'steps',
        title: { en: 'Search like this', am: 'እንዲህ ይፈልጉ' },
        items: [
          { en: 'Type your lane keywords, e.g. "Spring Boot API" or "logo design".', am: 'የመስመርዎን ቃላት ይጻፉ፤ ለምሳሌ "Spring Boot API" ወይም "logo design"።' },
          { en: 'Posted: last 24 hours or last week. New jobs get the most attention.', am: 'የተለጠፈበት፦ ባለፉት 24 ሰዓታት ወይም ባለፈው ሳምንት። አዳዲስ ስራዎች ብዙ ትኩረት ያገኛሉ።' },
          { en: 'Client history: payment verified, and has hired before.', am: 'የደንበኛ ታሪክ፦ ክፍያው የተረጋገጠ፣ ከዚህ በፊት የቀጠረ።' },
          { en: 'Experience level: entry or intermediate. Project length: under 1 month.', am: 'የልምድ ደረጃ፦ entry ወይም intermediate። የፕሮጀክት ርዝመት፦ ከ1 ወር በታች።' },
        ],
      },
      {
        kind: 'checks',
        title: { en: 'The 5-point score: apply only at 4 or 5', am: 'የ5 ነጥብ መለኪያ፦ በ4 ወይም በ5 ብቻ ያመልክቱ' },
        items: [
          { en: 'The post names the exact skills in my lane.', am: 'ማስታወቂያው በመስመሬ ያሉትን ትክክለኛ ችሎታዎች ይጠቅሳል።' },
          { en: 'The budget or rate is clear and fair for the work.', am: 'በጀቱ ወይም ዋጋው ግልጽና ለስራው ፍትሐዊ ነው።' },
          { en: 'The client has paid before, or payment is verified.', am: 'ደንበኛው ከዚህ በፊት ከፍሏል፣ ወይም ክፍያው ተረጋግጧል።' },
          { en: 'I can finish it in 1 to 4 weeks.', am: 'በ1 እስከ 4 ሳምንት መጨረስ እችላለሁ።' },
          { en: 'It has a real problem to solve, not just a list of tasks.', am: 'የተግባር ዝርዝር ብቻ ሳይሆን የሚፈታ እውነተኛ ችግር አለው።' },
        ],
      },
      {
        kind: 'warn',
        title: { en: 'Red flags: skip the job if…', am: 'የአደጋ ምልክቶች፦ ስራውን ይዝለሉ፣ ከሆነ…' },
        items: [
          { en: 'They ask you to move to WhatsApp, Telegram or email before a contract.', am: 'ከውል በፊት ወደ WhatsApp፣ ቴሌግራም ወይም ኢሜይል እንዲሄዱ ከጠየቁ።' },
          { en: 'They ask you to pay a fee, buy software or download an unknown file.', am: 'ክፍያ እንዲከፍሉ፣ ሶፍትዌር እንዲገዙ ወይም ያልታወቀ ፋይል እንዲያወርዱ ከጠየቁ።' },
          { en: 'They ask for your bank login, card number or ID photos outside Upwork.', am: 'ከUpwork ውጪ የባንክ መግቢያዎን፣ የካርድ ቁጥርዎን ወይም የመታወቂያ ፎቶ ከጠየቁ።' },
          { en: 'Very high pay for very little work, or "easy money" words.', am: 'ለትንሽ ስራ በጣም ከፍተኛ ክፍያ፣ ወይም "ቀላል ገንዘብ" የሚሉ ቃላት።' },
        ],
      },
      { kind: 'tip', text: { en: 'Never spend Connects on a job that scores below 4. A wasted proposal is a wasted credit.', am: 'ከ4 በታች ነጥብ ባገኘ ስራ ላይ Connects በፍጹም አያውጡ። የባከነ ማመልከቻ የባከነ ክሬዲት ነው።' } },
    ],
  },
  {
    slug: 'proposal',
    title: { en: 'Write a proposal that gets replies', am: 'መልስ የሚያገኝ ማመልከቻ ይጻፉ' },
    lead: { en: 'A client reads the first two lines and decides. Show you read the post, understood the problem and did something similar.', am: 'ደንበኛ የመጀመሪያዎቹን ሁለት መስመሮች አንብቦ ይወስናል። ማስታወቂያውን እንዳነበቡ፣ ችግሩን እንደተረዱና ተመሳሳይ ነገር እንደሰሩ ያሳዩ።' },
    blocks: [
      {
        kind: 'steps',
        title: { en: 'The proposal in 5 parts (under about 150 words)', am: 'ማመልከቻው በ5 ክፍሎች (ከ150 ቃላት በታች ገደማ)' },
        items: [
          { en: 'Hook: their problem, in your own words (1–2 lines).', am: 'መክፈቻ፦ ችግራቸው፣ በራስዎ ቃላት (1–2 መስመር)።' },
          { en: 'Proof: one similar project and its result.', am: 'ማስረጃ፦ አንድ ተመሳሳይ ፕሮጀክትና ውጤቱ።' },
          { en: 'Approach: how you will do it, in 3 short steps.', am: 'አቀራረብ፦ እንዴት እንደሚሰሩት፣ በ3 አጭር ደረጃዎች።' },
          { en: 'Question: one smart question about access, data or scope.', am: 'ጥያቄ፦ ስለ መዳረሻ፣ ዳታ ወይም የስራ ወሰን አንድ ብልህ ጥያቄ።' },
          { en: 'Next step: a short call or a clear first milestone.', am: 'ቀጣይ እርምጃ፦ አጭር ጥሪ ወይም ግልጽ የመጀመሪያ ደረጃ።' },
        ],
      },
      {
        kind: 'compare',
        left: {
          title: { en: 'Weak', am: 'ደካማ' },
          items: [{ en: '"Hi, I am an expert in Java with 5 years of experience. I can do this job very fast and with high quality. Please hire me."', am: '"ሰላም፣ በJava የ5 ዓመት ልምድ ያለኝ ባለሙያ ነኝ። ይህን ስራ በፍጥነትና በጥራት እሰራለሁ። እባክዎ ይቅጠሩኝ።"' }],
        },
        right: {
          title: { en: 'Strong', am: 'ጠንካራ' },
          items: [{
            en: '"You need an admin dashboard that reads orders from your API and shows daily totals. I built a similar Spring Boot admin API with role-based login for a clinic. My plan: (1) confirm the API fields and roles, (2) build the endpoints and one dashboard page, (3) test with your real data. One question: will the dashboard only read data, or also write it?"',
            am: '"ከAPIዎ ትዕዛዞችን አንብቦ የዕለቱን ድምር የሚያሳይ ዳሽቦርድ ያስፈልግዎታል። ለአንድ ክሊኒክ ተመሳሳይ Spring Boot API በሚና የተመሰረተ መግቢያ ሰርቻለሁ። እቅዴ፦ (1) የAPI መስኮችንና ሚናዎችን ማረጋገጥ፣ (2) endpoints እና አንድ ዳሽቦርድ ገጽ መስራት፣ (3) በእውነተኛ ዳታዎ መሞከር። አንድ ጥያቄ፦ ዳሽቦርዱ ዳታ ያነባል ብቻ ወይስ ይጽፋልም?"',
          }],
        },
      },
      {
        kind: 'template',
        title: { en: 'Proposal template (fill the brackets)', am: 'የማመልከቻ ቅጽ (ቅንፎቹን ይሙሉ)' },
        text: `Hi [client's first name or "there"],

You need [the problem, in your words]. I have built [similar project]
using [skill 1] and [skill 2], which [result or what it solved].

My plan:
1. [first step, using the client's words]
2. [second step]
3. [final step and how you test it]

One question: [specific question about access, data, or scope]?

I can start [when] and share a first milestone by [date].
[Your first name]`,
      },
      {
        kind: 'checks',
        title: { en: 'Check before you send', am: 'ከመላክዎ በፊት ያረጋግጡ' },
        items: [
          { en: 'The first 2 lines name the client\'s problem, not my name.', am: 'የመጀመሪያዎቹ 2 መስመሮች የደንበኛውን ችግር ይጠቅሳሉ እንጂ ስሜን አይደለም።' },
          { en: 'I named one similar project and one result.', am: 'አንድ ተመሳሳይ ፕሮጀክትና አንድ ውጤት ጠቅሻለሁ።' },
          { en: 'I have 3 approach steps that match the post.', am: 'ከማስታወቂያው ጋር የሚስማሙ 3 የአቀራረብ ደረጃዎች አሉኝ።' },
          { en: 'I asked one useful question, and it is under about 150 words.', am: 'አንድ ጠቃሚ ጥያቄ ጠይቄያለሁ፣ ከ150 ቃላት በታችም ነው።' },
        ],
      },
      { kind: 'tip', text: { en: 'Short, clear sentences beat long, fancy ones. Your English does not need to be perfect, it needs to be easy to read.', am: 'አጭርና ግልጽ ዓረፍተ ነገሮች ከረጃጅምና ከተዋቡት ይበልጣሉ። እንግሊዝኛዎ ፍጹም መሆን አያስፈልገውም፣ ለማንበብ ቀላል መሆን አለበት።' } },
    ],
  },
  {
    slug: 'first-client',
    title: { en: 'Get your first client', am: 'የመጀመሪያ ደንበኛዎን ያግኙ' },
    lead: { en: 'Your first job is usually the hardest. It is about proof, not money: a small job with a 5-star review is worth more than a big profile with no history.', am: 'የመጀመሪያው ስራ ብዙውን ጊዜ በጣም ከባዱ ነው። ስለ ገንዘብ ሳይሆን ስለ ማስረጃ ነው፦ ባለ 5 ኮከብ ግምገማ ያለው ትንሽ ስራ ታሪክ ከሌለው ትልቅ ፕሮፋይል ይበልጣል።' },
    blocks: [
      {
        kind: 'table',
        head: [{ en: 'Day', am: 'ቀን' }, { en: 'Your first 7 days (under an hour a day)', am: 'የመጀመሪያዎቹ 7 ቀናትዎ (በቀን ከአንድ ሰዓት በታች)' }],
        rows: [
          [{ en: 'Day 1', am: 'ቀን 1' }, { en: 'Finish your profile: title, overview, skills, rate, ID and phone verification.', am: 'ፕሮፋይልዎን ይጨርሱ፦ ርዕስ፣ መግለጫ፣ ችሎታዎች፣ ዋጋ፣ የመታወቂያና የስልክ ማረጋገጫ።' }],
          [{ en: 'Day 2', am: 'ቀን 2' }, { en: 'Build or update one portfolio project with a picture and a description.', am: 'ፎቶና መግለጫ ያለው አንድ የስራ ናሙና ይስሩ ወይም ያሻሽሉ።' }],
          [{ en: 'Day 3', am: 'ቀን 3' }, { en: 'Search 3 times with your lane keywords and score 6 jobs.', am: 'በመስመርዎ ቃላት 3 ጊዜ ይፈልጉና 6 ስራዎችን ይመዝኑ።' }],
          [{ en: 'Day 4', am: 'ቀን 4' }, { en: 'Send your first proposal to a job scoring 4 or 5.', am: '4 ወይም 5 ነጥብ ላገኘ ስራ የመጀመሪያ ማመልከቻዎን ይላኩ።' }],
          [{ en: 'Day 5', am: 'ቀን 5' }, { en: 'Send one more proposal. Reply to any message within 4 hours.', am: 'አንድ ተጨማሪ ማመልከቻ ይላኩ። ለማንኛውም መልእክት በ4 ሰዓት ውስጥ ይመልሱ።' }],
          [{ en: 'Day 6', am: 'ቀን 6' }, { en: 'Review both proposals: what got a reply? Update your template.', am: 'ሁለቱንም ማመልከቻዎች ይገምግሙ፦ የትኛው መልስ አገኘ? ቅጽዎን ያሻሽሉ።' }],
          [{ en: 'Day 7', am: 'ቀን 7' }, { en: 'Send two more proposals. Check your Connects and set next week\'s limit.', am: 'ሁለት ተጨማሪ ማመልከቻዎች ይላኩ። Connectsዎን ያረጋግጡና የሚቀጥለውን ሳምንት ገደብ ያስቀምጡ።' }],
        ],
      },
      {
        kind: 'bullets',
        title: { en: 'What to expect', am: 'ምን ይጠበቃል' },
        items: [
          { en: 'Week 1: profile done, first proposals sent, maybe no replies yet. That is normal.', am: 'ሳምንት 1፦ ፕሮፋይል ተጠናቋል፣ የመጀመሪያ ማመልከቻዎች ተልከዋል፣ ምናልባት እስካሁን መልስ የለም። ይህ የተለመደ ነው።' },
          { en: 'Weeks 2 to 4: steady proposals, small changes to your hook and portfolio, first interviews.', am: 'ሳምንት 2 እስከ 4፦ የማያቋርጡ ማመልከቻዎች፣ በመክፈቻዎና በናሙናዎ ትናንሽ ለውጦች፣ የመጀመሪያ ቃለ መጠይቆች።' },
          { en: 'Month 2 and later: first finished job, first review, then a decision about your rate.', am: 'ወር 2 እና ከዚያ በኋላ፦ የመጀመሪያ የተጠናቀቀ ስራ፣ የመጀመሪያ ግምገማ፣ ከዚያ ስለ ዋጋዎ ውሳኔ።' },
        ],
      },
      { kind: 'tip', text: { en: 'No reply after 5 proposals? Change one thing, your hook or your portfolio, not everything at once.', am: 'ከ5 ማመልከቻዎች በኋላ መልስ የለም? አንድ ነገር ይቀይሩ፣ መክፈቻዎን ወይም ናሙናዎን፤ ሁሉንም በአንድ ጊዜ አይደለም።' } },
      {
        kind: 'text',
        text: {
          en: 'Abel Adisu, who built Sodo Gebeya, started on Upwork the same way: small hourly jobs at $5 and $10 and many proposals. The reviews from those first jobs are what made higher rates possible later.',
          am: 'ሶዶ ገበያን የገነባው አቤል አዲሱ በUpwork የጀመረው በዚሁ መንገድ ነው፦ በሰዓት $5 እና $10 የሚከፈሉ ትናንሽ ስራዎችና ብዙ ማመልከቻዎች። በኋላ ከፍ ያለ ዋጋ ያስቻሉት የእነዚያ የመጀመሪያ ስራዎች ግምገማዎች ናቸው።',
        },
      },
    ],
  },
  {
    slug: 'do-the-work',
    title: { en: 'Do the work well', am: 'ስራውን በደንብ ይስሩ' },
    lead: { en: 'Clients rehire people who are clear, on time and easy to work with. Small scope, clear updates, no surprises.', am: 'ደንበኞች እንደገና የሚቀጥሩት ግልጽ፣ በሰዓቱ የሚያደርሱና በቀላሉ አብረው የሚሰሩ ሰዎችን ነው። ትንሽ ወሰን፣ ግልጽ መረጃ፣ ያልተጠበቀ ነገር የለም።' },
    blocks: [
      {
        kind: 'compare',
        left: {
          title: { en: 'Hourly', am: 'በሰዓት' },
          items: [
            { en: 'Best for ongoing work or an unclear scope.', am: 'ለቀጣይ ስራ ወይም ግልጽ ላልሆነ ወሰን ተስማሚ።' },
            { en: 'Use Upwork\'s time tracker and send a weekly summary.', am: 'የUpwork የሰዓት መከታተያ ይጠቀሙና ሳምንታዊ ማጠቃለያ ይላኩ።' },
          ],
        },
        right: {
          title: { en: 'Fixed price', am: 'የተወሰነ ዋጋ' },
          items: [
            { en: 'Best for a clear, small job: good for first jobs.', am: 'ለግልጽ ትንሽ ስራ ተስማሚ፤ ለመጀመሪያ ስራዎች ጥሩ ነው።' },
            { en: 'Write the deliverables and milestones in the offer.', am: 'የሚደርሱትን ነገሮችና ደረጃዎች በውሉ ውስጥ ይጻፉ።' },
          ],
        },
      },
      {
        kind: 'steps',
        title: { en: 'From contract to 5 stars', am: 'ከውል እስከ 5 ኮከብ' },
        items: [
          { en: 'Before you start, write the scope in one message: what you will deliver and by when.', am: 'ከመጀመርዎ በፊት ወሰኑን በአንድ መልእክት ይጻፉ፦ ምን እንደሚያደርሱና መቼ።' },
          { en: 'Ask for everything you need on day one: logins, files, examples.', am: 'የሚያስፈልግዎትን ሁሉ በመጀመሪያው ቀን ይጠይቁ፦ መግቢያዎች፣ ፋይሎች፣ ምሳሌዎች።' },
          { en: 'Send short progress updates, even when there is a problem.', am: 'ችግር ቢኖርም አጭር የሂደት መረጃ ይላኩ።' },
          { en: 'Deliver on time, explain what you did, and ask the client to check it.', am: 'በሰዓቱ ያድርሱ፣ የሰሩትን ያብራሩ፣ ደንበኛው እንዲያረጋግጥ ይጠይቁ።' },
          { en: 'When the client asks for something new, offer it as a new milestone.', am: 'ደንበኛው አዲስ ነገር ሲጠይቅ እንደ አዲስ ደረጃ (milestone) ያቅርቡት።' },
        ],
      },
      { kind: 'tip', text: { en: 'Keep all talk and payment on Upwork. Paying outside can cost you your account and leaves you without protection.', am: 'ሁሉንም ንግግርና ክፍያ በUpwork ያድርጉ። ከውጪ መክፈል ሂሳብዎን ሊያሳጣዎት ይችላል፣ ጥበቃም ያሳጣዎታል።' } },
    ],
  },
  {
    slug: 'reviews-and-rate',
    title: { en: 'Reviews, your rate and growing', am: 'ግምገማዎች፣ ዋጋዎና እድገት' },
    lead: { en: 'Low rates for your first reviews, then higher rates with proof. That is the normal path.', am: 'ለመጀመሪያ ግምገማዎች ዝቅተኛ ዋጋ፣ ከዚያ በማስረጃ ከፍ ያለ ዋጋ። ይህ የተለመደው መንገድ ነው።' },
    blocks: [
      {
        kind: 'steps',
        title: { en: 'Set your rate with a simple rule', am: 'ዋጋዎን በቀላል ደንብ ያስቀምጡ' },
        items: [
          { en: 'Write your monthly target in USD.', am: 'ወርሃዊ ግብዎን በዶላር ይጻፉ።' },
          { en: 'Divide it by the hours you can really sell (many freelancers sell 60–70% of their working time).', am: 'በእውነት በሚሸጧቸው ሰዓታት ያካፍሉት (ብዙ ፍሪላንሰሮች ከስራ ጊዜያቸው 60–70% ይሸጣሉ)።' },
          { en: 'Compare with similar profiles in your lane. Start in the lower-middle of that range.', am: 'በመስመርዎ ካሉ ተመሳሳይ ፕሮፋይሎች ጋር ያወዳድሩ። ከዚያ ክልል ዝቅተኛ-መካከለኛው ይጀምሩ።' },
          { en: 'Raise your rate after every 3 to 5 good reviews, not every week.', am: 'ዋጋዎን ከእያንዳንዱ 3 እስከ 5 ጥሩ ግምገማ በኋላ ይጨምሩ፣ በየሳምንቱ አይደለም።' },
        ],
      },
      {
        kind: 'bullets',
        title: { en: 'How your profile grows', am: 'ፕሮፋይልዎ እንዴት ያድጋል' },
        items: [
          { en: 'Job Success shows how many of your jobs ended well. Finish every job properly, even small ones.', am: 'Job Success ምን ያህል ስራዎችዎ በጥሩ እንዳለቁ ያሳያል። ትናንሽ ቢሆኑም እያንዳንዱን ስራ በአግባቡ ይጨርሱ።' },
          { en: 'Good reviews and steady work can earn badges like Top Rated, which bring more invitations.', am: 'ጥሩ ግምገማዎችና የማያቋርጥ ስራ እንደ Top Rated ያሉ ባጆችን ያስገኛሉ፤ ብዙ ግብዣዎችንም ያመጣሉ።' },
          { en: 'Happy clients come back: offer to help with the next part of their project.', am: 'የረኩ ደንበኞች ይመለሳሉ፤ በፕሮጀክታቸው ቀጣይ ክፍል ለመርዳት ያቅርቡ።' },
          { en: 'Update your title and portfolio as you finish bigger work.', am: 'ትልልቅ ስራዎችን ሲጨርሱ ርዕስዎንና ናሙናዎን ያሻሽሉ።' },
        ],
      },
      {
        kind: 'warn',
        title: { en: 'Never', am: 'በፍጹም' },
        items: [
          { en: 'Never share your account with anyone.', am: 'ሂሳብዎን ለማንም በፍጹም አያጋሩ።' },
          { en: 'Never buy or accept fake reviews.', am: 'የውሸት ግምገማ በፍጹም አይግዙ ወይም አይቀበሉ።' },
          { en: 'Never take payment outside Upwork before or after a contract.', am: 'ከውል በፊትም ሆነ በኋላ ከUpwork ውጪ ክፍያ በፍጹም አይቀበሉ።' },
        ],
      },
    ],
  },
]
