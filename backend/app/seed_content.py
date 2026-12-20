"""Demo catalogue: real, short lessons so every AI feature has meaningful material to work with."""

COURSES = [
    {
        "title": "Machine Learning Foundations",
        "category": "Data & AI",
        "level": "beginner",
        "cover": "indigo",
        "subtitle": "From data to predictions: the core ideas behind every ML system",
        "tags": ["machine learning", "python", "statistics"],
        "rating": 4.8,
        "description": "Understand how machines learn from data. You will learn supervised and unsupervised "
        "learning, how to evaluate models honestly and how to avoid the most common mistakes.",
        "lessons": [
            (
                "What is machine learning?",
                12,
                "Machine learning is a branch of artificial intelligence in which computers learn patterns from data "
                "instead of following hand-written rules. In supervised learning the training data contains labels, "
                "such as the price of each house, and the model learns to predict the label for new examples. "
                "In unsupervised learning there are no labels, and the algorithm looks for structure, for example "
                "groups of similar customers. Reinforcement learning is a third family where an agent learns by "
                "receiving rewards for its actions. Every project starts by defining the problem, collecting data "
                "and choosing a metric that reflects what success means for the business.",
            ),
            (
                "Features, labels and datasets",
                15,
                "A dataset is a table where each row is an example and each column is a feature. Features are the "
                "inputs the model uses, such as the area of a house or the number of rooms. The label is the value "
                "we want to predict. Good features carry signal about the label, while irrelevant features add noise. "
                "Categorical features such as the city must be encoded as numbers, commonly with one-hot encoding. "
                "Numerical features are often scaled so that large values do not dominate distance-based models like "
                "k-nearest neighbours. Missing values must be handled with imputation or by removing rows.",
            ),
            (
                "Training, validation and test sets",
                14,
                "To know whether a model generalises, we split the data. The training set is used to fit the model, "
                "the validation set is used to tune hyperparameters, and the test set is used only once at the end. "
                "Using the test set during development leaks information and produces optimistic results. "
                "Cross-validation repeats the split several times and averages the scores, which gives a more stable "
                "estimate on small datasets. Overfitting happens when a model memorises the training data and "
                "performs poorly on new data; regularisation and more data are common remedies.",
            ),
            (
                "Evaluating classifiers",
                16,
                "Accuracy is the share of correct predictions, but it is misleading when classes are imbalanced. "
                "Precision measures how many predicted positives are correct, while recall measures how many real "
                "positives were found. The F1 score is the harmonic mean of precision and recall. A confusion matrix "
                "shows true positives, false positives, true negatives and false negatives in one table. The ROC curve "
                "plots the true positive rate against the false positive rate for every threshold, and the area under "
                "the curve summarises ranking quality in a single number.",
            ),
        ],
        "quiz": "Machine Learning Basics Check",
    },
    {
        "title": "Modern Web Development with React",
        "category": "Web Development",
        "level": "intermediate",
        "cover": "sky",
        "subtitle": "Components, state and data fetching for production apps",
        "tags": ["react", "javascript", "frontend"],
        "rating": 4.7,
        "description": "Build fast, accessible interfaces with React. Learn components, hooks, state management "
        "and how to fetch data the right way.",
        "lessons": [
            (
                "Thinking in components",
                11,
                "React applications are built from components, small reusable functions that return a description of "
                "the user interface. A component receives data through props and should render the same output for "
                "the same props. Breaking a page into components such as a header, a list and a list item makes code "
                "easier to test and reuse. Composition, where components contain other components, is preferred over "
                "inheritance. Keys help React identify list items between renders, so they must be stable and unique.",
            ),
            (
                "State and hooks",
                15,
                "State is data that changes over time and causes the component to re-render. The useState hook "
                "returns the current value and a setter function. The useEffect hook runs side effects such as "
                "subscriptions after rendering, and its dependency array controls when it runs again. Derived values "
                "should be computed during rendering instead of being stored in state. When several components need "
                "the same state, lift it up to their closest common parent or use context.",
            ),
            (
                "Fetching data",
                13,
                "Data fetching should handle loading, error and success states explicitly. Libraries such as TanStack "
                "Query cache server data, deduplicate requests and refetch stale data in the background. Requests in "
                "effects must be cancelled with an AbortController when the component unmounts to avoid race "
                "conditions. Server components in modern frameworks can fetch data on the server, which reduces the "
                "amount of JavaScript sent to the browser.",
            ),
            (
                "Accessibility essentials",
                10,
                "Accessible interfaces work for everyone, including people who use screen readers or keyboards. "
                "Use semantic elements such as button and nav instead of generic div elements. Every image needs "
                "alternative text, and every form input needs a label. Colour contrast must be high enough to read. "
                "Focus must be visible and move in a logical order. ARIA attributes fill gaps but never replace "
                "native semantics.",
            ),
        ],
        "quiz": "React Fundamentals Quiz",
    },
    {
        "title": "أساسيات علم البيانات",
        "category": "Data & AI",
        "level": "beginner",
        "cover": "amber",
        "language": "ar",
        "subtitle": "تعلّم تحليل البيانات واستخلاص القرارات منها خطوة بخطوة",
        "tags": ["تحليل البيانات", "إحصاء", "بايثون"],
        "rating": 4.9,
        "description": "دورة عربية تشرح دورة حياة مشروع البيانات من جمع البيانات وتنظيفها إلى التحليل والتصوير "
        "وعرض النتائج على أصحاب القرار.",
        "lessons": [
            (
                "ما هو علم البيانات؟",
                10,
                "علم البيانات مجال يجمع بين الإحصاء والبرمجة وفهم مجال العمل لاستخلاص معرفة مفيدة من البيانات. "
                "يبدأ المشروع بطرح سؤال واضح يهم المؤسسة، ثم جمع البيانات المناسبة من قواعد البيانات أو الملفات. "
                "بعد ذلك تأتي مرحلة التنظيف التي تستهلك غالبًا معظم وقت المحلل. ثم يُجرى التحليل الاستكشافي "
                "لفهم التوزيعات والعلاقات، وأخيرًا تُعرض النتائج بلغة بسيطة تساعد على اتخاذ القرار.",
            ),
            (
                "تنظيف البيانات",
                14,
                "البيانات الحقيقية تحتوي على قيم مفقودة وقيم مكررة وأخطاء في الإدخال. القيم المفقودة يمكن حذفها "
                "أو تعويضها بالمتوسط أو الوسيط حسب طبيعة العمود. القيم المكررة تُحذف حتى لا تؤثر على النتائج. "
                "القيم الشاذة هي قيم بعيدة جدًا عن بقية البيانات، ويجب التحقق منها قبل حذفها لأنها قد تكون "
                "صحيحة. توحيد الصيغ مثل التواريخ والعملات خطوة أساسية قبل أي تحليل.",
            ),
            (
                "الإحصاء الوصفي",
                12,
                "الإحصاء الوصفي يلخص البيانات بأرقام قليلة. المتوسط هو مجموع القيم مقسومًا على عددها، والوسيط "
                "هو القيمة التي تقع في المنتصف بعد الترتيب، وهو أقل تأثرًا بالقيم الشاذة من المتوسط. الانحراف "
                "المعياري يقيس مدى تشتت القيم حول المتوسط. معامل الارتباط يقيس قوة العلاقة الخطية بين متغيرين، "
                "لكن الارتباط لا يعني السببية.",
            ),
            (
                "تصوير البيانات",
                11,
                "التصوير الجيد يوصل الفكرة بسرعة. المخطط العمودي مناسب لمقارنة الفئات، والمخطط الخطي مناسب "
                "لعرض التغير عبر الزمن، ومخطط التشتت يوضح العلاقة بين متغيرين. يجب أن يحمل كل مخطط عنوانًا "
                "واضحًا وأسماء للمحاور. الألوان تُستخدم لإبراز المعلومة المهمة وليس للزينة، وتجنب المخططات "
                "الدائرية عندما تكون الفئات كثيرة.",
            ),
        ],
        "quiz": "اختبار أساسيات علم البيانات",
    },
    {
        "title": "Cloud Computing Essentials",
        "category": "Cloud & DevOps",
        "level": "beginner",
        "cover": "emerald",
        "subtitle": "Servers, containers and deployment explained clearly",
        "tags": ["cloud", "docker", "devops"],
        "rating": 4.6,
        "description": "Learn the building blocks of the cloud: compute, storage, networking, containers and "
        "continuous delivery.",
        "lessons": [
            (
                "Cloud service models",
                10,
                "Cloud computing delivers computing resources over the internet on demand. Infrastructure as a "
                "Service provides virtual machines and networks, Platform as a Service manages the runtime so teams "
                "only deploy code, and Software as a Service delivers complete applications. Elasticity lets "
                "systems scale up during peaks and down to save money. Providers charge for what you use, so "
                "monitoring cost is part of operating in the cloud.",
            ),
            (
                "Containers with Docker",
                14,
                "A container packages an application with its dependencies so that it runs the same way everywhere. "
                "A Dockerfile describes how to build an image layer by layer. Images are stored in a registry and "
                "started as containers. Containers share the host kernel, which makes them lighter than virtual "
                "machines. Docker Compose describes multi-container applications, such as an API and a database, "
                "in one file.",
            ),
            (
                "Continuous integration and delivery",
                12,
                "Continuous integration runs automated tests on every change so that problems are found early. "
                "Continuous delivery keeps the main branch always deployable, and continuous deployment releases "
                "every passing change automatically. Pipelines are defined as code, for example with GitHub Actions. "
                "Feature flags and blue-green deployments reduce the risk of releases and allow fast rollback.",
            ),
            (
                "Observability",
                11,
                "Observability is the ability to understand a system from its outputs. Logs record discrete events, "
                "metrics are numeric measurements over time such as latency and error rate, and traces follow a "
                "request across services. Service level objectives define the reliability users expect, and alerts "
                "should fire on symptoms that affect users rather than on every internal error.",
            ),
        ],
        "quiz": "Cloud Essentials Quiz",
    },
    {
        "title": "Product Design & UX Research",
        "category": "Design",
        "level": "intermediate",
        "cover": "rose",
        "subtitle": "Design products people love with evidence, not guesses",
        "tags": ["ux", "research", "design"],
        "rating": 4.7,
        "description": "Learn to research user needs, test ideas quickly and design interfaces that are clear "
        "and usable.",
        "lessons": [
            (
                "User research methods",
                13,
                "User research reduces the risk of building the wrong product. Interviews reveal motivations and "
                "pain points, while surveys measure how common they are. Usability testing observes real users "
                "completing tasks with a prototype. Five participants usually reveal most usability problems in one "
                "round. Research findings are synthesised into insights and personas that guide design decisions.",
            ),
            (
                "Information architecture",
                11,
                "Information architecture organises content so that people can find what they need. Card sorting "
                "shows how users group topics, and tree testing checks whether they can find items in a proposed "
                "navigation. Labels should use the words of users rather than internal jargon. A clear hierarchy, "
                "consistent navigation and good search reduce cognitive load.",
            ),
            (
                "Visual hierarchy and layout",
                12,
                "Visual hierarchy guides the eye to the most important element first. Size, colour, contrast and "
                "whitespace create emphasis. A grid aligns elements and makes layouts feel calm and predictable. "
                "Typography should use a limited number of sizes with comfortable line length. Consistent spacing "
                "tokens make interfaces look polished and are easier to implement in code.",
            ),
            (
                "Prototyping and testing",
                10,
                "Prototypes let teams test ideas before writing production code. Low-fidelity sketches are fast and "
                "invite feedback on structure, while high-fidelity prototypes test details and interactions. Each "
                "test should have clear tasks and success criteria. Iterating on feedback in short cycles leads to "
                "better products than one large redesign.",
            ),
        ],
        "quiz": "UX Research Quiz",
    },
    {
        "title": "Python for Automation",
        "category": "Programming",
        "level": "beginner",
        "cover": "violet",
        "subtitle": "Automate boring tasks with clean, tested Python",
        "tags": ["python", "automation", "scripting"],
        "rating": 4.8,
        "description": "Write Python scripts that save hours every week: files, spreadsheets, web APIs and "
        "scheduled jobs.",
        "lessons": [
            (
                "Python essentials",
                12,
                "Python is a readable language that is popular for automation. Variables hold values, lists store "
                "ordered collections and dictionaries map keys to values. Functions group reusable logic and should "
                "do one thing well. Virtual environments isolate the dependencies of each project, and pip installs "
                "packages from the Python Package Index.",
            ),
            (
                "Working with files",
                11,
                "The pathlib module represents file system paths as objects and works on every operating system. "
                "Files should be opened with a context manager so that they are closed automatically. The csv module "
                "reads and writes comma-separated files, and the json module handles structured data. Large files "
                "should be processed line by line instead of loading everything into memory.",
            ),
            (
                "Calling web APIs",
                13,
                "Most services expose an HTTP API. The requests or httpx libraries send GET and POST requests and "
                "parse JSON responses. Always set a timeout, check the status code and handle errors. API keys must "
                "be stored in environment variables, never in source code. Rate limits restrict how many requests "
                "you can make, so retries should use exponential backoff.",
            ),
            (
                "Testing and scheduling",
                10,
                "Automated tests with pytest give confidence that scripts keep working after changes. Small pure "
                "functions are the easiest to test. Logging records what a script did and why it failed. Scripts can "
                "run on a schedule with cron on Linux or Task Scheduler on Windows, or in the cloud with a scheduled "
                "workflow.",
            ),
        ],
        "quiz": "Python Automation Quiz",
    },
]

TEACHERS = [
    ("Dr. Lina Haddad", "teacher@noor.dev", "Machine learning researcher · 12 years teaching"),
    ("Omar Al-Khatib", "omar@noor.dev", "Senior frontend engineer"),
    ("Sara Nasser", "sara@noor.dev", "Cloud architect & product designer"),
]

STUDENT_NAMES = [
    "Yousef Saleh",
    "Maya Odeh",
    "Khaled Mansour",
    "Rania Ali",
    "Ahmad Zaid",
    "Noor Hamdan",
    "Tariq Fares",
    "Huda Qasem",
    "Sami Rashid",
    "Layla Amin",
    "Faris Jaber",
    "Dana Khoury",
    "Hassan Yaseen",
    "Reem Taha",
    "Ziad Najjar",
    "Aya Shami",
    "Basel Issa",
    "Jana Darwish",
    "Kareem Aziz",
    "Salma Haddad",
    "Adam Barakat",
    "Mona Saeed",
    "Rami Nour",
    "Lana Abbas",
]
