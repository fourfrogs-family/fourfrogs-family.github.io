/* Made-up example: the Lily Pond Garden Club. Frog families only; no real people, places or records. */
window.EX = {
  page: { kicker: 'Example for community organizations', title: 'Lily Pond Garden Club', sub: 'How a club or society could keep its minutes, photographs and the people who kept things going, long after the founding members are gone.' },
  centre: { id: 'club', label: 'Garden Club', sub: 'since 1923', color: '#4a2f4e', title: 'Lily Pond Garden Club', small: 'Founded 1923 · 100 years of minutes (made up)',
    pic: { k: 'group', cs: ['#688243', '#d9982b', '#c65c44', '#cad942'], bg: '#dfe6cf', cap: 'The founding members, 1923' },
    facts: [['Kept here', '[[min|Minutes]], [[pho|Photographs]], [[ppl|The people]]'], ['Who can see', 'Members choose what is shared with the town']],
    story: 'Clubs run on a few people who show up for decades. This is how the club remembers them.' },
  groups: [
    { id: 'min', label: 'Minutes', sub: '1923–today', color: '#3f5f8f', title: 'Minute books', small: 'Seven books, transcribed',
      pic: { k: 'minutes', cap: 'Minute book 1' },
      items: [
        { id: 'm1', label: 'First meeting', title: 'The first meeting', small: 'Minute book 1, page 1 · 4 April 1923',
          paper: { title: 'Minutes, 4 April 1923', rows: [['Present', 'Nine'], ['Chair', '[[p1|Mrs. Bea Greenleaf]]'], ['Agreed', 'To plant the pond bank']], quote: '“Dues one penny a month. Bring your own trowel.”' } },
        { id: 'm2', label: 'The 1927 flood', title: 'After the flood', small: 'Minute book 1, page 40 · May 1927',
          paper: { title: 'Minutes, May 1927', rows: [['Agreed', 'Replant the bank'], ['Seedlings from', '[[p2|Mr. Marsh]]']], quote: '“The lilies have come back on their own.”' } }
      ] },
    { id: 'pho', label: 'Photographs', sub: 'every show', color: '#2f6f68', title: 'Photographs', small: 'Flower shows, work days, outings',
      pic: { k: 'group', cs: ['#c65c44', '#cad942', '#688243'], cap: 'Flower show, 1952' },
      items: [
        { id: 'ph1', label: 'Flower show, 1952', title: 'Flower show, 1952', small: 'Photograph, names written on the back',
          pic: { k: 'group', cs: ['#c65c44', '#cad942', '#688243', '#d9982b', '#8a6a8d'], cap: 'Back row: B. Greenleaf, H. Marsh' },
          story: 'Members named everyone they could at the 2019 reunion. Two faces are still unnamed.' },
        { id: 'ph2', label: 'Work day, 1989', title: 'Work day, 1989', small: 'Colour slide',
          pic: { k: 'group', cs: ['#3f5f8f', '#d9982b', '#688243'], bg: '#e7eef4', cap: 'Clearing the pond bank' } }
      ] },
    { id: 'ppl', label: 'The people', sub: 'who kept it going', color: '#8a4a7d', title: 'The people who kept it going', small: 'Not only the officers',
      pic: { k: 'frog', c: '#9caf45', acc: ['flower'], cap: 'Bea Greenleaf, founder' },
      items: [
        { id: 'p1', label: 'Bea Greenleaf', title: 'Bea Greenleaf', small: 'Founder and first chair, 1923–1951',
          pic: { k: 'frog', c: '#9caf45', acc: ['flower'], cap: 'Bea, 1930' },
          story: 'Bea chaired the [[m1|first meeting]] in her kitchen and missed only three meetings in 28 years.' },
        { id: 'p2', label: 'Hal Marsh', title: 'Hal Marsh', small: 'Grew the seedlings, 1925–1949',
          pic: { k: 'frog', c: '#688243', acc: ['cap'], cap: 'Hal with seedlings' },
          story: 'Hal never held an office. The minutes thank him 61 times, most famously [[m2|after the flood]].' },
        { id: 'p3', label: 'Treasurer, 30 years', title: 'Nell Pike, treasurer', small: 'Kept the accounts, 1960–1990',
          pic: { k: 'frog', c: '#d9982b', acc: ['glasses'], cap: 'Nell and the cash box' },
          story: 'Thirty years of neat accounts. Her ledger shows every plant the club ever bought.' }
      ] }
  ],
  tour: { title: 'Club history', steps: [['club', 'Welcome to the Lily Pond Garden Club.'], ['m1', 'What did it cost to join in 1923?'], ['p1', 'Who chaired the first meeting?'], ['m2', 'What came back after the flood?'], ['p2', 'Who never held an office but was thanked 61 times?'], ['ph1', 'Can you help name the last two faces?']] }
};
