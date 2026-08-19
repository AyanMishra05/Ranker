export const DEMO_JOB_TITLE = "Data Engineer";

export const DEMO_JOB_DESCRIPTION = `We are looking for a Data Engineer with 2+ years of experience in Python, SQL, AWS, Apache Spark and ETL pipelines. You will design, build, and maintain scalable data pipelines that power analytics and machine learning across the company.

Responsibilities:
- Build and maintain ETL pipelines that ingest data from multiple sources
- Design efficient data models for analytics workloads
- Optimize Spark jobs for performance and cost
- Collaborate with data scientists and analysts on data availability

Requirements:
- 2+ years of experience in a data engineering or backend role
- Strong proficiency in Python and SQL
- Hands-on experience with AWS (S3, Glue, Lambda)
- Experience with Apache Spark and building ETL pipelines
- Bachelor's degree in Computer Science or related field

Nice to have:
- Experience with Apache Airflow
- Experience with Databricks
- Experience with Snowflake`;

export interface DemoExperience {
  title: string;
  company: string;
  startDate: string;
  endDate: string;
  description: string;
}

export interface DemoCandidate {
  name: string;
  email: string;
  phone: string;
  location: string;
  linkedinUrl?: string;
  githubUrl?: string;
  currentRole: string;
  totalYearsExperience: number;
  education: string[];
  certifications: string[];
  skills: string[];
  experiences: DemoExperience[];
}

// 20 synthetic candidate profiles spanning strong-match to not-a-match, so the
// demo dashboard shows a realistic score spread. None of this data represents
// a real person.
export const DEMO_CANDIDATES: DemoCandidate[] = [
  {
    name: "Rahul Sharma",
    email: "rahul.sharma.demo@example.com",
    phone: "+1 555-010-0001",
    location: "Bengaluru, India",
    linkedinUrl: "https://linkedin.com/in/rahul-sharma-demo",
    githubUrl: "https://github.com/rahulsharma-demo",
    currentRole: "Data Engineer",
    totalYearsExperience: 4.2,
    education: ["Bachelor's Degree in Computer Science, IIT Bombay"],
    certifications: ["AWS Certified Data Analytics – Specialty"],
    skills: ["Python", "SQL", "AWS", "Apache Spark", "ETL", "Apache Airflow", "PostgreSQL", "Docker"],
    experiences: [
      {
        title: "Data Engineer",
        company: "Northwind Analytics",
        startDate: "2022-01",
        endDate: "Present",
        description:
          "Led the redesign of ETL pipelines using Python and Apache Spark, reducing pipeline runtime by 40%. Built AWS Glue jobs and orchestrated workflows with Apache Airflow. Optimized PostgreSQL data warehouse schemas for analytics.",
      },
      {
        title: "Data Engineer",
        company: "Riverbank Analytics",
        startDate: "2020-06",
        endDate: "2021-12",
        description:
          "Built ETL pipelines in Python and SQL to ingest data from third-party APIs into AWS Redshift. Automated data quality checks and monitoring dashboards.",
      },
    ],
  },
  {
    name: "Priya Singh",
    email: "priya.singh.demo@example.com",
    phone: "+1 555-010-0002",
    location: "Pune, India",
    linkedinUrl: "https://linkedin.com/in/priya-singh-demo",
    currentRole: "Senior Data Engineer",
    totalYearsExperience: 3.8,
    education: ["Bachelor's Degree in Information Technology, VIT"],
    certifications: [],
    skills: ["Python", "SQL", "AWS", "Apache Spark", "ETL", "Databricks", "Snowflake"],
    experiences: [
      {
        title: "Senior Data Engineer",
        company: "Cobalt Systems",
        startDate: "2021-03",
        endDate: "Present",
        description:
          "Designed and scaled ETL pipelines processing 2TB/day using Apache Spark on Databricks. Migrated legacy warehouse to Snowflake, improving query performance by 3x.",
      },
    ],
  },
  {
    name: "Aman Gupta",
    email: "aman.gupta.demo@example.com",
    phone: "+1 555-010-0003",
    location: "Hyderabad, India",
    currentRole: "Data Engineer",
    totalYearsExperience: 3.1,
    education: ["Bachelor's Degree in Computer Engineering, NIT Warangal"],
    certifications: [],
    skills: ["Python", "SQL", "AWS", "Apache Spark", "ETL"],
    experiences: [
      {
        title: "Data Engineer",
        company: "Solstice Data",
        startDate: "2021-08",
        endDate: "Present",
        description:
          "Built and maintained ETL pipelines in Python for ingesting operational data into AWS S3 and Redshift. Wrote Spark jobs for daily aggregation of usage metrics.",
      },
    ],
  },
  {
    name: "Sara Al-Mansoori",
    email: "sara.almansoori.demo@example.com",
    phone: "+1 555-010-0004",
    location: "Dubai, UAE",
    linkedinUrl: "https://linkedin.com/in/sara-almansoori-demo",
    currentRole: "Data Engineer",
    totalYearsExperience: 2.6,
    education: ["Bachelor's Degree in Computer Science, American University of Sharjah"],
    certifications: ["Google Cloud Professional Data Engineer"],
    skills: ["Python", "SQL", "AWS", "ETL", "Apache Airflow", "MongoDB"],
    experiences: [
      {
        title: "Data Engineer",
        company: "Falcon Insights",
        startDate: "2022-05",
        endDate: "Present",
        description:
          "Automated ETL workflows with Apache Airflow, moving data from MongoDB into an AWS-based analytics platform. Improved pipeline reliability with retry and alerting logic.",
      },
    ],
  },
  {
    name: "Marco Rossi",
    email: "marco.rossi.demo@example.com",
    phone: "+1 555-010-0005",
    location: "Milan, Italy",
    githubUrl: "https://github.com/marcorossi-demo",
    currentRole: "Backend Engineer",
    totalYearsExperience: 4.5,
    education: ["Master's Degree in Computer Engineering, Politecnico di Milano"],
    certifications: [],
    skills: ["Python", "SQL", "Java", "Docker", "Kubernetes", "PostgreSQL"],
    experiences: [
      {
        title: "Backend Engineer",
        company: "Verde Software",
        startDate: "2020-01",
        endDate: "Present",
        description:
          "Built backend services in Java and Python. Managed PostgreSQL databases and containerized deployments with Docker and Kubernetes. Limited exposure to large-scale ETL or Spark pipelines.",
      },
    ],
  },
  {
    name: "Chen Wei",
    email: "chen.wei.demo@example.com",
    phone: "+1 555-010-0006",
    location: "Singapore",
    linkedinUrl: "https://linkedin.com/in/chen-wei-demo",
    currentRole: "Data Engineer",
    totalYearsExperience: 5.0,
    education: ["Master's Degree in Data Science, National University of Singapore"],
    certifications: ["AWS Certified Solutions Architect"],
    skills: ["Python", "SQL", "AWS", "Apache Spark", "ETL", "Apache Airflow", "Databricks", "Snowflake", "Kafka"],
    experiences: [
      {
        title: "Data Engineer",
        company: "Lion City Data",
        startDate: "2019-04",
        endDate: "Present",
        description:
          "Architected streaming and batch ETL pipelines using Apache Kafka and Spark on Databricks. Built AWS-based data lake with Airflow orchestration. Reduced infrastructure costs by 25% through query optimization.",
      },
    ],
  },
  {
    name: "Emma Johnson",
    email: "emma.johnson.demo@example.com",
    phone: "+1 555-010-0007",
    location: "Austin, TX",
    linkedinUrl: "https://linkedin.com/in/emma-johnson-demo",
    currentRole: "Data Analyst",
    totalYearsExperience: 2.9,
    education: ["Bachelor's Degree in Statistics, UT Austin"],
    certifications: [],
    skills: ["SQL", "Python", "Tableau", "Power BI", "PostgreSQL"],
    experiences: [
      {
        title: "Data Analyst",
        company: "Bluebonnet Retail",
        startDate: "2021-06",
        endDate: "Present",
        description:
          "Built dashboards in Tableau and Power BI. Wrote SQL queries against PostgreSQL for ad-hoc reporting. Some exposure to Python scripting for data cleaning, no ETL pipeline or cloud infrastructure experience.",
      },
    ],
  },
  {
    name: "Kwame Boateng",
    email: "kwame.boateng.demo@example.com",
    phone: "+1 555-010-0008",
    location: "Accra, Ghana",
    githubUrl: "https://github.com/kwameboateng-demo",
    currentRole: "Data Engineer",
    totalYearsExperience: 3.4,
    education: ["Bachelor's Degree in Computer Science, KNUST"],
    certifications: [],
    skills: ["Python", "SQL", "AWS", "ETL", "MySQL"],
    experiences: [
      {
        title: "Data Engineer",
        company: "Sahel Data Works",
        startDate: "2021-02",
        endDate: "Present",
        description:
          "Built ETL pipelines in Python moving data from MySQL into AWS S3 for analytics. No hands-on Spark experience yet; pipelines run as scheduled batch scripts.",
      },
    ],
  },
  {
    name: "Sofia Martinez",
    email: "sofia.martinez.demo@example.com",
    phone: "+1 555-010-0009",
    location: "Mexico City, Mexico",
    linkedinUrl: "https://linkedin.com/in/sofia-martinez-demo",
    currentRole: "Data Engineer",
    totalYearsExperience: 2.2,
    education: ["Bachelor's Degree in Computer Science, UNAM"],
    certifications: [],
    skills: ["Python", "SQL", "AWS", "Apache Spark", "ETL", "Snowflake"],
    experiences: [
      {
        title: "Data Engineer",
        company: "Azteca Cloud",
        startDate: "2023-01",
        endDate: "Present",
        description:
          "Built ETL pipelines using Python and Spark to load data into Snowflake. Implemented data validation checks and monitoring for pipeline failures on AWS infrastructure.",
      },
    ],
  },
  {
    name: "David Kim",
    email: "david.kim.demo@example.com",
    phone: "+1 555-010-0010",
    location: "Seoul, South Korea",
    githubUrl: "https://github.com/davidkim-demo",
    currentRole: "Machine Learning Engineer",
    totalYearsExperience: 3.6,
    education: ["Master's Degree in Computer Science, KAIST"],
    certifications: [],
    skills: ["Python", "SQL", "TensorFlow", "PyTorch", "AWS", "Docker"],
    experiences: [
      {
        title: "Machine Learning Engineer",
        company: "Hallasan AI",
        startDate: "2021-09",
        endDate: "Present",
        description:
          "Built and deployed ML models using TensorFlow and PyTorch on AWS. Wrote Python data preparation scripts, but limited hands-on ETL pipeline or Spark experience.",
      },
    ],
  },
  {
    name: "Fatima Khan",
    email: "fatima.khan.demo@example.com",
    phone: "+1 555-010-0011",
    location: "Karachi, Pakistan",
    linkedinUrl: "https://linkedin.com/in/fatima-khan-demo",
    currentRole: "Junior Data Engineer",
    totalYearsExperience: 1.5,
    education: ["Bachelor's Degree in Software Engineering, NUST"],
    certifications: [],
    skills: ["Python", "SQL", "MySQL", "ETL"],
    experiences: [
      {
        title: "Junior Data Engineer",
        company: "Indus Data Labs",
        startDate: "2024-02",
        endDate: "Present",
        description:
          "Assisted senior engineers with building ETL scripts in Python. Wrote SQL queries for reporting. No cloud (AWS) or Spark experience yet.",
      },
    ],
  },
  {
    name: "Liam O'Brien",
    email: "liam.obrien.demo@example.com",
    phone: "+1 555-010-0012",
    location: "Dublin, Ireland",
    linkedinUrl: "https://linkedin.com/in/liam-obrien-demo",
    currentRole: "Data Engineer",
    totalYearsExperience: 6.0,
    education: ["Bachelor's Degree in Computer Science, Trinity College Dublin"],
    certifications: ["AWS Certified Data Analytics – Specialty", "Databricks Certified Data Engineer"],
    skills: ["Python", "SQL", "AWS", "Apache Spark", "ETL", "Apache Airflow", "Databricks", "Kafka", "Terraform"],
    experiences: [
      {
        title: "Data Engineer",
        company: "Emerald Cloud Systems",
        startDate: "2018-05",
        endDate: "Present",
        description:
          "Led migration of on-prem ETL pipelines to AWS using Spark on Databricks, orchestrated with Airflow. Introduced Terraform for infrastructure-as-code and Kafka for real-time ingestion. Mentored junior engineers.",
      },
    ],
  },
  {
    name: "Ananya Reddy",
    email: "ananya.reddy.demo@example.com",
    phone: "+1 555-010-0013",
    location: "Chennai, India",
    githubUrl: "https://github.com/ananyareddy-demo",
    currentRole: "Data Engineer",
    totalYearsExperience: 2.8,
    education: ["Bachelor's Degree in Computer Science, Anna University"],
    certifications: [],
    skills: ["Python", "SQL", "AWS", "Apache Spark", "ETL", "Apache Airflow"],
    experiences: [
      {
        title: "Data Engineer",
        company: "Marina Data Systems",
        startDate: "2022-07",
        endDate: "Present",
        description:
          "Built ETL pipelines with Python and Spark, orchestrated in Airflow, loading data into AWS Redshift. Improved job scheduling reliability and reduced failure rate by 30%.",
      },
    ],
  },
  {
    name: "James Anderson",
    email: "james.anderson.demo@example.com",
    phone: "+1 555-010-0014",
    location: "Toronto, Canada",
    linkedinUrl: "https://linkedin.com/in/james-anderson-demo",
    currentRole: "Full Stack Developer",
    totalYearsExperience: 4.0,
    education: ["Bachelor's Degree in Software Engineering, University of Toronto"],
    certifications: [],
    skills: ["JavaScript", "TypeScript", "React", "Node.js", "PostgreSQL", "AWS"],
    experiences: [
      {
        title: "Full Stack Developer",
        company: "Maple Tech",
        startDate: "2020-08",
        endDate: "Present",
        description:
          "Built web applications with React and Node.js, deployed on AWS. Managed PostgreSQL databases. No data engineering, ETL, or Spark experience.",
      },
    ],
  },
  {
    name: "Yuki Tanaka",
    email: "yuki.tanaka.demo@example.com",
    phone: "+1 555-010-0015",
    location: "Tokyo, Japan",
    githubUrl: "https://github.com/yukitanaka-demo",
    currentRole: "Data Engineer",
    totalYearsExperience: 3.9,
    education: ["Master's Degree in Information Science, University of Tokyo"],
    certifications: ["Google Cloud Professional Data Engineer"],
    skills: ["Python", "SQL", "AWS", "Apache Spark", "ETL", "BigQuery", "Airflow"],
    experiences: [
      {
        title: "Data Engineer",
        company: "Sakura Analytics",
        startDate: "2021-04",
        endDate: "Present",
        description:
          "Built hybrid ETL pipelines spanning AWS and BigQuery, using Spark for large batch transformations and Airflow for orchestration. Partnered with data science team on feature pipelines.",
      },
    ],
  },
  {
    name: "Grace Mensah",
    email: "grace.mensah.demo@example.com",
    phone: "+1 555-010-0016",
    location: "Lagos, Nigeria",
    linkedinUrl: "https://linkedin.com/in/grace-mensah-demo",
    currentRole: "Business Intelligence Analyst",
    totalYearsExperience: 2.3,
    education: ["Bachelor's Degree in Economics, University of Lagos"],
    certifications: [],
    skills: ["SQL", "Power BI", "Excel", "Python"],
    experiences: [
      {
        title: "Business Intelligence Analyst",
        company: "Lagos FinGroup",
        startDate: "2022-09",
        endDate: "Present",
        description:
          "Built BI dashboards and SQL reports for finance stakeholders. Basic Python scripting for data cleaning. No ETL pipeline, AWS, or Spark experience.",
      },
    ],
  },
  {
    name: "Lucas Silva",
    email: "lucas.silva.demo@example.com",
    phone: "+1 555-010-0017",
    location: "São Paulo, Brazil",
    githubUrl: "https://github.com/lucassilva-demo",
    currentRole: "Data Engineer",
    totalYearsExperience: 5.5,
    education: ["Bachelor's Degree in Computer Engineering, USP"],
    certifications: ["AWS Certified Data Analytics – Specialty"],
    skills: ["Python", "SQL", "AWS", "Apache Spark", "ETL", "Apache Airflow", "Databricks", "Snowflake", "PostgreSQL"],
    experiences: [
      {
        title: "Data Engineer",
        company: "Ipanema Data Co.",
        startDate: "2019-02",
        endDate: "Present",
        description:
          "Owned the end-to-end data platform: Spark ETL pipelines on Databricks, orchestrated via Airflow, feeding a Snowflake warehouse on AWS. Drove a 50% reduction in pipeline SLA breaches.",
      },
    ],
  },
  {
    name: "Nadia Petrova",
    email: "nadia.petrova.demo@example.com",
    phone: "+1 555-010-0018",
    location: "Warsaw, Poland",
    linkedinUrl: "https://linkedin.com/in/nadia-petrova-demo",
    currentRole: "Data Engineer",
    totalYearsExperience: 1.8,
    education: ["Bachelor's Degree in Mathematics, University of Warsaw"],
    certifications: [],
    skills: ["Python", "SQL", "ETL", "PostgreSQL"],
    experiences: [
      {
        title: "Data Engineer",
        company: "Wisla Data",
        startDate: "2023-06",
        endDate: "Present",
        description:
          "Built small-scale ETL scripts in Python loading into PostgreSQL. No cloud platform (AWS) or Spark experience yet; all pipelines run on-premise.",
      },
    ],
  },
  {
    name: "Omar Farouk",
    email: "omar.farouk.demo@example.com",
    phone: "+1 555-010-0019",
    location: "Cairo, Egypt",
    githubUrl: "https://github.com/omarfarouk-demo",
    currentRole: "Software Engineer",
    totalYearsExperience: 3.0,
    education: ["Bachelor's Degree in Computer Science, Cairo University"],
    certifications: [],
    skills: ["Java", "C++", "SQL", "MySQL"],
    experiences: [
      {
        title: "Software Engineer",
        company: "Nile Systems",
        startDate: "2021-11",
        endDate: "Present",
        description:
          "Built backend services in Java and C++. Wrote SQL queries against MySQL. No Python, ETL, AWS, or Spark experience — not a data engineering background.",
      },
    ],
  },
  {
    name: "Isabella Costa",
    email: "isabella.costa.demo@example.com",
    phone: "+1 555-010-0020",
    location: "Lisbon, Portugal",
    linkedinUrl: "https://linkedin.com/in/isabella-costa-demo",
    currentRole: "Data Engineer",
    totalYearsExperience: 4.7,
    education: ["Master's Degree in Data Engineering, University of Lisbon"],
    certifications: ["AWS Certified Data Analytics – Specialty"],
    skills: ["Python", "SQL", "AWS", "Apache Spark", "ETL", "Apache Airflow", "Databricks"],
    experiences: [
      {
        title: "Data Engineer",
        company: "Tagus Data Systems",
        startDate: "2020-10",
        endDate: "Present",
        description:
          "Built and optimized ETL pipelines using Spark on Databricks and AWS, orchestrated in Airflow. Reduced monthly compute cost by 20% through job tuning.",
      },
    ],
  },
];
