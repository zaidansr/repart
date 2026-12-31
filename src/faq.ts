// One source for the How it works page and its FAQPage structured data, so the
// answers search engines read are exactly the answers people see.
export type Faq = { q: string; a: string[]; links?: [string, string][] }

export const FAQ: Faq[] = [
  {
    q: 'What is FindHardware?',
    a: [
      'FindHardware is a free website that helps students and hobbyists build electronics projects on a tight budget. It has 60 project guides with parts lists, tools, build steps and safety notes, shows what each build costs in your currency, and suggests old devices you can salvage parts from.',
      'It also has a community exchange where people and organisations can give away spare hardware to local makers instead of throwing it out.',
    ],
    links: [
      ['Browse projects', '/'],
      ['Community exchange', '/exchange'],
    ],
  },
  {
    q: 'How do I make the most of parts I already have?',
    a: [
      'Choose Plan a project to match parts you own to builds. Use Salvage to check what an old device might contain. Reuse a working device whole when you can, and offer spare parts to other builders.',
    ],
    links: [
      ['Plan a project', '/build'],
      ['Salvage guides', '/guides'],
    ],
  },
  {
    q: 'How do I find parts for a build?',
    a: [
      'Open a project and tick what you already own. Choose Find for each missing part to see free offers, possible salvage sources and shops for your region. Enter the price of a listing or a local quote to update your budget. Only missing quantities count toward the total.',
      'Project photos show example builds. A device guide describes possible parts, not a guarantee of fit. Check the actual model, specifications and condition. Shop links go to third parties, and prices and availability can change.',
    ],
  },
  {
    q: 'How are project prices estimated?',
    a: [
      'Use the globe in the header to change country or switch to worldwide prices in US dollars. Automatic mode checks your network’s country, then your browser settings, and never asks for GPS. FindHardware uses regional prices for selected parts and converts other estimates using daily exchange rates from Frankfurter. The figures exclude tools, shipping and taxes.',
    ],
    links: [
      ['Frankfurter exchange rates', 'https://frankfurter.dev/'],
      ['Unicode CLDR currency data', '/Unicode-LICENSE.txt'],
    ],
  },
  {
    q: 'How do I share a wishlist or give away hardware?',
    a: [
      'Publish your missing parts or a free offer with a general pickup area. Posts, photos and notes are public for up to 30 days. Keep names, addresses and contact details out of posts and photos. If your needs change, choose Update wishlist to refresh the public list.',
    ],
    links: [['Give hardware', '/give']],
  },
  {
    q: 'How do I get replies and arrange a pickup?',
    a: [
      'Check your inbox for messages. There are no email alerts. Reserve an offer from the conversation, meet at a supervised public location, and close the listing after pickup. If you are under 18, involve a trusted adult.',
      'Never send payment for a FindHardware offer. Report inappropriate content or block someone in the conversation.',
    ],
    links: [['Inbox', '/inbox']],
  },
  {
    q: 'Where can I ask other makers for help?',
    a: [
      'The live maker chat has rooms for general questions, wiring and power, code and firmware, salvage and parts, CAD and 3D printing, and show and tell. You can chat as a guest or sign in for a verified @handle. Phone numbers, emails, addresses and links are blocked, and messages are kept for 7 days.',
    ],
    links: [['Open the live chat', '/chat']],
  },
  {
    q: 'Do I need an account?',
    a: [
      'No. You can browse and use FindHardware as a guest or create an optional account to sync your saved projects, listings and inbox across devices. If you stay in guest mode, save a private copy of your browser key before switching devices. Anyone with that key can read your conversations and manage your posts, and a lost guest key can’t be recovered.',
      'Messages are stored on the server and hidden from other guests. Moderators can review reported conversations. Posts and linked messages are deleted within a day of expiry or seven days after closing, whichever comes first. A daily network identifier helps limit spam, and a record of confirmed handoffs is kept for up to 90 days.',
    ],
  },
  {
    q: 'What should I do with a device that can’t be reused?',
    a: [
      'Offer working devices whole. If a device can’t be repaired or reused, check what your local e-waste collection service accepts.',
    ],
  },
]
