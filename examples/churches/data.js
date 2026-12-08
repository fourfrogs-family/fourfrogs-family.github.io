/* Made-up example: Mossy Creek Chapel. Frog families only; no real people, places or records. */
window.EX = {
  page: { kicker: 'Example for churches', title: 'Mossy Creek Chapel', sub: 'How a congregation could keep its registers, its community history and its shared traditions together, and readable for the next generation.' },
  centre: { id: 'chapel', label: 'Mossy Creek Chapel', sub: 'since 1852', color: '#4a2f4e', title: 'Mossy Creek Chapel', small: 'Gathered 1852 · registers from 1853 (made up)',
    pic: { k: 'chapel', cap: 'The chapel, 1900' },
    facts: [['Registers', '[[bap|Baptisms]], [[mar|Marriages]], [[bur|Burials]]'], ['History', '[[hist|Community history]]'], ['Traditions', '[[trad|Shared traditions]]']],
    story: 'The registers are fragile and the handwriting is hard. Here every page is transcribed, so anyone can read it.' },
  groups: [
    { id: 'reg', label: 'Registers', sub: 'from 1853', color: '#3f5f8f', title: 'The registers', small: 'Three books, 1853 to today',
      pic: { k: 'book', c: '#3f5f8f', t: 'REGISTER', cap: 'Register book 1' },
      story: 'Each entry is shown as the page looks and as plain text. What a clerk wrote is kept exactly, with any later correction beside it.',
      items: [
        { id: 'bap', label: 'Baptisms', title: 'Baptisms, book 1', small: 'Page 12 · 1861',
          paper: { type: 'register', title: 'Baptisms 1861', cols: ['Date', 'Child', 'Parents'], rows: [['3 Mar', 'Ivy', 'Amos & Nell Tadwell'], ['21 Apr', 'Fenn', '[[mar|Josiah & Ada Lilypad]]'], ['9 Jun', 'Rush', 'Hal & Bea Marsh']], key: 1, note: 'Fenn’s name was first written “Fen” and corrected in the same ink.' },
          story: 'Families often arrive asking about one name. The register shows the neighbours on the same page too.' },
        { id: 'mar', label: 'Marriages', title: 'Marriages, book 1', small: 'Page 4 · 1858',
          paper: { type: 'register', title: 'Marriages 1858', cols: ['Date', 'Couple', 'Witnesses'], rows: [['12 May', 'Josiah Lilypad & Ada Reed', 'T. Reed, M. Hopkins'], ['30 Aug', 'Amos Tadwell & Nell Pike', 'J. Lilypad']], key: 0 },
          story: 'Witnesses were often brothers, sisters and best friends. Their names are a quiet map of who knew whom.' },
        { id: 'bur', label: 'Burials', title: 'Burials, book 2', small: 'Page 30 · 1918',
          paper: { type: 'register', title: 'Burials 1918', cols: ['Date', 'Name', 'Age'], rows: [['2 Nov', 'Ada Lilypad', '81'], ['14 Nov', 'Ivy Croakley', '57']], key: 0, note: 'Burial places are in the chapel yard plan.' },
          story: 'Ada’s entry closes a life that runs through all three books: [[mar|married here in 1858]], her son [[bap|baptised here in 1861]].' }
      ] },
    { id: 'hist', label: 'Community history', sub: 'stories', color: '#2f6f68', title: 'Community history', small: 'What the congregation did together',
      pic: { k: 'group', cs: ['#688243', '#d9982b', '#c65c44', '#cad942'], cap: 'Chapel picnic, 1925' },
      items: [
        { id: 'fire', label: 'The 1902 fire', title: 'The fire of 1902', small: 'And the rebuilding that followed',
          paper: { type: 'clip', mast: 'The Bulrush Croaker', date: 'Feb 8, 1902', page: 'Page 3', head: 'Chapel roof lost', text: 'The registers were carried out by the clerk’s daughter, who went back for book two. Services move to the schoolroom until spring.' },
          story: 'Without her, the registers on this page would not exist. Her name was Wren Lilypad, aged 14.' },
        { id: 'choir', label: 'The choir', title: 'The choir', small: 'Singing since 1860',
          pic: { k: 'group', cs: ['#3f5f8f', '#8a4a7d', '#688243', '#d9982b', '#c65c44'], cap: 'The choir, 1951' },
          story: 'Choir lists from 1860 to today, with a recording of the 1979 Christmas service.' }
      ] },
    { id: 'trad', label: 'Shared traditions', sub: 'every year', color: '#8a4a7d', title: 'Shared traditions', small: 'What happens every year, and why',
      pic: { k: 'quilt', cap: 'The anniversary quilt, 1952' },
      items: [
        { id: 'harvest', label: 'Harvest supper', title: 'Harvest supper', small: 'Every October since 1871',
          pic: { k: 'group', cs: ['#d9982b', '#c65c44', '#cad942'], cap: 'Harvest supper, 1971' },
          paper: { title: 'Recipe card', rows: [['Dish', 'Reed-root pie'], ['From', 'Nell Tadwell, 1871'], ['Serves', 'The whole valley']] },
          story: 'The same recipe has been made for 150 years. The card is in four different hands.' },
        { id: 'quilt', label: 'The quilt', title: 'The anniversary quilt', small: 'Made for the chapel’s 100th year',
          pic: { k: 'quilt', cap: 'Each square is a family' },
          story: 'Forty-two families each sewed one square. The chapel keeps a page for each square: who made it and what it shows.' }
      ] }
  ],
  tour: { title: 'Guided visit', steps: [['chapel', 'Welcome to Mossy Creek Chapel.'], ['mar', 'Who married here in May 1858?'], ['bap', 'What was corrected in this entry?'], ['fire', 'How did the registers survive 1902?'], ['bur', 'How does one life run through all three books?'], ['quilt', 'Why does every square look different?']] }
};
