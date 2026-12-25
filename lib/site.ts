export const site = {
  name: "Full Stack Developer Tips",
  url: "https://fullstackdeveloper.tips",
  description:
    "Adventures of a full stack developer, from the front end to machine learning in AWS.",
};

// Add an entry here when its page exists: `npm run check` fails on dead links.
export const nav = [
  { label: "Posts", href: "/" },
  { label: "ML projects", href: "/machine-learning-projects/" },
  { label: "Masters", href: "/master-of-data-science-coursework/" },
  { label: "Tags", href: "/tags/" },
  { label: "Year", href: "/year-archive/" },
  { label: "About", href: "/about/" },
  { label: "Search", href: "/search/" },
];

export const social = [
  { label: "LinkedIn", href: "https://www.linkedin.com/in/joreyes/" },
  { label: "Twitter", href: "https://twitter.com/JaeyowReyes" },
  { label: "GitHub", href: "https://github.com/jaeyow/fullstack-developer" },
];

// The About page, from the old site's _config.yml.
export const author = {
  name: "Jose Reyes",
  bio: "Machine Learning ★ AWS Community Builder ★ Master of Data Science student @ UNSW ★ Author, fullstackdeveloper.tips ★ Connect with Me!",
  location: "Sydney, Australia",
  avatar: "/images/img_6136-small.jpg",
  cert: {
    label: "AWS Community Builder",
    url: "https://aws.amazon.com/developer/community/community-builders/",
    image: "/images/community-builder-linkedIn.png",
  },
};

export const topics = [
  "Machine learning",
  "Data science",
  "AWS",
  "Front end",
  "APIs and back end",
  "Performance and leadership",
] as const;

export type Topic = (typeof topics)[number];
