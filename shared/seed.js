// Existing portfolio content. Dates and new sections are deliberately left for the owner to fill in.
const entry = (id, title, subtitle, description, imageUrl = '', link = '') => ({
  id, title, subtitle, description, imageUrl, link, startDate: '', endDate: '',
});
export const seedPortfolio = {
  profile: {
    name: 'Yanaphat Chatphokhinkun',
    headline: 'Computer Engineering student · Developer · Curious learner',
    description: 'Hi, I’m Yanaphat. I study Computer Engineering at Chulalongkorn University and enjoy programming, sports, and self-development. This is a collection of what I’m building, learning, and exploring.',
    location: 'Thailand', birthDate: '', email: 'yanaphat.chatphokhinkun@gmail.com',
    imageUrl: '/assets/profile-image2.jpg', resumeUrl: '',
    githubUrl: 'https://github.com/Minyulite',
    linkedinUrl: 'https://www.linkedin.com/in/yanaphat-chatphokhinkun-b56710327/',
    education: "Chulalongkorn University — Computer Engineering\nThe Prince Royal’s College — Math-Sci",
    skills: ['React', 'JavaScript', 'Competitive programming'],
  },
  projects: [],
  experience: [entry('10000000-0000-4000-8000-000000000001', 'Frontend & Backend Developer', 'Thinc. Club Chula · 2025', 'Working on Event Finder, a website that helps students discover activities and events inside and outside Chula.', '/assets/thinc_logo.jpg')],
  achievements: [
    entry('20000000-0000-4000-8000-000000000001', '19th Thailand Olympiad in Informatics', 'TOI19', 'A national competitive programming competition focused on algorithms, mathematics, and problem solving.', '/assets/TOI19.jpg'),
    entry('20000000-0000-4000-8000-000000000002', 'AIESEC Chula', 'Finance & Legality · 2025', 'A youth community bringing together students from different countries and faculties to support volunteering and positive change.', '/assets/aiesec.jpg'),
  ],
  hobbies: [
    entry('30000000-0000-4000-8000-000000000001', 'Football', '', 'I enjoy practicing dribbling and juggling. One proud moment was juggling the ball more than 100 times.'),
    entry('30000000-0000-4000-8000-000000000002', 'Guitar', '', 'I first picked up a guitar in Grade 5 and returned to it in the summer of 2025. Playing helps me relax.', '/assets/guitar1.jpg'),
    entry('30000000-0000-4000-8000-000000000003', 'Snooker', '', 'I practiced for almost two years and represented Chiang Mai in a snooker competition.'),
  ],
};
