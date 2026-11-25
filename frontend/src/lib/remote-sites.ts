/**
 * Work from home: real websites where people in Sodo can earn online, each with a full guide (who can work, skills,
 * how it works, how to sign up, how to get paid in Ethiopia). Written in English and Amharic.
 *
 * Facts were checked on 25 Nov 2026 against each site's own help pages (links in `sources`). Rules, fees and payout
 * methods change: check again before changing a guide, and keep `checked` up to date. To add a site, add an entry
 * here and its slug to SeoController's sitemap list.
 */

import { BATCH_A } from '@/lib/remote/batch-a'
import { BATCH_B } from '@/lib/remote/batch-b'
import { BATCH_C } from '@/lib/remote/batch-c'
import { BATCH_D } from '@/lib/remote/batch-d'
import { BATCH_E } from '@/lib/remote/batch-e'
import { BATCH_F } from '@/lib/remote/batch-f'
import { UPWORK_COURSE, UPWORK_FILES } from '@/lib/remote-upwork-course'

export type L = { en: string; am: string }

/** One piece of a guide page. */
export type Block =
  | { kind: 'text'; text: L }
  | { kind: 'steps'; title?: L; items: L[] }
  | { kind: 'bullets'; title?: L; items: L[] }
  | { kind: 'checks'; title?: L; items: L[] }
  | { kind: 'chips'; title?: L; items: L[] }
  | { kind: 'note'; title: L; items: L[] }
  | { kind: 'warn'; title: L; items: L[] }
  | { kind: 'tip'; text: L }
  /** a fill-in template, kept in English because the site itself is in English */
  | { kind: 'template'; title: L; text: string }
  | { kind: 'table'; head: [L, L]; rows: [L, L][] }
  | { kind: 'compare'; left: { title: L; items: L[] }; right: { title: L; items: L[] } }
  | { kind: 'files'; title: L; items: { title: L; note: L; href: string }[] }

/** One page of a guide. */
export type Chapter = { slug: string; title: L; lead?: L; blocks: Block[] }

export type Group = 'freelance' | 'tech' | 'jobs' | 'teaching' | 'translation' | 'ai' | 'ethiopian'

/** The groups in the order the page shows them. */
export const GROUPS: { key: Group; label: L }[] = [
  { key: 'ethiopian', label: { en: 'Ethiopian sites', am: 'የኢትዮጵያ ድረ-ገጾች' } },
  { key: 'freelance', label: { en: 'Freelance marketplaces', am: 'የፍሪላንስ ገበያዎች' } },
  { key: 'teaching', label: { en: 'Teach online', am: 'በኦንላይን ማስተማር' } },
  { key: 'translation', label: { en: 'Translation', am: 'ትርጉም' } },
  { key: 'tech', label: { en: 'Tech jobs', am: 'የቴክ ስራዎች' } },
  { key: 'jobs', label: { en: 'Remote job boards', am: 'የርቀት ስራ ማስታወቂያዎች' } },
  { key: 'ai', label: { en: 'AI training tasks', am: 'የAI ማሰልጠኛ ስራዎች' } },
]

export type RemoteSite = {
  slug: string
  group: Group
  name: string
  /** the site's address, opened in a new tab */
  url: string
  /** a colour for its badge (we never copy the site's own logo) */
  color: string
  kind: L
  level: 'beginner' | 'any' | 'experienced'
  tagline: L
  what: L
  who: L[]
  skills: L[]
  how: L[]
  signup: L[]
  pay: L[]
  /** things to check before starting, because they change or we could not confirm them */
  check?: L[]
  tips: L[]
  checked: string
  sources: string[]
  /** extra course pages, shown after "Create your account" (e.g. Upwork's profile, proposal and first-client pages) */
  course?: Chapter[]
  /** a new guide: hidden from visitors until an admin shows it (Admin -> Work from home; also RemoteSitesService) */
  hiddenByDefault?: boolean
  /** downloads (PDFs) shown on the first page */
  files?: { title: L; note: L; href: string }[]
}

export const LEVEL: Record<RemoteSite['level'], L> = {
  beginner: { en: 'Good for beginners', am: 'ለጀማሪዎች ጥሩ' },
  any: { en: 'Beginners and experienced', am: 'ለጀማሪዎችም ለልምድ ያላቸውም' },
  experienced: { en: 'Needs work experience', am: 'የስራ ልምድ ያስፈልጋል' },
}

const FIRST: RemoteSite[] = [
  {
    slug: 'upwork',
    group: 'freelance',
    name: 'Upwork',
    url: 'https://www.upwork.com/',
    color: '#14A800',
    kind: { en: 'Freelance projects', am: 'የፍሪላንስ ፕሮጀክቶች' },
    level: 'any',
    tagline: {
      en: 'The biggest website for freelance work. Clients from around the world hire you for a project, and you work from home.',
      am: 'ትልቁ የፍሪላንስ ስራ ድረ-ገጽ። ከዓለም ዙሪያ ያሉ ደንበኞች ለፕሮጀክት ይቀጥሩዎታል፣ እርስዎም ከቤት ሆነው ይሰራሉ።',
    },
    what: {
      en: 'Companies and people post jobs such as "design our logo" or "translate this document". You send a short offer (a proposal), agree a price, do the work and get paid through Upwork. Jobs can be paid by the hour or as one fixed price.',
      am: 'ድርጅቶችና ሰዎች እንደ "ሎጎ ይስሩልን" ወይም "ይህን ሰነድ ይተርጉሙልን" ያሉ ስራዎችን ይለጥፋሉ። እርስዎ አጭር ማመልከቻ (proposal) ይልካሉ፣ በዋጋ ይስማማሉ፣ ስራውን ይሰራሉ፣ ክፍያውን በUpwork በኩል ይቀበላሉ። ክፍያ በሰዓት ወይም በአንድ የተወሰነ ዋጋ ሊሆን ይችላል።',
    },
    who: [
      { en: '18 years or older', am: '18 ዓመት እና ከዚያ በላይ' },
      { en: 'A national ID or passport: Upwork checks who you are', am: 'የቀበሌ/ብሔራዊ መታወቂያ ወይም ፓስፖርት፦ Upwork ማንነትዎን ያረጋግጣል' },
      { en: 'A computer and steady internet', am: 'ኮምፒውተርና የተረጋጋ ኢንተርኔት' },
      { en: 'Good written English, to talk with clients', am: 'ከደንበኞች ጋር ለመጻጻፍ ጥሩ የእንግሊዝኛ ጽሑፍ' },
    ],
    skills: [
      { en: 'Graphic design', am: 'ግራፊክ ዲዛይን' },
      { en: 'Amharic ↔ English translation', am: 'የአማርኛ ↔ እንግሊዝኛ ትርጉም' },
      { en: 'Writing', am: 'ጽሑፍ' },
      { en: 'Websites and apps', am: 'ድረ-ገጽና አፕ' },
      { en: 'Virtual assistant and data entry', am: 'የቢሮ ረዳትና ዳታ ማስገባት' },
      { en: 'Video editing', am: 'ቪዲዮ ኤዲቲንግ' },
      { en: 'Social media', am: 'ሶሻል ሚዲያ' },
    ],
    how: [
      { en: 'You make a profile that shows your skill, with samples of your work.', am: 'ችሎታዎንና የሰሩትን ናሙና የሚያሳይ ፕሮፋይል ይሰራሉ።' },
      { en: 'Clients post jobs. You send proposals. Each proposal uses "Connects", small credits you buy on Upwork.', am: 'ደንበኞች ስራ ይለጥፋሉ። እርስዎ ማመልከቻ ይልካሉ። እያንዳንዱ ማመልከቻ "Connects" የሚባሉ በUpwork የሚገዙ ትናንሽ ክሬዲቶችን ይጠቀማል።' },
      { en: 'You agree the price: by the hour or one fixed price.', am: 'በዋጋ ይስማማሉ፦ በሰዓት ወይም በአንድ የተወሰነ ዋጋ።' },
      { en: 'For fixed-price jobs the client pays first and Upwork holds the money until the work is approved.', am: 'ለተወሰነ ዋጋ ስራዎች ደንበኛው አስቀድሞ ይከፍላል፣ Upwork ስራው እስኪጸድቅ ገንዘቡን ይይዛል።' },
      { en: 'Upwork keeps a service fee from each payment. The exact fee is shown before you accept a job.', am: 'Upwork ከእያንዳንዱ ክፍያ የአገልግሎት ክፍያ ይወስዳል። ትክክለኛው መጠን ስራ ከመቀበልዎ በፊት ይታያል።' },
    ],
    signup: [
      { en: 'Open upwork.com, tap "Sign up" and choose "I\'m a freelancer, looking for work".', am: 'upwork.com ይክፈቱ፣ "Sign up" ይንኩ፣ "I\'m a freelancer" የሚለውን ይምረጡ።' },
      { en: 'Use your real name, exactly as it is on your ID and your bank account.', am: 'ትክክለኛ ስምዎን ይጠቀሙ፤ በመታወቂያዎና በባንክ ሂሳብዎ ላይ እንዳለው በትክክል።' },
      { en: 'Choose your skill, write a clear title (for example "Amharic–English Translator") and a short overview.', am: 'ችሎታዎን ይምረጡ፣ ግልጽ ርዕስ ይጻፉ (ለምሳሌ "Amharic–English Translator") እና አጭር መግለጫ ይጻፉ።' },
      { en: 'Add a clear photo of your face and 2–3 samples of your work.', am: 'ፊትዎ በግልጽ የሚታይ ፎቶና 2–3 የሰሩት ስራ ናሙናዎችን ያስገቡ።' },
      { en: 'Set your price, verify your phone and your ID.', am: 'ዋጋዎን ያስቀምጡ፣ ስልክዎንና መታወቂያዎን ያረጋግጡ።' },
      { en: 'Upwork reviews new profiles. If yours is not accepted, improve it and try again.', am: 'Upwork አዳዲስ ፕሮፋይሎችን ይገመግማል። ካልተቀበሉ፣ ያሻሽሉና እንደገና ይሞክሩ።' },
    ],
    pay: [
      { en: 'Direct to Local Bank: straight to your Ethiopian bank account in birr (ETB). Upwork lists a $0.99 fee per withdrawal and a $5 minimum.', am: 'Direct to Local Bank፦ በቀጥታ ወደ ኢትዮጵያ የባንክ ሂሳብዎ በብር። Upwork በእያንዳንዱ ማውጫ $0.99 ክፍያና ቢያንስ $5 ይላል።' },
      { en: 'The name on your bank account must match your name on Upwork.', am: 'በባንክ ሂሳብዎ ያለው ስም በUpwork ካለው ስም ጋር አንድ መሆን አለበት።' },
      { en: 'Payoneer is another way: Upwork pays into Payoneer, then you move it to your bank.', am: 'Payoneer ሌላ አማራጭ ነው፦ Upwork ወደ Payoneer ይከፍላል፣ ከዚያ ወደ ባንክዎ ያስተላልፋሉ።' },
    ],
    tips: [
      { en: 'Start with small jobs to get your first good reviews; bigger jobs come after.', am: 'የመጀመሪያ ጥሩ ግምገማዎችን ለማግኘት በትናንሽ ስራዎች ይጀምሩ፤ ትልልቅ ስራዎች በኋላ ይመጣሉ።' },
      { en: 'Write short proposals that answer the client\'s question. Never copy and paste the same text.', am: 'የደንበኛውን ጥያቄ የሚመልስ አጭር ማመልከቻ ይጻፉ። አንድ አይነት ጽሑፍ ለሁሉም አይላኩ።' },
      { en: 'Keep all talk and payment inside Upwork. A "client" who asks you to pay first is a scam.', am: 'ሁሉንም ንግግርና ክፍያ በUpwork ውስጥ ያድርጉ። አስቀድመው እንዲከፍሉ የሚጠይቅ "ደንበኛ" አጭበርባሪ ነው።' },
    ],
    course: UPWORK_COURSE,
    files: UPWORK_FILES,
    checked: '25 November 2026',
    sources: [
      'https://support.upwork.com/hc/en-us/articles/211063888-How-to-withdraw-earnings-with-Direct-to-Local-Bank',
      'https://support.upwork.com/hc/en-us/articles/211060578-What-are-the-fees-limits-and-timing-of-Direct-to-Local-Bank-payments',
    ],
  },
  {
    slug: 'fiverr',
    group: 'freelance',
    name: 'Fiverr',
    url: 'https://www.fiverr.com/',
    color: '#1DBF73',
    kind: { en: 'Sell small services', am: 'ትናንሽ አገልግሎቶችን መሸጥ' },
    level: 'beginner',
    tagline: {
      en: 'Sell one service at a set price, called a "gig": a logo, a translation, a video edit. Buyers come to you.',
      am: 'አንድ አገልግሎት በተወሰነ ዋጋ ይሽጡ፤ "gig" ይባላል፦ ሎጎ፣ ትርጉም፣ ቪዲዮ ኤዲቲንግ። ገዢዎች ወደ እርስዎ ይመጣሉ።',
    },
    what: {
      en: 'Instead of applying for jobs, you put up a "shop window" for your service with a price and delivery time. Buyers find your gig, order and pay first. You deliver the work, and the money becomes yours after the order is finished.',
      am: 'ለስራ ከማመልከት ይልቅ ለአገልግሎትዎ ዋጋና የማድረሻ ጊዜ ያለው "የሱቅ መስኮት" ያዘጋጃሉ። ገዢዎች gigዎን አግኝተው አስቀድመው ይከፍላሉ። ስራውን ያደርሳሉ፣ ትዕዛዙ ሲጠናቀቅ ገንዘቡ የእርስዎ ይሆናል።',
    },
    who: [
      { en: '18 years or older, with an ID', am: '18 ዓመት እና ከዚያ በላይ፣ መታወቂያ ያለው' },
      { en: 'A computer, or a good smartphone: Fiverr has a phone app', am: 'ኮምፒውተር ወይም ጥሩ ስማርትፎን፦ Fiverr የስልክ አፕ አለው' },
      { en: 'Enough English to read orders and reply to buyers', am: 'ትዕዛዞችን ለማንበብና ለገዢዎች ለመመለስ በቂ እንግሊዝኛ' },
      { en: 'One skill you can do well and fast', am: 'በደንብና በፍጥነት የሚሰሩት አንድ ችሎታ' },
    ],
    skills: [
      { en: 'Logo and graphic design', am: 'ሎጎና ግራፊክ ዲዛይን' },
      { en: 'Amharic translation', am: 'የአማርኛ ትርጉም' },
      { en: 'Amharic voice-over', am: 'የአማርኛ ድምፅ ቅጂ (voice-over)' },
      { en: 'Video editing', am: 'ቪዲዮ ኤዲቲንግ' },
      { en: 'Social media posts', am: 'የሶሻል ሚዲያ ፖስቶች' },
      { en: 'Simple websites', am: 'ቀላል ድረ-ገጾች' },
    ],
    how: [
      { en: 'You create a gig: what you do, your price (you can offer 3 packages) and how many days you need.', am: 'gig ይፈጥራሉ፦ ምን እንደሚሰሩ፣ ዋጋዎን (3 ፓኬጆች ማቅረብ ይችላሉ) እና የሚያስፈልግዎትን ቀናት።' },
      { en: 'Buyers search, find your gig, order and pay to Fiverr first.', am: 'ገዢዎች ይፈልጋሉ፣ gigዎን ያገኛሉ፣ ያዝዛሉ፣ አስቀድመው ለFiverr ይከፍላሉ።' },
      { en: 'You deliver on time through Fiverr. The buyer can ask for changes.', am: 'በሰዓቱ በFiverr በኩል ያደርሳሉ። ገዢው ማስተካከያ ሊጠይቅ ይችላል።' },
      { en: 'Fiverr keeps 20% of each order.', am: 'Fiverr ከእያንዳንዱ ትዕዛዝ 20% ይወስዳል።' },
      { en: 'Your money can be withdrawn after it clears, usually about 14 days after the order is finished.', am: 'ገንዘብዎ ከጸደቀ በኋላ ማውጣት ይችላሉ፤ ብዙውን ጊዜ ትዕዛዙ ካለቀ ከ14 ቀናት ገደማ በኋላ።' },
    ],
    signup: [
      { en: 'Open fiverr.com, tap "Join", then "Become a Seller".', am: 'fiverr.com ይክፈቱ፣ "Join" ይንኩ፣ ከዚያ "Become a Seller"።' },
      { en: 'Fill in your profile: real name, a clear photo, a short description, your languages (Amharic and English) and skills.', am: 'ፕሮፋይልዎን ይሙሉ፦ ትክክለኛ ስም፣ ግልጽ ፎቶ፣ አጭር መግለጫ፣ ቋንቋዎች (አማርኛና እንግሊዝኛ) እና ችሎታዎች።' },
      { en: 'Verify your phone number and your identity.', am: 'ስልክ ቁጥርዎንና ማንነትዎን ያረጋግጡ።' },
      { en: 'Create your first gig: a clear title, pictures of your past work, prices and delivery time.', am: 'የመጀመሪያ gigዎን ይፍጠሩ፦ ግልጽ ርዕስ፣ የቀድሞ ስራዎ ፎቶዎች፣ ዋጋዎችና የማድረሻ ጊዜ።' },
      { en: 'Publish it, then share the link on your Telegram and Facebook.', am: 'ያትሙት፣ ከዚያ ሊንኩን በቴሌግራምና በፌስቡክ ያጋሩ።' },
    ],
    pay: [
      { en: 'Fiverr pays out through Payoneer (to a Payoneer account, or to a bank through Payoneer), and PayPal where it works.', am: 'Fiverr በPayoneer በኩል ይከፍላል (ወደ Payoneer ሂሳብ ወይም በPayoneer በኩል ወደ ባንክ)፣ PayPal በሚሰራበት ቦታ ደግሞ በPayPal።' },
      { en: 'PayPal usually cannot receive money in Ethiopia, so plan on Payoneer.', am: 'PayPal በኢትዮጵያ ገንዘብ መቀበል ብዙውን ጊዜ አይችልም፤ ስለዚህ Payoneerን ያስቡ።' },
    ],
    check: [
      {
        en: 'We could not confirm that every Fiverr payout method works for Ethiopia. Before you start, open "Earnings" in your Fiverr account and check that a withdrawal method is offered for you.',
        am: 'ሁሉም የFiverr የክፍያ ማውጫ መንገዶች ለኢትዮጵያ እንደሚሰሩ ማረጋገጥ አልቻልንም። ከመጀመርዎ በፊት በFiverr ሂሳብዎ "Earnings" ይክፈቱና የሚሰራ የማውጫ መንገድ መኖሩን ያረጋግጡ።',
      },
    ],
    tips: [
      { en: 'Pick a narrow gig that few people offer, like "English to Amharic translation" or "Amharic voice-over".', am: 'ጥቂት ሰዎች የሚያቀርቡትን ጠባብ gig ይምረጡ፤ እንደ "ከእንግሊዝኛ ወደ አማርኛ ትርጉም" ወይም "የአማርኛ voice-over"።' },
      { en: 'Answer messages quickly: fast sellers get more orders.', am: 'መልእክቶችን በፍጥነት ይመልሱ፤ ፈጣን ሻጮች ብዙ ትዕዛዝ ያገኛሉ።' },
      { en: 'Never take payment outside Fiverr. Your account can be closed for it.', am: 'ከFiverr ውጪ ክፍያ በፍጹም አይቀበሉ። ሂሳብዎ ሊዘጋ ይችላል።' },
    ],
    checked: '25 November 2026',
    sources: ['https://www.fiverr.com/start_selling'],
  },
  {
    slug: 'italki',
    group: 'teaching',
    name: 'italki',
    url: 'https://www.italki.com/',
    color: '#FF4438',
    kind: { en: 'Teach languages online', am: 'ቋንቋ በኦንላይን ማስተማር' },
    level: 'beginner',
    tagline: {
      en: 'Teach a language you speak well, by video call, to students around the world. Amharic speakers have something to teach.',
      am: 'በደንብ የሚናገሩትን ቋንቋ በቪዲዮ ጥሪ ለዓለም ተማሪዎች ያስተምሩ። አማርኛ የሚናገሩ ሰዎች የሚያስተምሩት አላቸው።',
    },
    what: {
      en: 'Students choose a teacher, book a lesson and pay first. You teach by video in italki\'s own classroom, at hours you choose. For example, many Ethiopian families abroad want their children to learn Amharic.',
      am: 'ተማሪዎች መምህር መርጠው ትምህርት ያዝዛሉ፣ አስቀድመው ይከፍላሉ። እርስዎ በመረጡት ሰዓት በitalki የራሱ ክፍል በቪዲዮ ያስተምራሉ። ለምሳሌ ብዙ በውጭ ያሉ የኢትዮጵያ ቤተሰቦች ልጆቻቸው አማርኛ እንዲማሩ ይፈልጋሉ።',
    },
    who: [
      { en: '18 years or older, with an ID', am: '18 ዓመት እና ከዚያ በላይ፣ መታወቂያ ያለው' },
      { en: 'You speak the language very well', am: 'ቋንቋውን በጣም በደንብ የሚናገሩ' },
      { en: 'A computer with a camera, a quiet room and stable internet', am: 'ካሜራ ያለው ኮምፒውተር፣ ጸጥ ያለ ክፍልና የተረጋጋ ኢንተርኔት' },
      { en: 'Community Tutor: no teaching certificate needed', am: 'Community Tutor፦ የማስተማር ሰርተፍኬት አያስፈልግም' },
      { en: 'Professional Teacher: needs a teaching certificate or teaching experience', am: 'Professional Teacher፦ የማስተማር ሰርተፍኬት ወይም ልምድ ያስፈልጋል' },
    ],
    skills: [
      { en: 'Speaking Amharic or English very well', am: 'አማርኛ ወይም እንግሊዝኛ በጣም በደንብ መናገር' },
      { en: 'Patience and a friendly way', am: 'ትዕግስትና ተግባቢነት' },
      { en: 'Planning simple lessons', am: 'ቀላል ትምህርቶችን ማዘጋጀት' },
      { en: 'Using video calls', am: 'የቪዲዮ ጥሪ መጠቀም' },
    ],
    how: [
      { en: 'You apply as a teacher for the language you speak. italki opens applications for each language only at some times.', am: 'ለሚናገሩት ቋንቋ እንደ መምህር ያመለክታሉ። italki ለእያንዳንዱ ቋንቋ ማመልከቻ የሚከፍተው በአንዳንድ ጊዜ ብቻ ነው።' },
      { en: 'You record a short video to introduce yourself.', am: 'ራስዎን የሚያስተዋውቁበት አጭር ቪዲዮ ይቀርጻሉ።' },
      { en: 'You set your price per lesson and the hours you are free.', am: 'የአንድ ትምህርት ዋጋዎንና ነጻ ሰዓቶችዎን ያስቀምጣሉ።' },
      { en: 'Students book and pay first. You teach in the italki classroom.', am: 'ተማሪዎች ያዝዛሉ፣ አስቀድመው ይከፍላሉ። በitalki ክፍል ያስተምራሉ።' },
      { en: 'italki keeps a commission from each lesson; the rest is yours.', am: 'italki ከእያንዳንዱ ትምህርት ኮሚሽን ይወስዳል፤ የቀረው የእርስዎ ነው።' },
    ],
    signup: [
      { en: 'Open italki.com and choose "Become a teacher".', am: 'italki.com ይክፈቱና "Become a teacher" ይምረጡ።' },
      { en: 'Choose Community Tutor (no certificate) or Professional Teacher (with a certificate). You can move up later.', am: 'Community Tutor (ያለ ሰርተፍኬት) ወይም Professional Teacher (ከሰርተፍኬት ጋር) ይምረጡ። በኋላ ማሳደግ ይቻላል።' },
      { en: 'Add your ID, a clear photo and a short text about you.', am: 'መታወቂያዎን፣ ግልጽ ፎቶና ስለ እርስዎ አጭር ጽሑፍ ያስገቡ።' },
      { en: 'Record a 1–3 minute video: speak clearly, smile, show a quiet bright place.', am: 'የ1–3 ደቂቃ ቪዲዮ ይቅረጹ፦ በግልጽ ይናገሩ፣ ፈገግ ይበሉ፣ ጸጥ ያለ ብሩህ ቦታ ያሳዩ።' },
      { en: 'Send it and wait for italki to review your application.', am: 'ይላኩትና italki ማመልከቻዎን እስኪገመግም ይጠብቁ።' },
    ],
    pay: [
      { en: 'italki pays teachers through Payoneer: to your Payoneer account, or to a bank through Payoneer.', am: 'italki ለመምህራን በPayoneer ይከፍላል፦ ወደ Payoneer ሂሳብዎ ወይም በPayoneer በኩል ወደ ባንክ።' },
    ],
    check: [
      {
        en: 'Which languages are open for new teachers changes. On the application page, check that Amharic (or English) is open before you prepare your video.',
        am: 'ለአዳዲስ መምህራን የተከፈቱ ቋንቋዎች ይቀያየራሉ። ቪዲዮዎን ከማዘጋጀትዎ በፊት በማመልከቻ ገጹ ላይ አማርኛ (ወይም እንግሊዝኛ) ክፍት መሆኑን ያረጋግጡ።',
      },
    ],
    tips: [
      { en: 'Start with a low price to get your first students and reviews, then raise it.', am: 'የመጀመሪያ ተማሪዎችና ግምገማዎች ለማግኘት በዝቅተኛ ዋጋ ይጀምሩ፣ ከዚያ ይጨምሩ።' },
      { en: 'Offer a short trial lesson. Many students choose a teacher after a trial.', am: 'አጭር የሙከራ ትምህርት ያቅርቡ። ብዙ ተማሪዎች መምህር የሚመርጡት ከሙከራ በኋላ ነው።' },
      { en: 'Use good light and a headset: students judge the first minute.', am: 'ጥሩ ብርሃንና ሄድሴት ይጠቀሙ፤ ተማሪዎች በመጀመሪያው ደቂቃ ይወስናሉ።' },
    ],
    checked: '25 November 2026',
    sources: ['https://support.italki.com/hc/en-us/articles/213716298', 'https://support.italki.com/hc/en-us/categories/360001812933-For-Teachers'],
  },
  {
    slug: 'andela',
    group: 'tech',
    name: 'Andela',
    url: 'https://www.andela.com/',
    color: '#173B3F',
    kind: { en: 'Remote tech jobs', am: 'የቴክ ስራዎች ከቤት' },
    level: 'experienced',
    tagline: {
      en: 'A network that connects skilled African tech people with companies around the world, for long remote jobs.',
      am: 'ችሎታ ያላቸውን የአፍሪካ የቴክ ባለሙያዎች ከዓለም ድርጅቶች ጋር ለረጅም የርቀት ስራዎች የሚያገናኝ ኔትወርክ።',
    },
    what: {
      en: 'You apply once and take Andela\'s tests. If you pass, you join the Andela network and Andela matches you with companies that need your skills. You work from home with the company\'s team, often for many months.',
      am: 'አንድ ጊዜ ያመለክታሉ፣ የAndela ፈተናዎችን ይወስዳሉ። ካለፉ የAndela ኔትወርክን ይቀላቀላሉ፣ Andela ችሎታዎን ከሚፈልጉ ድርጅቶች ጋር ያገናኝዎታል። ከድርጅቱ ቡድን ጋር ከቤት ሆነው ይሰራሉ፤ ብዙ ጊዜ ለብዙ ወራት።',
    },
    who: [
      { en: 'Software developers, data and cloud engineers with real work experience', am: 'እውነተኛ የስራ ልምድ ያላቸው የሶፍትዌር ገንቢዎች፣ የዳታና የክላውድ መሐንዲሶች' },
      { en: 'Good spoken and written English: there is an English test', am: 'ጥሩ የንግግርና የጽሑፍ እንግሊዝኛ፦ የእንግሊዝኛ ፈተና አለ' },
      { en: 'You live in a country Andela supports (it lists about 135)', am: 'Andela በሚደግፈው አገር የሚኖሩ (ወደ 135 አገሮችን ይዘረዝራል)' },
      { en: 'A good computer and reliable internet for full working days', am: 'ለሙሉ የስራ ቀናት ጥሩ ኮምፒውተርና አስተማማኝ ኢንተርኔት' },
    ],
    skills: [
      { en: 'A main programming language (JavaScript/React, Python, Java…)', am: 'ዋና የፕሮግራሚንግ ቋንቋ (JavaScript/React፣ Python፣ Java…)' },
      { en: 'Git and working in a team', am: 'Git እና በቡድን መስራት' },
      { en: 'Problem solving', am: 'ችግር መፍታት' },
      { en: 'Clear English communication', am: 'ግልጽ የእንግሊዝኛ ግንኙነት' },
    ],
    how: [
      { en: 'You apply and fill in your profile and CV.', am: 'ያመለክታሉ፣ ፕሮፋይልዎንና CVዎን ይሞላሉ።' },
      { en: 'Step 1: an English check (an online test).', am: 'ደረጃ 1፦ የእንግሊዝኛ ፈተና (በኦንላይን)።' },
      { en: 'Step 2: a technical skills test with coding problems.', am: 'ደረጃ 2፦ የኮዲንግ ጥያቄዎች ያሉት የቴክኒክ ችሎታ ፈተና።' },
      { en: 'Step 3: a live technical interview.', am: 'ደረጃ 3፦ የቀጥታ የቴክኒክ ቃለ መጠይቅ።' },
      { en: 'If you pass, Andela matches you with jobs that fit your skills and you work remotely with that company.', am: 'ካለፉ Andela ከችሎታዎ ጋር የሚስማሙ ስራዎችን ያገናኝዎታል፣ ከዚያ ድርጅት ጋር ከቤት ሆነው ይሰራሉ።' },
    ],
    signup: [
      { en: 'Open andela.com and choose to join as talent.', am: 'andela.com ይክፈቱና እንደ ባለሙያ (talent) መቀላቀልን ይምረጡ።' },
      { en: 'Upload a clear English CV and add your GitHub and LinkedIn links.', am: 'ግልጽ የእንግሊዝኛ CV ይጫኑ፣ የGitHub እና LinkedIn ሊንኮችዎን ያስገቡ።' },
      { en: 'Take the English check and the technical test when you are ready: practise first.', am: 'ዝግጁ ሲሆኑ የእንግሊዝኛና የቴክኒክ ፈተናዎችን ይውሰዱ፤ አስቀድመው ይለማመዱ።' },
      { en: 'Book and do the live interview.', am: 'የቀጥታ ቃለ መጠይቁን ይያዙና ያድርጉ።' },
    ],
    pay: [{ en: 'Andela pays its members directly. How you receive money depends on your country; Andela explains it when you join.', am: 'Andela አባላቱን በቀጥታ ይከፍላል። ገንዘብ የሚቀበሉበት መንገድ በአገርዎ ይወሰናል፤ ሲቀላቀሉ Andela ያብራራል።' }],
    check: [
      {
        en: 'Check on Andela\'s help centre that Ethiopia is in its list of supported countries before you start the tests.',
        am: 'ፈተናዎቹን ከመጀመርዎ በፊት ኢትዮጵያ Andela በሚደግፋቸው አገሮች ዝርዝር ውስጥ መሆኗን በhelp centre ያረጋግጡ።',
      },
    ],
    tips: [
      { en: 'Put 2–3 real projects on GitHub: they speak louder than a certificate.', am: '2–3 እውነተኛ ፕሮጀክቶችን GitHub ላይ ያስቀምጡ፤ ከሰርተፍኬት በላይ ይናገራሉ።' },
      { en: 'Practise coding problems and speaking about your work in English.', am: 'የኮዲንግ ጥያቄዎችንና ስለ ስራዎ በእንግሊዝኛ መናገርን ይለማመዱ።' },
      { en: 'If you do not pass the first time, keep learning and apply again later.', am: 'በመጀመሪያ ካላለፉ፣ መማርዎን ይቀጥሉና በኋላ እንደገና ያመልክቱ።' },
    ],
    checked: '25 November 2026',
    sources: ['https://www.andela.com/our-process', 'https://andela.com/join'],
  },
  {
    slug: 'afriwork',
    group: 'ethiopian',
    name: 'Afriwork',
    url: 'https://afriworket.com/',
    color: '#0B6BCB',
    kind: { en: 'Ethiopian jobs, some remote', am: 'የኢትዮጵያ ስራዎች፣ አንዳንዶቹ ከቤት' },
    level: 'any',
    tagline: {
      en: 'An Ethiopian job platform on Telegram: freelance, part-time and full-time jobs, some of them remote. Free for job seekers.',
      am: 'በቴሌግራም ላይ ያለ የኢትዮጵያ የስራ መድረክ፦ ፍሪላንስ፣ የትርፍ ሰዓትና ሙሉ ጊዜ ስራዎች፣ አንዳንዶቹ ከቤት። ለስራ ፈላጊዎች ነጻ ነው።',
    },
    what: {
      en: 'Afriwork started as a Telegram channel connecting businesses with freelancers. Jobs are posted in its Telegram channels; you register with its Telegram bot and apply from your phone. Look for posts marked "Remote": many other jobs are in Addis Ababa.',
      am: 'Afriwork ድርጅቶችን ከፍሪላንሰሮች ጋር የሚያገናኝ የቴሌግራም ቻናል ሆኖ ጀመረ። ስራዎች በቴሌግራም ቻናሎቹ ይለጠፋሉ፤ በቴሌግራም ቦቱ ተመዝግበው ከስልክዎ ያመለክታሉ። "Remote" የሚል ምልክት ያላቸውን ይፈልጉ፤ ሌሎች ብዙ ስራዎች አዲስ አበባ ናቸው።',
    },
    who: [
      { en: 'Anyone looking for work in Ethiopia', am: 'በኢትዮጵያ ስራ የሚፈልግ ማንኛውም ሰው' },
      { en: 'Telegram on your phone', am: 'በስልክዎ ቴሌግራም' },
      { en: 'A CV ready to send (make one free on Sodo Gebeya)', am: 'ለመላክ የተዘጋጀ CV (በሶዶ ገበያ በነጻ ይስሩ)' },
    ],
    skills: [
      { en: 'Depends on the job', am: 'በስራው ይወሰናል' },
      { en: 'Often: software and design', am: 'ብዙ ጊዜ፦ ሶፍትዌርና ዲዛይን' },
      { en: 'Sales and marketing', am: 'ሽያጭና ማርኬቲንግ' },
      { en: 'Office and admin work', am: 'የቢሮና የአስተዳደር ስራ' },
    ],
    how: [
      { en: 'Employers post jobs; Afriwork shares them in its Telegram channels.', am: 'ቀጣሪዎች ስራ ይለጥፋሉ፤ Afriwork በቴሌግራም ቻናሎቹ ያጋራቸዋል።' },
      { en: 'You register once with the Afriwork Telegram bot.', am: 'በAfriwork የቴሌግራም ቦት አንድ ጊዜ ይመዘገባሉ።' },
      { en: 'You apply from your phone. Some posts ask you to apply through another link: follow what each post says.', am: 'ከስልክዎ ያመለክታሉ። አንዳንድ ፖስቶች በሌላ ሊንክ እንዲያመለክቱ ይጠይቃሉ፤ እያንዳንዱ ፖስት የሚለውን ይከተሉ።' },
      { en: 'The employer contacts the people they choose.', am: 'ቀጣሪው የመረጣቸውን ሰዎች ያገኛል።' },
    ],
    signup: [
      { en: 'Open afriworket.com, or search for the Afriwork channel in Telegram.', am: 'afriworket.com ይክፈቱ፣ ወይም በቴሌግራም የAfriwork ቻናልን ይፈልጉ።' },
      { en: 'Start the Afriwork bot and register: name, age, place and skills.', am: 'የAfriwork ቦትን ያስጀምሩና ይመዝገቡ፦ ስም፣ ዕድሜ፣ ቦታና ችሎታዎች።' },
      { en: 'Add your CV.', am: 'CVዎን ያስገቡ።' },
      { en: 'Join the channels and turn on notifications so you see new jobs first.', am: 'ቻናሎቹን ይቀላቀሉ፣ አዳዲስ ስራዎችን መጀመሪያ እንዲያዩ ማሳወቂያ ያብሩ።' },
    ],
    pay: [{ en: 'The employer pays you directly (bank or telebirr), as you agree with them. Afriwork does not charge job seekers.', am: 'ቀጣሪው በቀጥታ ይከፍልዎታል (በባንክ ወይም በtelebirr)፣ እንደተስማማችሁት። Afriwork ስራ ፈላጊዎችን አያስከፍልም።' }],
    check: [
      {
        en: 'Afriwork connects you with employers; check each employer yourself before sharing documents or starting work.',
        am: 'Afriwork ከቀጣሪዎች ጋር ያገናኝዎታል፤ ሰነዶችን ከማጋራትዎ ወይም ስራ ከመጀመርዎ በፊት እያንዳንዱን ቀጣሪ ራስዎ ያረጋግጡ።',
      },
    ],
    tips: [
      { en: 'Search the channel for "remote" to find work-from-home jobs.', am: 'ከቤት የሚሰሩ ስራዎችን ለማግኘት በቻናሉ "remote" ብለው ይፈልጉ።' },
      { en: 'Apply early: good jobs get many applications in the first hours.', am: 'ቀደም ብለው ያመልክቱ፤ ጥሩ ስራዎች በመጀመሪያዎቹ ሰዓታት ብዙ ማመልከቻ ያገኛሉ።' },
      { en: 'Never pay anyone to get a job or an interview.', am: 'ስራ ወይም ቃለ መጠይቅ ለማግኘት ለማንም በፍጹም አይክፈሉ።' },
    ],
    checked: '25 November 2026',
    sources: ['https://afriworket.com/our-story', 'https://afriworket.com/find-work'],
  },
]

/** Every guide; the page groups them (GROUPS), in this order within a group. */
export const REMOTE_SITES: RemoteSite[] = [...FIRST, ...BATCH_A, ...BATCH_B, ...BATCH_C, ...BATCH_D, ...BATCH_E, ...BATCH_F]

export function remoteSite(slug: string) {
  return REMOTE_SITES.find((s) => s.slug === slug)
}

const SAFETY: Block = {
  kind: 'warn',
  title: { en: 'Stay safe', am: 'ደህንነትዎን ይጠብቁ' },
  items: [
    { en: 'Real sites never ask you to pay to get work.', am: 'እውነተኛ ድረ-ገጾች ስራ ለማግኘት እንዲከፍሉ በፍጹም አይጠይቁም።' },
    { en: 'Sign up only on the official site. Never share your password or a code from SMS.', am: 'በኦፊሴላዊው ድረ-ገጽ ብቻ ይመዝገቡ። የይለፍ ቃልዎን ወይም በSMS የመጣ ኮድ ለማንም አያጋሩ።' },
    { en: 'Be careful when someone asks you to move to WhatsApp or Telegram before any contract.', am: 'ከውል በፊት ወደ WhatsApp ወይም ቴሌግራም እንዲሄዱ ሲጠየቁ ይጠንቀቁ።' },
  ],
}

/**
 * The pages of a site's guide: at least five for every site (what it is, who can work, how it works, create your
 * account, getting paid), with the site's own course pages (if any) before the last one.
 */
export function chapters(site: RemoteSite): Chapter[] {
  const first: Chapter[] = [
    {
      slug: 'overview',
      title: { en: 'What it is', am: 'ምንድን ነው' },
      lead: site.tagline,
      blocks: [
        { kind: 'text', text: site.what },
        { kind: 'table', head: [{ en: 'In short', am: 'በአጭሩ' }, { en: '', am: '' }], rows: [
          [{ en: 'Type', am: 'አይነት' }, site.kind],
          [{ en: 'Who it suits', am: 'ለማን ይስማማል' }, LEVEL[site.level]],
          [{ en: 'Getting paid', am: 'ክፍያ' }, site.pay[0]],
        ] },
        ...(site.check?.length ? [{ kind: 'note', title: { en: 'Check before you start', am: 'ከመጀመርዎ በፊት ያረጋግጡ' }, items: site.check } as Block] : []),
        ...(site.files?.length ? [{ kind: 'files', title: { en: 'Download the full guide', am: 'ሙሉውን መመሪያ ያውርዱ' }, items: site.files } as Block] : []),
      ],
    },
    {
      slug: 'who-can-work',
      title: { en: 'Who can work and the skills', am: 'ማን መስራት ይችላል እና ችሎታዎች' },
      blocks: [
        { kind: 'checks', title: { en: 'You need', am: 'የሚያስፈልግዎ' }, items: site.who },
        { kind: 'chips', title: { en: 'Skills that sell', am: 'የሚፈለጉ ችሎታዎች' }, items: site.skills },
      ],
    },
    { slug: 'how-it-works', title: { en: 'How it works', am: 'እንዴት ይሰራል' }, blocks: [{ kind: 'steps', items: site.how }] },
    {
      slug: 'create-account',
      title: { en: 'Create your account', am: 'ሂሳብ ይክፈቱ' },
      blocks: [
        { kind: 'steps', items: site.signup },
        ...(site.check?.length ? [{ kind: 'note', title: { en: 'Check before you start', am: 'ከመጀመርዎ በፊት ያረጋግጡ' }, items: site.check } as Block] : []),
      ],
    },
  ]
  const last: Chapter = {
    slug: 'get-paid',
    title: { en: 'Get paid, tips and safety', am: 'ክፍያ፣ ምክሮችና ደህንነት' },
    blocks: [
      { kind: 'bullets', title: { en: 'Getting paid in Ethiopia', am: 'በኢትዮጵያ ክፍያ መቀበል' }, items: site.pay },
      { kind: 'bullets', title: { en: 'Tips to get your first work', am: 'የመጀመሪያ ስራዎን ለማግኘት ምክሮች' }, items: site.tips },
      SAFETY,
    ],
  }
  return [...first, ...(site.course ?? []), last]
}
