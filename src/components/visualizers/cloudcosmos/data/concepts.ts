export type ConceptCategory =
  | 'Cloud Fundamentals'
  | 'Networking & Traffic'
  | 'Compute & Scaling'
  | 'Storage & Databases'
  | 'Reliability & Availability'
  | 'Failure & Recovery'
  | 'Performance & Cost';

export type ChapterId =
  | 'foundations'
  | 'networking'
  | 'compute'
  | 'data'
  | 'reliability'
  | 'performance';

export type ConceptDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export type ConceptVisualizerKey =
  | 'cloud-computing'
  | 'regions-azs'
  | 'vpc'
  | 'subnets'
  | 'gateways'
  | 'load-balancer'
  | 'horizontal-scaling'
  | 'vertical-scaling'
  | 'autoscaling'
  | 'stateless-stateful'
  | 'sessions'
  | 'rds'
  | 'nosql'
  | 's3'
  | 'read-replicas'
  | 'sharding'
  | 'health-checks'
  | 'ha'
  | 'fault-tolerance'
  | 'multi-az'
  | 'multi-region'
  | 'dr'
  | 'event-driven'
  | 'queues'
  | 'caching'
  | 'async-processing'
  | 'latency-consistency'
  | 'cost-performance'
  | 'architecture-style';

export interface ConceptStep {
  title: string;
  detail: string;
}

export interface ConceptFailureMode {
  symptom: string;
  cause: string;
  fix: string;
}

export interface ConceptKeyTerm {
  term: string;
  definition: string;
}

export interface ConceptQuiz {
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface ConceptSnippet {
  label: string;
  language: string;
  code: string;
}

export interface Concept {
  id: string;
  title: string;
  category: ConceptCategory;
  chapter: ChapterId;
  difficulty: ConceptDifficulty;
  minutes: number;
  tags: string[];
  awsService: string;
  shortDefinition: string;
  content: string;
  whyItMatters: string;
  howItWorks: ConceptStep[];
  snippet: ConceptSnippet;
  misconceptions: string[];
  tradeoffs: string[];
  failureModes: ConceptFailureMode[];
  keyTerms: ConceptKeyTerm[];
  quiz: ConceptQuiz;
  interview: { question: string; answer: string };
  related: string[];
  visualizer: ConceptVisualizerKey;
  labHint: string;
}

export interface ConceptChapter {
  id: ChapterId;
  number: number;
  label: string;
  title: string;
  summary: string;
  objective: string;
  gate: ConceptQuiz;
}

export const CONCEPT_CATEGORIES: ConceptCategory[] = [
  'Cloud Fundamentals',
  'Networking & Traffic',
  'Compute & Scaling',
  'Storage & Databases',
  'Reliability & Availability',
  'Failure & Recovery',
  'Performance & Cost',
];

export const CONCEPT_CHAPTERS: ConceptChapter[] = [
  {
    id: 'foundations',
    number: 1,
    label: 'Chapter 01',
    title: 'Cloud Foundations & Global Infrastructure',
    summary:
      'Why renting elastic infrastructure changes engineering economics, and how Regions, Availability Zones, and edge locations fit together.',
    objective:
      'Explain the cloud operating model and pick the right geographic blast radius for a workload.',
    gate: {
      question:
        'A workload must survive the complete loss of one data center. What is the smallest AWS geographic unit that gives you that isolation?',
      options: [
        'A single Availability Zone',
        'Multiple Availability Zones inside one Region',
        'A single edge location',
        'One public subnet',
      ],
      answer: 1,
      explanation:
        'Availability Zones are isolated data centers inside a Region. Spreading resources across at least two AZs removes a single data-center failure from your blast radius.',
    },
  },
  {
    id: 'networking',
    number: 2,
    label: 'Chapter 02',
    title: 'Networking & Traffic',
    summary:
      'Shape the network boundary with VPCs and subnets, then route requests safely through Internet and NAT Gateways and a load balancer.',
    objective:
      'Design a public/private subnet layout and explain how a request reaches an application without exposing its database.',
    gate: {
      question:
        'Instances in a private subnet need outbound package updates but must never accept inbound connections from the internet. What do you attach to the private subnet route table?',
      options: [
        'A route to the Internet Gateway',
        'A route to a NAT Gateway placed in a public subnet',
        'A public IP address on each instance',
        'A second VPC peering connection',
      ],
      answer: 1,
      explanation:
        'The private subnet routes 0.0.0.0/0 to a NAT Gateway in a public subnet. The NAT Gateway has a public IP and forwards return traffic, while inbound connections from the internet cannot initiate to private instances.',
    },
  },
  {
    id: 'compute',
    number: 3,
    label: 'Chapter 03',
    title: 'Compute & Scaling',
    summary:
      'Compare scaling out with scaling up, then automate capacity with Auto Scaling Groups and keep nodes replaceable by pushing state out of the compute tier.',
    objective:
      'Make a stateless service elastic, self-healing, and safe to scale behind a load balancer.',
    gate: {
      question:
        'A stateless API behind an Application Load Balancer faces unpredictable traffic spikes. Which design gives the best elasticity and self-healing?',
      options: [
        'One large instance that you resize during incidents',
        'An Auto Scaling Group across multiple AZs with ELB health checks and target tracking',
        'A single instance in one AZ with a larger EBS volume',
        'Manual deployment of a second instance when users complain',
      ],
      answer: 1,
      explanation:
        'An Auto Scaling Group spreads capacity across AZs, replaces unhealthy instances, and adds or removes instances as a metric such as average CPU crosses the target.',
    },
  },
  {
    id: 'data',
    number: 4,
    label: 'Chapter 04',
    title: 'Storage & Databases',
    summary:
      'Choose the right data store for the job, then scale reads with replicas and caching before splitting writes with sharding.',
    objective:
      'Select between relational, key-value, and object storage and reason about read scaling, replication lag, and partition keys.',
    gate: {
      question:
        'A read-heavy relational application is overwhelming its single database primary. What is the lowest-friction first step?',
      options: [
        'Rewrite the application around sharding immediately',
        'Add read replicas and a caching layer for repeated reads',
        'Move all writes to DynamoDB without a migration plan',
        'Increase the instance count of the application tier only',
      ],
      answer: 1,
      explanation:
        'Read replicas offload read traffic without changing the data model. A cache absorbs repeated reads. Sharding adds major application complexity and is usually a later step.',
    },
  },
  {
    id: 'reliability',
    number: 5,
    label: 'Chapter 05',
    title: 'Reliability & Recovery',
    summary:
      'Turn redundancy into real resilience: health checks, Multi-AZ patterns, fault tolerance, global multi-Region design, disaster recovery, event-driven decoupling, and queues.',
    objective:
      'Reason about failure domains, RTO/RPO trade-offs, and how to keep a system serving or recovering when components fail.',
    gate: {
      question:
        'A business requires an RTO of about 15 minutes and an RPO of a few minutes at a moderate cost. Which disaster recovery strategy fits best?',
      options: [
        'Backup and restore from nightly snapshots',
        'Warm standby with a scaled-down copy of the stack running in a second Region',
        'Pilot light with only infrastructure templates stored offline',
        'No DR plan because Multi-AZ already survives Regions',
      ],
      answer: 1,
      explanation:
        'Warm standby keeps a smaller but live copy of the workload running, so traffic can shift and capacity can scale within minutes. Multi-AZ protects against data-center failure, not a whole Region.',
    },
  },
  {
    id: 'performance',
    number: 6,
    label: 'Chapter 06',
    title: 'Performance, Cost & Architecture',
    summary:
      'Balance speed, freshness, and spend with caching layers, asynchronous work, consistency trade-offs, cost-aware sizing, and the monolith-to-microservices spectrum.',
    objective:
      'Evaluate performance and cost trade-offs like an architect and communicate them with measurable reasoning.',
    gate: {
      question:
        'Which risk increases when you add an in-memory cache in front of a database?',
      options: [
        'The database suddenly loses all its data',
        'Clients may read stale data until the cache entry expires or is invalidated',
        'The load balancer stops performing health checks',
        'Writes become impossible without a second cache',
      ],
      answer: 1,
      explanation:
        'A cache is a copy. Until a TTL expires or an invalidation event refreshes the entry, readers can see older data. Cache-aside, write-through, and short TTLs are ways to manage that freshness window.',
    },
  },
];

export const concepts: Concept[] = [
  // ---------------------------------------------------------------------------
  // Chapter 1 — Foundations
  // ---------------------------------------------------------------------------
  {
    id: 'cloud-computing',
    title: 'What is Cloud Computing',
    category: 'Cloud Fundamentals',
    chapter: 'foundations',
    difficulty: 'Beginner',
    minutes: 6,
    tags: ['fundamentals', 'elasticity', 'opex'],
    awsService: 'AWS Global Infrastructure',
    shortDefinition:
      'On-demand delivery of compute, storage, networking, and databases over the internet with pay-as-you-go pricing.',
    content:
      'Cloud computing replaces capital purchases with an API-driven pool of shared infrastructure. You stop forecasting hardware years ahead and instead provision capacity in minutes, scale it automatically, and pay for what you consume. The cloud provider owns the physical data centers; you own the architecture, security boundaries, and cost decisions.',
    whyItMatters:
      'It changes the unit of engineering from buying servers to designing elastic, failure-aware systems. That shift makes experimentation cheap and makes architecture decisions directly visible on the monthly bill.',
    howItWorks: [
      {
        title: 'Abstract the physical hardware',
        detail:
          'Virtualization turns CPU, memory, disk, and network into virtual resources that providers schedule onto shared data-center hardware.',
      },
      {
        title: 'Expose capacity through APIs',
        detail:
          'Every resource is created and changed with an API call or infrastructure-as-code tool, which makes environments repeatable and automatable.',
      },
      {
        title: 'Pool demand across many customers',
        detail:
          'Massive shared utilization drives economies of scale and lets a single workload burst well beyond its baseline capacity.',
      },
      {
        title: 'Meter usage and scale on demand',
        detail:
          'Billing is usage-based, so elasticity is an economic decision: add capacity when revenue or user experience justifies it, then release it.',
      },
    ],
    snippet: {
      label: 'Launch a virtual server with the AWS CLI',
      language: 'bash',
      code: `aws ec2 run-instances \\
  --image-id ami-0abcdef1234567890 \\
  --instance-type t3.micro \\
  --count 1 \\
  --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=web-01}]'`,
    },
    misconceptions: [
      'The cloud is just someone else\'s computer. In practice it is a massive orchestration layer of APIs, automation, and shared capacity.',
      'The cloud is always cheaper. It trades capital expense for variable expense and speed; poorly managed usage can absolutely cost more.',
    ],
    tradeoffs: [
      'Agility and elasticity vs. control over physical hardware',
      'Variable usage-based pricing vs. predictable capital expense',
    ],
    failureModes: [
      {
        symptom: 'The cloud bill spikes after a busy week',
        cause: 'Autoscaling is missing or resources are left running after traffic falls.',
        fix: 'Add budget alarms, tag every resource by owner, and automate stop/scale-in policies.',
      },
      {
        symptom: 'A new environment takes days to provision',
        cause: 'Resources are created manually instead of through repeatable infrastructure as code.',
        fix: 'Codify the environment in Terraform or CloudFormation and review changes like application code.',
      },
    ],
    keyTerms: [
      {
        term: 'Elasticity',
        definition: 'The ability to add or remove capacity quickly as demand changes.',
      },
      {
        term: 'OpEx',
        definition: 'Ongoing operational spend such as hourly usage, instead of upfront capital expense.',
      },
      {
        term: 'Shared responsibility',
        definition: 'The provider secures the cloud itself; you secure what you put in it.',
      },
    ],
    quiz: {
      question: 'What is the primary economic benefit of cloud elasticity?',
      options: [
        'You never pay for idle resources again under any circumstances',
        'You can match capacity to demand and pay for usage as it changes',
        'Physical servers become free for the provider',
        'Security becomes entirely the provider\'s responsibility',
      ],
      answer: 1,
      explanation:
        'Elasticity lets capacity follow demand, converting upfront guesses into variable operational spend. It is not automatic savings — idle resources still cost money until you scale them down.',
    },
    interview: {
      question: 'When would you argue against moving a workload to the cloud?',
      answer:
        'When predictable, flat, high-utilization demand, strict data-sovereignty constraints, or latency-sensitive hardware integration make the variable-cost model and shared responsibility boundary a poor fit. The decision is an economics and risk calculation, not a default.',
    },
    related: ['regions-azs', 'horizontal-scaling', 'cost-performance'],
    visualizer: 'cloud-computing',
    labHint:
      'In the Cloud Lab, watch fleet capacity change as you deploy instances and adjust traffic.',
  },
  {
    id: 'regions-azs',
    title: 'Regions & Availability Zones',
    category: 'Cloud Fundamentals',
    chapter: 'foundations',
    difficulty: 'Beginner',
    minutes: 7,
    tags: ['global', 'availability', 'failure-domains'],
    awsService: 'Regions + Availability Zones + Edge Locations',
    shortDefinition:
      'Geographic Regions contain multiple isolated Availability Zones; edge locations bring content closer to global users.',
    content:
      'A Region is a geographic area such as us-east-1 with multiple Availability Zones. An AZ is one or more discrete data centers with independent power, cooling, and networking, close enough to replicate synchronously but isolated enough to fail separately. Edge locations are a much larger CDN footprint optimized for latency, not for running your primary compute.',
    whyItMatters:
      'Every resilience decision starts with the blast radius you are trying to survive. Picking AZs inside one Region protects against a data-center failure; multiple Regions also protect against regional disasters and bring data closer to distant users.',
    howItWorks: [
      {
        title: 'Pick a Region for latency and compliance',
        detail:
          'Users, data-residency laws, service availability, and price all influence which Region hosts the workload.',
      },
      {
        title: 'Spread across at least two AZs',
        detail:
          'Stateless compute, load balancers, and databases are deployed across AZs so one data-center failure is survivable.',
      },
      {
        title: 'Replicate within the Region by default',
        detail:
          'Same-Region AZ-to-AZ links are low-latency enough for synchronous replication and automatic failover.',
      },
      {
        title: 'Push content to the edge',
        detail:
          'CloudFront and edge locations cache content and terminate TLS near users while origin stays in your chosen Region.',
      },
    ],
    snippet: {
      label: 'List the Availability Zones in a Region',
      language: 'bash',
      code: `aws ec2 describe-availability-zones \\
  --region us-east-1 \\
  --query 'AvailabilityZones[].{Zone:ZoneName,State:ZoneState,Type:ZoneType}'`,
    },
    misconceptions: [
      'A Region is just one data center. A Region contains three or more independent AZs.',
      'Multi-AZ is the same as Multi-Region. Multi-AZ survives a data center; Multi-Region survives a regional event and serves global users.',
    ],
    tradeoffs: [
      'High availability across AZs vs. cross-AZ data transfer cost',
      'Global reach across Regions vs. replication latency and complexity',
    ],
    failureModes: [
      {
        symptom: 'An application stays down even though other AZs are healthy',
        cause: 'All instances, or a single-instance database, were placed in one AZ.',
        fix: 'Deploy instances through an Auto Scaling Group across multiple subnets and enable Multi-AZ on managed databases.',
      },
      {
        symptom: 'Users in Europe see slow responses from a US Region',
        cause: 'Requests cross an ocean because there is no regional or edge presence.',
        fix: 'Cache static content with CloudFront and add a read replica or second deployment closer to those users.',
      },
    ],
    keyTerms: [
      {
        term: 'Availability Zone',
        definition: 'An isolated set of data centers inside a Region with independent infrastructure.',
      },
      {
        term: 'Edge location',
        definition: 'A CloudFront point of presence used to cache content and reduce latency.',
      },
      {
        term: 'Blast radius',
        definition: 'The scope of impact when a component or failure domain goes down.',
      },
    ],
    quiz: {
      question: 'Why does AWS recommend spreading production instances across multiple AZs in one Region?',
      options: [
        'Because an AZ cannot run more than one instance',
        'To survive the failure of one isolated data-center facility while keeping latency low',
        'Because cross-AZ traffic is free and automatically encrypted',
        'To reduce the total number of instances needed',
      ],
      answer: 1,
      explanation:
        'AZs are isolated failure domains with low-latency links between them. Spreading across AZs protects against a facility outage without the complexity of cross-Region replication.',
    },
    interview: {
      question: 'How do you explain the difference between Multi-AZ and Multi-Region?',
      answer:
        'Multi-AZ places copies across isolated data centers within one Region for high availability and synchronous failover. Multi-Region places copies across geographic Regions for disaster recovery, global latency, and residency; it introduces replication lag and much harder consistency problems.',
    },
    related: ['multi-az-arch', 'multi-region-arch', 'high-availability'],
    visualizer: 'regions-azs',
    labHint:
      'In the Cloud Lab, toggle an Availability Zone offline and watch the remaining zones carry the load.',
  },

  // ---------------------------------------------------------------------------
  // Chapter 2 — Networking
  // ---------------------------------------------------------------------------
  {
    id: 'vpc-concepts',
    title: 'Virtual Private Cloud (VPC)',
    category: 'Networking & Traffic',
    chapter: 'networking',
    difficulty: 'Beginner',
    minutes: 8,
    tags: ['network', 'isolation', 'cidr'],
    awsService: 'Amazon VPC',
    shortDefinition:
      'A logically isolated virtual network where you control IP address ranges, subnets, route tables, and gateways.',
    content:
      'A VPC is your private network boundary inside an AWS Region. You choose a CIDR block such as 10.0.0.0/16 and slice it into subnets across AZs. Subnets are public or private based on their route table, and traffic can only cross the boundary through gateways, peering, VPN, or endpoints you explicitly configure.',
    whyItMatters:
      'The VPC is the foundation every other network decision sits on: subnet sizing, security groups, NAT costs, and whether your databases are reachable from the internet. A well-designed VPC makes least-privilege networking natural instead of bolted on.',
    howItWorks: [
      {
        title: 'Choose a non-overlapping CIDR range',
        detail:
          'Pick a /16 such as 10.0.0.0/16, leave room for growth, and avoid overlaps with on-premises or peered networks.',
      },
      {
        title: 'Carve subnets per AZ',
        detail:
          'Split the range into public, private, and data subnets in each Availability Zone you use.',
      },
      {
        title: 'Attach route tables',
        detail:
          'Subnets follow their route table: public subnets route to an Internet Gateway; private subnets route outbound traffic through NAT.',
      },
      {
        title: 'Control traffic with security groups and NACLs',
        detail:
          'Security groups are stateful, instance-level firewalls; network ACLs are stateless and guard the subnet boundary.',
      },
    ],
    snippet: {
      label: 'Create a VPC with DNS support enabled',
      language: 'bash',
      code: `aws ec2 create-vpc \\
  --cidr-block 10.0.0.0/16 \\
  --tag-specifications 'ResourceType=vpc,Tags=[{Key=Name,Value=prod-vpc}]'

aws ec2 modify-vpc-attribute --vpc-id vpc-0abc123 --enable-dns-hostnames`,
    },
    misconceptions: [
      'A VPC is a physical network. It is a software-defined boundary inside shared AWS networking infrastructure.',
      'Everything in a VPC is automatically isolated from the internet. Public subnets and NAT routes can expose or forward traffic; isolation comes from configuration.',
    ],
    tradeoffs: [
      'Strong isolation vs. more gateways, endpoints, and routing to operate',
      'Large CIDR blocks for growth vs. careful allocation across accounts and regions',
    ],
    failureModes: [
      {
        symptom: 'Instances in a new subnet cannot reach the internet',
        cause: 'The subnet has no route to an Internet Gateway or NAT Gateway, or the instance has no public IP.',
        fix: 'Verify the subnet association, route table entries, and gateway attachments before debugging the app.',
      },
      {
        symptom: 'Two VPCs cannot communicate after a migration',
        cause: 'Their CIDR blocks overlap, making peering or transit routing impossible to disambiguate.',
        fix: 'Plan non-overlapping IP address ranges for every VPC and on-premises network before creating resources.',
      },
    ],
    keyTerms: [
      {
        term: 'CIDR block',
        definition: 'Notation such as 10.0.0.0/16 describing an IP address range.',
      },
      {
        term: 'Security group',
        definition: 'A stateful virtual firewall applied to instances or ENIs.',
      },
      {
        term: 'VPC endpoint',
        definition: 'A private connection to an AWS service that bypasses the public internet.',
      },
    ],
    quiz: {
      question: 'What determines whether a subnet is considered public in AWS?',
      options: [
        'The subnet name',
        'Its route table has a route to an Internet Gateway',
        'It contains an EC2 instance',
        'It is in us-east-1',
      ],
      answer: 1,
      explanation:
        'A subnet is public when its route table has a route to an Internet Gateway (and resources have public IPs where needed). The name is just a label.',
    },
    interview: {
      question: 'How would you design a three-tier VPC for a web application?',
      answer:
        'Use public subnets in at least two AZs for load balancers and NAT Gateways; private application subnets for app instances; and private data subnets for databases. Use security group references so the app only accepts traffic from the load balancer and the database only accepts traffic from the app.',
    },
    related: ['subnets', 'igw-vs-nat', 'load-balancers'],
    visualizer: 'vpc',
    labHint:
      'The Cloud Lab models a simplified network; imagine each instance slot inside a private subnet behind the load balancer.',
  },
  {
    id: 'subnets',
    title: 'Subnets',
    category: 'Networking & Traffic',
    chapter: 'networking',
    difficulty: 'Beginner',
    minutes: 7,
    tags: ['network', 'routing', 'availability-zones'],
    awsService: 'VPC Subnets',
    shortDefinition:
      'Ranges of IP addresses inside one Availability Zone, grouped by routing and security needs.',
    content:
      'A subnet belongs to exactly one Availability Zone and one VPC CIDR slice. Public subnets route to an Internet Gateway so internet clients can reach resources with public IPs. Private subnets have no inbound internet route and are where application servers, workers, and databases usually live; they can still reach out through NAT if needed.',
    whyItMatters:
      'Subnets define your security tiers and your AZ spread. Putting a database in a private subnet and load balancers in public subnets prevents direct internet reachability and gives you clean security-group boundaries.',
    howItWorks: [
      {
        title: 'Slice the VPC CIDR',
        detail:
          'Allocate smaller blocks such as /24 for public, private app, and private data subnets in each AZ.',
      },
      {
        title: 'Place each subnet in one AZ',
        detail:
          'A subnet cannot span AZs, so create one copy per AZ for every tier that must be highly available.',
      },
      {
        title: 'Associate route tables',
        detail:
          'Public subnets route 0.0.0.0/0 to the Internet Gateway; private subnets route outbound traffic through a NAT Gateway if needed.',
      },
      {
        title: 'Let the load balancer choose subnets',
        detail:
          'ALB/NLB nodes live in the subnets you select; application targets stay in private subnets behind them.',
      },
    ],
    snippet: {
      label: 'Create one private application subnet in us-east-1a',
      language: 'bash',
      code: `aws ec2 create-subnet \\
  --vpc-id vpc-0abc123 \\
  --cidr-block 10.0.11.0/24 \\
  --availability-zone us-east-1a \\
  --tag-specifications 'ResourceType=subnet,Tags=[{Key=Name,Value=app-private-1a}]'`,
    },
    misconceptions: [
      'A subnet can span multiple AZs. It is always tied to a single Availability Zone.',
      'Private subnets have no internet connectivity at all. They can initiate outbound traffic through NAT while blocking inbound connections.',
    ],
    tradeoffs: [
      'Security through private subnets vs. extra NAT Gateway cost and routing complexity',
      'Larger subnets for fewer IP conflicts vs. tighter CIDR planning',
    ],
    failureModes: [
      {
        symptom: 'An ALB reports that at least two subnets in different AZs are required',
        cause: 'Only one subnet, or two subnets in the same AZ, were selected during creation.',
        fix: 'Create public subnets in at least two AZs and attach both to the load balancer.',
      },
      {
        symptom: 'New instances fail to launch with insufficient IP addresses',
        cause: 'A subnet ran out of free IPs because large workloads share a tiny /28 block.',
        fix: 'Size subnets for peak instance count plus load-balancer and replacement headroom, and monitor free IPs.',
      },
    ],
    keyTerms: [
      {
        term: 'Public subnet',
        definition: 'A subnet whose route table reaches an Internet Gateway.',
      },
      {
        term: 'Private subnet',
        definition: 'A subnet with no direct inbound route from the internet.',
      },
      {
        term: 'Route table',
        definition: 'A set of rules deciding where network traffic from a subnet is sent.',
      },
    ],
    quiz: {
      question: 'How many Availability Zones can one subnet span?',
      options: ['Exactly one', 'Two', 'Three', 'All AZs in the Region'],
      answer: 0,
      explanation:
        'A subnet is created inside a single Availability Zone. To spread resources across AZs you create separate subnets in each AZ.',
    },
    interview: {
      question: 'Why are databases placed in private data subnets instead of public subnets?',
      answer:
        'Private subnets remove direct internet reachability and force database traffic through tightly scoped security groups, usually referencing only the application security group. That shrinks the attack surface and supports least-privilege networking.',
    },
    related: ['vpc-concepts', 'igw-vs-nat', 'multi-az-arch'],
    visualizer: 'subnets',
    labHint:
      'Instances in the Cloud Lab act like private-subnet targets; the Edge Balancer is the only public entry point.',
  },
  {
    id: 'igw-vs-nat',
    title: 'Internet Gateway vs NAT',
    category: 'Networking & Traffic',
    chapter: 'networking',
    difficulty: 'Intermediate',
    minutes: 7,
    tags: ['gateways', 'egress', 'nat'],
    awsService: 'Internet Gateway + NAT Gateway',
    shortDefinition:
      'An Internet Gateway gives bidirectional public access; a NAT Gateway lets private resources initiate outbound connections only.',
    content:
      'An Internet Gateway attaches to a VPC and routes traffic between the internet and resources that have public IP addresses or public-facing load balancers. A NAT Gateway sits in a public subnet with an Elastic IP and lets instances in private subnets initiate outbound connections for updates or third-party APIs, while preventing the internet from starting connections to them.',
    whyItMatters:
      'This pair is the core of a secure egress design. Use an Internet Gateway only where inbound public traffic is intentional, and use NAT for private instances that need outbound access without becoming discoverable.',
    howItWorks: [
      {
        title: 'Route public subnets to the Internet Gateway',
        detail:
          'A default route 0.0.0.0/0 pointing at the IGW makes resources with public IPs reachable in both directions.',
      },
      {
        title: 'Place a NAT Gateway in a public subnet',
        detail:
          'The NAT Gateway needs a public subnet route to the IGW and an Elastic IP so outsourced traffic can return.',
      },
      {
        title: 'Route private subnets to the NAT Gateway',
        detail:
          'Private instances send internet-bound traffic to NAT; the NAT translates the source address and tracks the connection.',
      },
      {
        title: 'Add VPC endpoints for AWS services',
        detail:
          'S3, DynamoDB, and many AWS APIs can be reached through private endpoints without NAT data-processing charges.',
      },
    ],
    snippet: {
      label: 'Create a NAT Gateway in a public subnet',
      language: 'bash',
      code: `aws ec2 create-nat-gateway \\
  --subnet-id subnet-public-1a \\
  --allocation-id eipalloc-0abc123 \\
  --connectivity-type public \\
  --tag-specifications 'ResourceType=natgateway,Tags=[{Key=Name,Value=prod-nat-1a}]'`,
    },
    misconceptions: [
      'An Internet Gateway and a NAT Gateway are interchangeable. They serve opposite directions and different trust levels.',
      'NAT is used for public-facing instances. Public instances use an Internet Gateway and public IPs; NAT is for private-subnet egress.',
    ],
    tradeoffs: [
      'Bidirectional public reachability (IGW) vs. outbound-only egress (NAT)',
      'NAT convenience vs. hourly and per-GB data-processing charges',
    ],
    failureModes: [
      {
        symptom: 'Private instances time out calling an external API',
        cause: 'The private subnet route table does not point to a NAT Gateway, or the NAT is in a subnet without an IGW route.',
        fix: 'Check both route tables: private subnet to NAT, public NAT subnet to Internet Gateway, and confirm the NAT state is available.',
      },
      {
        symptom: 'The monthly bill has a large surprise NAT line item',
        cause: 'High-volume traffic to S3 or container registries is flowing through NAT instead of private endpoints.',
        fix: 'Add gateway endpoints for S3 and DynamoDB and interface endpoints for other heavily used AWS services.',
      },
    ],
    keyTerms: [
      {
        term: 'Internet Gateway',
        definition: 'A horizontally scaled VPC component that connects public subnets to the internet.',
      },
      {
        term: 'NAT Gateway',
        definition: 'A managed service translating outbound traffic from private subnets.',
      },
      {
        term: 'Egress',
        definition: 'Traffic leaving a private network toward the internet or another network.',
      },
    ],
    quiz: {
      question: 'Which component allows a private-subnet instance to download OS updates without accepting inbound connections?',
      options: ['Internet Gateway', 'NAT Gateway', 'Security group only', 'Another public subnet'],
      answer: 1,
      explanation:
        'A NAT Gateway translates outbound-only connections from private instances and blocks unsolicited inbound connections from the internet.',
    },
    interview: {
      question: 'How can you reduce NAT Gateway costs for AWS service traffic?',
      answer:
        'Use VPC gateway endpoints for S3 and DynamoDB, interface endpoints or PrivateLink for other services, and place workloads that need heavy egress in the same Region and AZ where practical. Keep only true internet-bound traffic on NAT.',
    },
    related: ['subnets', 'vpc-concepts', 'cost-performance'],
    visualizer: 'gateways',
    labHint:
      'Treat the Edge Balancer as your controlled public entry point and the private fleet as egress-only behind it.',
  },
  {
    id: 'load-balancers',
    title: 'Load Balancers',
    category: 'Networking & Traffic',
    chapter: 'networking',
    difficulty: 'Intermediate',
    minutes: 8,
    tags: ['traffic', 'health', 'alb', 'nlb'],
    awsService: 'Elastic Load Balancing (ALB / NLB)',
    shortDefinition:
      'Managed entry points that distribute incoming traffic across healthy targets in multiple Availability Zones.',
    content:
      'A load balancer is a managed reverse proxy that listens on ports, terminates TLS where configured, checks target health, and routes requests to healthy instances or IP targets. Application Load Balancers work at HTTP/HTTPS layer 7 with host and path rules; Network Load Balancers handle layer 4 TCP/UDP at very high throughput and low latency.',
    whyItMatters:
      'It decouples users from individual servers. Instances can fail, deploy, or scale without clients learning their addresses, and health checks automatically remove unhealthy targets from rotation.',
    howItWorks: [
      {
        title: 'Register targets in multiple AZs',
        detail:
          'An ALB spans the subnets you choose and forwards to healthy targets in all of them, giving it built-in AZ redundancy.',
      },
      {
        title: 'Run health checks',
        detail:
          'The balancer probes a path such as /healthz on each target; repeated failures mark the target unhealthy and stop new traffic.',
      },
      {
        title: 'Choose a routing algorithm',
        detail:
          'ALB uses round robin by default; NLB supports flow hashing. Sticky sessions can pin a client to one target when needed.',
      },
      {
        title: 'Scale the balancer automatically',
        detail:
          'Managed load balancers scale their own capacity; pre-warming is largely unnecessary but connection reuse still matters.',
      },
    ],
    snippet: {
      label: 'Point target-group health checks at /healthz',
      language: 'bash',
      code: `aws elbv2 modify-target-group \\
  --target-group-arn arn:aws:elasticloadbalancing:us-east-1:123456789012:targetgroup/api/abc123 \\
  --health-check-path /healthz \\
  --health-check-interval-seconds 10 \\
  --healthy-threshold-count 2 \\
  --unhealthy-threshold-count 3`,
    },
    misconceptions: [
      'Load balancers only distribute traffic. They also perform health checks, TLS termination, access logging, and routing.',
      'A load balancer is a single point of failure. Managed load balancers span Availability Zones and scale behind the scenes.',
    ],
    tradeoffs: [
      'Sticky sessions improve affinity vs. even load distribution',
      'Layer 7 routing flexibility vs. layer 4 raw throughput and latency',
    ],
    failureModes: [
      {
        symptom: 'An instance stays marked unhealthy even though the app is running',
        cause: 'The health-check path returns an error, times out, or a security group blocks the balancer.',
        fix: 'Curl the exact path on the instance, check the port, and allow traffic from the load balancer security group.',
      },
      {
        symptom: 'All traffic lands on a single instance after scaling out',
        cause: 'Long-lived connections or sticky sessions keep clients pinned to the old target.',
        fix: 'Use keep-alive friendly clients, verify target-group stickiness settings, and prefer stateless session storage.',
      },
    ],
    keyTerms: [
      {
        term: 'Target group',
        definition: 'A logical group of backends that a load balancer routes to and health-checks.',
      },
      {
        term: 'Health check',
        definition: 'A periodic request that verifies a target can serve traffic.',
      },
      {
        term: 'Cross-zone balancing',
        definition: 'An ALB behavior that distributes traffic evenly across all registered targets regardless of AZ.',
      },
    ],
    quiz: {
      question: 'What happens when a target fails its load balancer health check?',
      options: [
        'The load balancer terminates the instance automatically in every case',
        'The load balancer stops sending new traffic to that target until it becomes healthy again',
        'The load balancer sends all traffic to that target to help it recover',
        'The VPC route table is deleted',
      ],
      answer: 1,
      explanation:
        'A failed health check removes the target from rotation. Replacement or restart is handled separately by an Auto Scaling Group or your deployment tooling.',
    },
    interview: {
      question: 'When would you choose an NLB over an ALB?',
      answer:
        'Choose NLB for extreme throughput, very low latency, non-HTTP protocols, static IP requirements, or preserving source IP addresses. Choose ALB for HTTP/HTTPS applications that benefit from path/host routing, redirects, and simple target health checks.',
    },
    related: ['health-checks', 'horizontal-scaling', 'asg-concept'],
    visualizer: 'load-balancer',
    labHint:
      'In the Cloud Lab, the Edge Balancer forwards requests only to healthy instances.',
  },

  // ---------------------------------------------------------------------------
  // Chapter 3 — Compute & Scaling
  // ---------------------------------------------------------------------------
  {
    id: 'horizontal-scaling',
    title: 'Horizontal Scaling',
    category: 'Compute & Scaling',
    chapter: 'compute',
    difficulty: 'Beginner',
    minutes: 7,
    tags: ['scaling', 'elasticity', 'fleet'],
    awsService: 'Amazon EC2 + Auto Scaling',
    shortDefinition:
      'Adding more machines to a pool so capacity grows linearly and failures affect only a fraction of the fleet.',
    content:
      'Horizontal scaling, or scaling out, adds more instances behind a load balancer instead of making one machine larger. Because work is spread across many small units, capacity can grow almost without bound and a failed node removes only part of the pool. It works best when the application tier is stateless or stores session state externally.',
    whyItMatters:
      'Horizontal scaling is how cloud applications absorb spikes and survive instance failures. It turns capacity into a knob you can automate and makes rolling deployments safe.',
    howItWorks: [
      {
        title: 'Make the service replaceable',
        detail:
          'Push session state to Redis or tokens and keep files in S3 so any instance can serve any request.',
      },
      {
        title: 'Put a load balancer in front',
        detail:
          'Clients connect to a stable endpoint while the balancer distributes traffic across healthy instances.',
      },
      {
        title: 'Define a scaling signal',
        detail:
          'Use average CPU, request count per target, or queue depth to decide when more capacity is needed.',
      },
      {
        title: 'Automate add and remove',
        detail:
          'An Auto Scaling Group launches instances during high load and terminates them during low load, within min and max bounds.',
      },
    ],
    snippet: {
      label: 'Increase desired capacity of a fleet',
      language: 'bash',
      code: `aws autoscaling set-desired-capacity \\
  --auto-scaling-group-name web-asg \\
  --desired-capacity 4 \\
  --honor-cooldown`,
    },
    misconceptions: [
      'Scaling out is always better than scaling up. For a single legacy database or tiny workload, vertical scaling can be simpler and cheaper.',
      'Scaling happens instantly. New instances still need boot time, health checks, and warm-up before serving full traffic.',
    ],
    tradeoffs: [
      'Elastic capacity and fault isolation vs. distributed complexity and orchestration overhead',
      'Many small instances vs. fewer larger instances with lower per-unit overhead',
    ],
    failureModes: [
      {
        symptom: 'Adding instances makes performance worse',
        cause: 'The application keeps sessions or uploaded files on local disk, so users lose state when routed elsewhere.',
        fix: 'Externalize session and file storage, or enable sticky sessions temporarily while refactoring.',
      },
      {
        symptom: 'Users see errors during a traffic spike despite scaling out',
        cause: 'New instances are still initializing while the existing fleet is already saturated.',
        fix: 'Scale earlier with a lower target, add warm pools, and ensure fast health-check intervals.',
      },
    ],
    keyTerms: [
      {
        term: 'Scale out',
        definition: 'Adding more instances to increase total capacity.',
      },
      {
        term: 'Stateless service',
        definition: 'A service whose instances keep no request-to-request session state.',
      },
      {
        term: 'Warm-up',
        definition: 'Time needed for a new instance to initialize before it can serve at full capacity.',
      },
    ],
    quiz: {
      question: 'What prerequisite most enables clean horizontal scaling of an application tier?',
      options: [
        'Storing uploaded files on each instance\'s local disk',
        'Keeping session state in local memory',
        'Making instances stateless and externalizing shared state',
        'Using one very large instance',
      ],
      answer: 2,
      explanation:
        'Stateless instances can be added, removed, or replaced freely because any node can handle any request. Shared state lives in a database, cache, or object store.',
    },
    interview: {
      question: 'Why is horizontal scaling usually harder for relational databases than for web servers?',
      answer:
        'Web servers are typically stateless and can be duplicated behind a load balancer. Relational databases hold shared mutable state and enforce transactions, so adding nodes requires replication, failover, or sharding and introduces consistency and routing complexity.',
    },
    related: ['asg-concept', 'stateless-stateful', 'load-balancers'],
    visualizer: 'horizontal-scaling',
    labHint:
      'In the Cloud Lab, trigger a traffic surge and enable Auto Scaling to watch the fleet grow.',
  },
  {
    id: 'vertical-scaling',
    title: 'Vertical Scaling',
    category: 'Compute & Scaling',
    chapter: 'compute',
    difficulty: 'Beginner',
    minutes: 6,
    tags: ['scaling', 'instance-types', 'downtime'],
    awsService: 'Amazon EC2 Instance Types + RDS Instance Classes',
    shortDefinition:
      'Increasing the CPU, memory, or network capacity of an existing single machine.',
    content:
      'Vertical scaling, or scaling up, moves an instance to a larger instance type. It is simple because nothing changes architecturally, which makes it a good first move for a small database or an application that cannot yet be distributed. The limits are real: instance types have a maximum size, and resizing usually requires stopping or replacing the instance.',
    whyItMatters:
      'It is often the cheapest and fastest fix for a single-node bottleneck, and it is an important complement to horizontal scaling. Knowing when to scale up versus out prevents over-engineering small systems.',
    howItWorks: [
      {
        title: 'Identify the saturated resource',
        detail:
          'Check whether the bottleneck is CPU, memory, network, or I/O before picking a larger instance family.',
      },
      {
        title: 'Stop or replace the instance',
        detail:
          'Changing an instance type generally requires stopping the instance, or launching a new larger one from a snapshot or AMI.',
      },
      {
        title: 'Move to the larger type',
        detail:
          'Apply the new instance type, start the instance, and verify the application sees the new resources.',
      },
      {
        title: 'Know the ceiling',
        detail:
          'Plan an exit before you reach the largest type, usually by adding read replicas, archiving data, or splitting services.',
      },
    ],
    snippet: {
      label: 'Resize a stopped EC2 instance',
      language: 'bash',
      code: `aws ec2 stop-instances --instance-ids i-0abc123
aws ec2 wait instance-stopped --instance-ids i-0abc123
aws ec2 modify-instance-attribute \\
  --instance-id i-0abc123 \\
  --instance-type '{"Value":"m5.large"}'
aws ec2 start-instances --instance-ids i-0abc123`,
    },
    misconceptions: [
      'Vertical scaling is enough for every modern application. Most systems eventually hit an instance-size ceiling or become too expensive per unit of capacity.',
      'You can scale up infinitely. Every instance family has a documented maximum and resizing typically interrupts service.',
    ],
    tradeoffs: [
      'Simple architecture vs. hard capacity ceiling and restart downtime',
      'Higher single-node performance vs. rising cost and concentration risk',
    ],
    failureModes: [
      {
        symptom: 'A resized instance still shows the old memory size',
        cause: 'The OS was not rebooted properly or the instance type change failed without checking events.',
        fix: 'Stop the instance, confirm the modified type in describe-instances, then start and re-check free memory.',
      },
      {
        symptom: 'One large instance failure takes the whole app offline',
        cause: 'Vertical scaling creates a single point of failure with no horizontal pool.',
        fix: 'Keep at least two instances behind a load balancer or add Multi-AZ failover for the data tier.',
      },
    ],
    keyTerms: [
      {
        term: 'Scale up',
        definition: 'Increasing the resources of an existing machine.',
      },
      {
        term: 'Instance family',
        definition: 'A group of instance types optimized for a workload such as compute, memory, or storage.',
      },
      {
        term: 'Single point of failure',
        definition: 'A component whose failure takes down the whole system.',
      },
    ],
    quiz: {
      question: 'What is the main operational drawback of vertical scaling?',
      options: [
        'It always requires rewriting the application',
        'It has a hard ceiling and often requires downtime to resize',
        'It cannot be used for databases',
        'It doubles the number of servers to manage',
      ],
      answer: 1,
      explanation:
        'A single machine can only grow to the largest available instance type, and changing type usually requires a stop/start cycle.',
    },
    interview: {
      question: 'When is scaling up the right first choice?',
      answer:
        'For a small workload with a clear per-node bottleneck, especially a relational database or legacy app where horizontal scaling would add unsafe complexity. Scale up to buy time, then invest in distribution before reaching the ceiling.',
    },
    related: ['horizontal-scaling', 'databases-rds', 'cost-performance'],
    visualizer: 'vertical-scaling',
    labHint:
      'The Cloud Lab keeps instances uniform; watch how Auto Scaling adds nodes rather than resizing one.',
  },

  // ---------------------------------------------------------------------------
  // Chapter 3 continued — Compute
  // ---------------------------------------------------------------------------
  {
    id: 'asg-concept',
    title: 'Auto Scaling Groups',
    category: 'Compute & Scaling',
    chapter: 'compute',
    difficulty: 'Intermediate',
    minutes: 9,
    tags: ['autoscaling', 'self-healing', 'target-tracking'],
    awsService: 'EC2 Auto Scaling',
    shortDefinition:
      'A fleet manager that maintains a desired number of instances across AZs and scales capacity from metrics.',
    content:
      'An Auto Scaling Group (ASG) owns a fleet of EC2 instances defined by a launch template. It enforces minimum, desired, and maximum capacity, spreads instances across subnets, replaces unhealthy ones, and adjusts desired capacity with scaling policies such as target tracking. It is both an elasticity mechanism and a self-healing mechanism.',
    whyItMatters:
      'It removes manual capacity management. During a sudden spike it adds instances automatically; when an instance fails health checks it is replaced without a human; at night it scales in to reduce cost.',
    howItWorks: [
      {
        title: 'Define the fleet template',
        detail:
          'A launch template specifies the AMI, instance type, security groups, user data, and IAM role for each instance.',
      },
      {
        title: 'Set bounds and spread',
        detail:
          'Minimum, desired, and maximum capacities bound cost and availability; multiple subnets across AZs spread the fleet.',
      },
      {
        title: 'Attach scaling policies',
        detail:
          'Target tracking (for example keep average CPU near 50%), step scaling, or scheduled scaling changes desired capacity.',
      },
      {
        title: 'Enable health replacement',
        detail:
          'ELB health checks let the ASG detect and replace instances whose application is unhealthy, not just ones that crash.',
      },
    ],
    snippet: {
      label: 'Keep average CPU near 50% with target tracking',
      language: 'bash',
      code: `aws autoscaling put-scaling-policy \\
  --auto-scaling-group-name web-asg \\
  --policy-name cpu-target-50 \\
  --policy-type TargetTrackingScaling \\
  --target-tracking-configuration '{
    "TargetValue": 50.0,
    "PredefinedMetricSpecification": {
      "PredefinedMetricType": "ASGAverageCPUUtilization"
    }
  }'`,
    },
    misconceptions: [
      'Auto Scaling only scales out. It also scales in, replaces unhealthy instances, and can follow schedules.',
      'Auto Scaling is only for traffic spikes. Self-healing and cost reduction during quiet hours are equally important uses.',
    ],
    tradeoffs: [
      'Automated elasticity vs. risk of flapping without cooldowns and sensible targets',
      'Smaller instances for granular scaling vs. more instance-management overhead',
    ],
    failureModes: [
      {
        symptom: 'The group launches and immediately terminates instances in a loop',
        cause: 'The health check is failing because user data fails, the AMI is wrong, or the security group blocks the check.',
        fix: 'Inspect instance system logs, verify user-data script completion, and test the health-check endpoint manually.',
      },
      {
        symptom: 'Instances are added during a spike but errors persist for minutes',
        cause: 'Scale-out is too slow or the target is too high, so the existing fleet saturates before new capacity is ready.',
        fix: 'Lower the CPU target, use a faster-warming AMI, or pre-scale on a predictable schedule.',
      },
    ],
    keyTerms: [
      {
        term: 'Target tracking',
        definition: 'A scaling policy that adjusts capacity to keep a metric near a target value.',
      },
      {
        term: 'Cooldown',
        definition: 'A pause after a scaling activity so metrics can stabilize before another action.',
      },
      {
        term: 'Launch template',
        definition: 'A reusable definition of instance configuration for an Auto Scaling Group.',
      },
    ],
    quiz: {
      question: 'Which ASG feature replaces an instance that is running but failing application health checks?',
      options: [
        'Scheduled scaling',
        'ELB health checks combined with ASG health replacement',
        'Instance protection',
        'Vertical scaling',
      ],
      answer: 1,
      explanation:
        'When ELB health checks are enabled, the ASG marks a target unhealthy and replaces it even if the VM itself is still running.',
    },
    interview: {
      question: 'How do you prevent Auto Scaling from oscillating between scale-out and scale-in?',
      answer:
        'Use a meaningful target, give instances time to warm up, configure cooldowns or scale-in protections, and base scaling on a smoothed metric such as a 5-minute average. Separate scale-out (fast) from scale-in (slow) policies when needed.',
    },
    related: ['horizontal-scaling', 'health-checks', 'load-balancers'],
    visualizer: 'autoscaling',
    labHint:
      'In the Cloud Lab, enable Auto Scaling and raise traffic above the CPU target to see the group add capacity.',
  },
  {
    id: 'stateless-stateful',
    title: 'Stateless vs Stateful Services',
    category: 'Compute & Scaling',
    chapter: 'compute',
    difficulty: 'Beginner',
    minutes: 7,
    tags: ['stateless', 'state', 'sessions'],
    awsService: 'EC2 + ElastiCache + DynamoDB',
    shortDefinition:
      'Whether a service instance remembers data between requests; stateless nodes are freely replaceable.',
    content:
      'A stateless service treats each request independently and stores no session data in local memory or disk. A stateful service remembers previous interactions, such as a shopping cart or a game room. Stateless services scale horizontally and recover from failures trivially; stateful services need coordination, replication, and sticky routing.',
    whyItMatters:
      'Whether your compute tier is stateless determines how easily you can scale out, deploy new versions, and survive instance loss. Moving state to managed stores is one of the highest-leverage architectural decisions in cloud design.',
    howItWorks: [
      {
        title: 'Identify request-to-request state',
        detail:
          'Look for sessions, carts, uploaded files, in-memory caches, and WebSocket rooms kept on the app server.',
      },
      {
        title: 'Externalize session state',
        detail:
          'Store sessions in Redis or encrypt them into client-side tokens so any instance can validate a request.',
      },
      {
        title: 'Move files and caches out',
        detail:
          'Use S3 for uploads and a shared cache for hot data; keep local disk ephemeral and disposable.',
      },
      {
        title: 'Keep stateful tiers managed and replicated',
        detail:
          'Databases and queues are stateful by nature; run them as managed Multi-AZ services with backups.',
      },
    ],
    snippet: {
      label: 'Store sessions in a managed Redis cluster',
      language: 'bash',
      code: `aws elasticache create-cache-cluster \\
  --cache-cluster-id sessions \\
  --engine redis \\
  --cache-node-type cache.t4g.small \\
  --num-cache-nodes 1 \\
  --security-group-ids sg-0abc123`,
    },
    misconceptions: [
      'Stateful is bad. Stateful systems are necessary for data; they are simply harder to scale and need deliberate design.',
      'Stateless means no data is stored anywhere. It means the compute instance does not own the state between requests.',
    ],
    tradeoffs: [
      'Easy horizontal scaling vs. an extra network hop to shared state stores',
      'Local state simplicity vs. affinity, failover, and recovery complexity',
    ],
    failureModes: [
      {
        symptom: 'Users get logged out when the load balancer sends them to a different instance',
        cause: 'Sessions are stored in local memory, so other instances cannot read them.',
        fix: 'Externalize sessions to Redis or switch to signed stateless tokens.',
      },
      {
        symptom: 'Uploaded files disappear after scaling in',
        cause: 'Files live on one instance\'s ephemeral disk and disappear when that instance is terminated.',
        fix: 'Store uploads in S3 and serve them through signed URLs or CloudFront.',
      },
    ],
    keyTerms: [
      {
        term: 'Stateless service',
        definition: 'A service that keeps no per-user state on the instance between requests.',
      },
      {
        term: 'Ephemeral storage',
        definition: 'Instance-local disk whose data is lost when the instance stops or is replaced.',
      },
      {
        term: 'Externalized state',
        definition: 'State stored in a shared managed service such as Redis or a database.',
      },
    ],
    quiz: {
      question: 'Why does a stateless web tier scale more easily?',
      options: [
        'It uses less memory in every case',
        'Any instance can serve any request, so traffic and failures can move freely',
        'It never needs a database',
        'It cannot store logs',
      ],
      answer: 1,
      explanation:
        'When instances share no local state, they are interchangeable. That removes the need for affinity and lets an ASG replace or add nodes freely.',
    },
    interview: {
      question: 'How would you make an existing session-based app horizontally scalable?',
      answer:
        'Move sessions into a shared store such as Redis or into signed cookies, move uploads to S3, and remove reliance on instance-local caches. Then sessions work on every node and instances can be replaced freely.',
    },
    related: ['session-management', 'horizontal-scaling', 'caching-layers'],
    visualizer: 'stateless-stateful',
    labHint:
      'In the Cloud Lab, every instance is replaceable — traffic moves freely to healthy nodes.',
  },
  {
    id: 'session-management',
    title: 'Session Management',
    category: 'Compute & Scaling',
    chapter: 'compute',
    difficulty: 'Intermediate',
    minutes: 7,
    tags: ['sessions', 'redis', 'sticky-sessions'],
    awsService: 'ElastiCache (Redis) / Application Load Balancer cookies',
    shortDefinition:
      'Tracking a user across multiple stateless requests using tokens, cookie-based session stores, or sticky routing.',
    content:
      'In a multi-instance application a user may hit a different server on every request. Session management decides where the user\'s identity and temporary state live: in a signed cookie, in a shared store such as Redis, or in one server pinned by sticky sessions. Shared external stores let any instance validate the session, while sticky sessions keep affinity at the cost of balanced load and simpler failover.',
    whyItMatters:
      'Bad session handling breaks logins, carts, and scaling at the worst possible time. Getting it right lets you scale, deploy, and recover instances without logging everyone out.',
    howItWorks: [
      {
        title: 'Choose where sessions live',
        detail:
          'Stateless tokens or encrypted cookies avoid server storage; Redis offers centralized revocation and rich session data.',
      },
      {
        title: 'Write a session identifier on login',
        detail:
          'After authentication, issue a secure, HttpOnly cookie or token signed by the application.',
      },
      {
        title: 'Validate on every request',
        detail:
          'Each instance verifies the token signature or looks up the session ID in the shared Redis store.',
      },
      {
        title: 'Expire and revoke deliberately',
        detail:
          'Set TTLs, rotate secrets, and delete server-side sessions on logout so stolen tokens have a bounded lifetime.',
      },
    ],
    snippet: {
      label: 'Disable load-balancer stickiness for stateless sessions',
      language: 'bash',
      code: `aws elbv2 modify-target-group-attributes \\
  --target-group-arn arn:aws:elasticloadbalancing:us-east-1:123456789012:targetgroup/api/abc123 \\
  --attributes Key=stickiness.enabled,Value=false`,
    },
    misconceptions: [
      'Sticky sessions are the best way to handle sessions. They unbalance load, complicate scaling, and still fail when a node is replaced.',
      'Local server memory is fine for session storage. Autoscaling and rolling deploys will drop users on the floor.',
    ],
    tradeoffs: [
      'External Redis sessions offer central revocation vs. extra latency and availability dependency',
      'Stateless tokens scale easily vs. harder immediate revocation and larger request headers',
    ],
    failureModes: [
      {
        symptom: 'Users are randomly logged out during deployments',
        cause: 'Sessions are kept in instance memory and new instances do not have them.',
        fix: 'Move sessions to Redis or signed tokens and update the app to read them on every request.',
      },
      {
        symptom: 'A Redis outage locks every user out',
        cause: 'Session validation has a hard dependency on a single cache node with no fallback.',
        fix: 'Run Redis with replication/Multi-AZ and define a degraded mode or short-lived fallback token strategy.',
      },
    ],
    keyTerms: [
      {
        term: 'Sticky session',
        definition: 'A load-balancer feature pinning a client to one target using a cookie.',
      },
      {
        term: 'Session store',
        definition: 'A shared service such as Redis that holds session identifiers and data.',
      },
      {
        term: 'HttpOnly cookie',
        definition: 'A cookie the browser sends with requests but JavaScript cannot read.',
      },
    ],
    quiz: {
      question: 'Why can sticky sessions make an application harder to scale?',
      options: [
        'They force every user onto the same server',
        'They create uneven load and lose affinity when a pinned instance is replaced',
        'They prevent HTTPS from working',
        'They require disabling the load balancer',
      ],
      answer: 1,
      explanation:
        'Sticky routing concentrates users on particular nodes and breaks when those nodes are scaled in or fail. Externalizing state avoids the problem.',
    },
    interview: {
      question: 'Compare Redis-backed sessions with JWT-style tokens.',
      answer:
        'Redis sessions are opaque IDs validated against a shared store, so logout and revocation are immediate but every request pays a lookup and Redis becomes a dependency. JWTs validate locally without a store, which scales well, but revocation requires short TTLs, token blocklists, or refresh-token rotation.',
    },
    related: ['stateless-stateful', 'caching-layers', 'high-availability'],
    visualizer: 'sessions',
    labHint:
      'The Cloud Lab fleet assumes shared external session state so any healthy instance can serve any user.',
  },

  // ---------------------------------------------------------------------------
  // Chapter 4 — Data
  // ---------------------------------------------------------------------------
  {
    id: 'databases-rds',
    title: 'Databases (RDS Concept)',
    category: 'Storage & Databases',
    chapter: 'data',
    difficulty: 'Beginner',
    minutes: 8,
    tags: ['relational', 'acid', 'managed-database'],
    awsService: 'Amazon RDS / Aurora',
    shortDefinition:
      'Managed relational databases with structured schemas, SQL joins, transactions, and automated backups.',
    content:
      'A relational database stores normalized tables with a fixed schema and enforces ACID transactions. Amazon RDS manages provisioning, patching, automated backups, and Multi-AZ failover for engines such as PostgreSQL and MySQL. You still own schema design, query performance, indexes, and connection management.',
    whyItMatters:
      'Relational databases remain the default choice for transactional business data because correctness and flexible querying are built in. Managed RDS removes undifferentiated operational work while keeping the relational model.',
    howItWorks: [
      {
        title: 'Design the schema and constraints',
        detail:
          'Normalize to avoid update anomalies, define primary and foreign keys, and choose the right data types.',
      },
      {
        title: 'Provision a managed instance',
        detail:
          'RDS places the database in private subnets and handles the OS, engine patching, and backups.',
      },
      {
        title: 'Use Multi-AZ for availability',
        detail:
          'RDS maintains a synchronous standby in another AZ and fails over automatically if the primary fails.',
      },
      {
        title: 'Monitor queries and scale reads',
        detail:
          'Use Performance Insights and slow-query logs; add read replicas or caching when read traffic grows.',
      },
    ],
    snippet: {
      label: 'Create a Multi-AZ PostgreSQL instance',
      language: 'bash',
      code: `aws rds create-db-instance \\
  --db-instance-identifier orders-db \\
  --db-instance-class db.t4g.medium \\
  --engine postgres \\
  --allocated-storage 50 \\
  --multi-az \\
  --no-publicly-accessible`,
    },
    misconceptions: [
      'Relational databases do not scale. They scale well vertically and for reads with replicas; sharding is hard but rarely the first bottleneck.',
      'RDS is just a hosted VM. It automates backups, patching, failover, monitoring, and storage management.',
    ],
    tradeoffs: [
      'Strong schema and joins vs. rigid migrations and less flexible write scaling',
      'Managed Multi-AZ availability vs. higher cost than a single instance',
    ],
    failureModes: [
      {
        symptom: 'The application stalls when traffic rises',
        cause: 'A small pool of slow analytical queries or missing indexes saturates database CPU.',
        fix: 'Use Performance Insights, add appropriate indexes, offload reports to a read replica, and cache frequent reads.',
      },
      {
        symptom: 'Connections time out during a traffic burst',
        cause: 'Each app instance opens many connections, exhausting the database connection limit.',
        fix: 'Use a connection pooler such as RDS Proxy, limit pool sizes per instance, and close idle connections.',
      },
    ],
    keyTerms: [
      {
        term: 'ACID',
        definition: 'Atomicity, consistency, isolation, durability guarantees for transactions.',
      },
      {
        term: 'Multi-AZ deployment',
        definition: 'A synchronous standby in another AZ with automatic failover.',
      },
      {
        term: 'Connection pool',
        definition: 'A cache of reusable database connections shared by application threads.',
      },
    ],
    quiz: {
      question: 'What does enabling Multi-AZ on Amazon RDS provide?',
      options: [
        'Automatic sharding across many nodes',
        'A synchronous standby in another AZ with automatic failover',
        'Global read endpoints in every Region',
        'Free cross-Region backups',
      ],
      answer: 1,
      explanation:
        'Multi-AZ creates a synchronous standby in a second AZ and fails over automatically. Read replicas provide read scaling; global databases serve multi-Region needs.',
    },
    interview: {
      question: 'An RDS instance is at 95% CPU during business hours. What do you investigate before resizing?',
      answer:
        'Check Performance Insights for slow queries, missing indexes, lock contention, and connection storms. Fix expensive queries and cache repeated reads first; then consider a larger class or read replicas if the workload is genuinely CPU-bound.',
    },
    related: ['read-replicas', 'caching-layers', 'multi-az-arch'],
    visualizer: 'rds',
    labHint:
      'In the Cloud Lab, the data tier sits behind the app fleet; watch DB load change as traffic and caching change.',
  },
  {
    id: 'nosql-dynamodb',
    title: 'NoSQL (DynamoDB Concept)',
    category: 'Storage & Databases',
    chapter: 'data',
    difficulty: 'Intermediate',
    minutes: 8,
    tags: ['nosql', 'key-value', 'partition-key'],
    awsService: 'Amazon DynamoDB',
    shortDefinition:
      'Managed non-relational databases optimized for predictable low-latency key-based access at massive scale.',
    content:
      'NoSQL databases trade joins and flexible ad-hoc queries for horizontal scale and simple access patterns. DynamoDB is a key-value and document store where every table needs a partition key and optional sort key; data is distributed across partitions automatically. You query by key or secondary index rather than writing SQL joins.',
    whyItMatters:
      'DynamoDB scales writes and reads predictably with almost no operational work, making it a strong fit for sessions, carts, event records, and high-volume lookups. Its performance depends on designing access patterns and partition keys up front.',
    howItWorks: [
      {
        title: 'List access patterns first',
        detail:
          'Write down every query the application needs before designing keys, because table design follows access patterns in DynamoDB.',
      },
      {
        title: 'Choose a partition key with high cardinality',
        detail:
          'A well-spread key such as userId or orderId distributes items evenly across partitions.',
      },
      {
        title: 'Use sort keys and secondary indexes',
        detail:
          'Composite keys group related items and enable range queries; GSIs support alternative access patterns.',
      },
      {
        title: 'Use on-demand or provisioned capacity',
        detail:
          'On-demand scales instantly for spiky workloads; provisioned capacity with autoscaling is cheaper for predictable load.',
      },
    ],
    snippet: {
      label: 'Create an on-demand DynamoDB table',
      language: 'bash',
      code: `aws dynamodb create-table \\
  --table-name sessions \\
  --attribute-definitions AttributeName=userId,AttributeType=S \\
  --key-schema AttributeName=userId,KeyType=HASH \\
  --billing-mode PAY_PER_REQUEST`,
    },
    misconceptions: [
      'NoSQL is only for big data. It is a great fit for many small, high-volume, predictable lookups.',
      'NoSQL means no structure. DynamoDB has strict key schema requirements and item size limits; data modeling matters even more.',
    ],
    tradeoffs: [
      'Predictable scale and low latency vs. limited ad-hoc queries and no joins',
      'Pre-designed access patterns vs. schema flexibility during rapid product changes',
    ],
    failureModes: [
      {
        symptom: 'One partition is hot and throttling occurs',
        cause: 'A low-cardinality partition key such as status or date sends most traffic to a single partition.',
        fix: 'Choose a high-cardinality key or add a write-sharding suffix to spread hot items.',
      },
      {
        symptom: 'A new feature requires a full table scan',
        cause: 'The access pattern was not supported by the original key design or a secondary index.',
        fix: 'Add a GSI for the new query, or duplicate data into a read-optimized item shape.',
      },
    ],
    keyTerms: [
      {
        term: 'Partition key',
        definition: 'The required key that determines which partition stores an item.',
      },
      {
        term: 'GSI',
        definition: 'Global Secondary Index — an alternate key schema for additional query patterns.',
      },
      {
        term: 'Hot partition',
        definition: 'A partition receiving disproportionate traffic, causing throttling.',
      },
    ],
    quiz: {
      question: 'Why is a low-cardinality partition key like "country" risky in DynamoDB?',
      options: [
        'It uses too much disk space',
        'It concentrates traffic on a few partitions and causes hot-partition throttling',
        'It prevents encryption',
        'It forces SQL joins',
      ],
      answer: 1,
      explanation:
        'DynamoDB distributes items by partition key. If millions of items share one value, that partition gets most of the traffic and throttles.',
    },
    interview: {
      question: 'How would you model an e-commerce order lookup?',
      answer:
        'Use a single-table or two-table design with customerId as the partition key and orderId as the sort key for listing a customer\'s orders, plus a GSI keyed by orderId for direct order lookups. Choose keys from actual access patterns and avoid scans.',
    },
    related: ['s3-concept', 'sharding', 'caching-layers'],
    visualizer: 'nosql',
    labHint:
      'The Cloud Lab does not use DynamoDB directly; the data tier shows DB load as traffic moves through.',
  },
  {
    id: 's3-concept',
    title: 'Object Storage (S3)',
    category: 'Storage & Databases',
    chapter: 'data',
    difficulty: 'Beginner',
    minutes: 7,
    tags: ['object-storage', 'durability', 'static-assets'],
    awsService: 'Amazon S3',
    shortDefinition:
      'Virtually unlimited object storage for files and static assets with high durability and rich lifecycle controls.',
    content:
      'S3 stores data as objects inside buckets, addressed by a key and accompanied by metadata. It is not a file system or block device; you read and write whole objects. S3 is designed for eleven nines of durability, integrates with CloudFront for global delivery, and supports versioning, encryption, lifecycle transitions, and event notifications.',
    whyItMatters:
      'Object storage removes capacity planning for files, backups, logs, and static sites. It is also the backbone of data lakes and event-driven pipelines because uploads can trigger processing automatically.',
    howItWorks: [
      {
        title: 'Create a globally unique bucket',
        detail:
          'Buckets live in a chosen Region with private-by-default block public access settings.',
      },
      {
        title: 'Write objects with meaningful keys',
        detail:
          'Use key prefixes such as year/month/ or tenant IDs to organize data and improve request distribution.',
      },
      {
        title: 'Protect and version data',
        detail:
          'Enable versioning, default encryption, and bucket policies; block public access unless hosting a deliberate public site.',
      },
      {
        title: 'Serve through CloudFront or signed URLs',
        detail:
          'Content delivery caches objects near users; private objects use pre-signed URLs with short expiry.',
      },
    ],
    snippet: {
      label: 'Turn on bucket versioning',
      language: 'bash',
      code: `aws s3api put-bucket-versioning \\
  --bucket media-prod-2026 \\
  --versioning-configuration Status=Enabled`,
    },
    misconceptions: [
      'S3 is like a network USB drive. You cannot mount it as a POSIX file system and expect normal file semantics.',
      'S3 is slow. For large objects and parallel uploads it is fast, though request latency is higher than local disk or a CDN cache.',
    ],
    tradeoffs: [
      'Extreme durability and scale vs. object-level rather than block-level access',
      'Storage-class cost savings vs. retrieval time and minimum-duration charges',
    ],
    failureModes: [
      {
        symptom: 'Static website assets are publicly readable including private uploads',
        cause: 'Bucket policy allows public reads and Block Public Access is disabled.',
        fix: 'Re-enable Block Public Access, keep uploads private, and serve public content through CloudFront with an origin access control.',
      },
      {
        symptom: 'Storage costs grow every month without bound',
        cause: 'Old logs and backups remain in the standard storage class forever and old versions accumulate.',
        fix: 'Add lifecycle rules to transition old objects to cheaper classes and expire non-current versions.',
      },
    ],
    keyTerms: [
      {
        term: 'Bucket',
        definition: 'A container for objects with a globally unique name in S3.',
      },
      {
        term: 'Pre-signed URL',
        definition: 'A time-limited URL granting temporary access to a private object.',
      },
      {
        term: 'Lifecycle rule',
        definition: 'An automated policy that transitions or expires objects over time.',
      },
    ],
    quiz: {
      question: 'Which S3 feature lets you serve a private object directly to a browser for a limited time?',
      options: ['Bucket ACLs', 'A pre-signed URL', 'A larger object size', 'Cross-Region replication'],
      answer: 1,
      explanation:
        'A pre-signed URL embeds temporary credentials in the URL so a private object can be downloaded until the link expires.',
    },
    interview: {
      question: 'Why put CloudFront in front of an S3 bucket?',
      answer:
        'CloudFront caches objects at edge locations to reduce latency and origin requests, provides HTTPS and custom domains, and can access a private bucket through Origin Access Control so the bucket stays non-public.',
    },
    related: ['caching-layers', 'event-driven', 'disaster-recovery'],
    visualizer: 's3',
    labHint:
      'The Cloud Lab keeps everything in memory, but S3-style object storage is the same principle: capacity off the compute instances.',
  },
  {
    id: 'read-replicas',
    title: 'Read Replicas',
    category: 'Storage & Databases',
    chapter: 'data',
    difficulty: 'Intermediate',
    minutes: 8,
    tags: ['replication', 'read-scaling', 'lag'],
    awsService: 'Amazon RDS Read Replicas / Aurora Replicas',
    shortDefinition:
      'Asynchronous copies of a primary database that offload read traffic and can be promoted during recovery.',
    content:
      'A read replica is a continuously updated copy of a primary database that accepts read queries. Replication is usually asynchronous, so replicas can lag behind the primary by milliseconds to seconds. The application routes writes to the primary and sends read-only queries to replicas, increasing read throughput without changing the write path.',
    whyItMatters:
      'Most applications read far more than they write. Read replicas are often the first database scaling step because they preserve the relational model and can also serve as a failover or reporting target.',
    howItWorks: [
      {
        title: 'Create a replica from the primary',
        detail:
          'RDS takes a snapshot and starts a replica that receives ongoing changes from the primary.',
      },
      {
        title: 'Route reads to replica endpoints',
        detail:
          'The application sends SELECT queries to the replica endpoint and writes to the primary endpoint.',
      },
      {
        title: 'Measure replication lag',
        detail:
          'Replica lag grows under heavy write or network load; read-your-writes flows may need to hit the primary temporarily.',
      },
      {
        title: 'Use replicas for reporting and failover',
        detail:
          'Analytics queries can run on a dedicated replica, and a replica can be promoted if the primary is lost.',
      },
    ],
    snippet: {
      label: 'Create a read replica of the orders primary',
      language: 'bash',
      code: `aws rds create-db-instance-read-replica \\
  --db-instance-identifier orders-db-replica \\
  --source-db-instance-identifier orders-db \\
  --db-instance-class db.t4g.medium`,
    },
    misconceptions: [
      'Read replicas are a backup strategy. They replicate bad writes and dropped tables almost instantly; they are for read scale and failover, not point-in-time recovery.',
      'Writes go to all replicas synchronously. Standard RDS read replicas use asynchronous replication and can lag.',
    ],
    tradeoffs: [
      'Read throughput and reporting capacity vs. eventual consistency and replica lag',
      'Extra replica cost vs. reduced load on the primary',
    ],
    failureModes: [
      {
        symptom: 'A user saves a profile and immediately sees old data on refresh',
        cause: 'The follow-up read was routed to a replica that has not received the write yet.',
        fix: 'Route reads to the primary for a short window after a write, or use read-your-writes routing based on user/session.',
      },
      {
        symptom: 'Replica lag grows during batch imports',
        cause: 'Large write bursts exceed the replica\'s apply throughput or network bandwidth.',
        fix: 'Throttle batch jobs, scale the replica class, or parallelize apply where the engine supports it.',
      },
    ],
    keyTerms: [
      {
        term: 'Replication lag',
        definition: 'The delay between a write committing on the primary and appearing on a replica.',
      },
      {
        term: 'Eventual consistency',
        definition: 'Replicas converge to the primary state over time rather than instantly.',
      },
      {
        term: 'Read-your-writes',
        definition: 'A guarantee that a user sees their own updates immediately after writing.',
      },
    ],
    quiz: {
      question: 'Why might a read replica show stale data immediately after a write?',
      options: [
        'Replicas ignore writes permanently',
        'Replication is asynchronous, so the write may not have reached the replica yet',
        'The load balancer caches SQL results',
        'Replicas only store indexes',
      ],
      answer: 1,
      explanation:
        'Standard read replicas apply changes asynchronously. There is a lag window during which a replica returns pre-write data.',
    },
    interview: {
      question: 'When would read replicas not solve a database scaling problem?',
      answer:
        'When the bottleneck is write throughput, lock contention, or primary CPU from writes. Replicas help read-heavy workloads; writes still hit one primary, so you need query optimization, batching, partitioning, or sharding for write scale.',
    },
    related: ['databases-rds', 'sharding', 'latency-consistency'],
    visualizer: 'read-replicas',
    labHint:
      'In the Cloud Lab, enable the Read Replica data-tier option to reduce database load and response time.',
  },
  {
    id: 'sharding',
    title: 'Sharding',
    category: 'Storage & Databases',
    chapter: 'data',
    difficulty: 'Advanced',
    minutes: 9,
    tags: ['partitioning', 'scale', 'shard-key'],
    awsService: 'Amazon Aurora / DynamoDB / self-managed partitioning',
    shortDefinition:
      'Splitting one logical dataset across independent databases so writes and storage scale horizontally.',
    content:
      'Sharding partitions rows across multiple database nodes using a shard key. Each shard owns a subset of data and handles its own reads and writes, so total write capacity grows with the number of shards. The cost is application complexity: routing queries, rebalancing shards, cross-shard joins, and distributed transactions all become hard.',
    whyItMatters:
      'When a single primary cannot absorb write volume or hold the dataset, sharding is one of the few ways to scale writes horizontally. It is also one of the most irreversible architectural decisions, so it should come after simpler fixes.',
    howItWorks: [
      {
        title: 'Exhaust simpler options first',
        detail:
          'Index and optimize queries, add caching, archive old data, and scale up before introducing sharding.',
      },
      {
        title: 'Choose a high-cardinality shard key',
        detail:
          'Keys such as tenantId or userId distribute load evenly and keep related rows together.',
      },
      {
        title: 'Route requests in the application or proxy',
        detail:
          'A shard map or hash function decides which shard owns a key; directories allow moving shards later.',
      },
      {
        title: 'Plan rebalancing and cross-shard queries',
        detail:
          'Support splitting hot shards, keep global lookups in a separate store, and avoid distributed transactions where possible.',
      },
    ],
    snippet: {
      label: 'Deterministic shard routing in application code',
      language: 'typescript',
      code: `const SHARD_COUNT = 4;

function shardFor(userId: string): number {
  let hash = 0;
  for (const char of userId) {
    hash = (hash * 31 + char.charCodeAt(0)) | 0;
  }
  return Math.abs(hash) % SHARD_COUNT;
}`,
    },
    misconceptions: [
      'Sharding is the first thing you should do when a database slows down. Indexes, caching, read replicas, and a larger instance solve most early bottlenecks more cheaply.',
      'Cloud providers shard relational databases automatically. Managed engines offer read replicas and partitioning features, but application-level write sharding remains a design decision.',
    ],
    tradeoffs: [
      'Write scale and isolation vs. cross-shard query and transaction complexity',
      'Even distribution vs. keeping related data co-located for common queries',
    ],
    failureModes: [
      {
        symptom: 'One shard gets most of the traffic while others sit idle',
        cause: 'The shard key is skewed — for example, a large tenant or a timestamp prefix concentrates traffic.',
        fix: 'Pick a high-cardinality key or split hot tenants into dedicated shards; use consistent hashing to make rebalancing cheaper.',
      },
      {
        symptom: 'Reporting queries become impossibly slow or require many round trips',
        cause: 'Analytics need data across all shards, and the application fans out and merges results poorly.',
        fix: 'Stream changes into a warehouse or analytical store designed for cross-shard queries.',
      },
    ],
    keyTerms: [
      {
        term: 'Shard key',
        definition: 'The field used to decide which shard stores a row.',
      },
      {
        term: 'Consistent hashing',
        definition: 'A hashing scheme that minimizes data movement when shards are added or removed.',
      },
      {
        term: 'Hot shard',
        definition: 'A shard receiving disproportionate traffic or holding disproportionate data.',
      },
    ],
    quiz: {
      question: 'What is the main reason sharding is considered a last-resort scaling step?',
      options: [
        'It always increases read latency to unacceptable levels',
        'It adds major application complexity for routing, rebalancing, and cross-shard queries',
        'It only works for key-value databases',
        'It prevents backups from running',
      ],
      answer: 1,
      explanation:
        'Sharding pushes partitioning logic into the application and makes transactions, joins, and resharding hard. It should follow simpler optimizations.',
    },
    interview: {
      question: 'How would you choose a shard key for a multi-tenant SaaS application?',
      answer:
        'Start with tenantId because it keeps each tenant\'s data co-located and makes routing simple. Watch for giant tenants that create hot shards; move those to dedicated shards or add a secondary split key. Validate the choice against the most common queries before committing.',
    },
    related: ['read-replicas', 'nosql-dynamodb', 'databases-rds'],
    visualizer: 'sharding',
    labHint:
      'The Cloud Lab data tier is a simplified single store; enable the Read Replica option there to compare with sharding complexity.',
  },

  // ---------------------------------------------------------------------------
  // Chapter 5 — Reliability & Recovery
  // ---------------------------------------------------------------------------
  {
    id: 'health-checks',
    title: 'Health Checks',
    category: 'Reliability & Availability',
    chapter: 'reliability',
    difficulty: 'Beginner',
    minutes: 7,
    tags: ['health', 'load-balancing', 'self-healing'],
    awsService: 'ELB Health Checks + Route 53 Health Checks',
    shortDefinition:
      'Automated probes that decide whether an instance should receive traffic or be replaced.',
    content:
      'A health check probes an endpoint or port at a fixed interval and counts consecutive successes or failures. Load balancers remove unhealthy targets from rotation, Auto Scaling Groups replace them, and Route 53 can shift DNS away from unhealthy endpoints. A good health check reflects the instance\'s ability to serve traffic, not merely whether the process is running.',
    whyItMatters:
      'Automatic failover and self-healing depend entirely on accurate health signals. A shallow health check lets broken instances keep receiving traffic; an overly strict one causes healthy instances to be removed during normal jitter.',
    howItWorks: [
      {
        title: 'Expose a meaningful health endpoint',
        detail:
          'A /healthz route checks critical dependencies such as database connectivity while avoiding deep checks that flap.',
      },
      {
        title: 'Configure thresholds and intervals',
        detail:
          'Use a timeout, interval, healthy threshold, and unhealthy threshold that match how fast you need to detect failure.',
      },
      {
        title: 'Wire checks to the balancer and ASG',
        detail:
          'Target-group health checks stop traffic; enabling ELB health checks on an ASG lets it replace bad instances.',
      },
      {
        title: 'Add synthetic and DNS checks where needed',
        detail:
          'Route 53 health checks and CloudWatch synthetics test from outside the VPC and can trigger failover routing or alarms.',
      },
    ],
    snippet: {
      label: 'Configure target-group health-check thresholds',
      language: 'bash',
      code: `aws elbv2 modify-target-group \\
  --target-group-arn arn:aws:elasticloadbalancing:us-east-1:123456789012:targetgroup/api/abc123 \\
  --health-check-path /healthz \\
  --health-check-interval-seconds 10 \\
  --health-check-timeout-seconds 3 \\
  --healthy-threshold-count 2 \\
  --unhealthy-threshold-count 3`,
    },
    misconceptions: [
      'A ping is a sufficient health check. A ping only proves the host is reachable; it says nothing about the app or its dependencies.',
      'Health checks fix the underlying bug. They remove traffic from broken instances; the application still has to be repaired.',
    ],
    tradeoffs: [
      'Fast failure detection vs. flapping from transient blips',
      'Deep dependency checks vs. cascading failures that mark every node unhealthy',
    ],
    failureModes: [
      {
        symptom: 'A broken instance keeps receiving requests',
        cause: 'The health check hits a static endpoint that always returns 200 even when the app cannot reach the database.',
        fix: 'Make the health endpoint verify critical dependencies with short timeouts and return 503 on failure.',
      },
      {
        symptom: 'All instances get removed during a brief database hiccup',
        cause: 'Every health check fails at the same moment because it checks the shared database too strictly.',
        fix: 'Separate liveness (process) from readiness (can serve traffic), use thresholds, and degrade gracefully instead of failing every node.',
      },
    ],
    keyTerms: [
      {
        term: 'Healthy threshold',
        definition: 'The number of consecutive successful checks required to mark a target healthy.',
      },
      {
        term: 'Unhealthy threshold',
        definition: 'The number of consecutive failures required to remove a target from rotation.',
      },
      {
        term: 'Readiness probe',
        definition: 'A check deciding whether a running instance is ready to serve traffic.',
      },
    ],
    quiz: {
      question: 'What should a load balancer health check for a web API verify?',
      options: [
        'Only that the host responds to ICMP ping',
        'That the application can actually handle requests, including critical dependencies where appropriate',
        'That the instance has the newest deployment version',
        'That the database has no slow queries',
      ],
      answer: 1,
      explanation:
        'A useful health check exercises the application path. Checking too little misses failures; checking too deeply can cause correlated flapping.',
    },
    interview: {
      question: 'Why can aggressive dependency checks inside a health endpoint cause an outage?',
      answer:
        'If every instance checks a shared dependency on every health probe, a brief database hiccup can mark the entire fleet unhealthy at once, turning a degradation into a total outage. Liveness and readiness should be separate and tolerant.',
    },
    related: ['load-balancers', 'asg-concept', 'high-availability'],
    visualizer: 'health-checks',
    labHint:
      'In the Cloud Lab, failed instances are removed from rotation; enable Auto Scaling to replace them automatically.',
  },
  {
    id: 'high-availability',
    title: 'High Availability (HA)',
    category: 'Reliability & Availability',
    chapter: 'reliability',
    difficulty: 'Intermediate',
    minutes: 8,
    tags: ['availability', 'failover', 'redundancy'],
    awsService: 'Multi-AZ architecture + Elastic Load Balancing',
    shortDefinition:
      'Designing a system to keep serving with minimal downtime when a component fails.',
    content:
      'High availability minimizes downtime through redundancy and automatic failover. A typical HA web stack runs multiple app instances across AZs behind a load balancer, with a Multi-AZ database that fails over automatically. HA usually tolerates brief interruptions during failover; it is not the same as fault tolerance, which aims for zero disruption.',
    whyItMatters:
      'Users and businesses measure downtime in revenue and trust. HA is the baseline expectation for production systems, and most of it is achieved with standard managed patterns rather than exotic engineering.',
    howItWorks: [
      {
        title: 'Remove single points of failure',
        detail:
          'Run at least two app instances, a load balancer across AZs, and a Multi-AZ database.',
      },
      {
        title: 'Keep health checks automatic',
        detail:
          'Unhealthy targets are removed from rotation and replaced without waiting for an on-call engineer.',
      },
      {
        title: 'Prepare failover for stateful tiers',
        detail:
          'Use managed Multi-AZ failover for databases and replicate caches or treat them as rebuildable.',
      },
      {
        title: 'Practice failure and measure SLIs',
        detail:
          'Define availability targets, monitor error rate and latency, and test AZ failure with game days.',
      },
    ],
    snippet: {
      label: 'Ensure an Auto Scaling Group spans three AZs',
      language: 'bash',
      code: `aws autoscaling update-auto-scaling-group \\
  --auto-scaling-group-name web-asg \\
  --min-size 3 --max-size 12 --desired-capacity 3 \\
  --availability-zones us-east-1a us-east-1b us-east-1c`,
    },
    misconceptions: [
      'High availability means zero downtime. Failover takes seconds to minutes; zero-downtime is the goal of fault-tolerant designs.',
      'HA is the same as disaster recovery. HA handles local component or AZ failures; DR handles the loss of a whole Region or catastrophic event.',
    ],
    tradeoffs: [
      'Redundancy and availability vs. double or triple run-rate cost',
      'Simpler active-passive failover vs. more expensive active-active capacity',
    ],
    failureModes: [
      {
        symptom: 'The app survives an instance failure but goes down when an AZ fails',
        cause: 'All instances were accidentally scheduled into one AZ despite using an ASG.',
        fix: 'Verify subnet placement, AZ balance, and that the ASG spans multiple AZs with even distribution.',
      },
      {
        symptom: 'Failover works but users see errors for several minutes',
        cause: 'Connection pools or DNS TTLs hold stale endpoints and the database failover is slow.',
        fix: 'Tune client retry/backoff, use short DNS TTLs, and enable RDS Proxy or fast database failover.',
      },
    ],
    keyTerms: [
      {
        term: 'Availability',
        definition: 'The fraction of time a system is able to serve requests successfully.',
      },
      {
        term: 'Failover',
        definition: 'Automatically switching traffic from a failed component to a standby.',
      },
      {
        term: 'SLI',
        definition: 'Service Level Indicator — a measured signal such as success rate or latency.',
      },
    ],
    quiz: {
      question: 'Which design is the standard baseline for a highly available web app on AWS?',
      options: [
        'A single large EC2 instance with snapshots',
        'Multiple instances across AZs behind an ALB with a Multi-AZ database',
        'One instance in each Region with no load balancer',
        'A database on the app server\'s local disk',
      ],
      answer: 1,
      explanation:
        'Redundant app instances across AZs behind a load balancer plus a Multi-AZ database eliminate the most common single points of failure.',
    },
    interview: {
      question: 'How do availability and fault tolerance differ?',
      answer:
        'High availability minimizes downtime and relies on failover, so a brief interruption is possible. Fault tolerance masks failures entirely with redundant active components and no interruption, which costs more and is more complex.',
    },
    related: ['multi-az-arch', 'fault-tolerance', 'health-checks'],
    visualizer: 'ha',
    labHint:
      'In the Cloud Lab, toggle an Availability Zone offline and keep serving from the remaining healthy instances.',
  },
  {
    id: 'fault-tolerance',
    title: 'Fault Tolerance',
    category: 'Reliability & Availability',
    chapter: 'reliability',
    difficulty: 'Advanced',
    minutes: 8,
    tags: ['resilience', 'active-active', 'zero-downtime'],
    awsService: 'Route 53 + multi-AZ active-active fleets',
    shortDefinition:
      'The ability to keep operating without interruption while components fail behind the scenes.',
    content:
      'A fault-tolerant system continues serving users with no noticeable disruption when a component fails. It achieves this with active-active redundancy, replicated state, and redundant network paths, so another component absorbs the work immediately. Fault tolerance is more expensive than high availability because spare capacity is always live, not sitting passive.',
    whyItMatters:
      'For payment rails, trading, emergency services, and other zero-downtime systems, a few seconds of failover is unacceptable. Fault tolerance is the design discipline that removes the interruption.',
    howItWorks: [
      {
        title: 'Identify every critical single point',
        detail:
          'Map the request path and remove single nodes at the load balancer, compute, data, and network layers.',
      },
      {
        title: 'Run active-active capacity',
        detail:
          'Every zone or node serves live traffic, so losing one only shifts load to the others.',
      },
      {
        title: 'Replicate state safely',
        detail:
          'Use quorum replication or managed active-active data stores so no committed write is lost on failover.',
      },
      {
        title: 'Limit correlated failures',
        detail:
          'Isolate failure domains with cell-based architecture, bulkheads, and circuit breakers to prevent cascade.',
      },
    ],
    snippet: {
      label: 'Enable ELB health checks for automatic self-healing',
      language: 'bash',
      code: `aws autoscaling update-auto-scaling-group \\
  --auto-scaling-group-name web-asg \\
  --health-check-type ELB \\
  --health-check-grace-period 60`,
    },
    misconceptions: [
      'Fault tolerance is cheap. Active-active redundancy doubles cost and demands rigorous testing and replication design.',
      'Fault tolerance is the same as high availability. HA allows brief interruption during failover; fault tolerance aims for none.',
    ],
    tradeoffs: [
      'Zero disruption vs. significant cost and complexity',
      'Active-active utilization vs. harder data consistency and conflict handling',
    ],
    failureModes: [
      {
        symptom: 'A node loss causes a brief latency spike for all users',
        cause: 'Capacity was sized for N nodes, so the remaining N-1 nodes saturate and connection pools churn.',
        fix: 'Provision headroom for N-1 survivability and use connection draining, retries, and buffer capacity.',
      },
      {
        symptom: 'Both redundant paths fail at once during a change',
        cause: 'A shared configuration or dependency was rolled out to all failure domains together.',
        fix: 'Roll changes in waves, use cell-based blast-radius isolation, and test failures independently.',
      },
    ],
    keyTerms: [
      {
        term: 'Active-active',
        definition: 'Multiple redundant components serving live traffic simultaneously.',
      },
      {
        term: 'Bulkhead',
        definition: 'An isolation boundary that stops a failure from spreading across the whole system.',
      },
      {
        term: 'Quorum',
        definition: 'A majority of replicas agreeing on a write before it is committed.',
      },
    ],
    quiz: {
      question: 'What distinguishes fault tolerance from high availability?',
      options: [
        'Fault tolerance only applies to databases',
        'Fault tolerance aims to mask failures with zero user-visible interruption',
        'High availability never uses redundancy',
        'Fault tolerance is always cheaper',
      ],
      answer: 1,
      explanation:
        'Both use redundancy, but fault tolerance keeps service uninterrupted while failures are masked, usually with active-active designs and more cost.',
    },
    interview: {
      question: 'How do you bound the blast radius of a failure in a large service?',
      answer:
        'Use cell-based architecture where each cell handles a subset of tenants with independent resources, deploy changes in waves, add circuit breakers and bulkheads, and keep capacity headroom so the loss of one cell never cascades to others.',
    },
    related: ['high-availability', 'multi-az-arch', 'multi-region-arch'],
    visualizer: 'fault-tolerance',
    labHint:
      'In the Cloud Lab, keep enough healthy capacity that an instance or AZ failure causes zero errors.',
  },
  {
    id: 'multi-az-arch',
    title: 'Multi-AZ Architecture',
    category: 'Reliability & Availability',
    chapter: 'reliability',
    difficulty: 'Intermediate',
    minutes: 7,
    tags: ['multi-az', 'availability-zones', 'rds'],
    awsService: 'Multi-AZ RDS + ALB + Auto Scaling across AZs',
    shortDefinition:
      'Deploying every tier across two or more Availability Zones in one Region with automatic failover.',
    content:
      'Multi-AZ architecture spreads load balancers, application instances, and databases across at least two AZs. The load balancer routes around a failed AZ, an Auto Scaling Group maintains instances in remaining subnets, and managed databases maintain a synchronous standby with automated failover. It is the standard way to survive data-center failure without going multi-Region.',
    whyItMatters:
      'Hardware and facility failures are rare but inevitable. Multi-AZ turns a regional data-center outage into a non-event for most applications at relatively low latency and complexity cost.',
    howItWorks: [
      {
        title: 'Create subnets in at least two AZs',
        detail:
          'Every tier — public load balancer, private app, and private data — needs subnets in each AZ it spans.',
      },
      {
        title: 'Spread compute with the ASG',
        detail:
          'Attach subnets from multiple AZs to the Auto Scaling Group and let it balance instances across them.',
      },
      {
        title: 'Enable managed database failover',
        detail:
          'Multi-AZ RDS keeps a synchronous standby in a second AZ and promotes it automatically.',
      },
      {
        title: 'Test AZ evacuation',
        detail:
          'Simulate an AZ failure or remove it from rotation and verify capacity and failover still meet targets.',
      },
    ],
    snippet: {
      label: 'Enable Multi-AZ on an existing RDS instance',
      language: 'bash',
      code: `aws rds modify-db-instance \\
  --db-instance-identifier orders-db \\
  --multi-az \\
  --apply-immediately`,
    },
    misconceptions: [
      'Multi-AZ is for global users. It is for data-center resilience inside one Region; global latency needs edge locations or multiple Regions.',
      'It happens automatically for all services. You must select multiple subnets and explicitly enable Multi-AZ where offered.',
    ],
    tradeoffs: [
      'Data-center resilience vs. cross-AZ data transfer charges',
      'Synchronous replication protection vs. slightly higher write latency',
    ],
    failureModes: [
      {
        symptom: 'A load balancer still sends traffic only to one AZ after scaling',
        cause: 'Cross-zone load balancing is disabled or subnets from other AZs are not attached.',
        fix: 'Enable cross-zone load balancing and verify the ASG spans multiple subnets.',
      },
      {
        symptom: 'Database failover takes longer than expected',
        cause: 'Large transactions or a busy primary slow down failover and DNS-based endpoint updates.',
        fix: 'Use RDS Proxy for faster endpoint failover, keep transactions small, and test failover time.',
      },
    ],
    keyTerms: [
      {
        term: 'AZ evacuation',
        definition: 'Shifting traffic and capacity out of one Availability Zone.',
      },
      {
        term: 'Cross-zone load balancing',
        definition: 'Distributing load evenly across targets in all enabled AZs.',
      },
      {
        term: 'Synchronous standby',
        definition: 'A second database copy that acknowledges writes before they commit.',
      },
    ],
    quiz: {
      question: 'Which failure does a well-designed Multi-AZ architecture NOT protect against?',
      options: [
        'Loss of a single Availability Zone',
        'Failure of one EC2 instance',
        'A full regional outage affecting every AZ in the Region',
        'Failure of a single RDS primary instance',
      ],
      answer: 2,
      explanation:
        'Multi-AZ protects against component and single-AZ failures inside one Region. Losing the entire Region requires a multi-Region disaster recovery strategy.',
    },
    interview: {
      question: 'Walk through what happens during an RDS Multi-AZ failover.',
      answer:
        'The standby in the second AZ becomes the primary, its endpoint DNS is updated to the new primary, and application connections are re-established. The process typically takes tens of seconds to a couple of minutes and requires retry logic on clients.',
    },
    related: ['high-availability', 'regions-azs', 'databases-rds'],
    visualizer: 'multi-az',
    labHint:
      'The Cloud Lab has three AZs; turn one off and watch the remaining zones absorb its instances.',
  },
  {
    id: 'multi-region-arch',
    title: 'Multi-Region Architecture',
    category: 'Reliability & Availability',
    chapter: 'reliability',
    difficulty: 'Advanced',
    minutes: 9,
    tags: ['multi-region', 'global', 'latency'],
    awsService: 'Route 53 + DynamoDB Global Tables / Aurora Global Database',
    shortDefinition:
      'Deploying a workload across two or more geographic Regions for disaster recovery, latency, or data residency.',
    content:
      'A multi-Region architecture runs infrastructure in separate geographic Regions. It can serve users closer for lower latency, survive a regional outage, and satisfy data-residency rules. The hard part is data: replicating state across long distances creates latency, conflict resolution, and consistency trade-offs that do not exist in a single Region.',
    whyItMatters:
      'When a business cannot tolerate a regional outage or serves users on multiple continents, multi-Region is the only answer. It is also expensive and operationally demanding, so it must be justified by a real requirement.',
    howItWorks: [
      {
        title: 'Define the driver',
        detail:
          'Decide whether you need active-active low latency, active-passive DR, or data residency — each leads to a different design.',
      },
      {
        title: 'Route users geographically',
        detail:
          'Use Route 53 latency-based or geolocation routing with health checks to send users to the best healthy Region.',
      },
      {
        title: 'Replicate data deliberately',
        detail:
          'Choose a data strategy: global tables for active-active, Aurora Global Database for fast read replicas, or async backups for DR.',
      },
      {
        title: 'Handle conflicts and failover',
        detail:
          'Define conflict resolution for active-active writes, and rehearse regional failover with clear RTO/RPO targets.',
      },
    ],
    snippet: {
      label: 'Add a second Region to a DynamoDB global table',
      language: 'bash',
      code: `aws dynamodb update-table \\
  --table-name sessions \\
  --replica-updates '[{"Create":{"RegionName":"eu-west-1"}}]'`,
    },
    misconceptions: [
      'It is easy to keep data synced across Regions. Cross-Region replication adds latency and conflict handling; consistency is a hard design problem.',
      'Multi-Region is cheap. You pay for duplicate infrastructure, cross-Region data transfer, and significant operational complexity.',
    ],
    tradeoffs: [
      'Global reach and regional survival vs. extreme complexity and cost',
      'Active-active low latency vs. eventual consistency and conflict resolution',
    ],
    failureModes: [
      {
        symptom: 'Writes in one Region overwrite newer data from another Region',
        cause: 'Active-active replication uses last-writer-wins without a conflict strategy for concurrent updates.',
        fix: 'Use per-Region ownership for keys or CRDT-style merging, and design writes to avoid conflicting updates.',
      },
      {
        symptom: 'Failover to the standby Region works technically but capacity is too small',
        cause: 'The DR Region is scaled down and cannot absorb full production traffic.',
        fix: 'Pre-scale capacity or automate scaling before shifting traffic, and test with production-level load.',
      },
    ],
    keyTerms: [
      {
        term: 'RTO',
        definition: 'Recovery Time Objective — the maximum acceptable time to restore service.',
      },
      {
        term: 'RPO',
        definition: 'Recovery Point Objective — the maximum acceptable amount of data loss measured in time.',
      },
      {
        term: 'Active-passive',
        definition: 'A primary Region serves traffic while a standby Region waits to take over.',
      },
    ],
    quiz: {
      question: 'What is the hardest part of most multi-Region architectures?',
      options: [
        'Buying domains in several countries',
        'Replicating and reconciling state across Regions while meeting latency and consistency needs',
        'Configuring load balancers',
        'Picking instance types',
      ],
      answer: 1,
      explanation:
        'Networks span continents, so data replication, conflict handling, and failover consistency drive most of the complexity and cost.',
    },
    interview: {
      question: 'When would you recommend multi-Region over Multi-AZ?',
      answer:
        'When the business requires surviving a full regional outage, needs low-latency access on multiple continents, or has data-residency obligations. Otherwise Multi-AZ is simpler, cheaper, and sufficient for almost all data-center failures.',
    },
    related: ['regions-azs', 'disaster-recovery', 'latency-consistency'],
    visualizer: 'multi-region',
    labHint:
      'The Cloud Lab focuses on one Region with three AZs; turning off all AZs shows why multi-Region is a separate design layer.',
  },
  {
    id: 'disaster-recovery',
    title: 'Disaster Recovery (DR)',
    category: 'Failure & Recovery',
    chapter: 'reliability',
    difficulty: 'Advanced',
    minutes: 9,
    tags: ['disaster-recovery', 'rto', 'rpo', 'backups'],
    awsService: 'AWS Backup + Route 53 failover + cross-Region replication',
    shortDefinition:
      'Plans and replicated infrastructure that restore a system after a catastrophic regional or data-loss event.',
    content:
      'Disaster recovery focuses on restoring service after an event bigger than an AZ failure: a Region outage, accidental deletion, ransomware, or corrupted data. It is designed around two targets — RTO (how fast you must recover) and RPO (how much data you can lose) — and implemented with one of four strategies: backup and restore, pilot light, warm standby, or multi-site active-active.',
    whyItMatters:
      'Backups are not a plan. Without rehearsed recovery, clear ownership, and tested RTO/RPO, a regional outage or bad migration can turn into prolonged downtime or permanent data loss.',
    howItWorks: [
      {
        title: 'Set RTO and RPO from the business',
        detail:
          'Recovery time and acceptable data loss determine budget and which DR strategy is justified.',
      },
      {
        title: 'Pick a DR strategy',
        detail:
          'Backup and restore is cheapest; pilot light keeps core data live; warm standby runs a scaled-down stack; active-active is near-instant.',
      },
      {
        title: 'Replicate data and infrastructure as code',
        detail:
          'Cross-Region backups, replicated databases, and IaC templates let you rebuild or switch over predictably.',
      },
      {
        title: 'Rehearse recovery',
        detail:
          'Run game days, measure actual restore time, fix runbooks, and verify backups can be restored — not just created.',
      },
    ],
    snippet: {
      label: 'Start a restore job from an AWS Backup recovery point',
      language: 'bash',
      code: `aws backup start-restore-job \\
  --recovery-point-arn arn:aws:backup:us-east-1:123456789012:recovery-point:abc123 \\
  --resource-type RDS \\
  --iam-role-arn arn:aws:iam::123456789012:role/backup-restore-role \\
  --metadata '{"DBInstanceIdentifier":"orders-db-restored"}'`,
    },
    misconceptions: [
      'Backups are a DR plan. A backup you have never restored, with no runbook and no tested timing, is only a hope.',
      'DR is only for natural disasters. Accidental deletion, ransomware, and bad deployments cause far more recovery events.',
    ],
    tradeoffs: [
      'Faster recovery and lower data loss vs. much higher ongoing cost',
      'Cheaper backup-and-restore strategies vs. longer RTO and potential hours of data loss',
    ],
    failureModes: [
      {
        symptom: 'Backups exist but the restore job fails during an incident',
        cause: 'IAM permissions, encryption keys, or network configuration in the DR Region were never tested.',
        fix: 'Perform scheduled restore tests into a separate account or Region and fix runbooks and permissions.',
      },
      {
        symptom: 'Failover to DR Region succeeds but is immediately overwhelmed',
        cause: 'The DR stack is scaled for a fraction of production traffic with no automated scaling plan.',
        fix: 'Define and test a runbook that scales the standby fleet before or during DNS cutover.',
      },
    ],
    keyTerms: [
      {
        term: 'RTO',
        definition: 'Maximum acceptable time to restore service after a disaster.',
      },
      {
        term: 'RPO',
        definition: 'Maximum acceptable data loss, measured as a time window.',
      },
      {
        term: 'Pilot light',
        definition: 'A minimal DR environment keeping only core data and services running, scaled up on disaster.',
      },
      {
        term: 'Warm standby',
        definition: 'A scaled-down but fully functional copy of the workload in a second Region.',
      },
    ],
    quiz: {
      question: 'Which DR strategy offers the fastest recovery but costs the most?',
      options: [
        'Backup and restore',
        'Pilot light',
        'Warm standby',
        'Multi-site active-active',
      ],
      answer: 3,
      explanation:
        'Multi-site active-active runs full production capacity in multiple Regions at all times, so failover is near-instant but the run-rate cost is highest.',
    },
    interview: {
      question: 'How do RTO and RPO shape a DR design?',
      answer:
        'RPO determines replication frequency and technology: minutes requires continuous replication, hours may tolerate snapshots. RTO determines how warm the standby must be: hours allows backup and restore, minutes requires a running warm standby or active-active stack.',
    },
    related: ['multi-region-arch', 's3-concept', 'high-availability'],
    visualizer: 'dr',
    labHint:
      'The Cloud Lab focuses on live resilience; DR adds cross-Region backups and recovery runbooks on top.',
  },
  {
    id: 'event-driven',
    title: 'Event-Driven Architecture',
    category: 'Reliability & Availability',
    chapter: 'reliability',
    difficulty: 'Intermediate',
    minutes: 8,
    tags: ['events', 'decoupling', 'eventbridge'],
    awsService: 'Amazon EventBridge + AWS Lambda + SQS',
    shortDefinition:
      'Services that react to facts about things that happened, decoupled from the producers that emitted them.',
    content:
      'In an event-driven system, a producer emits an event such as "OrderPlaced" or "ObjectCreated" without knowing who consumes it. A router or broker delivers the event to one or many consumers, which react independently. This decoupling lets teams add new reactions without touching the producer and lets failures isolate to one consumer.',
    whyItMatters:
      'Event-driven designs remove synchronous chains that amplify failure and latency. They are how modern cloud systems integrate services, automate workflows, and respond to data changes in near real time.',
    howItWorks: [
      {
        title: 'Define events as immutable facts',
        detail:
          'Name events in the past tense and include an ID, timestamp, source, and payload — never commands.',
      },
      {
        title: 'Publish to an event bus or topic',
        detail:
          'SNS topics fan out notifications; EventBridge routes events by pattern; SQS buffers work for one consumer group.',
      },
      {
        title: 'Route to targets with rules',
        detail:
          'EventBridge rules match event patterns and send matching events to Lambda, queues, or Step Functions.',
      },
      {
        title: 'Make consumers idempotent and observable',
        detail:
          'Consumers must safely handle retries and duplicates, and dead-letter queues must capture failed events.',
      },
    ],
    snippet: {
      label: 'EventBridge pattern matching new uploads in one bucket',
      language: 'json',
      code: `{
  "source": ["aws.s3"],
  "detail-type": ["Object Created"],
  "detail": {
    "bucket": { "name": ["uploads-prod"] }
  }
}`,
    },
    misconceptions: [
      'Event-driven is always slower than REST. Async flows add latency but improve responsiveness and isolation; UI-facing reads often stay synchronous.',
      'Events are just for logging. Events carry business meaning and drive workflows, integrations, and state changes.',
    ],
    tradeoffs: [
      'Loose coupling and independent scaling vs. harder end-to-end tracing and eventual consistency',
      'Fan-out flexibility vs. duplicate delivery and ordering concerns',
    ],
    failureModes: [
      {
        symptom: 'The same event is processed twice and charges the customer twice',
        cause: 'At-least-once delivery caused a retry after a timeout, and the consumer was not idempotent.',
        fix: 'Use an idempotency key stored in a database or cache and skip processing for keys already handled.',
      },
      {
        symptom: 'Events silently disappear and no one notices',
        cause: 'Consumers fail without retries or a dead-letter queue, and no one monitors the DLQ.',
        fix: 'Add retries with backoff, attach DLQs, and alarm on age and depth of DLQ messages.',
      },
    ],
    keyTerms: [
      {
        term: 'Idempotency',
        definition: 'The property that processing the same message twice has the same effect as once.',
      },
      {
        term: 'Event bus',
        definition: 'A routing layer such as EventBridge that delivers events to matching targets.',
      },
      {
        term: 'Dead-letter queue',
        definition: 'A holding queue for messages that repeatedly fail processing.',
      },
    ],
    quiz: {
      question: 'Why must event consumers usually be idempotent?',
      options: [
        'Because events are always delivered exactly once',
        'Because brokers commonly deliver at least once, so retries can duplicate an event',
        'Because events are encrypted',
        'Because producers cannot retry',
      ],
      answer: 1,
      explanation:
        'Most event systems guarantee at-least-once delivery. A retry after a timeout can deliver the same event twice, so consumers deduplicate with an event or idempotency key.',
    },
    interview: {
      question: 'When would you use SQS instead of EventBridge?',
      answer:
        'Use SQS when work must be buffered and processed by a single competing-consumer group, with retries and a DLQ. Use EventBridge when you need content-based routing and fan-out to multiple independent subscribers, or integration with many AWS and SaaS event sources.',
    },
    related: ['queues-messaging', 'async-processing', 'monolith-microservices'],
    visualizer: 'event-driven',
    labHint:
      'The Cloud Lab models synchronous requests; event-driven work moves off the request path so users do not wait.',
  },
  {
    id: 'queues-messaging',
    title: 'Queues & Messaging',
    category: 'Reliability & Availability',
    chapter: 'reliability',
    difficulty: 'Intermediate',
    minutes: 8,
    tags: ['queue', 'sqs', 'backpressure'],
    awsService: 'Amazon SQS + SNS',
    shortDefinition:
      'Buffers that let producers hand off work asynchronously while consumers process at their own pace.',
    content:
      'A queue decouples a producer from a consumer. The producer enqueues a message and returns immediately; one or more consumers poll the queue, process messages, and delete them on success. Queues absorb traffic spikes, smooth processing rates, and isolate failures so one slow downstream does not take the frontend with it.',
    whyItMatters:
      'Queues turn unpredictable spikes into steady work and protect user-facing requests from slow third parties. They are fundamental building blocks for resilient, scalable cloud systems.',
    howItWorks: [
      {
        title: 'Enqueue work instead of calling directly',
        detail:
          'The producer sends a message to SQS and receives an acknowledgment; it does not wait for processing.',
      },
      {
        title: 'Let consumers poll in parallel',
        detail:
          'Multiple workers or scaled Lambda functions read batches, process them, and delete successful messages.',
      },
      {
        title: 'Handle retries and poison messages',
        detail:
          'SQS redrive policies move messages that fail repeatedly to a dead-letter queue after a max receive count.',
      },
      {
        title: 'Scale consumers from queue depth',
        detail:
          'Use ApproximateNumberOfMessagesVisible as a scaling metric so workers grow when the backlog grows.',
      },
    ],
    snippet: {
      label: 'Send a job message to an SQS queue',
      language: 'bash',
      code: `aws sqs send-message \\
  --queue-url https://sqs.us-east-1.amazonaws.com/123456789012/jobs \\
  --message-body '{"jobId":"42","type":"thumbnail"}'`,
    },
    misconceptions: [
      'Queues are just for emails. Any slow or bursty work — image processing, payments, indexing, integrations — benefits from buffering.',
      'Messages are never lost. Standard SQS can deliver duplicates and visibility timeouts can cause reprocessing; design consumers accordingly.',
    ],
    tradeoffs: [
      'Buffering and throughput vs. added latency and eventual completion',
      'Decoupled async flows vs. harder request-tracing and user feedback',
    ],
    failureModes: [
      {
        symptom: 'The queue grows without bound and jobs finish hours late',
        cause: 'Consumer capacity is fixed while producers enqueue far faster than workers process.',
        fix: 'Autoscale consumers from queue depth or backlog age, and alarm on oldest message age.',
      },
      {
        symptom: 'A single bad message blocks the queue',
        cause: 'A poison message fails repeatedly and is retried with no dead-letter queue.',
        fix: 'Configure a redrive policy with a maximum receive count and monitor the DLQ.',
      },
    ],
    keyTerms: [
      {
        term: 'Visibility timeout',
        definition: 'How long a received message stays hidden while a consumer processes it.',
      },
      {
        term: 'Dead-letter queue',
        definition: 'A queue that collects messages that repeatedly fail processing.',
      },
      {
        term: 'Backpressure',
        definition: 'Signal and buffering that slow producers when consumers fall behind.',
      },
    ],
    quiz: {
      question: 'What happens if a consumer fails to delete an SQS message before the visibility timeout ends?',
      options: [
        'The message is permanently discarded',
        'The message becomes visible again and may be delivered to another consumer',
        'The queue is deleted',
        'The producer is notified synchronously',
      ],
      answer: 1,
      explanation:
        'SQS guarantees at-least-once delivery. If a consumer crashes or is too slow, the message reappears after the visibility timeout for reprocessing.',
    },
    interview: {
      question: 'How do you scale consumers reliably for an SQS-backed workload?',
      answer:
        'Use queue depth or approximate backlog per instance as the scaling metric, allow consumers to batch messages, set a DLQ for poison messages, and ensure processing is idempotent because messages can be delivered more than once.',
    },
    related: ['event-driven', 'async-processing', 'fault-tolerance'],
    visualizer: 'queues',
    labHint:
      'In the Cloud Lab, traffic spikes create load; queues would let you buffer spikes like this instead of dropping requests.',
  },

  // ---------------------------------------------------------------------------
  // Chapter 6 — Performance, Cost & Architecture
  // ---------------------------------------------------------------------------
  {
    id: 'caching-layers',
    title: 'Caching Layers',
    category: 'Performance & Cost',
    chapter: 'performance',
    difficulty: 'Intermediate',
    minutes: 8,
    tags: ['cache', 'cdn', 'redis', 'ttl'],
    awsService: 'Amazon CloudFront + ElastiCache + DynamoDB DAX',
    shortDefinition:
      'Storing copies of frequently read data in fast storage closer to the user or application.',
    content:
      'A cache keeps a copy of expensive-to-compute or slow-to-fetch data in fast storage. Caching exists at several layers: browser and CDN for static and edge content, in-memory application cache or Redis for shared hot data, and database-level caches. The trade-off is freshness: a cached copy is older than the source until it expires or is invalidated.',
    whyItMatters:
      'Caching lowers latency, cuts database load, and reduces cost — often by an order of magnitude. It is one of the highest-leverage performance upgrades, but it also introduces stale-data bugs if invalidation is sloppy.',
    howItWorks: [
      {
        title: 'Pick the layer closest to the reader',
        detail:
          'Browser and CloudFront caches remove network latency; Redis removes repeated database round trips for shared data.',
      },
      {
        title: 'Apply a cache-aside pattern',
        detail:
          'The app checks the cache first; on a miss it reads the database, stores the value with a TTL, and returns it.',
      },
      {
        title: 'Set TTLs from freshness requirements',
        detail:
          'Short TTLs keep data fresh; longer TTLs reduce origin load. Write-through and active invalidation help when freshness matters.',
      },
      {
        title: 'Invalidate on change',
        detail:
          'On updates delete or refresh affected keys, and use CloudFront invalidations or versioned asset names for CDN content.',
      },
    ],
    snippet: {
      label: 'Invalidate cached product pages at the CDN edge',
      language: 'bash',
      code: `aws cloudfront create-invalidation \\
  --distribution-id E123ABCDEFGHIJ \\
  --paths "/products/*"`,
    },
    misconceptions: [
      'Cache everything. Caching volatile or user-specific data creates stale responses and security leaks.',
      'Cache invalidation is easy. Naming, TTLs, and invalidation consistency are notoriously subtle; treat caching as a design decision.',
    ],
    tradeoffs: [
      'Speed and origin load reduction vs. data freshness and invalidation complexity',
      'Memory cost and an extra dependency vs. database savings',
    ],
    failureModes: [
      {
        symptom: 'Users see an old price after a product update',
        cause: 'The cache entry had a long TTL and was not invalidated when the product changed.',
        fix: 'Delete or update the cache key on write and keep TTLs short for price-sensitive data.',
      },
      {
        symptom: 'A cache stampede overwhelms the database after deploy',
        cause: 'A popular key expires and thousands of concurrent requests all miss and hit the database simultaneously.',
        fix: 'Use request coalescing or locks on cache misses, add jitter to TTLs, and consider stale-while-revalidate.',
      },
    ],
    keyTerms: [
      {
        term: 'TTL',
        definition: 'Time to live — how long a cached entry remains valid before expiring.',
      },
      {
        term: 'Cache hit ratio',
        definition: 'The share of requests served from cache instead of the origin.',
      },
      {
        term: 'Cache invalidation',
        definition: 'Removing or refreshing cached entries when underlying data changes.',
      },
    ],
    quiz: {
      question: 'What is the main risk of caching product prices with a long TTL?',
      options: [
        'The database becomes slower',
        'Users can see stale prices after an update until the cache expires',
        'CDN costs increase automatically',
        'CloudFront stops caching images',
      ],
      answer: 1,
      explanation:
        'A longer TTL means fewer origin hits but slower freshness. Pricing data usually needs invalidation on update or a short TTL.',
    },
    interview: {
      question: 'How do you prevent a cache stampede when a hot key expires?',
      answer:
        'Use a per-key lock or single-flight request so only one request recomputes while others wait, add jitter to TTLs, serve stale data briefly while refreshing in the background, and pre-warm hot keys before traffic arrives.',
    },
    related: ['s3-concept', 'read-replicas', 'latency-consistency'],
    visualizer: 'caching',
    labHint:
      'In the Cloud Lab, enable the Cache option in the data tier and watch latency and DB load fall.',
  },
  {
    id: 'async-processing',
    title: 'Asynchronous Processing',
    category: 'Performance & Cost',
    chapter: 'performance',
    difficulty: 'Intermediate',
    minutes: 7,
    tags: ['async', 'workers', 'background-jobs'],
    awsService: 'Amazon SQS + AWS Lambda + ECS workers',
    shortDefinition:
      'Moving slow work off the request path so users get a fast response while background workers finish the job.',
    content:
      'Asynchronous processing accepts a request, records the work in a queue or job store, and returns immediately while a worker completes it later. The user gets fast feedback and can poll or receive a notification for completion. It improves responsiveness and resilience because slow tasks no longer hold web connections or time out.',
    whyItMatters:
      'Image resizing, report generation, invoice emails, video encoding, and third-party sync are all poor fits for a synchronous request. Moving them to background workers makes the product feel faster and protects it from downstream slowness.',
    howItWorks: [
      {
        title: 'Separate the request from the work',
        detail:
          'The API validates the request, writes a job record or message, and returns 202 Accepted with a job ID.',
      },
      {
        title: 'Queue the job durably',
        detail:
          'SQS or a database-backed queue stores the job so it survives a web-tier restart.',
      },
      {
        title: 'Process with scalable workers',
        detail:
          'Workers poll the queue, do the heavy work, and update job status; scale them from queue depth.',
      },
      {
        title: 'Notify or let clients poll',
        detail:
          'Update a job status endpoint, send a WebSocket or push notification, or let clients poll until completion.',
      },
    ],
    snippet: {
      label: 'Invoke a worker asynchronously with Lambda',
      language: 'bash',
      code: `aws lambda invoke \\
  --function-name resize-image \\
  --invocation-type Event \\
  --payload '{"key":"uploads/cat.png"}' \\
  /dev/null`,
    },
    misconceptions: [
      'Async is always faster. Async makes the user-facing response faster but total work still takes time and is eventually consistent.',
      'Everything should be async. Simple reads and validations should stay synchronous so the user gets an immediate answer.',
    ],
    tradeoffs: [
      'Responsiveness and fault isolation vs. eventual completion and more moving parts',
      'Simple synchronous code vs. job state, retries, and idempotency to manage',
    ],
    failureModes: [
      {
        symptom: 'Jobs stay in "processing" forever',
        cause: 'A worker crashed after picking up the job and before updating status or deleting the message.',
        fix: 'Use visibility timeouts with retries, heartbeat progress, and a stalled-job alarm.',
      },
      {
        symptom: 'Users think the operation failed because the page never updates',
        cause: 'The async handoff is invisible, and no completion state or notification exists.',
        fix: 'Return a job ID, show progress state in the UI, and poll or push completion updates.',
      },
    ],
    keyTerms: [
      {
        term: '202 Accepted',
        definition: 'HTTP status indicating the request was accepted for asynchronous processing.',
      },
      {
        term: 'Worker',
        definition: 'A background process that consumes and completes queued jobs.',
      },
      {
        term: 'Job status',
        definition: 'A durable record of queued, processing, succeeded, or failed state.',
      },
    ],
    quiz: {
      question: 'Why return 202 Accepted from an async endpoint?',
      options: [
        'To indicate the work is accepted but not yet completed',
        'Because the server crashed',
        'To bypass authentication',
        'To force the client to retry immediately',
      ],
      answer: 0,
      explanation:
        '202 signals that the request was accepted for later processing. The response usually includes a job ID the client can poll for status.',
    },
    interview: {
      question: 'How would you design a reliable image-processing pipeline?',
      answer:
        'The API uploads the raw image to S3 and writes a job message to SQS, then returns 202 with a job ID. Workers scale from queue depth, download from S3, resize, upload results, and update status idempotently. Failures retry and then move to a DLQ for inspection.',
    },
    related: ['queues-messaging', 'event-driven', 'monolith-microservices'],
    visualizer: 'async-processing',
    labHint:
      'The Cloud Lab serves requests synchronously; raising traffic past capacity shows why slow work should leave the request path.',
  },
  {
    id: 'latency-consistency',
    title: 'Latency vs Consistency',
    category: 'Performance & Cost',
    chapter: 'performance',
    difficulty: 'Advanced',
    minutes: 8,
    tags: ['cap', 'consistency', 'distributed-systems'],
    awsService: 'DynamoDB eventual vs strong reads / Aurora Global Database',
    shortDefinition:
      'The trade-off between getting the freshest data immediately and answering requests with low latency.',
    content:
      'In distributed systems, replicas improve latency and availability but make freshness harder. Strong consistency waits for a quorum or primary acknowledgment so every read sees the latest write; eventual consistency answers from the nearest replica quickly and converges over time. Under a network partition, the CAP theorem forces a choice between consistency and availability.',
    whyItMatters:
      'Architects must pick the right consistency per operation. A bank balance transfer needs strong consistency; a social feed like count usually does not. Treating all data the same either makes the product slow or makes it incorrect.',
    howItWorks: [
      {
        title: 'Classify each read and write',
        detail:
          'Ask what happens if a user briefly sees stale data — financial balances and inventory differ from view counters.',
      },
      {
        title: 'Default to eventual consistency',
        detail:
          'Serve reads from nearby replicas or caches for speed and availability, and accept a small convergence window.',
      },
      {
        title: 'Use strong paths where correctness matters',
        detail:
          'Route critical reads to the primary, request strongly consistent reads, or use quorum writes for critical state.',
      },
      {
        title: 'Talk to users about stale data',
        detail:
          'Read-your-writes sessions or optimistic UI updates keep the experience trustworthy even when views are eventually consistent.',
      },
    ],
    snippet: {
      label: 'Read an item with strong consistency in DynamoDB',
      language: 'bash',
      code: `aws dynamodb get-item \\
  --table-name orders \\
  --key '{"orderId":{"S":"42"}}' \\
  --consistent-read`,
    },
    misconceptions: [
      'You can have perfect consistency and low latency at global scale. Network physics and partitions force trade-offs; you choose per access pattern.',
      'Consistency is always more important. For many features, speed and availability matter more than a few milliseconds of staleness.',
    ],
    tradeoffs: [
      'Strong consistency guarantees vs. higher latency, lower availability, and replica coordination cost',
      'Low-latency local reads vs. stale reads and read-your-writes complexity',
    ],
    failureModes: [
      {
        symptom: 'A user updates a setting and does not see the change on the next page load',
        cause: 'The write went to the primary but the read was served by a lagging replica.',
        fix: 'Pin reads to the primary for a short period after a write, or use session-stickiness to a consistent read path.',
      },
      {
        symptom: 'Competing writes across Regions overwrite each other',
        cause: 'Active-active multi-Region writes use last-writer-wins with no conflict policy.',
        fix: 'Use single-Region ownership for each key or conflict-free replicated data types with explicit resolution.',
      },
    ],
    keyTerms: [
      {
        term: 'Eventual consistency',
        definition: 'Replicas converge over time; reads may briefly return older values.',
      },
      {
        term: 'Strong consistency',
        definition: 'Every read after a completed write returns the latest value.',
      },
      {
        term: 'CAP theorem',
        definition: 'Under a network partition, a distributed store must choose consistency or availability.',
      },
    ],
    quiz: {
      question: 'Why does serving all reads from the nearest replica reduce consistency?',
      options: [
        'Replicas erase data periodically',
        'Updates take time to propagate across the network, so replicas can be briefly behind',
        'Replicas only support writes',
        'DNS caching changes the data',
      ],
      answer: 1,
      explanation:
        'Geographically distributed replicas receive writes asynchronously or with coordination latency. Until replication completes, a local read can return older data.',
    },
    interview: {
      question: 'Give an example where eventual consistency is the right choice.',
      answer:
        'A product catalog view counter or social like count: slightly stale numbers are harmless, and serving reads from nearby replicas or caches keeps latency low and availability high. Financial balance updates would instead need a strongly consistent path.',
    },
    related: ['read-replicas', 'caching-layers', 'multi-region-arch'],
    visualizer: 'latency-consistency',
    labHint:
      'In the Cloud Lab, Response Time and Error Rate trade off against load and capacity — tune the fleet to balance them.',
  },
  {
    id: 'cost-performance',
    title: 'Cost vs Performance',
    category: 'Performance & Cost',
    chapter: 'performance',
    difficulty: 'Intermediate',
    minutes: 7,
    tags: ['finops', 'rightsizing', 'cost'],
    awsService: 'AWS Cost Explorer + Compute Optimizer + Savings Plans',
    shortDefinition:
      'Choosing the right amount and type of resources to meet performance goals without overspending.',
    content:
      'Cloud performance scales with spending, but more capacity is not automatically better. Matching instance sizes, storage classes, and caching layers to actual demand gives the best experience per dollar. Cost optimization means measuring unit economics, eliminating waste like idle instances and forgotten volumes, and using pricing models such as Savings Plans for predictable baseline usage.',
    whyItMatters:
      'Architecture decisions show up directly on the bill. Teams that understand the cost of latency, capacity, and data transfer can make better trade-offs and avoid runaway spend while still meeting SLOs.',
    howItWorks: [
      {
        title: 'Define performance targets first',
        detail:
          'Set SLOs for latency, error rate, and throughput so cost discussions have a concrete bar to meet.',
      },
      {
        title: 'Right-size and use the right family',
        detail:
          'Analyze utilization with Compute Optimizer or CloudWatch; pick instance families matched to CPU, memory, or network needs.',
      },
      {
        title: 'Eliminate idle and stranded resources',
        detail:
          'Turn off dev environments out of hours, delete unattached volumes and old snapshots, and transition cold data to cheaper storage.',
      },
      {
        title: 'Commit where demand is predictable',
        detail:
          'Use Savings Plans or Reserved Instances for steady baseline load, and on-demand or Spot for variable and fault-tolerant work.',
      },
    ],
    snippet: {
      label: 'Query monthly cost grouped by AWS service',
      language: 'bash',
      code: `aws ce get-cost-and-usage \\
  --time-period Start=2026-12-01,End=2026-12-21 \\
  --granularity MONTHLY \\
  --metrics UnblendedCost \\
  --group-by Type=DIMENSION,Key=SERVICE`,
    },
    misconceptions: [
      'The cloud is infinite so I do not need to optimize. Unlimited capacity is still billed; unoptimized usage is the most common source of surprise spend.',
      'Auto-scaling solves all cost problems. A misconfigured minimum size, orphaned volumes, or expensive NAT traffic will keep billing regardless.',
    ],
    tradeoffs: [
      'Headroom and performance margin vs. lower cost through tighter sizing',
      'Spot and committed pricing savings vs. interruption risk and flexibility loss',
    ],
    failureModes: [
      {
        symptom: 'Costs rise steadily even though traffic is flat',
        cause: 'Instances are over-provisioned and old volumes or load balancers are never cleaned up.',
        fix: 'Tag resources by owner and environment, review idle resources monthly, and add budgets with alerts.',
      },
      {
        symptom: 'An incident causes a huge autoscaling bill',
        cause: 'A scaling policy has no maximum or reacts to a broken metric and launches the full cap.',
        fix: 'Set sensible max capacity, alarm on unusual scaling activity, and review scaling metrics.',
      },
    ],
    keyTerms: [
      {
        term: 'Right-sizing',
        definition: 'Choosing instance size and family that matches actual workload needs.',
      },
      {
        term: 'Savings Plan',
        definition: 'A flexible pricing commitment in exchange for lower usage rates.',
      },
      {
        term: 'FinOps',
        definition: 'The practice of bringing financial accountability to cloud spending.',
      },
    ],
    quiz: {
      question: 'Which action reduces cost for a steady, predictable 24/7 baseline workload?',
      options: [
        'Moving everything to Spot Instances without interruption handling',
        'Using Savings Plans or Reserved Instances for the predictable baseline',
        'Increasing max autoscaling capacity',
        'Storing all logs in the most expensive storage class',
      ],
      answer: 1,
      explanation:
        'Steady baseline usage is ideal for commitments that lower the hourly rate. Variable peaks can stay on-demand, and fault-tolerant extras can use Spot.',
    },
    interview: {
      question: 'How would you reduce cloud spend without hurting reliability?',
      answer:
        'Start with visibility: tag resources, allocate costs, find idle and oversized resources. Right-size and use autoscaling bounds, move cold data to cheaper tiers, use commitments for the predictable baseline, and optimize data transfer and NAT usage. Never cut redundancy or backups blindly.',
    },
    related: ['caching-layers', 'asg-concept', 'cloud-computing'],
    visualizer: 'cost-performance',
    labHint:
      'In the Cloud Lab, watch the estimated hourly cost change as you deploy instances and enable cache or replicas.',
  },
  {
    id: 'monolith-microservices',
    title: 'Monolith vs Microservices',
    category: 'Performance & Cost',
    chapter: 'performance',
    difficulty: 'Intermediate',
    minutes: 8,
    tags: ['architecture', 'microservices', 'deployment'],
    awsService: 'Amazon ECS / EKS + API Gateway',
    shortDefinition:
      'One deployable application vs. many small, independently deployed services communicating over a network.',
    content:
      'A monolith packages all features into one deployable unit with in-process calls. Microservices split the system into small services around business capabilities, each with its own deployment, scaling, and often its own data store. Microservices unlock independent team velocity and scaling but introduce network calls, distributed tracing, data consistency, and operational overhead.',
    whyItMatters:
      'The choice shapes team structure, deployment speed, and failure modes. Microservices are not automatically better; they are a trade of local simplicity for organizational and scaling independence.',
    howItWorks: [
      {
        title: 'Start with clear module boundaries',
        detail:
          'A well-structured modular monolith can later be split if needed; tangled code will be painful either way.',
      },
      {
        title: 'Split services around business capabilities',
        detail:
          'Each service owns its data and exposes a clear API or events instead of sharing tables.',
      },
      {
        title: 'Add platform capabilities',
        detail:
          'Containers, service discovery, API gateway, centralized logging, tracing, and CI/CD are prerequisites for operating many services.',
      },
      {
        title: 'Isolate failures and deployments',
        detail:
          'Independent scaling and rollouts are the payoff — but you need retries, timeouts, and circuit breakers to keep failures local.',
      },
    ],
    snippet: {
      label: 'Deploy one service in an ECS cluster',
      language: 'bash',
      code: `aws ecs update-service \\
  --cluster prod \\
  --service checkout-api \\
  --force-new-deployment`,
    },
    misconceptions: [
      'Microservices are always better. For small teams and early products, a modular monolith ships faster with far less operational load.',
      'Microservices are easier to manage. They require mature observability, CI/CD, and platform engineering to operate safely.',
    ],
    tradeoffs: [
      'Independent deployments and scaling vs. distributed system complexity and network failure modes',
      'Team autonomy vs. harder end-to-end debugging and transactional consistency',
    ],
    failureModes: [
      {
        symptom: 'One slow service causes the whole user journey to hang',
        cause: 'Synchronous calls without timeouts, retries with jitter, or circuit breakers create cascading failure.',
        fix: 'Add timeouts, bounded retries, circuit breakers, and fallback responses for non-critical dependencies.',
      },
      {
        symptom: 'Teams spend most of their time on infrastructure rather than features',
        cause: 'Many services were introduced before platform tooling and observability were in place.',
        fix: 'Invest in golden paths, CI/CD templates, tracing, and service ownership — or consolidate services back into fewer deployables.',
      },
    ],
    keyTerms: [
      {
        term: 'Modular monolith',
        definition: 'A single deployable with strong internal module boundaries.',
      },
      {
        term: 'Service boundaries',
        definition: 'Lines separating services around business capabilities and data ownership.',
      },
      {
        term: 'Circuit breaker',
        definition: 'A pattern that stops calling a failing dependency for a while to prevent cascades.',
      },
    ],
    quiz: {
      question: 'What is the main operational requirement for microservices that a monolith does not need?',
      options: [
        'A database',
        'Distributed observability and resilient network communication between services',
        'A user interface',
        'Version control',
      ],
      answer: 1,
      explanation:
        'Once calls cross a network, you need tracing, timeouts, retries, and failure isolation to debug and keep the system reliable.',
    },
    interview: {
      question: 'How do you decide between a monolith and microservices for a new product?',
      answer:
        'Start with a modular monolith if the domain and team are still evolving. Split into services when independent scaling, deployment cadence, or team ownership boundaries justify the operational cost, and when platform tooling for observability and CI/CD is ready.',
    },
    related: ['event-driven', 'horizontal-scaling', 'cost-performance'],
    visualizer: 'architecture-style',
    labHint:
      'The Cloud Lab scales a fleet of identical instances; microservices would let you scale each capability independently.',
  },
];

export const CONCEPT_IDS = new Set(concepts.map((concept) => concept.id));

export function getConcept(id: string): Concept | undefined {
  return concepts.find((concept) => concept.id === id);
}

export function getChapter(id: ChapterId): ConceptChapter {
  return CONCEPT_CHAPTERS.find((chapter) => chapter.id === id) ?? CONCEPT_CHAPTERS[0];
}

export function conceptsByChapter(chapterId: ChapterId): Concept[] {
  return concepts.filter((concept) => concept.chapter === chapterId);
}

export function getConceptNeighbors(id: string): {
  prev: Concept | null;
  next: Concept | null;
} {
  const index = concepts.findIndex((concept) => concept.id === id);
  if (index < 0) return { prev: null, next: null };
  return {
    prev: index > 0 ? concepts[index - 1] : null,
    next: index < concepts.length - 1 ? concepts[index + 1] : null,
  };
}

export const CONCEPT_COUNT = concepts.length;
