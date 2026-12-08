// Mehdy: a small local chatbot that answers from Mehdi's CV.
// No API and no network call: questions are matched to topics by keywords,
// in French or English. To change an answer, edit KB below.

const MAIL = 'issad.mehdi.noureddine@gmail.com';

// Links inside answers: [label](href). Anchors (#conv2) fly the camera to that layer.
const KB = [
  {
    id: 'greet', w: 0.5,
    k: ['bonjour', 'salut', 'salam', 'coucou', 'bonsoir', 'hello', 'hi', 'hey', 'good morning'],
    fr: 'Bonjour. Je suis Mehdy, le double numérique de Mehdi. Je réponds à partir de son CV : formation, projets, compétences, expérience, langues, contact.',
    en: 'Hello. I am Mehdy, Mehdi’s digital double. I answer from his CV: education, projects, skills, experience, languages, contact.',
  },
  {
    id: 'who',
    k: ['qui es tu', 'qui est', 'presente toi', 'presentation', 'parle moi de toi', 'profil', 'who are you', 'who is', 'about you', 'introduce', 'yourself', 'profile', 'summary'],
    fr: 'Je suis Mehdi Nour Eddine ISSAD, 23 ans, étudiant en Master 2 informatique (ingénierie des systèmes d’information) à Sidi Bel Abbès. Je construis des modèles de vision par deep learning et des agents LLM. [Voir l’entrée du réseau](#input)',
    en: 'I am Mehdi Nour Eddine ISSAD, 23, a second-year master’s student in computer science (information systems engineering) in Sidi Bel Abbès. I build deep-learning vision models and LLM agents. [See the input layer](#input)',
  },
  {
    id: 'age',
    k: ['age', 'quel age', 'ans', 'how old', 'old are'],
    fr: 'J’ai 23 ans.',
    en: 'I am 23.',
  },
  {
    id: 'where',
    k: ['ou habites', 'ou vis', 'habite', 'ville', 'adresse', 'ou es tu', 'localisation', 'where', 'live', 'based', 'location', 'city', 'algerie', 'algeria', 'sidi bel abbes', 'permis', 'driving', 'driver', 'conduire'],
    fr: 'J’habite à Sidi Bel Abbès, en Algérie. J’ai aussi le permis B.',
    en: 'I live in Sidi Bel Abbès, Algeria. I also hold a driving licence (B).',
  },
  {
    id: 'contact',
    k: ['contact', 'contacter', 'joindre', 'email', 'e mail', 'mail', 'telephone', 'numero', 'appeler', 'phone', 'call', 'reach', 'number', 'write to'],
    fr: `Écrivez-moi à [${MAIL}](mailto:${MAIL}) ou appelez le [+213 791 80 03 75](tel:+213791800375). [Voir la couche de sortie](#output)`,
    en: `Email me at [${MAIL}](mailto:${MAIL}) or call [+213 791 80 03 75](tel:+213791800375). [See the output layer](#output)`,
  },
  {
    id: 'linkedin',
    k: ['linkedin', 'reseaux', 'social', 'github', 'code', 'depot', 'repo', 'repository'],
    fr: 'Mon code est sur [GitHub](https://github.com/mehdiXai) et mon profil sur [LinkedIn](https://www.linkedin.com/in/issadmehdi). L’e-mail reste le plus rapide : [écrire](mailto:' + MAIL + ').',
    en: 'My code is on [GitHub](https://github.com/mehdiXai) and my profile on [LinkedIn](https://www.linkedin.com/in/issadmehdi). Email is still the fastest: [write to me](mailto:' + MAIL + ').',
  },
  {
    id: 'cv',
    k: ['cv', 'curriculum', 'resume', 'pdf', 'telecharger', 'download'],
    fr: 'Le CV complet est ici : [télécharger le PDF](/cv-mehdi-issad.pdf).',
    en: 'The full CV is here: [download the PDF](/cv-mehdi-issad.pdf).',
  },
  {
    id: 'edu',
    k: ['formation', 'etudes', 'etudie', 'diplome', 'master', 'licence informatique', 'universite', 'cursus', 'ecole', 'education', 'degree', 'study', 'studies', 'university', 'bachelor', 'school', 'djillali', 'liabes'],
    fr: 'Master informatique, ingénierie des systèmes d’information, de 2025 à 2027 (en cours), à l’Université Djillali Liabès : IA, apprentissage automatique, data mining, datawarehouse, aide à la décision. Avant, une Licence informatique (2022 à 2025), même université : algorithmique, bases de données, génie logiciel, web, BI. [Voir la couche Conv 1](#conv1)',
    en: 'Master’s in computer science, information systems engineering, 2025 to 2027 (in progress), at Djillali Liabès University: AI, machine learning, data mining, data warehousing, decision support. Before that, a bachelor’s in computer science (2022 to 2025), same university: algorithms, databases, software engineering, web, BI. [See the Conv 1 layer](#conv1)',
  },
  {
    id: 'skills',
    k: ['competence', 'competences', 'stack', 'technologie', 'technologies', 'langage', 'programmation', 'outil', 'outils', 'maitrise', 'sais faire', 'skills', 'skill', 'tools', 'programming', 'tech', 'know', 'framework'],
    fr: 'Langages : Python, R, SQL, PL/SQL, C++, TypeScript. ML et données : TensorFlow, Keras, PyTorch, Scikit-learn, OpenCV, Pandas, NumPy, AutoML, Matplotlib. Bases : Oracle, MySQL, Databricks (notions). Web et API : FastAPI, HTML et CSS, PHP, API LLM. Outils : Docker, Git, Jupyter, Colab, VS Code. Design : Illustrator, Photoshop. [Voir la couche Pool 1](#pool1)',
    en: 'Languages: Python, R, SQL, PL/SQL, C++, TypeScript. ML and data: TensorFlow, Keras, PyTorch, Scikit-learn, OpenCV, Pandas, NumPy, AutoML, Matplotlib. Databases: Oracle, MySQL, Databricks (basics). Web and APIs: FastAPI, HTML and CSS, PHP, LLM APIs. Tools: Docker, Git, Jupyter, Colab, VS Code. Design: Illustrator, Photoshop. [See the Pool 1 layer](#pool1)',
  },
  {
    id: 'python', w: 0.8,
    k: ['python', 'tensorflow', 'pytorch', 'keras', 'scikit', 'sklearn', 'opencv', 'pandas', 'numpy', 'deep learning', 'machine learning', 'apprentissage', 'cnn', 'vision', 'ia', 'ai'],
    fr: 'Python est mon langage principal. En deep learning j’utilise TensorFlow, Keras et PyTorch, avec OpenCV pour l’image et Scikit-learn, Pandas, NumPy pour les données. Mes deux modèles de vision : l’empreinte palmaire (F1 97 %) et le monkeypox (F1 84 %). [Voir les projets](#conv2)',
    en: 'Python is my main language. For deep learning I use TensorFlow, Keras and PyTorch, with OpenCV for images and Scikit-learn, Pandas, NumPy for data. My two vision models: palm print (F1 97%) and monkeypox (F1 84%). [See the projects](#conv2)',
  },
  {
    id: 'db', w: 0.8,
    k: ['sql', 'oracle', 'mysql', 'databricks', 'base de donnees', 'bases de donnees', 'database', 'databases', 'plsql', 'datawarehouse'],
    fr: 'SQL et PL/SQL sur Oracle et MySQL, des notions de Databricks, et la certification DataCamp « Principes fondamentaux de SQL » (2026).',
    en: 'SQL and PL/SQL on Oracle and MySQL, some Databricks, and the DataCamp “SQL Fundamentals” certificate (2026).',
  },
  {
    id: 'projects',
    k: ['projet', 'projets', 'realisation', 'realisations', 'portfolio', 'travaux', 'project', 'projects', 'built', 'work on', 'worked on'],
    fr: 'Cinq projets : identification par empreinte palmaire (ResNet50V2, F1 97 %), détection du monkeypox (MobileNetV3, F1 84 %), Data Scientist Agent (agent LLM, en cours), assistant WhatsApp multicanal (50 commandes validées, −70 % de charge), détection d’objets par NLP (spaCy). Demandez-moi les détails de l’un d’eux. [Voir la couche Conv 2](#conv2)',
    en: 'Five projects: palm-print identification (ResNet50V2, F1 97%), monkeypox detection (MobileNetV3, F1 84%), Data Scientist Agent (LLM agent, in progress), multichannel WhatsApp assistant (50 orders confirmed, −70% workload), object detection with NLP (spaCy). Ask me about any of them. [See the Conv 2 layer](#conv2)',
  },
  {
    id: 'palm', w: 1.5,
    k: ['palm', 'palmaire', 'empreinte', 'biometrie', 'biometric', 'resnet', 'casia', 'bmpd', 'pfe', 'fin de cycle', 'final project', 'thesis', 'memoire'],
    fr: 'Mon projet de fin de Licence (2025) : identifier une personne par son empreinte palmaire. Transfer learning sur ResNet50V2 avec fine-tuning sélectif, entraîné sur CASIA (7 200 images multispectrales) et BMPD (1 460 photos de smartphone). F1 de 97 % sur CASIA et 94,7 % sur BMPD. Outils : Python, TensorFlow, Keras, OpenCV, Scikit-learn. [Voir la carte](#conv2)',
    en: 'My bachelor’s final project (2025): identifying a person from their palm print. Transfer learning on ResNet50V2 with selective fine-tuning, trained on CASIA (7,200 multispectral images) and BMPD (1,460 smartphone photos). F1 of 97% on CASIA and 94.7% on BMPD. Tools: Python, TensorFlow, Keras, OpenCV, Scikit-learn. [See the map](#conv2)',
  },
  {
    id: 'mpox', w: 1.5,
    k: ['monkeypox', 'mpox', 'variole', 'lesion', 'lesions', 'peau', 'skin', 'mobilenet', 'medical', 'medicale'],
    fr: 'Projet personnel (2024) : classer des images de lésions cutanées du monkeypox. Transfer learning sur MobileNetV3-Large avec fine-tuning sélectif, sur le Monkeypox Skin Lesion Dataset (228 images). F1 de 84 %. Outils : Python, PyTorch, OpenCV, Scikit-learn.',
    en: 'Personal project (2024): classifying monkeypox skin-lesion images. Transfer learning on MobileNetV3-Large with selective fine-tuning, on the Monkeypox Skin Lesion Dataset (228 images). F1 of 84%. Tools: Python, PyTorch, OpenCV, Scikit-learn.',
  },
  {
    id: 'agent', w: 1.5,
    k: ['agent', 'data scientist', 'automl', 'llm', 'automatise', 'automation', 'dataset'],
    fr: 'Data Scientist Agent, en cours depuis 2026 : un agent basé sur un LLM qui analyse un dataset, propose les modèles de machine learning adaptés et automatise la préparation des données, l’entraînement et l’évaluation. Outils : Python, AutoML, LLM, Pandas, Scikit-learn.',
    en: 'Data Scientist Agent, in progress since 2026: an LLM-based agent that analyses a dataset, proposes fitting machine-learning models and automates data preparation, training and evaluation. Tools: Python, AutoML, LLM, Pandas, Scikit-learn.',
  },
  {
    id: 'whatsapp', w: 1.5,
    k: ['whatsapp', 'assistant', 'conversationnel', 'commande', 'commandes', 'elevenlabs', 'vocal', 'voix', 'voice', 'orders', 'order', 'boutique', 'shop', 'fastapi', 'webhook', 'multicanal', 'multichannel'],
    fr: 'Assistant conversationnel multicanal, en cours depuis 2026 : il confirme les commandes d’une boutique en ligne sur WhatsApp, par message et par appel vocal, en deux langues. 50 commandes validées, charge de travail réduite de 70 %. Outils : Python, FastAPI, WhatsApp Business API, ElevenLabs, LLM, webhooks, Docker.',
    en: 'Multichannel conversational assistant, in progress since 2026: it confirms an online shop’s orders on WhatsApp, by message and voice call, in two languages. 50 orders confirmed, workload down 70%. Tools: Python, FastAPI, WhatsApp Business API, ElevenLabs, LLM, webhooks, Docker.',
  },
  {
    id: 'nlp', w: 1.5,
    k: ['experience', 'experiences', 'travail', 'travaille', 'emploi', 'job', 'poste', 'work', 'worked', 'career', 'carriere', 'patisserie', 'boulangerie', 'fleuron', 'manager', 'pastry', 'bakery', 'djezzy', 'hasnaoui', 'animateur', 'stand', 'sales'],
    fr: 'Depuis décembre 2026, je fais un stage à l’Agence Spatiale Algérienne, à Oran. Avant : animateur commercial chez Djezzy (août 2025), stage d’application de Licence au Groupe des Sociétés HASNAOUI (2024 à 2025), et de 2021 à 2026 co-responsable de la boulangerie-pâtisserie Le Fleuron à Sidi Bel Abbès. [Voir la couche Pool 2](#pool2)',
    en: 'Since December 2026 I have been interning at the Algerian Space Agency in Oran. Before that: sales promoter at Djezzy (August 2025), a bachelor’s placement at the HASNAOUI Group of Companies (2024 to 2025), and from 2021 to 2026 co-manager of the Le Fleuron bakery and pastry shop in Sidi Bel Abbès. [See the Pool 2 layer](#pool2)',
  },
  {
    id: 'exp',
    k: ['experience', 'experiences', 'travail', 'travaille', 'emploi', 'job', 'poste', 'work', 'worked', 'career', 'carriere', 'patisserie', 'fleuron', 'gerant', 'manager', 'pastry'],
    fr: 'De 2021 à 2026, j’ai géré la pâtisserie artisanale Le Fleuron à Sidi Bel Abbès : suivi des ventes, relation client, coordination de l’équipe. En janvier 2027, stage prévu à l’Agence Spatiale Algérienne, à Oran. [Voir la couche Pool 2](#pool2)',
    en: 'From 2021 to 2026 I managed Le Fleuron, an artisan pastry shop in Sidi Bel Abbès: sales tracking, customer relations, team coordination. In January 2027, a planned internship at the Algerian Space Agency in Oran. [See the Pool 2 layer](#pool2)',
  },
  {
    id: 'asal', w: 1.3,
    k: ['stage', 'stages', 'internship', 'intern', 'agence spatiale', 'space agency', 'asal', 'oran', 'esa', 'satellite', 'satellites', 'telemetrie', 'telemetry', 'anomalie', 'anomalies', 'anomaly', 'serie temporelle', 'time series'],
    fr: 'Depuis décembre 2026, je fais un stage à l’Agence Spatiale Algérienne, à Oran. J’étudie le dataset de l’ESA pour détecter des anomalies et des changements de comportement dans des séries temporelles de télémétrie satellitaire.',
    en: 'Since December 2026 I have been interning at the Algerian Space Agency in Oran. I study the ESA dataset to detect anomalies and behaviour changes in satellite telemetry time series.',},
  {
    id: 'certs',
    k: ['certificat', 'certificats', 'certification', 'certifications', 'deeplearning', 'datacamp', 'udemy', 'supervised', 'coursera', 'cours', 'course', 'courses', 'certificate', 'certificates'],
    fr: 'DataCamp, Principes fondamentaux de SQL (2026). DeepLearning.AI, Supervised Machine Learning (2026). Udemy, Analyse de données avec Python (2025).',
    en: 'DataCamp, SQL Fundamentals (2026). DeepLearning.AI, Supervised Machine Learning (2026). Udemy, Data Analysis with Python (2025).',
  },
  {
    id: 'langs',
    k: ['langue', 'langues', 'parles', 'arabe', 'francais', 'anglais', 'tcf', 'language', 'languages', 'speak', 'arabic', 'french', 'english'],
    fr: 'Arabe : langue maternelle. Français : bilingue, C2 (TCF 649 sur 699). Anglais : avancé, B2. [Voir la couche dense](#dense)',
    en: 'Arabic: native. French: bilingual, C2 (TCF 649 of 699). English: advanced, B2. [See the dense layer](#dense)',
  },
  {
    id: 'soft',
    k: ['soft', 'qualite', 'qualites', 'personnalite', 'force', 'forces', 'atout', 'atouts', 'leadership', 'equipe', 'strength', 'strengths', 'personality', 'team', 'teamwork'],
    fr: 'Pensée critique et analytique, travail d’équipe, leadership et autonomie. Co-diriger une boulangerie-pâtisserie pendant cinq ans m’a appris la relation client et la coordination d’une équipe.',
    en: 'Critical and analytical thinking, teamwork, leadership and autonomy. Co-managing a bakery and pastry shop for five years taught me customer relations and team coordination.',
  },
  {
    id: 'hire',
    k: ['disponible', 'disponibilite', 'recruter', 'embaucher', 'recrutement', 'opportunite', 'collaborer', 'collaboration', 'freelance', 'available', 'availability', 'hire', 'hiring', 'recruit', 'opportunity', 'collaborate'],
    fr: `Je suis en stage à l’Agence Spatiale Algérienne depuis décembre 2026. Pour toute autre proposition, écrivez-moi : [${MAIL}](mailto:${MAIL}).`,
en: `I have been interning at the Algerian Space Agency since December 2026. For any other offer, email me: [${MAIL}](mailto:${MAIL}).`,
  },
  {
    id: 'site', w: 0.9,
    k: ['site', 'ce portfolio', 'this portfolio', 'website', 'three', 'gsap', 'lenis'],
    fr: 'Ce portfolio est un réseau de neurones convolutif : la photo de mon CV est l’entrée, et chaque couche la transforme réellement dans votre navigateur. Chaque couche porte une partie du CV. Fait avec Three.js, GSAP et Lenis.',
    en: 'This portfolio is a convolutional neural network: my CV photo is the input, and each layer really transforms it in your browser. Each layer carries one part of the CV. Built with Three.js, GSAP and Lenis.',
  },
  // The network's layers: what each one does, and which part of the CV it carries here.
  {
    id: 'cnn', w: 1.2,
    k: ['cnn', 'reseau convolutif', 'reseau de neurones', 'neural network', 'convolutional', 'couches', 'layers', 'architecture', 'schema'],
    fr: 'Un CNN (réseau de neurones convolutif) est le modèle classique pour reconnaître des images. L’image traverse des couches : des convolutions qui détectent des motifs, du pooling qui réduit la taille, puis des couches denses qui décident. Ici : Entrée (profil), Conv 1 (formation), Pool 1 (compétences), Conv 2 (projets), Pool 2 (expérience), Dense (langues), Softmax (contact). Demandez-moi « c’est quoi Conv 1 ? » pour le détail.',
    en: 'A CNN (convolutional neural network) is the classic model for recognising images. The image passes through layers: convolutions that detect patterns, pooling that shrinks the size, then dense layers that decide. Here: Input (profile), Conv 1 (education), Pool 1 (skills), Conv 2 (projects), Pool 2 (experience), Dense (languages), Softmax (contact). Ask me “what is Conv 1?” for details.',
  },
  {
    id: 'input-layer', w: 1.6,
    k: ['entree', 'couche d entree', 'input', 'input layer', '224'],
    fr: 'L’entrée est l’image donnée au réseau : 224 × 224 pixels × 3 canaux de couleur (rouge, vert, bleu). Ici c’est la photo de mon CV, et elle porte mon profil. [Voir l’entrée](#input)',
    en: 'The input is the image given to the network: 224 × 224 pixels × 3 colour channels (red, green, blue). Here it is my CV photo, and it carries my profile. [See the input](#input)',
  },
  {
    id: 'conv', w: 1.4,
    k: ['conv', 'convolution', 'convolutions', 'filtre', 'filtres', 'filter', 'filters', 'kernel', 'noyau', 'feature map', 'feature maps', 'carte', 'cartes'],
    fr: 'Une convolution fait glisser de petits filtres (3 × 3) sur l’image. Chaque filtre produit une « carte » qui s’allume là où il trouve son motif : un contour, une diagonale, une texture. Les premières convolutions voient des formes simples, les suivantes des formes plus complexes. Demandez « Conv 1 » ou « Conv 2 » pour celles de ce site.',
    en: 'A convolution slides small filters (3 × 3) over the image. Each filter produces a “map” that lights up where it finds its pattern: an edge, a diagonal, a texture. Early convolutions see simple shapes, later ones more complex shapes. Ask “Conv 1” or “Conv 2” for the ones on this site.',
  },
  {
    id: 'conv1', w: 2.5,
    k: ['conv 1', 'conv1', 'premiere convolution', 'first convolution', 'couche 1', 'layer 1'],
    fr: 'Conv 1 est la première convolution : 8 filtres 3 × 3 passent sur la photo (Sobel horizontal et vertical, Laplacien, netteté, flou, relief, deux diagonales), suivis d’un ReLU qui garde les valeurs positives. Résultat : 8 cartes de 222 × 222 qui montrent les contours et textures du visage. Calculées en direct dans votre navigateur. Sur le site, cette couche porte ma formation. [Voir Conv 1](#conv1)',
    en: 'Conv 1 is the first convolution: 8 filters of 3 × 3 pass over the photo (horizontal and vertical Sobel, Laplacian, sharpen, blur, emboss, two diagonals), followed by a ReLU that keeps the positive values. Result: 8 maps of 222 × 222 showing the face’s edges and textures. Computed live in your browser. On the site, this layer carries my education. [See Conv 1](#conv1)',
  },
  {
    id: 'conv2', w: 2.5,
    k: ['conv 2', 'conv2', 'deuxieme convolution', 'seconde convolution', 'second convolution', 'couche 3', 'layer 3'],
    fr: 'Conv 2 est la deuxième convolution : 16 filtres qui combinent les 8 cartes précédentes pour repérer des motifs plus complexes. Résultat : 16 cartes de 109 × 109. Ses poids sont aléatoires (le réseau n’est pas entraîné), mais le calcul est réel. Sur le site, chacun de mes 5 projets allume l’une de ces cartes. [Voir Conv 2](#conv2)',
    en: 'Conv 2 is the second convolution: 16 filters that combine the previous 8 maps to spot more complex patterns. Result: 16 maps of 109 × 109. Its weights are random (the network is not trained), but the computation is real. On the site, each of my 5 projects lights one of these maps. [See Conv 2](#conv2)',
  },
  {
    id: 'pool', w: 1.6,
    k: ['pool', 'pooling', 'max pool', 'max pooling', 'maxpool', 'sous echantillonnage', 'downsampling'],
    fr: 'Le max-pooling réduit chaque carte de moitié : dans chaque carré de 2 × 2 pixels, il ne garde que la valeur la plus forte. Le réseau devient plus léger et retient l’essentiel. Demandez « Pool 1 » ou « Pool 2 » pour le détail.',
    en: 'Max-pooling halves each map: in every 2 × 2 square of pixels, it keeps only the strongest value. The network gets lighter and keeps what matters. Ask “Pool 1” or “Pool 2” for details.',
  },
  {
    id: 'pool1', w: 2.5,
    k: ['pool 1', 'pool1', 'premier pooling', 'first pooling', 'couche 2', 'layer 2'],
    fr: 'Pool 1 est le premier max-pooling : il réduit les 8 cartes de Conv 1 de 222 × 222 à 111 × 111 en gardant la valeur la plus forte de chaque carré 2 × 2. Sur le site, il porte mes compétences : « ce que le max-pooling garde ». [Voir Pool 1](#pool1)',
    en: 'Pool 1 is the first max-pooling: it shrinks the 8 Conv 1 maps from 222 × 222 to 111 × 111, keeping the strongest value in each 2 × 2 square. On the site it carries my skills: “what max-pooling keeps”. [See Pool 1](#pool1)',
  },
  {
    id: 'pool2', w: 2.5,
    k: ['pool 2', 'pool2', 'deuxieme pooling', 'second pooling', 'couche 4', 'layer 4'],
    fr: 'Pool 2 est le deuxième max-pooling : il réduit les 16 cartes de Conv 2 de 109 × 109 à 54 × 54. Sur le site, il porte mon expérience et mes certificats. [Voir Pool 2](#pool2)',
    en: 'Pool 2 is the second max-pooling: it shrinks the 16 Conv 2 maps from 109 × 109 to 54 × 54. On the site it carries my experience and certificates. [See Pool 2](#pool2)',
  },
  {
    id: 'relu', w: 2,
    k: ['relu', 'activation', 'fonction d activation', 'activation function'],
    fr: 'ReLU est la fonction d’activation la plus courante : elle garde les valeurs positives et remplace les négatives par zéro. C’est pour ça que les cartes de Conv 1 sont sombres partout sauf sur les contours.',
    en: 'ReLU is the most common activation function: it keeps positive values and replaces negative ones with zero. That is why the Conv 1 maps are dark everywhere except along the edges.',
  },
  {
    id: 'dense-layer', w: 2.2,
    k: ['dense', 'flatten', 'aplatir', 'vecteur', 'vector', 'fully connected', 'entierement connectee', 'couche dense', 'neurone', 'neurones', 'neuron', 'neurons'],
    fr: 'Après les convolutions, les cartes sont « aplaties » en une liste de 64 nombres (le vecteur), puis passent dans une couche dense de 24 neurones : chaque neurone est relié à toutes les valeurs, c’est là que le réseau combine tout pour décider. Sur le site, cette partie porte mes langues. [Voir la couche dense](#dense)',
    en: 'After the convolutions, the maps are “flattened” into a list of 64 numbers (the vector), then go through a dense layer of 24 neurons: each neuron connects to every value, which is where the network combines everything to decide. On the site, this part carries my languages. [See the dense layer](#dense)',
  },
  {
    id: 'softmax', w: 2.5,
    k: ['softmax', 'sortie', 'couche de sortie', 'output', 'output layer', 'prediction', 'probabilite', 'probability'],
    fr: 'Softmax est la couche de sortie : elle transforme les scores finaux en probabilités qui font 100 % au total, une par réponse possible. Ici elle a 4 neurones, un par moyen de me contacter : e-mail, téléphone, LinkedIn, CV. [Voir la sortie](#output)',
    en: 'Softmax is the output layer: it turns the final scores into probabilities that add up to 100%, one per possible answer. Here it has 4 neurons, one per way to contact me: email, phone, LinkedIn, CV. [See the output](#output)',
  },
  {
    id: 'thanks', w: 0.5,
    k: ['merci', 'thanks', 'thank you', 'super', 'parfait', 'great', 'cool', 'bye', 'au revoir', 'a bientot'],
    fr: 'Avec plaisir. Si vous voulez aller plus loin : [m’écrire](mailto:' + MAIL + ').',
    en: 'My pleasure. To take it further: [email me](mailto:' + MAIL + ').',
  },
];

const FALLBACK = {
  fr: 'Je ne connais que ce qui est dans mon CV. Essayez : mes projets, mes compétences, ma formation, mon expérience, mes langues ou comment me contacter.',
  en: 'I only know what is in my CV. Try: my projects, skills, education, experience, languages, or how to contact me.',
};

const UI = {
  fr: { open: 'Demander à Mehdy', close: 'Fermer', ph: 'Posez une question…', send: 'Envoyer', label: 'Votre question', you: 'Vous', typing: 'Mehdy écrit…',
    chips: ['Tes projets ?', 'Tes compétences ?', 'C’est quoi Conv 1 ?', 'Comment te contacter ?'] },
  en: { open: 'Ask Mehdy', close: 'Close', ph: 'Ask a question…', send: 'Send', label: 'Your question', you: 'You', typing: 'Mehdy is typing…',
    chips: ['Your projects?', 'Your skills?', 'What is Conv 1?', 'How to contact you?'] },
};

const norm = (s) => ' ' + s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9+#]+/g, ' ').trim() + ' ';
const KBN = KB.map((t) => ({ ...t, kn: t.k.map(norm) }));

const EN_WORDS = ['what', 'which', 'how', 'where', 'who', 'does', 'do', 'his', 'he', 'is', 'are', 'can', 'tell', 'about', 'the', 'you', 'your', 'have', 'did', 'skills', 'projects'];
const FR_WORDS = ['quel', 'quelle', 'quels', 'quelles', 'comment', 'ou', 'qui', 'est', 'sont', 'ses', 'son', 'il', 'peux', 'parle', 'les', 'des', 'tu', 'vous', 'tes', 'ton', 'ta', 'as', 'quoi', 'mes', 'formation'];
function detectLang(q, fallback) {
  const words = norm(q).trim().split(' ');
  const en = words.filter((w) => EN_WORDS.includes(w)).length, fr = words.filter((w) => FR_WORDS.includes(w)).length;
  return en > fr ? 'en' : fr > en ? 'fr' : fallback;
}

export function answer(q, lang) {
  const n = norm(q);
  const scored = KBN.map((t) => {
    let s = 0;
    t.kn.forEach((k) => { if (n.includes(k)) s += k.trim().split(' ').length; });
    return { t, s: s * (t.w || 1) };
  }).filter((x) => x.s > 0).sort((a, b) => b.s - a.s);
  if (!scored.length) return [FALLBACK[lang]];
  const out = [scored[0].t[lang]];
  // A second topic in the same question gets its own answer ("projets et compétences").
  const second = scored[1];
  if (second && second.s >= scored[0].s * 0.75 && second.t.id !== 'greet' && scored[0].t.id !== 'greet' && second.t.id !== 'python') out.push(second.t[lang]);
  return out;
}

// Turns "text [label](href) text" into DOM nodes, never HTML.
function rich(el, text) {
  const re = /\[([^\]]+)\]\(([^)]+)\)/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    el.append(text.slice(last, m.index));
    const a = document.createElement('a');
    a.textContent = m[1];
    a.href = m[2];
    if (m[2].endsWith('.pdf')) a.setAttribute('download', '');
    el.append(a);
    last = m.index + m[0].length;
  }
  el.append(text.slice(last));
}

export function createChat({ getLang, onNavigate }) {
  const root = document.getElementById('chat');
  const launch = root.querySelector('.chat__launch');
  const panel = root.querySelector('.chat__panel');
  const log = root.querySelector('.chat__log');
  const chips = root.querySelector('.chat__chips');
  const form = root.querySelector('.chat__form');
  const input = form.querySelector('input');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let greeted = false, busy = false;

  function say(who, text) {
    const li = document.createElement('li');
    li.className = 'msg msg--' + who;
    const name = document.createElement('span');
    name.className = 'msg__who';
    name.textContent = who === 'bot' ? 'Mehdy' : UI[getLang()].you;
    const body = document.createElement('p');
    rich(body, text);
    li.append(name, body);
    log.append(li);
    log.scrollTop = log.scrollHeight;
    return li;
  }

  function renderChips() {
    chips.replaceChildren(...UI[getLang()].chips.map((c) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = c;
      b.addEventListener('click', () => ask(c));
      return b;
    }));
  }

  function ask(q) {
    q = q.trim();
    if (!q || busy) return;
    busy = true;
    say('me', q);
    input.value = '';
    const lang = detectLang(q, getLang());
    const replies = answer(q, lang);
    const wait = say('bot', UI[lang].typing);
    wait.classList.add('msg--wait');
    setTimeout(() => {
      wait.remove();
      replies.forEach((r) => say('bot', r));
      busy = false;
    }, calm ? 0 : 450 + Math.min(600, replies.join(' ').length * 2));
  }

  function setOpen(open) {
    panel.hidden = !open;
    launch.setAttribute('aria-expanded', String(open));
    root.classList.toggle('is-open', open);
    if (open) {
      if (!greeted) { greeted = true; say('bot', KB[0][getLang()]); }
      input.focus();
    }
  }

  launch.addEventListener('click', () => setOpen(panel.hidden));
  root.querySelector('.chat__close').addEventListener('click', () => { setOpen(false); launch.focus(); });
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { setOpen(false); launch.focus(); } });
  form.addEventListener('submit', (e) => { e.preventDefault(); ask(input.value); });
  log.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (a && innerWidth < 640) setOpen(false); // on a phone, close so the layer shows
    if (a) onNavigate?.();
  });

  function setLang(l) {
    const t = UI[l];
    launch.querySelector('span').textContent = t.open;
    root.querySelector('.chat__close').setAttribute('aria-label', t.close);
    input.placeholder = t.ph;
    form.querySelector('label').textContent = t.label;
    form.querySelector('button').textContent = t.send;
    renderChips();
  }
  setLang(getLang());
  root.hidden = false;
  return { setLang };
}
