import type { RemoteSite } from '@/lib/remote-sites'

export const BATCH_D: RemoteSite[] = [
  {
    slug: 'proz',
    group: 'translation',
    name: 'ProZ.com',
    url: 'https://www.proz.com/',
    color: '#E8731A',
    kind: { en: 'Translation jobs and directory', am: 'የትርጉም ስራዎችና የተርጓሚዎች ማውጫ' },
    level: 'any',
    tagline: {
      en: 'The biggest website for professional translators. Agencies and clients post translation jobs, and translators send quotes.',
      am: 'ለባለሙያ ተርጓሚዎች ትልቁ ድረ-ገጽ። ኤጀንሲዎችና ደንበኞች የትርጉም ስራ ይለጥፋሉ፣ ተርጓሚዎች ዋጋ ያቀርባሉ።',
    },
    what: {
      en: 'ProZ.com has a directory of translators and a job board. Clients search the directory for a translator in their language pair, or post a job and wait for quotes. You set your own rates. You agree the price, the deadline and the payment method directly with the client.',
      am: 'ProZ.com የተርጓሚዎች ማውጫና የስራ ማስታወቂያ ሰሌዳ አለው። ደንበኞች በቋንቋ ጥንዳቸው ተርጓሚ በማውጫው ይፈልጋሉ፣ ወይም ስራ ለጥፈው ዋጋ ይጠብቃሉ። ዋጋዎን ራስዎ ይወስናሉ። ዋጋ፣ የማስረከቢያ ቀንና የክፍያ መንገድ በቀጥታ ከደንበኛው ጋር ይስማማሉ።',
    },
    who: [
      { en: 'You translate well between two languages, for example Amharic and English', am: 'በሁለት ቋንቋዎች መካከል በደንብ የሚተረጉሙ፣ ለምሳሌ አማርኛና እንግሊዝኛ' },
      { en: 'A computer and steady internet', am: 'ኮምፒውተርና የተረጋጋ ኢንተርኔት' },
      { en: 'Good written English, to talk with agencies', am: 'ከኤጀንሲዎች ጋር ለመጻጻፍ ጥሩ የእንግሊዝኛ ጽሑፍ' },
      { en: 'A free account is enough to start; paid membership is optional', am: 'ለመጀመር ነጻ ሂሳብ በቂ ነው፤ የሚከፈልበት አባልነት በፍላጎት ነው' },
    ],
    skills: [
      { en: 'English ↔ Amharic translation', am: 'የእንግሊዝኛ ↔ አማርኛ ትርጉም' },
      { en: 'Afaan Oromo, Tigrinya or Wolaytta, if you know them well', am: 'አፋን ኦሮሞ፣ ትግርኛ ወይም ወላይትኛ በደንብ ካወቁ' },
      { en: 'Proofreading and editing', am: 'የጽሑፍ እርማትና አርትዖት' },
      { en: 'One subject you know well: health, law, business, technology', am: 'በደንብ የሚያውቁት አንድ ዘርፍ፦ ጤና፣ ህግ፣ ንግድ፣ ቴክኖሎጂ' },
      { en: 'Typing Amharic fast on a computer', am: 'በኮምፒውተር አማርኛን በፍጥነት መጻፍ' },
    ],
    how: [
      { en: 'You make a profile with your language pairs, subjects and rates. Every profile is listed in the ProZ.com directory.', am: 'የቋንቋ ጥንዶችዎን፣ ዘርፎችዎንና ዋጋዎን የያዘ ፕሮፋይል ይሰራሉ። ሁሉም ፕሮፋይሎች በProZ.com ማውጫ ውስጥ ይገባሉ።' },
      { en: 'Clients post jobs. You send a quote. Quoting is free, but some jobs are open only to paying members.', am: 'ደንበኞች ስራ ይለጥፋሉ። እርስዎ ዋጋ ይልካሉ። ዋጋ መላክ ነጻ ነው፤ ግን አንዳንድ ስራዎች ለከፋይ አባላት ብቻ ናቸው።' },
      { en: 'Paid members (Standard and Plus, paid yearly) show first in the directory and see most jobs first.', am: 'ከፋይ አባላት (Standard እና Plus፣ በዓመት የሚከፈል) በማውጫው መጀመሪያ ይታያሉ፣ አብዛኞቹን ስራዎች ቀድመው ያያሉ።' },
      { en: 'ProZ.com says it takes no fee from normal jobs. You and the client agree how and when you are paid.', am: 'ProZ.com ከተለመዱ ስራዎች ክፍያ እንደማይወስድ ይገልጻል። እንዴትና መቼ እንደሚከፈልዎ እርስዎና ደንበኛው ትስማማላችሁ።' },
    ],
    signup: [
      { en: 'Open proz.com and tap "Join". Choose the free account: no credit card is needed.', am: 'proz.com ይክፈቱና "Join" ይንኩ። ነጻውን ሂሳብ ይምረጡ፦ ክሬዲት ካርድ አያስፈልግም።' },
      { en: 'Use your real name and a real email address.', am: 'ትክክለኛ ስምዎንና የሚሰራ ኢሜይል ይጠቀሙ።' },
      { en: 'Add your language pairs (for example English > Amharic and Amharic > English) and your subjects.', am: 'የቋንቋ ጥንዶችዎን (ለምሳሌ English > Amharic እና Amharic > English) እና ዘርፎችዎን ያስገቡ።' },
      { en: 'Fill in your profile completely: a photo, a short CV, your rates and a sample translation.', am: 'ፕሮፋይልዎን ሙሉ በሙሉ ይሙሉ፦ ፎቶ፣ አጭር CV፣ ዋጋዎና የትርጉም ናሙና።' },
      { en: 'Set job alerts for your language pair so new jobs come to your email.', am: 'አዳዲስ ስራዎች ኢሜይልዎ ላይ እንዲደርሱ ለቋንቋ ጥንድዎ የስራ ማሳወቂያ ያዘጋጁ።' },
    ],
    pay: [
      { en: 'Clients pay you directly, by the method you agree: ProZ.com lists bank wire, Payoneer, Skrill, PayPal and Western Union as common ones.', am: 'ደንበኞች በተስማማችሁበት መንገድ በቀጥታ ይከፍሉዎታል፦ ProZ.com የባንክ ዝውውር፣ Payoneer፣ Skrill፣ PayPal እና Western Unionን እንደ የተለመዱ ይዘረዝራል።' },
      { en: 'PayPal usually cannot receive money in Ethiopia. Ask for a bank transfer to your Ethiopian account, or Payoneer.', am: 'PayPal በኢትዮጵያ ገንዘብ መቀበል ብዙውን ጊዜ አይችልም። ወደ ኢትዮጵያ የባንክ ሂሳብዎ ዝውውር ወይም Payoneer ይጠይቁ።' },
    ],
    check: [
      {
        en: 'Membership prices change and are often discounted. Read the price on proz.com/membership yourself, and check that you can pay it (it usually needs an international card). You do not need it to start.',
        am: 'የአባልነት ዋጋ ይቀያየራል፣ ብዙ ጊዜ ቅናሽ አለው። ዋጋውን በproz.com/membership ራስዎ ያንብቡ፣ መክፈል መቻልዎንም ያረጋግጡ (ብዙ ጊዜ ዓለም አቀፍ ካርድ ያስፈልጋል)። ለመጀመር አያስፈልግዎትም።',
      },
      {
        en: 'Payment is between you and the client. Before you start, check the agency on ProZ.com\'s "Blue Board", where translators rate how agencies pay.',
        am: 'ክፍያው በእርስዎና በደንበኛው መካከል ነው። ከመጀመርዎ በፊት ኤጀንሲውን በProZ.com "Blue Board" ላይ ያረጋግጡ፤ ተርጓሚዎች ኤጀንሲዎች እንዴት እንደሚከፍሉ የሚገመግሙበት ነው።',
      },
    ],
    tips: [
      { en: 'Amharic has fewer translators than big languages. A complete profile with a clear sample gets noticed.', am: 'አማርኛ ከትልልቅ ቋንቋዎች ያነሱ ተርጓሚዎች አሉት። ግልጽ ናሙና ያለው ሙሉ ፕሮፋይል ይታያል።' },
      { en: 'Answer job posts fast and follow the instructions in each post exactly.', am: 'ለስራ ማስታወቂያዎች በፍጥነት ይመልሱ፣ በእያንዳንዱ ፖስት ያለውን መመሪያ በትክክል ይከተሉ።' },
      { en: 'A "client" who sends you a cheque and asks you to send money back is a scam.', am: 'ቼክ ልኮ ገንዘብ መልሰው እንዲልኩ የሚጠይቅ "ደንበኛ" አጭበርባሪ ነው።' },
    ],
    checked: '25 November 2026',
    sources: ['https://go.proz.com/professional-membership', 'https://go.proz.com/blog/a-glimpse-of-proz', 'https://www.proz.com/join'],
  },
  {
    slug: 'translatorscafe',
    group: 'translation',
    name: 'TranslatorsCafe',
    url: 'https://www.translatorscafe.com/',
    color: '#7A4A2A',
    kind: { en: 'Translation job board', am: 'የትርጉም ስራ ማስታወቂያዎች' },
    level: 'any',
    tagline: {
      en: 'A long-running community for translators, with a job board and a directory. It has Amharic pages and Amharic jobs.',
      am: 'ለረጅም ጊዜ የቆየ የተርጓሚዎች ማህበረሰብ፣ የስራ ማስታወቂያ ሰሌዳና ማውጫ ያለው። የአማርኛ ገጾችና የአማርኛ ስራዎች አሉት።',
    },
    what: {
      en: 'Agencies and clients post translation, interpreting, editing and subtitling jobs. Translators make a profile in the directory, and clients find them by language pair. Job posts usually say how to contact the client. You agree the price and payment directly with them.',
      am: 'ኤጀንሲዎችና ደንበኞች የትርጉም፣ የአስተርጓሚ፣ የአርትዖትና የሰብታይትል ስራዎችን ይለጥፋሉ። ተርጓሚዎች በማውጫው ፕሮፋይል ይሰራሉ፣ ደንበኞች በቋንቋ ጥንድ ያገኟቸዋል። የስራ ፖስቶች ብዙ ጊዜ ደንበኛውን እንዴት ማግኘት እንደሚቻል ይናገራሉ። ዋጋና ክፍያ በቀጥታ ከእነሱ ጋር ይስማማሉ።',
    },
    who: [
      { en: 'You translate well, for example Amharic ↔ English', am: 'በደንብ የሚተረጉሙ፣ ለምሳሌ አማርኛ ↔ እንግሊዝኛ' },
      { en: 'A computer and an email address you check every day', am: 'ኮምፒውተርና በየቀኑ የሚያዩት ኢሜይል' },
      { en: 'Good written English', am: 'ጥሩ የእንግሊዝኛ ጽሑፍ' },
    ],
    skills: [
      { en: 'English ↔ Amharic translation', am: 'የእንግሊዝኛ ↔ አማርኛ ትርጉም' },
      { en: 'Amharic ↔ Tigrinya or Afaan Oromo', am: 'አማርኛ ↔ ትግርኛ ወይም አፋን ኦሮሞ' },
      { en: 'Subtitling', am: 'ሰብታይትል መስራት' },
      { en: 'Proofreading', am: 'የጽሑፍ እርማት' },
      { en: 'Interpreting by phone or video', am: 'በስልክ ወይም በቪዲዮ ማስተርጎም' },
    ],
    how: [
      { en: 'You make a profile with your language pairs, so clients can find you.', am: 'ደንበኞች እንዲያገኙዎ የቋንቋ ጥንዶችዎን የያዘ ፕሮፋይል ይሰራሉ።' },
      { en: 'Clients post jobs on the job board. You search it for your language pair.', am: 'ደንበኞች በስራ ሰሌዳው ስራ ይለጥፋሉ። እርስዎ በቋንቋ ጥንድዎ ይፈልጋሉ።' },
      { en: 'You reply to the client as the post says, with your price and a short sample if asked.', am: 'ፖስቱ እንደሚለው ለደንበኛው ይመልሳሉ፣ ከዋጋዎና ከተጠየቀ አጭር ናሙና ጋር።' },
      { en: 'Jobs close fast. Check the board often.', am: 'ስራዎች በፍጥነት ይዘጋሉ። ሰሌዳውን ደጋግመው ይመልከቱ።' },
    ],
    signup: [
      { en: 'Open translatorscafe.com and register as a translator.', am: 'translatorscafe.com ይክፈቱና እንደ ተርጓሚ ይመዝገቡ።' },
      { en: 'Add your language pairs, for example English > Amharic.', am: 'የቋንቋ ጥንዶችዎን ያስገቡ፣ ለምሳሌ English > Amharic።' },
      { en: 'Fill in your profile: your experience, your subjects and your rates.', am: 'ፕሮፋይልዎን ይሙሉ፦ ልምድዎ፣ ዘርፎችዎና ዋጋዎ።' },
      { en: 'Open the job board and look for jobs in your language pair.', am: 'የስራ ሰሌዳውን ይክፈቱና በቋንቋ ጥንድዎ ስራ ይፈልጉ።' },
    ],
    pay: [
      { en: 'The client pays you directly, by the method you agree. Ask for a bank transfer or Payoneer: PayPal usually cannot receive money in Ethiopia.', am: 'ደንበኛው በተስማማችሁበት መንገድ በቀጥታ ይከፍልዎታል። የባንክ ዝውውር ወይም Payoneer ይጠይቁ፦ PayPal በኢትዮጵያ ገንዘብ መቀበል ብዙውን ጊዜ አይችልም።' },
    ],
    check: [
      {
        en: 'We could not open TranslatorsCafe\'s own membership pages. Some users say applying to jobs online needs a paid membership. Read what the free account allows, and the price, on the site before you pay anything.',
        am: 'የTranslatorsCafe የአባልነት ገጾችን መክፈት አልቻልንም። አንዳንድ ተጠቃሚዎች ለስራ በኦንላይን ማመልከት የሚከፈልበት አባልነት ያስፈልገዋል ይላሉ። ምንም ከመክፈልዎ በፊት ነጻው ሂሳብ የሚፈቅደውንና ዋጋውን በድረ-ገጹ ላይ ያንብቡ።',
      },
      {
        en: 'Payment is between you and the client. The site\'s forum warns about fake recruiters: check a client before you send work or your ID.',
        am: 'ክፍያው በእርስዎና በደንበኛው መካከል ነው። የድረ-ገጹ ፎረም ስለ ሀሰተኛ ቀጣሪዎች ያስጠነቅቃል፦ ስራ ወይም መታወቂያ ከመላክዎ በፊት ደንበኛውን ያረጋግጡ።',
      },
    ],
    tips: [
      { en: 'For a first job with a new client, translate a small part first and ask to be paid for it.', am: 'ከአዲስ ደንበኛ ጋር በመጀመሪያ ስራ፣ ትንሽ ክፍል ተርጉመው ክፍያ ይጠይቁ።' },
      { en: 'Keep a written agreement (email is fine) with the price and the deadline.', am: 'ዋጋውንና የማስረከቢያ ቀኑን የያዘ የጽሑፍ ስምምነት (ኢሜይል በቂ ነው) ይያዙ።' },
      { en: 'Use the same profile text on ProZ.com and Smartcat to be found in more places.', am: 'በብዙ ቦታ እንዲገኙ ተመሳሳይ የፕሮፋይል ጽሑፍ በProZ.com እና Smartcat ላይ ይጠቀሙ።' },
    ],
    checked: '25 November 2026',
    sources: [
      'https://www.translatorscafe.com/cafe/en-US/searchJobs.asp',
      'https://www.translatorscafe.com/cafe/translations/amharic/Tigrinya/',
      'https://www.translatorscafe.com/cafe/megabbs/forum-view.asp?forumid=7',
    ],
  },
  {
    slug: 'smartcat',
    group: 'translation',
    name: 'Smartcat',
    url: 'https://www.smartcat.com/',
    color: '#6B4EFF',
    kind: { en: 'Translation marketplace', am: 'የትርጉም ገበያ' },
    level: 'any',
    tagline: {
      en: 'A translation tool with a marketplace of translators. Clients hire you inside Smartcat and pay you through it.',
      am: 'የተርጓሚዎች ገበያ ያለው የትርጉም መሳሪያ። ደንበኞች በSmartcat ውስጥ ይቀጥሩዎታል፣ በእሱ በኩል ይከፍሉዎታል።',
    },
    what: {
      en: 'Companies use Smartcat to translate their documents. When they need a human translator, they search the Smartcat Marketplace by language pair and hire one. You do the work in Smartcat\'s own online editor, and the money comes to your Smartcat account. Smartcat also invites Amharic reviewers from its marketplace to check its AI translations.',
      am: 'ድርጅቶች ሰነዶቻቸውን ለመተርጎም Smartcatን ይጠቀማሉ። ሰው ተርጓሚ ሲፈልጉ በSmartcat Marketplace በቋንቋ ጥንድ ፈልገው ይቀጥራሉ። ስራውን በSmartcat የራሱ የኦንላይን ኤዲተር ይሰራሉ፣ ገንዘቡ ወደ Smartcat ሂሳብዎ ይገባል። Smartcat የAI ትርጉሞቹን እንዲያርሙ የአማርኛ ገምጋሚዎችን ከገበያው ይጋብዛል።',
    },
    who: [
      { en: 'You translate well, for example Amharic ↔ English', am: 'በደንብ የሚተረጉሙ፣ ለምሳሌ አማርኛ ↔ እንግሊዝኛ' },
      { en: 'A passport, national ID or driving licence: Smartcat checks who you are', am: 'ፓስፖርት፣ ብሔራዊ መታወቂያ ወይም መንጃ ፈቃድ፦ Smartcat ማንነትዎን ያረጋግጣል' },
      { en: 'A phone or computer with a camera, for a short face check', am: 'ለአጭር የፊት ማረጋገጫ ካሜራ ያለው ስልክ ወይም ኮምፒውተር' },
      { en: 'A computer and steady internet to do the work', am: 'ስራውን ለመስራት ኮምፒውተርና የተረጋጋ ኢንተርኔት' },
    ],
    skills: [
      { en: 'English ↔ Amharic translation', am: 'የእንግሊዝኛ ↔ አማርኛ ትርጉም' },
      { en: 'Checking and correcting AI translations (post-editing)', am: 'የAI ትርጉሞችን መፈተሽና ማረም (post-editing)' },
      { en: 'Proofreading', am: 'የጽሑፍ እርማት' },
      { en: 'Subtitles and app or website text', am: 'ሰብታይትልና የአፕ ወይም የድረ-ገጽ ጽሑፍ' },
      { en: 'Using an online translation editor', am: 'የኦንላይን የትርጉም ኤዲተር መጠቀም' },
    ],
    how: [
      { en: 'You join the Marketplace, verify your ID, and fill in your languages, subjects and rates.', am: 'Marketplaceን ይቀላቀላሉ፣ መታወቂያዎን ያረጋግጣሉ፣ ቋንቋዎችዎን፣ ዘርፎችዎንና ዋጋዎን ይሞላሉ።' },
      { en: 'Clients search by language pair, see your rating and rates, and invite you to a project.', am: 'ደንበኞች በቋንቋ ጥንድ ይፈልጋሉ፣ ግምገማዎንና ዋጋዎን ያያሉ፣ ወደ ፕሮጀክት ይጋብዙዎታል።' },
      { en: 'You accept and do the work in the Smartcat editor.', am: 'ይቀበላሉ፣ ስራውን በSmartcat ኤዲተር ይሰራሉ።' },
      { en: 'The client pays into your Smartcat account. Smartcat says it takes no commission from your earnings; you pay a fee only when you withdraw.', am: 'ደንበኛው ወደ Smartcat ሂሳብዎ ይከፍላል። Smartcat ከገቢዎ ኮሚሽን እንደማይወስድ ይገልጻል፤ ክፍያ የሚከፍሉት ገንዘብ ሲያወጡ ብቻ ነው።' },
    ],
    signup: [
      { en: 'Open smartcat.com, tap "Sign up" and choose "I\'m a freelancer".', am: 'smartcat.com ይክፈቱ፣ "Sign up" ይንኩ፣ "I\'m a freelancer" የሚለውን ይምረጡ።' },
      { en: 'Choose "Join the Marketplace".', am: '"Join the Marketplace" የሚለውን ይምረጡ።' },
      { en: 'Choose Ethiopia and your document, then take a photo of your ID.', am: 'ኢትዮጵያንና ሰነድዎን ይምረጡ፣ ከዚያ የመታወቂያዎን ፎቶ ያንሱ።' },
      { en: 'Do the face check in good light. Smartcat says it takes under 30 seconds.', am: 'የፊት ማረጋገጫውን በጥሩ ብርሃን ያድርጉ። Smartcat ከ30 ሰከንድ በታች ይወስዳል ይላል።' },
      { en: 'After approval, add your languages, subjects and rates, and set yourself to "Available".', am: 'ከጸደቀ በኋላ ቋንቋዎችዎን፣ ዘርፎችዎንና ዋጋዎን ያስገቡ፣ ራስዎን "Available" ያድርጉ።' },
    ],
    pay: [
      { en: 'Payoneer: Smartcat lists Ethiopia among the countries for Payoneer payouts. The fee is $1 + 0.5% per withdrawal, and the minimum is $10.', am: 'Payoneer፦ Smartcat ኢትዮጵያን በPayoneer ክፍያ ከሚቀበሉ አገሮች ውስጥ ይዘረዝራል። ክፍያው በእያንዳንዱ ማውጫ $1 + 0.5% ሲሆን ቢያንስ $10 ነው።' },
      { en: 'From Payoneer you move the money to your bank.', am: 'ከPayoneer ገንዘቡን ወደ ባንክዎ ያስተላልፋሉ።' },
      { en: 'If your money must change currency, Smartcat adds about 2.5% to the exchange rate.', am: 'ገንዘብዎ ምንዛሪ መቀየር ካለበት Smartcat በምንዛሪ ተመኑ ላይ ወደ 2.5% ይጨምራል።' },
    ],
    check: [
      {
        en: 'Payout methods depend on your country. Before your first job, open "My Payouts" in your account and check that Payoneer is offered for Ethiopia.',
        am: 'የክፍያ ማውጫ መንገዶች በአገርዎ ይወሰናሉ። ከመጀመሪያ ስራዎ በፊት በሂሳብዎ "My Payouts" ይክፈቱና Payoneer ለኢትዮጵያ መኖሩን ያረጋግጡ።',
      },
      {
        en: 'Smartcat says some ID types may not be accepted in some countries. If your kebele ID is refused, try your passport.',
        am: 'Smartcat አንዳንድ የመታወቂያ አይነቶች በአንዳንድ አገሮች ላይቀበሉ ይችላሉ ይላል። የቀበሌ መታወቂያዎ ካልተቀበለ ፓስፖርትዎን ይሞክሩ።',
      },
    ],
    tips: [
      { en: 'Fill your profile to 100% and choose a few subjects, not many.', am: 'ፕሮፋይልዎን 100% ይሙሉ፣ ብዙ ሳይሆን ጥቂት ዘርፎችን ይምረጡ።' },
      { en: 'Good reviews move you up in search. Deliver on time, every time.', am: 'ጥሩ ግምገማዎች በፍለጋ ወደ ላይ ያወጡዎታል። ሁልጊዜ በሰዓቱ ያስረክቡ።' },
      { en: 'Learn the Smartcat editor on a practice file before your first paid job.', am: 'ከመጀመሪያ የሚከፈልበት ስራዎ በፊት የSmartcat ኤዲተርን በልምምድ ፋይል ይማሩ።' },
    ],
    checked: '25 November 2026',
    sources: [
      'https://help.smartcat.com/identity-verification/',
      'https://help.smartcat.com/understanding-freelancer-fees-in-smartcat/',
      'https://help.smartcat.com/1674961-payoneer',
      'https://help.smartcat.com/en_US/payout-options',
      'https://www.smartcat.com/message-translator/amharic-audio',
    ],
  },
  {
    slug: 'ethiojobs',
    group: 'ethiopian',
    name: 'Ethiojobs',
    url: 'https://www.ethiojobs.net/',
    color: '#1F4E9C',
    kind: { en: 'Ethiopian job board', am: 'የኢትዮጵያ የስራ ማስታወቂያ' },
    level: 'any',
    tagline: {
      en: 'One of the oldest Ethiopian job websites. Thousands of jobs; most are in offices, a few can be done from home.',
      am: 'ከቀደምት የኢትዮጵያ የስራ ድረ-ገጾች አንዱ። ብዙ ሺህ ስራዎች፤ አብዛኞቹ በቢሮ ናቸው፣ ጥቂቶቹ ከቤት ሊሰሩ ይችላሉ።',
    },
    what: {
      en: 'Ethiopian companies and NGOs post their vacancies on Ethiojobs. You make an account, add your CV and apply online. Most jobs are in-person, often in Addis Ababa. To find work you can do from home, search for "remote" and read where each job is based.',
      am: 'የኢትዮጵያ ድርጅቶችና መንግስታዊ ያልሆኑ ድርጅቶች ክፍት የስራ ቦታዎቻቸውን በEthiojobs ይለጥፋሉ። ሂሳብ ከፍተው CVዎን አስገብተው በኦንላይን ያመለክታሉ። አብዛኞቹ ስራዎች በአካል የሚሰሩ ናቸው፣ ብዙ ጊዜ አዲስ አበባ። ከቤት የሚሰሩ ስራዎችን ለማግኘት "remote" ብለው ይፈልጉ፣ የእያንዳንዱን ስራ ቦታ ያንብቡ።',
    },
    who: [
      { en: 'Anyone looking for work in Ethiopia', am: 'በኢትዮጵያ ስራ የሚፈልግ ማንኛውም ሰው' },
      { en: 'An email address and a CV (make one free on Sodo Gebeya)', am: 'ኢሜይልና CV (በሶዶ ገበያ በነጻ ይስሩ)' },
      { en: 'A phone or computer: there is an Android app', am: 'ስልክ ወይም ኮምፒውተር፦ የAndroid አፕ አለ' },
    ],
    skills: [
      { en: 'Depends on the job', am: 'በስራው ይወሰናል' },
      { en: 'Accounting and finance', am: 'አካውንቲንግና ፋይናንስ' },
      { en: 'Sales and customer service', am: 'ሽያጭና የደንበኞች አገልግሎት' },
      { en: 'IT and software', am: 'አይቲና ሶፍትዌር' },
      { en: 'NGO and project work', am: 'የመንግስታዊ ያልሆኑ ድርጅቶችና የፕሮጀክት ስራ' },
    ],
    how: [
      { en: 'Employers post jobs with a deadline. You can browse by category and location.', am: 'ቀጣሪዎች የማመልከቻ ቀነ-ገደብ ያለው ስራ ይለጥፋሉ። በዘርፍና በቦታ ማሰስ ይችላሉ።' },
      { en: 'Each job shows where the work is done. Most say "Office".', am: 'እያንዳንዱ ስራ የሚሰራበትን ቦታ ያሳያል። አብዛኞቹ "Office" ይላሉ።' },
      { en: 'You apply on the site with your CV, or as the post says.', am: 'በድረ-ገጹ በCVዎ ያመለክታሉ፣ ወይም ፖስቱ እንደሚለው።' },
      { en: 'The employer contacts the people they choose for an interview.', am: 'ቀጣሪው ለቃለ መጠይቅ የመረጣቸውን ሰዎች ያገኛል።' },
    ],
    signup: [
      { en: 'Open ethiojobs.net, or get the Ethiojobs app on Google Play.', am: 'ethiojobs.net ይክፈቱ፣ ወይም የEthiojobs አፕን ከGoogle Play ያውርዱ።' },
      { en: 'Register with your name, email and phone.', am: 'በስምዎ፣ በኢሜይልዎና በስልክዎ ይመዝገቡ።' },
      { en: 'Upload your CV, or build one with the site\'s CV builder.', am: 'CVዎን ይጫኑ፣ ወይም በድረ-ገጹ የCV መስሪያ ይስሩ።' },
      { en: 'Set job alerts for your field, and add one for the word "remote".', am: 'ለሙያዎ የስራ ማሳወቂያ ያዘጋጁ፣ ለ"remote" ቃልም አንድ ይጨምሩ።' },
    ],
    pay: [
      { en: 'The employer pays you directly (bank or telebirr), as agreed in your contract. Ethiojobs only shows the job.', am: 'ቀጣሪው በውል እንደተስማማችሁት በቀጥታ ይከፍልዎታል (በባንክ ወይም በtelebirr)። Ethiojobs ስራውን ብቻ ያሳያል።' },
    ],
    check: [
      {
        en: 'We did not see a "remote" filter on the job list. Search for "remote" or "work from home", then read the place of work on each job.',
        am: 'በስራ ዝርዝሩ ላይ የ"remote" ማጣሪያ አላየንም። "remote" ወይም "work from home" ብለው ይፈልጉ፣ ከዚያ በእያንዳንዱ ስራ የስራ ቦታውን ያንብቡ።',
      },
    ],
    tips: [
      { en: 'Write a short cover letter for each job. Do not send the same letter to all.', am: 'ለእያንዳንዱ ስራ አጭር የማመልከቻ ደብዳቤ ይጻፉ። አንድ አይነት ደብዳቤ ለሁሉም አይላኩ።' },
      { en: 'Apply before the deadline: late applications are not read.', am: 'ከቀነ-ገደቡ በፊት ያመልክቱ፤ ዘግይተው የገቡ ማመልከቻዎች አይነበቡም።' },
      { en: 'Never pay anyone to get a job or an interview.', am: 'ስራ ወይም ቃለ መጠይቅ ለማግኘት ለማንም በፍጹም አይክፈሉ።' },
    ],
    checked: '25 November 2026',
    sources: ['https://www.ethiojobs.net/', 'https://www.ethiojobs.net/jobs'],
  },
  {
    slug: 'hahu-jobs',
    group: 'ethiopian',
    name: 'HaHu Jobs',
    url: 'https://hahu.jobs/',
    color: '#F29A1F',
    kind: { en: 'Ethiopian jobs on web and Telegram', am: 'የኢትዮጵያ ስራዎች በድረ-ገጽና በቴሌግራም' },
    level: 'beginner',
    tagline: {
      en: 'An Ethiopian job platform on the web and Telegram, with many jobs for fresh graduates. Free for job seekers.',
      am: 'በድረ-ገጽና በቴሌግራም ያለ የኢትዮጵያ የስራ መድረክ፣ ለአዲስ ተመራቂዎች ብዙ ስራዎች ያሉት። ለስራ ፈላጊዎች ነጻ ነው።',
    },
    what: {
      en: 'Employers post jobs on HaHu Jobs, and they are shared every day in the @hahujobs Telegram channel. You register with the @hahujobs_bot or on hahu.jobs and apply from your phone. Most jobs are in-person, often in Addis Ababa; look for jobs that say "remote" or "online".',
      am: 'ቀጣሪዎች በHaHu Jobs ስራ ይለጥፋሉ፣ በየቀኑ በ@hahujobs የቴሌግራም ቻናል ይጋራሉ። በ@hahujobs_bot ወይም በhahu.jobs ተመዝግበው ከስልክዎ ያመለክታሉ። አብዛኞቹ ስራዎች በአካል ናቸው፣ ብዙ ጊዜ አዲስ አበባ፤ "remote" ወይም "online" የሚሉ ስራዎችን ይፈልጉ።',
    },
    who: [
      { en: 'Anyone looking for work in Ethiopia, including fresh graduates', am: 'አዲስ ተመራቂዎችን ጨምሮ በኢትዮጵያ ስራ የሚፈልግ ማንኛውም ሰው' },
      { en: 'Telegram on your phone', am: 'በስልክዎ ቴሌግራም' },
      { en: 'A CV ready to send (make one free on Sodo Gebeya)', am: 'ለመላክ የተዘጋጀ CV (በሶዶ ገበያ በነጻ ይስሩ)' },
    ],
    skills: [
      { en: 'Depends on the job', am: 'በስራው ይወሰናል' },
      { en: 'Sales and marketing', am: 'ሽያጭና ማርኬቲንግ' },
      { en: 'Office, reception and admin work', am: 'የቢሮ፣ የእንግዳ መቀበያና የአስተዳደር ስራ' },
      { en: 'Accounting', am: 'አካውንቲንግ' },
    ],
    how: [
      { en: 'Employers post jobs; HaHu shares them in its Telegram channel with the deadline.', am: 'ቀጣሪዎች ስራ ይለጥፋሉ፤ HaHu ከቀነ-ገደቡ ጋር በቴሌግራም ቻናሉ ያጋራቸዋል።' },
      { en: 'You register once with the HaHu bot or on the website.', am: 'በHaHu ቦት ወይም በድረ-ገጹ አንድ ጊዜ ይመዘገባሉ።' },
      { en: 'You tap "Apply" on the post. Some posts ask you to email your CV instead: follow what each post says.', am: 'በፖስቱ ላይ "Apply" ይንኩ። አንዳንድ ፖስቶች CVዎን በኢሜይል እንዲልኩ ይጠይቃሉ፤ እያንዳንዱ ፖስት የሚለውን ይከተሉ።' },
      { en: 'The employer contacts the people they choose.', am: 'ቀጣሪው የመረጣቸውን ሰዎች ያገኛል።' },
    ],
    signup: [
      { en: 'In Telegram, search for @hahujobs and join the channel.', am: 'በቴሌግራም @hahujobs ብለው ይፈልጉና ቻናሉን ይቀላቀሉ።' },
      { en: 'Start @hahujobs_bot and register: name, phone, place and skills.', am: '@hahujobs_botን ያስጀምሩና ይመዝገቡ፦ ስም፣ ስልክ፣ ቦታና ችሎታዎች።' },
      { en: 'Add your CV and your education.', am: 'CVዎንና ትምህርትዎን ያስገቡ።' },
      { en: 'Turn on notifications so you see new jobs first.', am: 'አዳዲስ ስራዎችን መጀመሪያ እንዲያዩ ማሳወቂያ ያብሩ።' },
    ],
    pay: [
      { en: 'The employer pays you directly (bank or telebirr), as you agree with them. HaHu does not charge job seekers.', am: 'ቀጣሪው በቀጥታ ይከፍልዎታል (በባንክ ወይም በtelebirr)፣ እንደተስማማችሁት። HaHu ስራ ፈላጊዎችን አያስከፍልም።' },
    ],
    check: [
      {
        en: 'Remote jobs are rare on HaHu. Search the channel for "remote" or "online"; if you find none, use it for jobs near you.',
        am: 'በHaHu የርቀት ስራዎች ጥቂት ናቸው። በቻናሉ "remote" ወይም "online" ብለው ይፈልጉ፤ ካላገኙ በአቅራቢያዎ ላሉ ስራዎች ይጠቀሙበት።',
      },
      {
        en: 'Some posts ask for a guarantor or collateral. Read this before you apply, and never send money.',
        am: 'አንዳንድ ፖስቶች ዋስ ወይም ማስያዣ ይጠይቃሉ። ከማመልከትዎ በፊት ይህን ያንብቡ፣ ገንዘብም በፍጹም አይላኩ።',
      },
    ],
    tips: [
      { en: 'Many posts say "0 years experience": good for fresh graduates.', am: 'ብዙ ፖስቶች "0 ዓመት ልምድ" ይላሉ፦ ለአዲስ ተመራቂዎች ጥሩ ነው።' },
      { en: 'Apply early: good jobs get many applications in the first hours.', am: 'ቀደም ብለው ያመልክቱ፤ ጥሩ ስራዎች በመጀመሪያዎቹ ሰዓታት ብዙ ማመልከቻ ያገኛሉ።' },
      { en: 'Never pay anyone to get a job or an interview.', am: 'ስራ ወይም ቃለ መጠይቅ ለማግኘት ለማንም በፍጹም አይክፈሉ።' },
    ],
    checked: '25 November 2026',
    sources: ['https://hahu.jobs/', 'https://t.me/s/hahujobs', 'https://t.me/hahujobs_bot', 'https://shega.co/news/hahujobs-to-set-physical-foot-in-addis-ababa'],
  },
  {
    slug: 'geez-jobs',
    group: 'ethiopian',
    name: 'Geez Jobs',
    url: 'https://geezjobs.com/',
    color: '#1E8449',
    kind: { en: 'Ethiopian job board', am: 'የኢትዮጵያ የስራ ማስታወቂያ' },
    level: 'any',
    tagline: {
      en: 'An Ethiopian job website with a Telegram alert bot. Joining is free; most jobs are in-person.',
      am: 'የቴሌግራም ማሳወቂያ ቦት ያለው የኢትዮጵያ የስራ ድረ-ገጽ። መቀላቀል ነጻ ነው፤ አብዛኞቹ ስራዎች በአካል ናቸው።',
    },
    what: {
      en: 'Geez Jobs lists vacancies from Ethiopian companies and NGOs, with filters for field, industry, education, experience and job type. Its Telegram bot sends you daily jobs that match what you choose. Most jobs are in offices, often in Addis Ababa: for work from home, search for "remote".',
      am: 'Geez Jobs የኢትዮጵያ ድርጅቶችንና መንግስታዊ ያልሆኑ ድርጅቶችን ክፍት ቦታዎች ይዘረዝራል፤ በሙያ፣ በኢንዱስትሪ፣ በትምህርት፣ በልምድና በስራ አይነት ማጣሪያዎች አሉት። የቴሌግራም ቦቱ እርስዎ ከመረጡት ጋር የሚስማሙ ስራዎችን በየቀኑ ይልክልዎታል። አብዛኞቹ ስራዎች በቢሮ ናቸው፣ ብዙ ጊዜ አዲስ አበባ፤ ከቤት ለሚሰራ ስራ "remote" ብለው ይፈልጉ።',
    },
    who: [
      { en: 'Anyone looking for work in Ethiopia', am: 'በኢትዮጵያ ስራ የሚፈልግ ማንኛውም ሰው' },
      { en: 'An email address or Telegram', am: 'ኢሜይል ወይም ቴሌግራም' },
      { en: 'A CV ready to upload (make one free on Sodo Gebeya)', am: 'ለመጫን የተዘጋጀ CV (በሶዶ ገበያ በነጻ ይስሩ)' },
    ],
    skills: [
      { en: 'Depends on the job', am: 'በስራው ይወሰናል' },
      { en: 'Customer service', am: 'የደንበኞች አገልግሎት' },
      { en: 'Health and laboratory work', am: 'የጤናና የላቦራቶሪ ስራ' },
      { en: 'Accounting and admin', am: 'አካውንቲንግና አስተዳደር' },
    ],
    how: [
      { en: 'Employers post jobs with a deadline on geezjobs.com.', am: 'ቀጣሪዎች ቀነ-ገደብ ያለው ስራ በgeezjobs.com ይለጥፋሉ።' },
      { en: 'You filter by field, experience and type (full-time, part-time or flexible).', am: 'በሙያ፣ በልምድና በአይነት (ሙሉ ጊዜ፣ የትርፍ ሰዓት ወይም ተለዋዋጭ) ያጣራሉ።' },
      { en: '"Match My CV" suggests jobs that fit your CV.', am: '"Match My CV" ከCVዎ ጋር የሚስማሙ ስራዎችን ይጠቁማል።' },
      { en: 'You apply as each post says. The employer contacts the people they choose.', am: 'እያንዳንዱ ፖስት እንደሚለው ያመለክታሉ። ቀጣሪው የመረጣቸውን ሰዎች ያገኛል።' },
    ],
    signup: [
      { en: 'Open geezjobs.com and tap "Join Free".', am: 'geezjobs.com ይክፈቱና "Join Free" ይንኩ።' },
      { en: 'Fill in your details and upload your CV.', am: 'መረጃዎን ይሙሉና CVዎን ይጫኑ።' },
      { en: 'In Telegram, start @GeezAlert_bot and choose your field to get daily jobs.', am: 'በቴሌግራም @GeezAlert_botን ያስጀምሩና በየቀኑ ስራ ለማግኘት ሙያዎን ይምረጡ።' },
      { en: 'Join the @geezjobs_ethiopia channel too.', am: 'የ@geezjobs_ethiopia ቻናልንም ይቀላቀሉ።' },
    ],
    pay: [
      { en: 'The employer pays you directly (bank or telebirr), as agreed in your contract. Geez Jobs only shows the job.', am: 'ቀጣሪው በውል እንደተስማማችሁት በቀጥታ ይከፍልዎታል (በባንክ ወይም በtelebirr)። Geez Jobs ስራውን ብቻ ያሳያል።' },
    ],
    check: [
      {
        en: 'There is no "remote" filter on Geez Jobs. Search for "remote" or "online" and read the place of work on each job.',
        am: 'Geez Jobs ላይ የ"remote" ማጣሪያ የለም። "remote" ወይም "online" ብለው ይፈልጉ፣ በእያንዳንዱ ስራ የስራ ቦታውን ያንብቡ።',
      },
    ],
    tips: [
      { en: 'Let the alert bot do the searching for you every day.', am: 'የማሳወቂያ ቦቱ በየቀኑ እንዲፈልግልዎ ይፍቀዱለት።' },
      { en: 'Watch for free training programmes the site shares: they can lead to work.', am: 'ድረ-ገጹ የሚያጋራቸውን ነጻ የስልጠና ፕሮግራሞች ይከታተሉ፤ ወደ ስራ ሊያደርሱ ይችላሉ።' },
      { en: 'Never pay anyone to get a job or an interview.', am: 'ስራ ወይም ቃለ መጠይቅ ለማግኘት ለማንም በፍጹም አይክፈሉ።' },
    ],
    checked: '25 November 2026',
    sources: ['https://geezjobs.com/', 'https://t.me/s/geezjobs_ethiopia', 'https://t.me/GeezAlert_bot'],
  },
  {
    slug: 'effoysira',
    group: 'ethiopian',
    name: 'Effoysira',
    url: 'https://effoysira.com/',
    color: '#0B5394',
    kind: { en: 'Ethiopian job vacancies', am: 'የኢትዮጵያ ክፍት የስራ ቦታዎች' },
    level: 'any',
    tagline: {
      en: 'An Ethiopian website that posts new vacancies every day, with a Telegram channel. No account needed to read jobs.',
      am: 'በየቀኑ አዳዲስ ክፍት ቦታዎችን የሚለጥፍ የኢትዮጵያ ድረ-ገጽ፣ የቴሌግራም ቻናል ያለው። ስራዎችን ለማንበብ ሂሳብ አያስፈልግም።',
    },
    what: {
      en: 'Effoysira (EffoyJobs) collects vacancies from Ethiopian companies, banks and NGOs, and has a page for fresh graduates. Each post says how to apply: online, by email or in person. Most jobs are in-person, often in Addis Ababa. Use the search box with "remote" to find work from home.',
      am: 'Effoysira (EffoyJobs) ከኢትዮጵያ ድርጅቶች፣ ባንኮችና መንግስታዊ ያልሆኑ ድርጅቶች ክፍት ቦታዎችን ይሰበስባል፣ ለአዲስ ተመራቂዎች ገጽም አለው። እያንዳንዱ ፖስት እንዴት እንደሚያመለክቱ ይናገራል፦ በኦንላይን፣ በኢሜይል ወይም በአካል። አብዛኞቹ ስራዎች በአካል ናቸው፣ ብዙ ጊዜ አዲስ አበባ። ከቤት የሚሰራ ስራ ለማግኘት በፍለጋ ሳጥኑ "remote" ይጻፉ።',
    },
    who: [
      { en: 'Anyone looking for work in Ethiopia', am: 'በኢትዮጵያ ስራ የሚፈልግ ማንኛውም ሰው' },
      { en: 'A phone with internet or Telegram', am: 'ኢንተርኔት ወይም ቴሌግራም ያለው ስልክ' },
      { en: 'A CV and an email address to apply (make a CV free on Sodo Gebeya)', am: 'ለማመልከት CVና ኢሜይል (CV በሶዶ ገበያ በነጻ ይስሩ)' },
    ],
    skills: [
      { en: 'Depends on the job', am: 'በስራው ይወሰናል' },
      { en: 'Banking and finance', am: 'ባንክና ፋይናንስ' },
      { en: 'NGO and project work', am: 'የመንግስታዊ ያልሆኑ ድርጅቶችና የፕሮጀክት ስራ' },
      { en: 'Engineering and construction', am: 'ምህንድስናና ግንባታ' },
      { en: 'HR and office work', am: 'የሰው ሀብትና የቢሮ ስራ' },
    ],
    how: [
      { en: 'Effoysira posts vacancies with the deadline and the requirements.', am: 'Effoysira ክፍት ቦታዎችን ከቀነ-ገደቡና ከመስፈርቶቹ ጋር ይለጥፋል።' },
      { en: 'You browse by category: Fresh, NGO, Banking and more.', am: 'በዘርፍ ያስሳሉ፦ Fresh፣ NGO፣ Banking እና ሌሎች።' },
      { en: 'You apply the way the post says, usually on the employer\'s own link or by email.', am: 'ፖስቱ በሚለው መንገድ ያመለክታሉ፣ ብዙ ጊዜ በቀጣሪው የራሱ ሊንክ ወይም በኢሜይል።' },
      { en: 'The employer contacts the people they choose.', am: 'ቀጣሪው የመረጣቸውን ሰዎች ያገኛል።' },
    ],
    signup: [
      { en: 'Open effoysira.com. You can read all jobs without an account.', am: 'effoysira.com ይክፈቱ። ያለ ሂሳብ ሁሉንም ስራዎች ማንበብ ይችላሉ።' },
      { en: 'In Telegram, join t.me/effoyjobs to get new jobs on your phone.', am: 'አዳዲስ ስራዎችን በስልክዎ ለማግኘት በቴሌግራም t.me/effoyjobsን ይቀላቀሉ።' },
      { en: 'Open a job, read "How to apply" and follow it.', am: 'ስራ ይክፈቱ፣ "How to Apply" የሚለውን አንብበው ይከተሉ።' },
      { en: 'Keep a ready PDF of your CV so you can apply fast.', am: 'በፍጥነት ለማመልከት የተዘጋጀ የCVዎ PDF ይያዙ።' },
    ],
    pay: [
      { en: 'The employer pays you directly (bank or telebirr), as agreed in your contract. Effoysira only shows the job.', am: 'ቀጣሪው በውል እንደተስማማችሁት በቀጥታ ይከፍልዎታል (በባንክ ወይም በtelebirr)። Effoysira ስራውን ብቻ ያሳያል።' },
    ],
    check: [
      {
        en: 'Effoysira shares jobs from other employers. Check the employer yourself, and read the original post, before you send documents.',
        am: 'Effoysira የሌሎች ቀጣሪዎችን ስራ ያጋራል። ሰነዶችን ከመላክዎ በፊት ቀጣሪውን ራስዎ ያረጋግጡ፣ ዋናውን ማስታወቂያም ያንብቡ።',
      },
      {
        en: 'There is no "remote" filter. Remote jobs are rare: search for "remote" or "online".',
        am: 'የ"remote" ማጣሪያ የለም። የርቀት ስራዎች ጥቂት ናቸው፦ "remote" ወይም "online" ብለው ይፈልጉ።',
      },
    ],
    tips: [
      { en: 'Look at the "Fresh" page if you just finished university.', am: 'ዩኒቨርሲቲ ገና ከጨረሱ "Fresh" የሚለውን ገጽ ይመልከቱ።' },
      { en: 'Note each deadline in your phone calendar.', am: 'እያንዳንዱን ቀነ-ገደብ በስልክዎ ቀን መቁጠሪያ ይመዝግቡ።' },
      { en: 'Never pay anyone to get a job or an interview.', am: 'ስራ ወይም ቃለ መጠይቅ ለማግኘት ለማንም በፍጹም አይክፈሉ።' },
    ],
    checked: '25 November 2026',
    sources: ['https://effoysira.com/', 'https://t.me/s/effoyjobs'],
  },
]
