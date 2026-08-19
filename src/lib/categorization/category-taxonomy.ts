// Mirrors the Prisma `TechCategory` enum values exactly — keep in sync with
// prisma/schema.prisma if categories are added/removed.
export const TECH_CATEGORY_META = {
  FULL_STACK: { label: "Full Stack Development" },
  FRONTEND: { label: "Frontend Development" },
  BACKEND: { label: "Backend Development" },
  DATA_SCIENCE: { label: "Data Science" },
  DATA_ANALYTICS: { label: "Data Analytics" },
  AI_ML: { label: "AI / Machine Learning" },
  GENAI_LLM: { label: "Generative AI / LLM" },
  DATA_ENGINEERING: { label: "Data Engineering" },
  DEVOPS_CLOUD: { label: "DevOps / Cloud" },
  CYBERSECURITY: { label: "Cybersecurity" },
  MOBILE: { label: "Mobile Development" },
  QA_TESTING: { label: "QA / Testing" },
  UI_UX_DESIGN: { label: "UI/UX / Product Design" },
  PRODUCT_MANAGEMENT: { label: "Product Management" },
  OTHER: { label: "Other / Unclassified" },
} as const;

export type TechCategoryKey = keyof typeof TECH_CATEGORY_META;

export const TECH_CATEGORIES = Object.keys(TECH_CATEGORY_META) as TechCategoryKey[];

interface CategorySignal {
  skills: string[];
  titleKeywords: string[];
}

// `skills` must use the canonical labels from src/lib/skills-taxonomy.ts —
// categorization matches against each candidate's already-normalized skill
// list, so these strings have to line up exactly with SKILL_TAXONOMY entries.
export const CATEGORY_SIGNALS: Record<TechCategoryKey, CategorySignal> = {
  FULL_STACK: {
    skills: ["React", "Next.js", "Node.js", "Express.js", "Vue.js", "Angular", "MongoDB", "PostgreSQL", "REST APIs", "GraphQL", "TypeScript", "JavaScript"],
    titleKeywords: ["full stack", "full-stack", "fullstack"],
  },
  FRONTEND: {
    skills: ["React", "Next.js", "Vue.js", "Angular", "TypeScript", "JavaScript", "Tailwind CSS", "Redux", "GraphQL"],
    titleKeywords: ["frontend", "front-end", "front end", "ui developer"],
  },
  BACKEND: {
    skills: ["Node.js", "Express.js", "Django", "Flask", "FastAPI", "Spring Boot", ".NET", "Java", "PostgreSQL", "MySQL", "MongoDB", "Redis", "REST APIs", "GraphQL", "Microservices"],
    titleKeywords: ["backend", "back-end", "back end"],
  },
  DATA_SCIENCE: {
    skills: ["Python", "R", "Pandas", "NumPy", "scikit-learn", "Machine Learning", "Deep Learning", "SQL"],
    titleKeywords: ["data scientist", "data science"],
  },
  DATA_ANALYTICS: {
    skills: ["SQL", "Tableau", "Power BI", "Python", "Data Analysis", "Excel"],
    titleKeywords: ["data analyst", "business intelligence", "bi analyst", "business analyst"],
  },
  AI_ML: {
    skills: ["Machine Learning", "Deep Learning", "TensorFlow", "PyTorch", "scikit-learn", "Python", "Natural Language Processing"],
    titleKeywords: ["machine learning engineer", "ml engineer", "ai engineer", "applied scientist"],
  },
  GENAI_LLM: {
    skills: ["LLM", "Prompt Engineering", "LangChain", "RAG", "Vector Database", "Hugging Face", "Fine-tuning", "Python"],
    titleKeywords: ["llm", "generative ai", "genai", "prompt engineer"],
  },
  DATA_ENGINEERING: {
    skills: ["Python", "SQL", "Apache Spark", "Apache Airflow", "Apache Kafka", "ETL", "Snowflake", "Databricks", "AWS", "Hadoop"],
    titleKeywords: ["data engineer", "data engineering"],
  },
  DEVOPS_CLOUD: {
    skills: ["Docker", "Kubernetes", "Terraform", "Jenkins", "CI/CD", "AWS", "Azure", "Google Cloud Platform", "Ansible"],
    titleKeywords: ["devops", "site reliability", "sre", "cloud engineer", "platform engineer"],
  },
  CYBERSECURITY: {
    skills: ["Penetration Testing", "SIEM", "Vulnerability Assessment", "OWASP", "Network Security"],
    titleKeywords: ["security engineer", "security analyst", "penetration tester", "cybersecurity"],
  },
  MOBILE: {
    skills: ["Swift", "Kotlin", "React Native", "Flutter", "Android SDK", "iOS SDK", "Java"],
    titleKeywords: ["mobile developer", "ios developer", "android developer", "mobile engineer"],
  },
  QA_TESTING: {
    skills: ["Selenium", "Cypress", "Test Automation", "JUnit", "Postman"],
    titleKeywords: ["qa engineer", "test engineer", "sdet", "quality assurance"],
  },
  UI_UX_DESIGN: {
    skills: ["Figma", "UX Design", "Wireframing", "User Research", "Prototyping"],
    titleKeywords: ["ux designer", "ui designer", "product designer", "ux researcher"],
  },
  PRODUCT_MANAGEMENT: {
    skills: ["Product Management", "Agile", "A/B Testing", "Roadmapping"],
    titleKeywords: ["product manager", "product owner"],
  },
  OTHER: {
    skills: [],
    titleKeywords: [],
  },
};
