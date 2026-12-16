import { RequestStatus } from '@prisma/client';

export type SeedContact = {
  externalId: string;
  name: string;
  email: string;
};

export type SeedRequest = {
  title: string;
  description: string;
  status: RequestStatus;
  daysAgo: number;
  author: string | null;
  votes: number;
  demoVoters: string[];
};

export const demoContacts: SeedContact[] = [
  { externalId: 'alice', name: 'Alice Johnson', email: 'alice@example.com' },
  { externalId: 'bob', name: 'Bob Smith', email: 'bob@example.com' },
  { externalId: 'carol', name: 'Carol Davis', email: 'carol@example.com' },
];

export const otherContacts: SeedContact[] = [
  {
    externalId: 'usr_4f8a21',
    name: 'Maya Patel',
    email: 'maya.patel@brightloop.io',
  },
  {
    externalId: 'usr_7c2e90',
    name: 'Daniel Kim',
    email: 'daniel@kimstudio.co',
  },
  {
    externalId: 'usr_19bd3a',
    name: 'Sofia Rossi',
    email: 'sofia.rossi@lumenlabs.com',
  },
  {
    externalId: 'usr_a03f77',
    name: 'Liam O’Connor',
    email: 'liam.oconnor@harborhq.com',
  },
  { externalId: 'usr_5e61c4', name: 'Noa Levi', email: 'noa@tidalworks.co.il' },
  {
    externalId: 'usr_d8820b',
    name: 'Ethan Brooks',
    email: 'ethan.brooks@fieldnote.dev',
  },
  {
    externalId: 'usr_32fa9e',
    name: 'Priya Raman',
    email: 'priya.r@northpeak.ai',
  },
  {
    externalId: 'usr_b7140d',
    name: 'Lucas Martin',
    email: 'lucas.martin@atelier-m.fr',
  },
  {
    externalId: 'usr_6a9c52',
    name: 'Hannah Weber',
    email: 'h.weber@quellwerk.de',
  },
  { externalId: 'usr_e2d518', name: 'Omar Haddad', email: 'omar@cedarline.io' },
  {
    externalId: 'usr_0f4b8c',
    name: 'Grace Chen',
    email: 'grace.chen@papercrane.app',
  },
  {
    externalId: 'usr_8b37e1',
    name: 'Jonas Lindqvist',
    email: 'jonas@nordbyte.se',
  },
  {
    externalId: 'usr_c51a06',
    name: 'Isabella Garcia',
    email: 'isabella.garcia@solvia.es',
  },
  {
    externalId: 'usr_27e9f3',
    name: 'Yuki Tanaka',
    email: 'yuki.tanaka@kumo.jp',
  },
  {
    externalId: 'usr_f6d04a',
    name: 'Ben Carter',
    email: 'ben@carterandco.studio',
  },
  {
    externalId: 'usr_4a1e7d',
    name: 'Amara Okafor',
    email: 'amara.okafor@greenfield.ng',
  },
  {
    externalId: 'usr_9d2c38',
    name: 'Tom Novak',
    email: 'tom.novak@brnolabs.cz',
  },
  {
    externalId: 'usr_63b8f0',
    name: 'Chloe Dubois',
    email: 'chloe@maisonverte.fr',
  },
  {
    externalId: 'usr_ae5207',
    name: 'Ravi Shah',
    email: 'ravi.shah@ledgerly.com',
  },
  {
    externalId: 'usr_15f9cb',
    name: 'Emma Wilson',
    email: 'emma.wilson@thinkwell.co.uk',
  },
  {
    externalId: 'usr_cc0e64',
    name: 'Daniela Costa',
    email: 'daniela.costa@ondaweb.pt',
  },
  {
    externalId: 'usr_7f3a19',
    name: 'Adam Friedman',
    email: 'adam@friedman.dev',
  },
];

export const requests: SeedRequest[] = [
  {
    title: 'Offline mode',
    description:
      'I take notes on the train where the connection drops every few minutes. Let me keep editing offline and sync when I’m back online, without losing anything.',
    status: RequestStatus.IN_PROGRESS,
    daysAgo: 96,
    author: 'usr_4f8a21',
    votes: 21,
    demoVoters: ['bob'],
  },
  {
    title: 'Markdown shortcuts in the editor',
    description:
      'Typing "# " for a heading, "- " for a list or **bold** should format as I type, like most editors do. Right now I have to reach for the toolbar for everything.',
    status: RequestStatus.SHIPPED,
    daysAgo: 118,
    author: 'usr_d8820b',
    votes: 18,
    demoVoters: ['alice', 'carol'],
  },
  {
    title: 'Share a note with a public link',
    description:
      'A read-only link I can send to someone without an Acme account. Bonus if I can turn the link off later.',
    status: RequestStatus.PLANNED,
    daysAgo: 84,
    author: 'alice',
    votes: 16,
    demoVoters: ['alice', 'carol'],
  },
  {
    title: 'Dark mode',
    description:
      'I write late at night and the white background is rough on the eyes. Following the system setting would be perfect.',
    status: RequestStatus.SHIPPED,
    daysAgo: 131,
    author: 'usr_32fa9e',
    votes: 24,
    demoVoters: ['alice', 'bob', 'carol'],
  },
  {
    title: 'Reminders on notes',
    description:
      'Let me attach a date and time to a note and get a notification, e.g. "follow up with the client" on Friday at 10:00.',
    status: RequestStatus.PLANNED,
    daysAgo: 63,
    author: 'bob',
    votes: 13,
    demoVoters: ['bob'],
  },
  {
    title: 'Export notebook to PDF',
    description:
      'I need to hand meeting notes to people outside the team. Exporting a whole notebook to a single PDF, with headings kept, would save me copy-pasting into Word.',
    status: RequestStatus.IN_PROGRESS,
    daysAgo: 71,
    author: 'usr_6a9c52',
    votes: 11,
    demoVoters: ['carol'],
  },
  {
    title: 'Nested notebooks',
    description:
      'One level of notebooks isn’t enough once you have a few hundred notes. Folders inside folders (Work → Clients → Acme) would keep things tidy.',
    status: RequestStatus.BACKLOG,
    daysAgo: 52,
    author: 'usr_b7140d',
    votes: 14,
    demoVoters: [],
  },
  {
    title: 'Search inside attached PDFs',
    description:
      'Search finds text in my notes but not in the PDFs attached to them. Most of my research lives in those attachments.',
    status: RequestStatus.BACKLOG,
    daysAgo: 45,
    author: 'usr_0f4b8c',
    votes: 9,
    demoVoters: ['alice'],
  },
  {
    title: 'Templates for recurring notes',
    description:
      'Every Monday I create the same weekly planning note from scratch. Saving a note as a template and starting new notes from it would help a lot.',
    status: RequestStatus.PLANNED,
    daysAgo: 58,
    author: 'carol',
    votes: 10,
    demoVoters: ['carol'],
  },
  {
    title: 'Google Calendar integration',
    description:
      'Create a meeting note straight from a calendar event, with the title, date and attendees filled in.',
    status: RequestStatus.BACKLOG,
    daysAgo: 39,
    author: 'usr_ae5207',
    votes: 8,
    demoVoters: [],
  },
  {
    title: 'Version history',
    description:
      'I accidentally deleted half a note and couldn’t get it back. Being able to see and restore earlier versions would give me peace of mind.',
    status: RequestStatus.IN_PROGRESS,
    daysAgo: 77,
    author: 'usr_15f9cb',
    votes: 15,
    demoVoters: ['alice'],
  },
  {
    title: 'Tags with colors',
    description:
      'Tags all look the same in the sidebar. Picking a color per tag would make it much faster to scan.',
    status: RequestStatus.SHIPPED,
    daysAgo: 109,
    author: 'usr_c51a06',
    votes: 7,
    demoVoters: ['bob'],
  },
  {
    title: 'Right-to-left text support',
    description:
      'I write in Hebrew and English. When I type Hebrew the cursor and punctuation jump around. Detecting direction per paragraph would fix it.',
    status: RequestStatus.PLANNED,
    daysAgo: 49,
    author: 'usr_5e61c4',
    votes: 6,
    demoVoters: [],
  },
  {
    title: 'Pin notes to the top',
    description:
      'Some notes I open every day (my to-do list, a cheat sheet). Pinning them above the rest of the list would save scrolling.',
    status: RequestStatus.SHIPPED,
    daysAgo: 102,
    author: 'bob',
    votes: 12,
    demoVoters: ['bob', 'carol'],
  },
  {
    title: 'Checklist progress in the note list',
    description:
      'Show something like "3/8 done" next to notes that contain checklists, so I can see what’s left without opening each one.',
    status: RequestStatus.BACKLOG,
    daysAgo: 27,
    author: 'usr_f6d04a',
    votes: 5,
    demoVoters: [],
  },
  {
    title: 'Web clipper browser extension',
    description:
      'Save an article or a selection from any web page into a notebook with one click, keeping the source link.',
    status: RequestStatus.BACKLOG,
    daysAgo: 34,
    author: 'usr_7c2e90',
    votes: 10,
    demoVoters: ['carol'],
  },
  {
    title: 'Keyboard shortcut to create a note',
    description:
      'A global shortcut (like Cmd+Shift+N) that opens a new note from anywhere in the app.',
    status: RequestStatus.BACKLOG,
    daysAgo: 18,
    author: 'usr_8b37e1',
    votes: 4,
    demoVoters: [],
  },
  {
    title: 'Real-time collaboration',
    description:
      'Edit the same note with my teammates at the same time and see each other’s cursors, instead of overwriting each other’s changes.',
    status: RequestStatus.BACKLOG,
    daysAgo: 66,
    author: 'usr_a03f77',
    votes: 17,
    demoVoters: ['alice', 'bob'],
  },
  {
    title: 'Word count',
    description:
      'Show the word and character count for the current note somewhere unobtrusive. Useful when drafting posts with a limit.',
    status: RequestStatus.BACKLOG,
    daysAgo: 9,
    author: 'usr_27e9f3',
    votes: 3,
    demoVoters: [],
  },
  {
    title: 'Import from Evernote',
    description:
      'I have about 2,000 notes in an .enex export. An importer that keeps notebooks and tags would make switching painless.',
    status: RequestStatus.PLANNED,
    daysAgo: 88,
    author: 'usr_9d2c38',
    votes: 9,
    demoVoters: [],
  },
  {
    title: 'Mobile widget for quick notes',
    description:
      'A home screen widget on my phone that opens straight into a new note, so I can jot something down in two seconds.',
    status: RequestStatus.BACKLOG,
    daysAgo: 4,
    author: null,
    votes: 2,
    demoVoters: [],
  },
];
