/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("st_curriculum_templates");

  const record0 = new Record(collection);
    record0.set("name", "Uganda National Curriculum (P4-P7)");
    record0.set("type", "pre_loaded");
    record0.set("content", "{'classes': ['P4', 'P5', 'P6', 'P7'], 'subjects': [{'name': 'English Language', 'code': 'ENG'}, {'name': 'Mathematics', 'code': 'MATH'}, {'name': 'Science', 'code': 'SCI'}, {'name': 'Social Studies', 'code': 'SS'}, {'name': 'Physical Education', 'code': 'PE'}, {'name': 'Art and Craft', 'code': 'ART'}, {'name': 'Music', 'code': 'MUS'}, {'name': 'Religious Education', 'code': 'RE'}], 'topics': {'P4': {'ENG': ['Phonics and Reading', 'Writing Skills', 'Grammar Basics', 'Comprehension'], 'MATH': ['Numbers and Counting', 'Addition and Subtraction', 'Multiplication Basics', 'Measurement'], 'SCI': ['Living Things', 'Human Body', 'Materials', 'Energy'], 'SS': ['Family and Community', 'Local Geography', 'Culture and Traditions', 'Basic Civics']}, 'P5': {'ENG': ['Reading Comprehension', 'Creative Writing', 'Grammar and Punctuation', 'Vocabulary'], 'MATH': ['Whole Numbers', 'Fractions', 'Geometry', 'Data Handling'], 'SCI': ['Ecosystems', 'Weather and Climate', 'Forces and Motion', 'Health and Nutrition'], 'SS': ['Districts of Uganda', 'Economic Activities', 'Historical Events', 'Citizenship']}, 'P6': {'ENG': ['Literature Analysis', 'Essay Writing', 'Advanced Grammar', 'Public Speaking'], 'MATH': ['Decimals and Percentages', 'Algebra Basics', 'Geometry and Trigonometry', 'Statistics'], 'SCI': ['Cells and Organisms', 'Photosynthesis', 'Electricity and Magnetism', 'Space and Universe'], 'SS': [\"Uganda's Geography\", 'Economic Systems', 'Government Structure', 'International Relations']}, 'P7': {'ENG': ['Advanced Literature', 'Academic Writing', 'Rhetoric and Debate', 'Research Skills'], 'MATH': ['Advanced Algebra', 'Calculus Basics', 'Probability', 'Complex Geometry'], 'SCI': ['Biochemistry', 'Advanced Physics', 'Environmental Science', 'Modern Technology'], 'SS': ['Global Geography', 'Political Systems', 'Economic Development', 'Contemporary Issues']}}}");
  try {
    app.save(record0);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }
}, (app) => {
  // Rollback: record IDs not known, manual cleanup needed
})