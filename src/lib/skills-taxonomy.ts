export type SkillCategoryKey =
  | "LANGUAGE"
  | "FRAMEWORK"
  | "DATABASE"
  | "CLOUD"
  | "TOOL"
  | "PLATFORM"
  | "DOMAIN";

interface SkillEntry {
  canonical: string;
  category: SkillCategoryKey;
  variants: string[];
}

// Canonical skill list with common spelling/naming variants, used both to seed
// the SkillSynonym table and as an in-memory fallback for normalization.
export const SKILL_TAXONOMY: SkillEntry[] = [
  { canonical: "Python", category: "LANGUAGE", variants: ["python3", "py"] },
  { canonical: "JavaScript", category: "LANGUAGE", variants: ["js", "ecmascript", "es6", "es2015"] },
  { canonical: "TypeScript", category: "LANGUAGE", variants: ["ts"] },
  { canonical: "Java", category: "LANGUAGE", variants: [] },
  { canonical: "C++", category: "LANGUAGE", variants: ["cpp", "c plus plus"] },
  { canonical: "C#", category: "LANGUAGE", variants: ["csharp", "c sharp", ".net c#"] },
  { canonical: "Go", category: "LANGUAGE", variants: ["golang"] },
  { canonical: "Rust", category: "LANGUAGE", variants: [] },
  { canonical: "Ruby", category: "LANGUAGE", variants: [] },
  { canonical: "PHP", category: "LANGUAGE", variants: [] },
  { canonical: "Scala", category: "LANGUAGE", variants: [] },
  { canonical: "Kotlin", category: "LANGUAGE", variants: [] },
  { canonical: "Swift", category: "LANGUAGE", variants: [] },
  { canonical: "SQL", category: "LANGUAGE", variants: ["structured query language"] },
  { canonical: "R", category: "LANGUAGE", variants: ["r language", "r programming"] },
  { canonical: "Bash", category: "LANGUAGE", variants: ["shell scripting", "shell script"] },

  { canonical: "React", category: "FRAMEWORK", variants: ["react.js", "reactjs"] },
  { canonical: "Next.js", category: "FRAMEWORK", variants: ["nextjs", "next js"] },
  { canonical: "Vue.js", category: "FRAMEWORK", variants: ["vue", "vuejs"] },
  { canonical: "Angular", category: "FRAMEWORK", variants: ["angularjs", "angular.js"] },
  { canonical: "Node.js", category: "FRAMEWORK", variants: ["nodejs", "node js", "node"] },
  { canonical: "Express.js", category: "FRAMEWORK", variants: ["express", "expressjs"] },
  { canonical: "Django", category: "FRAMEWORK", variants: [] },
  { canonical: "Flask", category: "FRAMEWORK", variants: [] },
  { canonical: "FastAPI", category: "FRAMEWORK", variants: ["fast api"] },
  { canonical: "Spring Boot", category: "FRAMEWORK", variants: ["spring", "springboot"] },
  { canonical: ".NET", category: "FRAMEWORK", variants: ["dotnet", "asp.net", "asp net"] },
  { canonical: "Apache Spark", category: "FRAMEWORK", variants: ["spark", "pyspark", "apache-spark"] },
  { canonical: "Apache Airflow", category: "FRAMEWORK", variants: ["airflow"] },
  { canonical: "Apache Kafka", category: "FRAMEWORK", variants: ["kafka"] },
  { canonical: "Hadoop", category: "FRAMEWORK", variants: ["apache hadoop"] },
  { canonical: "TensorFlow", category: "FRAMEWORK", variants: ["tf"] },
  { canonical: "PyTorch", category: "FRAMEWORK", variants: ["torch"] },
  { canonical: "Pandas", category: "FRAMEWORK", variants: [] },
  { canonical: "NumPy", category: "FRAMEWORK", variants: ["numpy"] },
  { canonical: "scikit-learn", category: "FRAMEWORK", variants: ["sklearn", "scikit learn"] },
  { canonical: "Redux", category: "FRAMEWORK", variants: [] },
  { canonical: "Tailwind CSS", category: "FRAMEWORK", variants: ["tailwind", "tailwindcss"] },

  { canonical: "PostgreSQL", category: "DATABASE", variants: ["postgres", "postgresql db"] },
  { canonical: "MySQL", category: "DATABASE", variants: [] },
  { canonical: "MongoDB", category: "DATABASE", variants: ["mongo"] },
  { canonical: "Redis", category: "DATABASE", variants: [] },
  { canonical: "SQLite", category: "DATABASE", variants: [] },
  { canonical: "Elasticsearch", category: "DATABASE", variants: ["elastic search"] },
  { canonical: "Cassandra", category: "DATABASE", variants: ["apache cassandra"] },
  { canonical: "DynamoDB", category: "DATABASE", variants: ["dynamo db"] },
  { canonical: "Snowflake", category: "DATABASE", variants: [] },
  { canonical: "Databricks", category: "DATABASE", variants: [] },
  { canonical: "BigQuery", category: "DATABASE", variants: ["google bigquery", "big query"] },
  { canonical: "Redshift", category: "DATABASE", variants: ["amazon redshift", "aws redshift"] },
  { canonical: "Oracle DB", category: "DATABASE", variants: ["oracle database", "oracle"] },
  { canonical: "Microsoft SQL Server", category: "DATABASE", variants: ["sql server", "mssql", "ms sql"] },

  { canonical: "AWS", category: "CLOUD", variants: ["amazon web services"] },
  { canonical: "Azure", category: "CLOUD", variants: ["microsoft azure"] },
  { canonical: "Google Cloud Platform", category: "CLOUD", variants: ["gcp", "google cloud"] },
  { canonical: "Heroku", category: "CLOUD", variants: [] },
  { canonical: "Vercel", category: "CLOUD", variants: [] },
  { canonical: "DigitalOcean", category: "CLOUD", variants: ["digital ocean"] },

  { canonical: "Docker", category: "TOOL", variants: [] },
  { canonical: "Kubernetes", category: "TOOL", variants: ["k8s"] },
  { canonical: "Terraform", category: "TOOL", variants: [] },
  { canonical: "Jenkins", category: "TOOL", variants: [] },
  { canonical: "Git", category: "TOOL", variants: ["github", "gitlab", "git version control"] },
  { canonical: "CI/CD", category: "TOOL", variants: ["ci cd", "continuous integration", "continuous deployment"] },
  { canonical: "Ansible", category: "TOOL", variants: [] },
  { canonical: "Jira", category: "TOOL", variants: [] },
  { canonical: "Figma", category: "TOOL", variants: [] },
  { canonical: "Postman", category: "TOOL", variants: [] },
  { canonical: "GraphQL", category: "TOOL", variants: ["graph ql"] },
  { canonical: "REST APIs", category: "TOOL", variants: ["rest", "restful api", "rest api", "restful apis"] },
  { canonical: "ETL", category: "TOOL", variants: ["etl pipelines", "extract transform load"] },

  { canonical: "Salesforce", category: "PLATFORM", variants: [] },
  { canonical: "Shopify", category: "PLATFORM", variants: [] },
  { canonical: "SAP", category: "PLATFORM", variants: [] },
  { canonical: "Tableau", category: "PLATFORM", variants: [] },
  { canonical: "Power BI", category: "PLATFORM", variants: ["powerbi"] },

  { canonical: "Machine Learning", category: "DOMAIN", variants: ["ml"] },
  { canonical: "Deep Learning", category: "DOMAIN", variants: [] },
  { canonical: "Natural Language Processing", category: "DOMAIN", variants: ["nlp"] },
  { canonical: "Data Engineering", category: "DOMAIN", variants: [] },
  { canonical: "Data Analysis", category: "DOMAIN", variants: ["data analytics"] },
  { canonical: "Product Management", category: "DOMAIN", variants: [] },
  { canonical: "Agile", category: "DOMAIN", variants: ["scrum"] },
  { canonical: "UX Design", category: "DOMAIN", variants: ["user experience design", "ux/ui"] },
  { canonical: "Microservices", category: "DOMAIN", variants: ["micro-services", "micro services"] },

  // GenAI / LLM
  { canonical: "LLM", category: "DOMAIN", variants: ["large language model", "large language models", "llms"] },
  { canonical: "Prompt Engineering", category: "DOMAIN", variants: ["prompt design"] },
  { canonical: "LangChain", category: "FRAMEWORK", variants: ["lang chain"] },
  { canonical: "RAG", category: "DOMAIN", variants: ["retrieval augmented generation", "retrieval-augmented generation"] },
  { canonical: "Vector Database", category: "DATABASE", variants: ["vector db", "pinecone", "weaviate", "chroma", "qdrant"] },
  { canonical: "Hugging Face", category: "PLATFORM", variants: ["huggingface"] },
  { canonical: "Fine-tuning", category: "DOMAIN", variants: ["fine tuning", "model fine-tuning"] },

  // Cybersecurity
  { canonical: "Penetration Testing", category: "DOMAIN", variants: ["pen testing", "pentesting"] },
  { canonical: "SIEM", category: "TOOL", variants: ["security information and event management"] },
  { canonical: "Vulnerability Assessment", category: "DOMAIN", variants: ["vulnerability scanning"] },
  { canonical: "OWASP", category: "DOMAIN", variants: [] },
  { canonical: "Network Security", category: "DOMAIN", variants: [] },

  // Mobile
  { canonical: "React Native", category: "FRAMEWORK", variants: ["react-native"] },
  { canonical: "Flutter", category: "FRAMEWORK", variants: [] },
  { canonical: "Android SDK", category: "PLATFORM", variants: ["android development"] },
  { canonical: "iOS SDK", category: "PLATFORM", variants: ["ios development"] },

  // QA / Testing
  { canonical: "Selenium", category: "TOOL", variants: [] },
  { canonical: "Cypress", category: "TOOL", variants: [] },
  { canonical: "Test Automation", category: "DOMAIN", variants: ["automated testing"] },
  { canonical: "JUnit", category: "TOOL", variants: [] },

  // UI/UX & Product
  { canonical: "Wireframing", category: "DOMAIN", variants: [] },
  { canonical: "User Research", category: "DOMAIN", variants: [] },
  { canonical: "Prototyping", category: "DOMAIN", variants: [] },
  { canonical: "A/B Testing", category: "DOMAIN", variants: ["ab testing", "split testing"] },
  { canonical: "Roadmapping", category: "DOMAIN", variants: ["product roadmap", "roadmap planning"] },
];

const VARIANT_TO_CANONICAL: Map<string, { canonical: string; category: SkillCategoryKey }> = new Map();
for (const entry of SKILL_TAXONOMY) {
  VARIANT_TO_CANONICAL.set(entry.canonical.toLowerCase(), {
    canonical: entry.canonical,
    category: entry.category,
  });
  for (const variant of entry.variants) {
    VARIANT_TO_CANONICAL.set(variant.toLowerCase(), {
      canonical: entry.canonical,
      category: entry.category,
    });
  }
}

export function normalizeSkill(raw: string): { canonical: string; category: SkillCategoryKey } {
  const cleaned = raw.trim().toLowerCase().replace(/\s+/g, " ");
  const match = VARIANT_TO_CANONICAL.get(cleaned);
  if (match) return match;
  // Title-case unknown skills so they still render consistently.
  const canonical = raw
    .trim()
    .split(" ")
    .map((w) => (w.length <= 3 && w === w.toUpperCase() ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
  return { canonical, category: "DOMAIN" };
}
