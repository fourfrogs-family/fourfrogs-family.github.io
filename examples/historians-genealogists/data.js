/* Made-up example: one research question, kept with its sources and findings. Frog families only. */
window.EX = {
  page: { kicker: 'Example for historians and genealogists', title: 'Where was Tadwell Hopkins born?', sub: 'How a researcher could keep a question, every source looked at and every finding together, with how sure each one is, so the work outlasts the researcher.' },
  centre: { id: 'q', label: 'The question', sub: 'opened 2024', color: '#4a2f4e', title: 'Where was Tadwell Hopkins born?', small: 'A research question · opened March 2024 · still open (made up)',
    pic: { k: 'frog', c: '#688243', acc: ['hat'], cap: 'Tadwell, about 1880' },
    facts: [['Sources', '[[s1|Ship list, 1846]], [[s2|Census, 1880]], [[s3|Daughter’s letter]]'], ['Findings', '[[f1|Born 1821]], [[f2|Born across the sea]], [[f3|Born in Puddlecombe Fen?]]'], ['Kept by', 'A volunteer researcher, shared with the family']],
    story: 'Every source is kept, including the ones that didn’t help, so the next person doesn’t search them again.' },
  groups: [
    { id: 'src', label: 'Sources', sub: 'what was read', color: '#3f5f8f', title: 'Sources', small: 'Each with a full citation and a transcript',
      pic: { k: 'book', c: '#3f5f8f', t: 'SOURCES', cap: 'The source list' },
      items: [
        { id: 's1', label: 'Ship list, 1846', title: 'Passenger list, ship Lily Belle, 1846', small: 'Arrivals register, Port Bulrush · line 14',
          paper: { type: 'register', title: 'Lily Belle, Sept 1846', cols: ['Line', 'Name', 'Age', 'From'], rows: [['13', 'Hopkins, Minnow', '16', 'Fen'], ['14', 'Hopkins, Tadwell', '25', 'Fen'], ['15', 'Reed, Thos.', '30', 'Mere']], key: 1 },
          facts: [['Says', 'Age 25 in 1846, from “Fen”'], ['Supports', '[[f1|Born 1821]], [[f2|across the sea]]']] },
        { id: 's2', label: 'Census, 1880', title: 'Census of Lily Pad Hill, 1880', small: 'Sheet 3, household 22',
          paper: { type: 'register', title: 'Census 1880, house 22', cols: ['Name', 'Age', 'Born'], rows: [['Tadwell Hopkins', '59', 'Over the sea'], ['Minnow Hopkins', '50', 'Over the sea']], key: 0 },
          facts: [['Says', 'Age 59, born “over the sea”'], ['Supports', '[[f1|Born 1821]], [[f2|across the sea]]']] },
        { id: 's3', label: 'Daughter’s letter', title: 'Letter from Wren Hopkins, 1912', small: 'Family papers, letter 7',
          paper: { title: 'Letter, 1912', quote: '“Father always said he was a Puddlecombe Fen boy, and that the church bells there rang flat.”' },
          facts: [['Says', 'Puddlecombe Fen, as family memory'], ['Supports', '[[f3|Born in Puddlecombe Fen?]]']],
          story: 'Written 23 years after he died, by a daughter born in the new country. Valuable, but family memory, not a record.' }
      ] },
    { id: 'find', label: 'Findings', sub: 'how sure', color: '#2f6f68', title: 'Findings', small: 'Each finding shows how sure the researcher is, and why',
      pic: { k: 'minutes', cap: 'The research notes' },
      items: [
        { id: 'f1', label: 'Born 1821', title: 'Born about 1821', lab: 'Proven', labNote: 'Two independent records agree: the [[s1|1846 ship list]] (age 25) and the [[s2|1880 census]] (age 59).' },
        { id: 'f2', label: 'Across the sea', title: 'Born across the sea', lab: 'Probable', labNote: 'The [[s1|ship list]] and [[s2|census]] both say so, but neither names a place.' },
        { id: 'f3', label: 'Puddlecombe Fen?', title: 'Born in Puddlecombe Fen?', lab: 'Working theory', labNote: 'Only the [[s3|daughter’s letter]] says this. Next step: look for a baptism in Puddlecombe Fen around 1821.' }
      ] },
    { id: 'next', label: 'Next steps', sub: 'open', color: '#8a4a7d', title: 'Next steps', small: 'What is left to try',
      items: [
        { id: 'x1', label: 'Fen baptisms', title: 'Look for a Puddlecombe Fen baptism', small: 'Not yet searched',
          story: 'If a baptism around 1821 names a Tadwell, the [[f3|working theory]] could become probable.' },
        { id: 'x2', label: 'Already tried', title: 'Searched with no result', small: 'Kept so nobody repeats it',
          paper: { title: 'Negative searches', rows: [['1850 census', 'Not found'], ['Port arrivals 1845', 'Not listed'], ['Old Hill stone', 'Initials only']] } }
      ] }
  ],
  tour: { title: 'Follow the research', steps: [['q', 'The question: where was Tadwell born?'], ['s1', 'The ship list says he was 25 in 1846.'], ['s2', 'The census says 59 in 1880. Do they agree?'], ['f1', 'So the year is proven. What about the place?'], ['s3', 'His daughter remembered a village name.'], ['f3', 'A working theory, and what would test it.']] }
};
