export const subjects = [
  { name: "Quantitative Aptitude", short: "Maths", icon: "∑", color: "violet",
    topics: ["Number System", "Simplification", "Percentage", "Ratio & Proportion", "Average", "Profit & Loss", "Discount", "Simple Interest", "Compound Interest", "Time & Work", "Pipes & Cisterns", "Time, Speed & Distance", "Train Problems", "Mixture & Alligation", "Algebra", "Geometry", "Mensuration", "Trigonometry", "Data Interpretation"] },
  { name: "General Intelligence & Reasoning", short: "Reasoning", icon: "◇", color: "blue",
    topics: ["Analogy", "Classification", "Series", "Coding-Decoding", "Blood Relations", "Direction Sense", "Order & Ranking", "Syllogism", "Venn Diagrams", "Non-Verbal Reasoning", "Calendar & Clock"] },
  { name: "English Comprehension", short: "English", icon: "Aa", color: "pink",
    topics: ["Parts of Speech", "Subject-Verb Agreement", "Tenses", "Articles", "Prepositions", "Active & Passive Voice", "Direct & Indirect Speech", "Error Spotting", "Fill in the Blanks", "Synonyms & Antonyms", "Idioms & Phrases", "One Word Substitution", "Reading Comprehension"] },
  { name: "General Awareness", short: "GA", icon: "◎", color: "amber",
    topics: ["Indian History", "Geography", "Indian Polity", "Economics", "Physics", "Chemistry", "Biology", "Static GK", "Current Affairs"] }
];

export const questionBank = [
  { id:"m1", subject:"Quantitative Aptitude", topic:"Percentage", level:"Easy", question:"What is 20% of 150?", options:["20","25","30","35"], answer:2, explanation:"20% = 20/100. So (20/100) × 150 = 30." },
  { id:"m2", subject:"Quantitative Aptitude", topic:"Percentage", level:"Medium", question:"A number is increased from 80 to 100. What is the percentage increase?", options:["20%","25%","30%","35%"], answer:1, explanation:"Increase = 20. Percentage increase = (20/80) × 100 = 25%." },
  { id:"m3", subject:"Quantitative Aptitude", topic:"Average", level:"Easy", question:"Find the average of 4, 6 and 8.", options:["5","6","7","8"], answer:1, explanation:"Average = sum ÷ number of values = 18 ÷ 3 = 6." },
  { id:"r1", subject:"General Intelligence & Reasoning", topic:"Series", level:"Easy", question:"Find the next number: 2, 4, 8, 16, __", options:["20","24","30","32"], answer:3, explanation:"Each number is multiplied by 2. The next number is 32." },
  { id:"r2", subject:"General Intelligence & Reasoning", topic:"Analogy", level:"Easy", question:"Book is to Read as Food is to:", options:["Cook","Eat","Buy","Serve"], answer:1, explanation:"A book is read; food is eaten." },
  { id:"e1", subject:"English Comprehension", topic:"Synonyms & Antonyms", level:"Easy", question:"Choose the synonym of 'Abundant'.", options:["Scarce","Plentiful","Tiny","Empty"], answer:1, explanation:"Abundant means available in large quantities; plentiful is its synonym." },
  { id:"e2", subject:"English Comprehension", topic:"Tenses", level:"Medium", question:"Choose the correct sentence.", options:["She go to college daily.","She going to college daily.","She goes to college daily.","She gone to college daily."], answer:2, explanation:"With third-person singular in the simple present, use 'goes'." },
  { id:"g1", subject:"General Awareness", topic:"Indian Polity", level:"Easy", question:"Who is known as the chief architect of the Indian Constitution?", options:["Mahatma Gandhi","Dr. B. R. Ambedkar","Jawaharlal Nehru","Sardar Patel"], answer:1, explanation:"Dr. B. R. Ambedkar chaired the Drafting Committee of the Constituent Assembly." },
  { id:"g2", subject:"General Awareness", topic:"Geography", level:"Easy", question:"Which is the longest river flowing entirely within India?", options:["Ganga","Godavari","Yamuna","Narmada"], answer:1, explanation:"The Godavari is the longest river flowing entirely within India." }
];

export const initialPlan = [
  { id:"p1", title:"Learn one basic maths concept", subject:"Quantitative Aptitude", minutes:40, done:false },
  { id:"p2", title:"Solve 20 reasoning questions", subject:"Reasoning", minutes:30, done:false },
  { id:"p3", title:"Learn 10 English vocabulary words", subject:"English", minutes:20, done:false },
  { id:"p4", title:"Revise one General Awareness topic", subject:"General Awareness", minutes:25, done:false }
];