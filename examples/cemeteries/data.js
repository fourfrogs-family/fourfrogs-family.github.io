/* Made-up example: Lily Pad Hill Cemetery. Frog families only; no real people, places or records. */
window.EX = {
  page: { kicker: 'Example for cemeteries', title: 'Lily Pad Hill Cemetery', sub: 'How a cemetery could keep its burial records, memorials and the stories of the people it remembers in one place, for families and visitors.' },
  centre: { id: 'hill', label: 'Lily Pad Hill', sub: 'since 1868', color: '#4a2f4e', title: 'Lily Pad Hill Cemetery', small: 'Founded 1868 · three sections · 1,204 burials recorded (made up)',
    pic: { k: 'map', cap: 'Section map, redrawn 1931' },
    facts: [['Sections', '[[old|Old Hill]], [[willow|Willow Row]], [[pond|Pond Side]]'], ['Records kept', 'Interment ledgers, plot cards, a caretaker’s diary, memorial photographs'], ['Open to', 'Families, visitors and local schools']],
    story: 'Every stone has a person behind it, and most of them were never famous. Pick a section or a name on the wheel to read what the cemetery holds about them.' },
  groups: [
    { id: 'old', label: 'Old Hill', sub: '1868–1910', color: '#3f5f8f', title: 'Old Hill section', small: 'The first burials, on the slope above the pond',
      pic: { k: 'stone', t1: 'OLD HILL', t2: 'est. 1868', cap: 'Old Hill gate stone' },
      story: 'Many of the earliest stones have worn smooth. The ledger and the caretaker’s diary keep the names the stones no longer show.',
      items: [
        { id: 'tad', label: 'Tadwell Hopkins', title: 'Tadwell Hopkins', small: '1821–1889 · Old Hill, row 2, plot 7',
          pic: { k: 'frog', c: '#688243', acc: ['hat'], cap: 'Tadwell, about 1880' },
          paper: { title: 'Interment ledger, 1889', rows: [['Name', 'Tadwell Hopkins'], ['Age', '68'], ['Plot', 'Old Hill 2-7'], ['Paid by', '[[min|Minnow Hopkins]]']], stamp: 'Ledger p. 41' },
          facts: [['Born', '1821, across the sea'], ['Died', 'March 1889'], ['Family', 'Husband of [[min|Minnow Hopkins]]'], ['Known for', 'Built the first footbridge over the pond']],
          story: 'Tadwell’s stone reads only “T.H.”. The ledger and his daughter’s letter tell us the rest.' },
        { id: 'min', label: 'Minnow Hopkins', title: 'Minnow Hopkins', small: '1830–1902 · Old Hill, row 2, plot 8',
          pic: { k: 'frog', c: '#9caf45', acc: ['flower'], cap: 'Minnow in her garden' },
          facts: [['Born', '1830'], ['Died', 'January 1902'], ['Family', 'Wife of [[tad|Tadwell Hopkins]]'], ['Known for', 'Ran the village school from her kitchen for 20 years']],
          story: 'Her former pupils paid for the carved lily on her stone. Their names are in the caretaker’s diary for 1902.' }
      ] },
    { id: 'willow', label: 'Willow Row', sub: '1910–1960', color: '#2f6f68', title: 'Willow Row section', small: 'Laid out in 1910 along the old cart track',
      pic: { k: 'stone', t1: 'WILLOW ROW', t2: '1910', cap: 'Willow Row in spring' },
      story: 'Willow Row holds the families who worked the mill and the ferry, and a small memorial for those lost in the 1927 flood.',
      items: [
        { id: 'flood', label: '1927 flood memorial', title: 'The 1927 flood memorial', small: 'Willow Row, by the gate',
          pic: { k: 'stone', t1: 'IN MEMORY', t2: 'APRIL 1927', cap: 'Memorial stone, 1928' },
          paper: { type: 'clip', mast: 'The Bulrush Croaker', date: 'April 14, 1927', page: 'Page 1', head: 'Waters fall at last', text: 'The pond returned to its banks yesterday. Neighbours rowed through the night to reach the mill cottages. Six names are listed on page two.' },
          story: 'The stone lists six names. The cemetery’s file adds who they were, where they lived and who came to the dedication.' },
        { id: 'lil', label: 'Lily Croakley', title: 'Lily Croakley', small: '1899–1958 · Willow Row, plot 31',
          pic: { k: 'frog', c: '#d9982b', acc: ['bow'], cap: 'Lily at the ferry, 1925' },
          facts: [['Born', '1899'], ['Died', '1958'], ['Work', 'Ferry pilot for 30 years'], ['Remembered for', 'Rowing during the [[flood|1927 flood]]']],
          story: 'Visitors still leave small paper boats on her stone. The cemetery keeps a photograph of each year’s boats.' }
      ] },
    { id: 'pond', label: 'Pond Side', sub: '1960–today', color: '#8a4a7d', title: 'Pond Side section', small: 'The newest section, with a memorial garden',
      pic: { k: 'stone', t1: 'POND SIDE', t2: '1960', cap: 'Pond Side garden' },
      story: 'Pond Side includes a garden for scattered ashes. Families can add a story and a photograph if they wish, and choose who can see it.',
      items: [
        { id: 'garden', label: 'Memorial garden', title: 'The memorial garden', small: 'Pond Side · opened 1994',
          pic: { k: 'group', cs: ['#cad942', '#688243', '#d9982b'], bg: '#dfe6cf', cap: 'Families at the 1994 opening' },
          story: 'There are no stones here, only a bench and a book. The garden’s page keeps the names families have chosen to share.' },
        { id: 'walk', label: 'Lantern walk', title: 'The autumn lantern walk', small: 'Every October since 2001',
          pic: { k: 'group', cs: ['#c65c44', '#cad942', '#688243', '#d9982b'], bg: '#3a2c3c', cap: 'Lantern walk, 2019' },
          story: 'Volunteers in old clothes stand by four stones and tell those lives. The walk’s script and photographs are kept with the people it remembers, for those who can’t come.' }
      ] }
  ],
  tour: { title: 'Walking tour', steps: [['hill', 'Welcome to Lily Pad Hill. Where would you like to begin?'], ['tad', 'Stop 1. The stone just says “T.H.”. Who was he?'], ['min', 'Stop 2. Why did her pupils carve a lily?'], ['flood', 'Stop 3. What happened in April 1927?'], ['lil', 'Stop 4. Why do visitors leave paper boats?'], ['walk', 'Last stop. How do the stories reach people who can’t visit?']] }
};
