export type Locale = "en" | "lv";

export type PageMeta = {
  title: string;
  description: string;
  date?: string;
};

export type ArticleMeta = {
  title: string;
  description: string;
  date: string;
  image: string;
  readingTime: string;
  tags: string[];
};

export type Project = {
  /** Stable id (from filename / DB key). Set by `listProjects`. */
  id?: string;
  name: string;
  image: string;
  link: string;
  release: string;
  /** Optional longer blurb shown in Works modal. */
  description?: string;
  /** Optional list of tools used (e.g. ["Next.js","Tailwind"]). */
  tools?: string[];
  date?: string;
  featured?: boolean;
  /** Admin-controlled sort order (lower comes first). */
  order?: number;
};

export type ProjectFileRow = { id: string; project: Project };

export type Experience = {
  title: string;
  company: string;
  date: string;
};

export type Certification = {
  name: string;
  issuer: string;
  date: string;
  /** Optional verify / info URL */
  link?: string;
};

export type Education = {
  school: string;
  location?: string;
  program: string;
  date: string;
};

export type FaqData = {
  title: string;
  subtitle: string;
  faqQuestions: {
    title: string;
    questions: { label: string; content: string }[];
  }[];
};
