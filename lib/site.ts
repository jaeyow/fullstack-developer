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
];

export const social = [
  { label: "LinkedIn", href: "https://www.linkedin.com/in/joreyes/" },
  { label: "Twitter", href: "https://twitter.com/JaeyowReyes" },
  { label: "GitHub", href: "https://github.com/jaeyow/fullstack-developer" },
];

export const topics = [
  "Machine learning",
  "Data science",
  "AWS",
  "Front end",
  "APIs and back end",
  "Performance and leadership",
] as const;

export type Topic = (typeof topics)[number];
