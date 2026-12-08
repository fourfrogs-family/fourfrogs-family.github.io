/* Made-up example: Bulrush County Library local history room. Frog families only; no real people, places or records. */
window.EX = {
  page: { kicker: 'Example for libraries and archives', title: 'Bulrush County Library', sub: 'How a library or archive could share its local collections, newspapers and records in a way neighbours and families can read and explore.' },
  centre: { id: 'lib', label: 'Local history room', sub: 'Bulrush County', color: '#4a2f4e', title: 'The local history room', small: 'Bulrush County Library (made up)',
    pic: { k: 'book', c: '#4a2f4e', t: 'LOCAL HISTORY', cap: 'The reading room shelves' },
    facts: [['Collections', '[[news|Newspapers]], [[dir|Directories]], [[maps|Maps and plans]]'], ['Rights', 'Each item shows who holds it and how it may be reused']],
    story: 'Most of the room is paper that only a few people know how to search. Here a reader can follow a street, a family or a year.' },
  groups: [
    { id: 'news', label: 'Newspapers', sub: '1871–1979', color: '#3f5f8f', title: 'The Bulrush Croaker', small: 'Weekly paper, 1871–1979',
      pic: { k: 'clip', t: 'THE CROAKER', cap: 'Bound volumes, 108 years' },
      story: 'Each clipping looks like the page it came from, with a plain-text transcript beside it. For a fuller example, see the [[n3|Newspapers view in our example family archive]].',
      items: [
        { id: 'n1', label: 'Ferry opens, 1880', title: 'The ferry opens', small: 'The Bulrush Croaker · June 1880',
          paper: { type: 'clip', mast: 'The Bulrush Croaker', date: 'June 3, 1880', page: 'Page 2', head: 'Ferry service begins', text: 'Mr. Croakley’s flat-boat will carry passengers across the pond from Monday, at two cents a crossing. Bicycles are free.' } },
        { id: 'n2', label: 'School prize, 1931', title: 'The school prize', small: 'The Bulrush Croaker · May 1931',
          paper: { type: 'clip', mast: 'The Bulrush Croaker', date: 'May 22, 1931', page: 'Page 4', head: 'Spelling bee won', text: 'Miss Tilly Marsh, aged 12, spelled “metamorphosis” without hesitation and takes home the silver cup.' } },
        { id: 'n3', label: 'See it in an archive', title: 'Newspapers in an example family archive', small: 'A fuller example, also made up',
          pic: { k: 'clip', t: 'NEWSPAPERS', cap: 'The example archive’s clippings' },
          story: 'Our example family archive shows clippings the way a family might keep them, with a tool bar to turn, zoom and read the transcript.', link: { href: '/mustermann-vandersample/discoveries.html?view=papers', t: 'Open the Newspapers view' } }
      ] },
    { id: 'dir', label: 'Directories', sub: 'street by street', color: '#2f6f68', title: 'Town directories', small: 'Published every five years, 1885–1960',
      pic: { k: 'book', c: '#2f6f68', t: 'DIRECTORY', cap: 'The 1925 directory' },
      items: [
        { id: 'd1', label: 'Bulrush Lane, 1925', title: 'Bulrush Lane in 1925', small: 'Town directory, page 88',
          paper: { type: 'register', title: 'Bulrush Lane, 1925', cols: ['No.', 'Name', 'Work'], rows: [['12', 'Marsh, Hal', 'Carver'], ['14', 'Croakley, Dr. H.', 'Physician'], ['16', 'Pike, Nell (wid.)', 'Laundress']], key: 1 },
          story: 'Reading a whole street shows who lived beside whom, and how a neighbourhood changed between editions.' }
      ] },
    { id: 'maps', label: 'Maps and plans', sub: 'how places changed', color: '#8a4a7d', title: 'Maps and plans', small: 'Survey maps, fire plans and drawings',
      pic: { k: 'map', cap: 'Survey of the pond, 1902' },
      items: [
        { id: 'm1', label: 'Pond survey, 1902', title: 'Survey of the pond, 1902', small: 'Hand-coloured, 1 sheet',
          pic: { k: 'map', cap: 'The red dot is the ferry landing' },
          story: 'The pond was a quarter larger in 1902. The survey shows the ferry landing, the mill and the cottages lost in the 1927 flood.' },
        { id: 'm2', label: 'Oral histories', title: 'Oral history recordings', small: '64 recordings, 1975–2010',
          pic: { k: 'group', cs: ['#d9982b', '#688243'], cap: 'Recording at the library, 1995' },
          story: 'Each recording has a written transcript and the speaker’s own choices about who may listen.' }
      ] }
  ],
  tour: { title: 'Reading room', steps: [['lib', 'Welcome to the local history room.'], ['n1', 'What did a crossing cost in 1880?'], ['d1', 'Who lived on Bulrush Lane in 1925?'], ['m1', 'Where was the ferry landing?'], ['n2', 'Which word won the 1931 spelling bee?']] }
};
