/* Made-up example: Pondside Museum. Frog families only; no real people, places or records. */
window.EX = {
  page: { kicker: 'Example for museums', title: 'Pondside Museum', sub: 'How a museum could show the lives connected to each object: who made it, who used it, who kept it, and who gave it.' },
  centre: { id: 'museum', label: 'Pondside Museum', sub: 'three objects', color: '#4a2f4e', title: 'Pondside Museum', small: 'A small local museum · 3 of 2,300 objects shown (made up)',
    pic: { k: 'group', cs: ['#688243', '#d9982b', '#c65c44'], bg: '#e7eef4', cap: 'The museum’s volunteers' },
    facts: [['Objects', '[[lure|The fishing lure]], [[quilt|The wedding quilt]], [[key|The telegraph key]]'], ['Each object has', 'Its catalogue card, its photographs, and the people connected to it']],
    story: 'A label has room for one sentence. Here each object can tell the whole story of the lives around it.' },
  groups: [
    { id: 'lure', label: 'Fishing lure', sub: 'about 1910', color: '#3f5f8f', title: 'Hand-carved fishing lure', small: 'Catalogue no. 1987.14 · painted wood and brass',
      pic: { k: 'lure', cap: 'Front and side' },
      paper: { title: 'Catalogue card', rows: [['Number', '1987.14'], ['Made', 'About 1910'], ['Material', 'Wood, paint, brass'], ['Given by', '[[l3|Fenna Marsh]], 1987']] },
      items: [
        { id: 'l1', label: 'Maker', title: 'Old Hal Marsh, the maker', small: 'Carver of lures, 1871–1949',
          pic: { k: 'frog', c: '#688243', acc: ['cap'], cap: 'Hal at his bench' },
          story: 'Hal carved a lure every winter for sixty years. Each one has a notch on the belly; this one has five.' },
        { id: 'l2', label: 'User', title: 'Tilly Marsh, who fished with it', small: 'Hal’s granddaughter, 1912–2001',
          pic: { k: 'frog', c: '#d9982b', acc: ['bow'], cap: 'Tilly, 1930' },
          story: 'Tilly won the 1931 pond contest with it. Her oral history, recorded in 1995, is kept with the lure.' },
        { id: 'l3', label: 'Giver', title: 'Fenna Marsh, who gave it', small: 'Tilly’s daughter',
          pic: { k: 'frog', c: '#9caf45', acc: ['glasses'], cap: 'Fenna at the museum, 1987' },
          story: 'Fenna’s letter to the museum explains why it mattered: “Mother said it was lucky only if you gave it away.”' }
      ] },
    { id: 'quilt', label: 'Wedding quilt', sub: '1898', color: '#2f6f68', title: 'Wedding quilt', small: 'Catalogue no. 2004.2 · cotton, hand-pieced',
      pic: { k: 'quilt', cap: 'Full quilt' },
      items: [
        { id: 'q1', label: 'The makers', title: 'Eleven makers', small: 'Neighbours of the bride, 1898',
          pic: { k: 'group', cs: ['#c65c44', '#cad942', '#688243', '#d9982b', '#8a6a8d'], cap: 'Embroidered initials' },
          story: 'Each square has initials stitched in a corner. Volunteers have named ten of the eleven makers from the initials; one is still unknown.' },
        { id: 'q2', label: 'The couple', title: 'Bea and Wil Greenleaf', small: 'Married June 1898',
          pic: { k: 'frog', c: '#688243', acc: ['flower'], cap: 'Wedding photograph' },
          story: 'The quilt was on their bed for 50 years. Their grandson brought it in, with the wedding photograph.' }
      ] },
    { id: 'key', label: 'Telegraph key', sub: '1920s', color: '#8a4a7d', title: 'Telegraph key', small: 'Catalogue no. 1999.31 · brass and wood',
      pic: { k: 'key', cap: 'From the station office' },
      items: [
        { id: 'k1', label: 'Operator', title: 'Rush Croakley, operator', small: 'Station telegraphist, 1921–1946',
          pic: { k: 'frog', c: '#3f5f8f', acc: ['hat'], cap: 'Rush at the station' },
          paper: { title: 'Message log, 1927', rows: [['13 Apr', 'Flood. Send boats.'], ['14 Apr', 'Waters falling.']] },
          story: 'Rush sent the message that brought the boats in the 1927 flood. His log book is kept with the key.' }
      ] }
  ],
  tour: { title: 'Gallery walk', steps: [['museum', 'Welcome to the Pondside Museum.'], ['lure', 'Why five notches?'], ['l3', 'Why was it given away?'], ['q1', 'Who made each square?'], ['k1', 'What message went out in April 1927?']] }
};
