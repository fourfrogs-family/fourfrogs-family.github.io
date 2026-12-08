/* Made-up example: the Reedmoor House. Frog families only; no real people, places or records. */
window.EX = {
  page: { kicker: 'Example for historic homes', title: 'The Reedmoor House', sub: 'How a historic house could show the people who lived there and how the building changed, room by room and decade by decade.' },
  centre: { id: 'house', label: 'Reedmoor House', sub: 'built 1871', color: '#4a2f4e', title: 'The Reedmoor House', small: '14 Bulrush Lane · built 1871 · four households (made up)',
    pic: { k: 'house', porch: true, cap: 'The house today' },
    facts: [['Eras', '[[e1|Built]], [[e2|The porch years]], [[e3|Flats]], [[e4|Restored]]'], ['Kept here', 'Deeds, building permits, a door frame with height marks, photographs, letters'], ['Visit', 'Saturdays, April to October']],
    story: 'A house remembers more than its owners do. Pick an era to see who lived here and what they changed.' },
  groups: [
    { id: 'e1', label: 'Built', sub: '1871–1903', color: '#3f5f8f', title: 'Built, 1871', small: 'A two-room cottage beside the reeds',
      pic: { k: 'house', c: '#e8dcbf', cap: 'Drawing from the 1871 deed' },
      paper: { title: 'Deed, 1871', rows: [['Buyer', '[[pond|Pondsworth Greenleaf]]'], ['Land', 'Half an acre by the reeds'], ['Price', '40 dollars']], stamp: 'Recorded' },
      items: [
        { id: 'pond', label: 'The Greenleafs', title: 'Pondsworth and Reeda Greenleaf', small: 'Lived here 1871–1903 · nine children',
          pic: { k: 'group', cs: ['#688243', '#9caf45', '#cad942', '#d9982b'], cap: 'The Greenleafs, about 1890' },
          facts: [['Work', 'Reed cutter and basket maker'], ['Children', 'Nine, all born in the front room'], ['Left a mark', 'Height marks on the [[marks|kitchen door frame]]']],
          story: 'Reeda’s letters to her sister describe the house in every season. Twelve of them survive.' },
        { id: 'marks', label: 'Door frame marks', title: 'The kitchen door frame', small: 'Pencil marks from 1874 to 1902',
          pic: { k: 'key', cap: 'The door frame, photographed 2021' },
          paper: { title: 'Marks on the frame', rows: [['Tilly, 1874', '1 ft 2 in'], ['Tilly, 1880', '2 ft 9 in'], ['Bram, 1891', '3 ft 1 in'], ['Bram, 1902', '5 ft 0 in']] },
          story: 'When the kitchen was rebuilt in 1938, a carpenter kept the frame and nailed it inside the pantry. That is why it survived.' }
      ] },
    { id: 'e2', label: 'The porch years', sub: '1904–1937', color: '#2f6f68', title: 'The porch years, 1904–1937', small: 'A second storey and the wide front porch',
      pic: { k: 'house', porch: true, c: '#f1e7cf', cap: 'After the 1904 rebuild' },
      paper: { title: 'Building permit, 1904', rows: [['Owner', '[[croak|Dr. Croakley]]'], ['Work', 'Second storey, porch'], ['Builder', 'R. Marsh & Sons']], stamp: 'Approved' },
      items: [
        { id: 'croak', label: 'Dr. Croakley', title: 'Dr. Hollis Croakley', small: 'Lived here 1904–1937 · the village doctor',
          pic: { k: 'frog', c: '#2f6f68', acc: ['glasses'], cap: 'Dr. Croakley, 1910' },
          facts: [['Work', 'Doctor; saw patients in the front room'], ['Added', 'The porch, so patients could wait out of the rain'], ['Kept', 'A visitors’ book, now in the house collection']],
          story: 'His visitors’ book lists hundreds of neighbours over 33 years. Many families find a grandparent in it.' }
      ] },
    { id: 'e3', label: 'Flats', sub: '1938–1978', color: '#8a4a7d', title: 'Flats, 1938–1978', small: 'Divided into two homes after the Croakleys left',
      pic: { k: 'house', flats: true, c: '#e7d9c4', cap: 'Two front doors, 1950' },
      items: [
        { id: 'up', label: 'Upstairs', title: 'Upstairs flat', small: 'Eleven households in forty years',
          pic: { k: 'group', cs: ['#c65c44', '#d9982b', '#8a6a8d'], cap: 'A 1956 birthday on the stairs' },
          story: 'The longest stay was the Puddleby sisters, 1951 to 1977. Their scrapbook shows the porch with window boxes every summer.' },
        { id: 'down', label: 'Downstairs', title: 'Downstairs flat', small: 'Shop in front, home behind',
          pic: { k: 'frog', c: '#d9982b', acc: ['cap'], cap: 'Mr. Bullrush at his counter' },
          story: 'For 22 years the front room was a repair shop for radios and clocks. A neighbour’s recording describes the smell of solder and tea.' }
      ] },
    { id: 'e4', label: 'Restored', sub: '1979–today', color: '#a24f3a', title: 'Restored, 1979 to today', small: 'Back to one house, open to visitors',
      pic: { k: 'house', porch: true, c: '#f1e7cf', cap: 'Opening day, 1983' },
      items: [
        { id: 'friends', label: 'Friends of Reedmoor', title: 'Friends of Reedmoor House', small: 'Volunteers since 1979',
          pic: { k: 'group', cs: ['#688243', '#cad942', '#c65c44', '#3f5f8f'], cap: 'Volunteers, 1983' },
          story: 'The Friends collected the letters, the visitors’ book and the door frame, and recorded former tenants’ memories before they were lost.' }
      ] }
  ],
  tour: { title: 'House tour', steps: [['house', 'Welcome to Reedmoor House. It has had four lives.'], ['pond', 'Who built the first two rooms?'], ['marks', 'Why is a door frame nailed inside the pantry?'], ['croak', 'Why does the house have a porch?'], ['down', 'What did the front room sound like in 1960?'], ['friends', 'Who saved all of this?']] }
};
