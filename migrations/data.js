/* Migrations globe (prelaunch prototype, Halley 7 Dec 2026, 2:29 pm PT).
   General history only: no family records, no living people. Every sentence below rests on the source named with it.
   Place pins are approximate (region or port), for drawing only. */
window.FF_PLACES = {
  south:      {name: "American South", at: [-90.2, 32.3]},
  chicago:    {name: "Chicago", at: [-87.63, 41.88]},
  detroit:    {name: "Detroit", at: [-83.05, 42.33]},
  newyork:    {name: "New York", at: [-74.0, 40.71]},
  philly:     {name: "Philadelphia", at: [-75.17, 39.95]},
  ireland:    {name: "Ireland", at: [-8.0, 53.0]},
  germany:    {name: "Germany", at: [8.23, 50.04]},
  texas:      {name: "Texas Hill Country", at: [-98.12, 29.7]},
  sweden:     {name: "Sweden", at: [14.5, 58.6]},
  minnesota:  {name: "Minnesota", at: [-93.3, 45.0]},
  hongkong:   {name: "Hong Kong", at: [114.17, 22.3]},
  sanfran:    {name: "San Francisco", at: [-122.42, 37.77]},
  kobe:       {name: "Kobe", at: [135.2, 34.69]},
  santos:     {name: "Santos", at: [-46.33, -23.96]},
  liverpool:  {name: "Liverpool", at: [-2.99, 53.41]},
  chubut:     {name: "Chubut valley", at: [-65.4, -43.3]},
  caribbean:  {name: "Jamaica and Trinidad", at: [-76.79, 17.97]},
  tilbury:    {name: "Tilbury", at: [0.36, 51.46]},
  india:      {name: "India", at: [88.36, 22.57]},
  mauritius:  {name: "Mauritius", at: [57.5, -20.16]},
  oklahoma:   {name: "Oklahoma", at: [-97.52, 35.47]},
  sanjoaquin: {name: "San Joaquin Valley", at: [-119.02, 35.37]}
};

/* route: lines drawn on the globe, as lists of [longitude, latitude] stops, with sea legs kept to open water.
   modes: how each stretch is shown moving (sail, steam, train, wagon, car, foot), one per stretch between stops.
   places: pins this migration belongs to. */
window.FF_MIGRATIONS = [
  {id: "great-migration", title: "The Great Migration", years: "1910–1970",
   from: "The American South", to: "Chicago, Detroit, New York, Philadelphia",
   text: "An estimated 6 million Black Americans left the Jim Crow South for cities in the Northeast, Midwest and West. The second wave, after 1940, was larger than the first.",
   sources: [{label: "U.S. Census Bureau", url: "https://www.census.gov/dataviz/visualizations/020"}],
   places: ["south", "chicago", "detroit", "newyork", "philly"],
   route: [[[-90.2, 32.3], [-87.63, 41.88]], [[-90.2, 32.3], [-83.05, 42.33]], [[-90.2, 32.3], [-74.0, 40.71]], [[-90.2, 32.3], [-75.17, 39.95]]],
   modes: [["train"], ["train"], ["train"], ["train"]]},

  {id: "irish-famine", title: "Leaving Ireland in the famine years", years: "1845–1855",
   from: "Ireland", to: "The United States",
   text: "Within five years of the 1845 potato blight, about a million Irish had died and half a million had arrived in America. In the 1840s the Irish were nearly half of all immigrants to the United States.",
   sources: [{label: "Library of Congress", url: "https://www.loc.gov/classroom-materials/immigration/irish/irish-catholic-immigration-to-america/"}],
   places: ["ireland", "newyork"],
   route: [[[-8.0, 53.0], [-8.3, 51.85], [-30, 48.5], [-52, 42.5], [-73.9, 40.55]]],
   modes: [["foot", "sail", "sail", "sail"]]},

  {id: "german-texas", title: "Germans to the Texas Hill Country", years: "1844–1847",
   from: "Germany", to: "New Braunfels and Fredericksburg, Texas",
   text: "The Adelsverein, a society of German nobles founded in 1842, brought 7,380 emigrants to Texas in three years. Thousands landed at Indian Point, later Indianola, and many went on to New Braunfels and Fredericksburg.",
   sources: [{label: "Texas Historical Commission", url: "https://atlas.thc.texas.gov/Details/5507017800"}],
   places: ["germany", "texas"],
   route: [[[8.23, 50.04], [8.8, 53.08], [8.4, 53.75], [7, 54.1], [2.6, 52.3], [1.5, 51.0], [-5.5, 49.3], [-40, 33], [-79.6, 24.0], [-84.5, 23.9], [-90, 26.0], [-96.5, 28.5], [-98.12, 29.7]], [[-96.5, 28.5], [-98.87, 30.27]]],
   modes: [["wagon", "sail", "sail", "sail", "sail", "sail", "sail", "sail", "sail", "sail", "sail", "wagon"], ["wagon"]]},

  {id: "swedes-midwest", title: "Swedes to the Upper Midwest", years: "1840s–1923",
   from: "Sweden", to: "Minnesota, Illinois and the Midwest",
   text: "About 1.3 million Swedes moved to the United States. Crop failures drove a peak in 1868–69, and over 46,000 left in 1887 alone. By 1910 Chicago had more than 100,000 Swedish Americans.",
   sources: [{label: "Swenson Swedish Immigration Research Center", url: "https://www.augustana.edu/swenson/academic/history"}],
   places: ["sweden", "minnesota", "chicago"],
   route: [[[14.5, 58.6], [11.6, 57.65], [10.9, 58.1], [6, 58.0], [0, 59.4], [-3, 60.2], [-30, 52], [-60, 42.5], [-71, 40.1], [-73.9, 40.45], [-93.3, 45.0]], [[-73.9, 40.45], [-87.63, 41.88]]],
   modes: [["train", "steam", "steam", "steam", "steam", "steam", "steam", "steam", "steam", "train"], ["train"]]},

  {id: "gold-mountain", title: "Gold Mountain", years: "1849–1851",
   from: "Hong Kong and southern China", to: "California",
   text: "News of gold in California reached Hong Kong in 1849. By 1851, 25,000 Chinese emigrants had moved to California, which some called gam saan, Gold Mountain. In 1882 the Chinese Exclusion Act began nearly a century of US laws limiting Asian immigration.",
   sources: [{label: "Library of Congress", url: "https://www.loc.gov/classroom-materials/immigration/chinese/searching-for-the-gold-mountain/"}, {label: "Law Library of Congress", url: "https://blogs.loc.gov/law/2022/05/the-chinese-exclusion-act-part-1-the-history/"}],
   places: ["hongkong", "sanfran"],
   route: [[[114.17, 22.3], [116, 21], [122.5, 20.5], [145, 33], [180, 40], [-150, 40], [-122.6, 37.75]]],
   modes: [["sail", "sail", "sail", "sail", "sail", "sail"]]},

  {id: "kasato-maru", title: "Japan to Brazil on the Kasato-maru", years: "1908",
   from: "Kobe", to: "Santos, Brazil",
   text: "The Kasato-maru carried the first 781 contracted Japanese emigrants to Brazil. It sailed from Kobe on 28 April 1908 and reached the port of Santos on 18 June.",
   sources: [{label: "National Diet Library, Japan", url: "https://ndl.go.jp/brasil/e/column/kasatomaru.html"}, {label: "NDL: the voyage", url: "https://ndl.go.jp/brasil/e/s2/s2_2.html"}],
   places: ["kobe", "santos"],
   route: [[[135.2, 34.69], [135.1, 33.9], [134.5, 33.0], [128, 29], [121, 20.5], [110, 10], [104.5, 1.0], [103.2, 1.0], [102.7, 1.7], [102.2, 2.2], [101.2, 2.8], [100.2, 3.5], [99.5, 4.5], [97, 6], [94, 6], [70, -15], [35, -36], [18.0, -35.4], [-10, -30], [-46.33, -23.96]]],
   modes: [["steam", "steam", "steam", "steam", "steam", "steam", "steam", "steam", "steam", "steam", "steam", "steam", "steam", "steam", "steam", "steam", "steam", "steam", "steam"]]},

  {id: "mimosa", title: "The Welsh in Patagonia", years: "1865",
   from: "Liverpool", to: "Chubut, Argentina",
   text: "153 Welsh emigrants sailed from Liverpool on the Mimosa on 28 May 1865 and reached Patagonia that July. They settled the valley of the Chubut river, which they called the Camwy, and dug canals from it.",
   sources: [{label: "National Library of Wales", url: "https://www.library.wales/discover/digital-gallery/manuscripts/modern-period/manuscripts-relating-to-patagonia/"}, {label: "The National Archives (UK)", url: "https://blog.nationalarchives.gov.uk/150-years-welsh-colony-patagonia"}],
   places: ["liverpool", "chubut"],
   route: [[[-2.99, 53.41], [-3.6, 53.7], [-4.8, 53.6], [-5.4, 53.0], [-5.7, 51.9], [-12, 45], [-24, 15], [-30, -5], [-42, -28], [-60, -41], [-62.5, -43.4], [-64.4, -43.0], [-65.4, -43.3]]],
   modes: [["sail", "sail", "sail", "sail", "sail", "sail", "sail", "sail", "sail", "sail", "sail", "foot"]]},

  {id: "windrush", title: "Windrush", years: "1948",
   from: "Trinidad and Jamaica", to: "Tilbury, England",
   text: "The Empire Windrush docked at Tilbury on 21 June 1948 with 1,027 passengers, after sailing from Trinidad and Jamaica. Britain was short of workers after the war, and many came to work in what they saw as the mother country.",
   sources: [{label: "The National Archives (UK)", url: "https://blog.nationalarchives.gov.uk/the-empire-windrush-passenger-list/"}, {label: "TNA: postwar Caribbean migration", url: "https://www.nationalarchives.gov.uk/explore-the-collection/explore-by-time-period/postwar/postwar-caribbean-migration/"}],
   places: ["caribbean", "tilbury"],
   route: [[[-61.5, 10.65], [-76.79, 17.97], [-75.6, 17.4], [-73.8, 19.9], [-72, 22.5], [-40, 42], [-6, 49.3], [-1.5, 50.2], [1.5, 50.95], [1.6, 51.45], [0.36, 51.46]]],
   modes: [["steam", "steam", "steam", "steam", "steam", "steam", "steam", "steam", "steam", "steam"]]},

  {id: "mauritius", title: "Indenture to Mauritius", years: "1834–1920",
   from: "India", to: "Port Louis, Mauritius",
   text: "After slavery was abolished, Britain began indenture in 1834 as a contract labour system to replace enslaved workers. By 1920 almost half a million indentured labourers from India had arrived at the Aapravasi Ghat depot in Port Louis, most for the sugar plantations.",
   sources: [{label: "UNESCO World Heritage nomination", url: "https://whc.unesco.org/document/152100"}, {label: "Encyclopaedia Britannica", url: "https://www.britannica.com/place/Aapravasi-Ghat"}],
   places: ["india", "mauritius"],
   route: [[[88.36, 22.57], [88.1, 21.0], [85, 12], [80, 2], [57.5, -20.16]]],
   modes: [["sail", "sail", "sail", "sail"]]},

  {id: "dust-bowl", title: "Dust Bowl to California", years: "1930s",
   from: "Oklahoma and the southern Plains", to: "California",
   text: "Nearly half a million people left Oklahoma, and about half of them ended up in California. Many drove Route 66, and most headed for the San Joaquin Valley.",
   sources: [{label: "Library of Congress", url: "https://blogs.loc.gov/maps/2023/12/climate-migrants-of-the-1930s-dust-bowl/"}],
   places: ["oklahoma", "sanjoaquin"],
   route: [[[-97.52, 35.47], [-117.02, 34.9], [-119.02, 35.37]]],
   modes: [["car", "car"]]}
];
