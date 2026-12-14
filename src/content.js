export const profile = {
  name: 'Stalin Arulsamy',
  role: 'Computational Chemist · Drug Discovery Researcher',
  email: 'Stalin.bioinfo@gmail.com',
  links: [
    { label: 'Google Scholar', href: 'https://scholar.google.com/citations?user=sN2RYlAAAAAJ&hl=en' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/stalin-arulsamy-8962b9265/' },
    { label: 'GitHub', href: 'https://github.com/precisionmatics' },
  ],
}

export const research = [
  {
    n: '01',
    title: 'RNA–ligand recognition',
    img: 'renders/riboswitch.webp',
    caption: 'TPP riboswitch with thiamine pyrophosphate',
    body: 'Predicting how strongly small molecules bind structured RNA. I build and benchmark scoring functions and learning models — from commutative-algebra and spectral-graph features to adapted protein–ligand methods — for a target class most tools were never designed for.',
    tags: ['CAML-RNA', 'Spectral graph topology', 'Benchmarking'],
  },
  {
    n: '02',
    title: 'Binding thermodynamics & kinetics',
    img: 'renders/wee1.webp',
    caption: 'WEE1 kinase with adavosertib (MK-1775)',
    body: 'Affinity tells half the story; residence time tells the rest. At IIIT Hyderabad I run equilibrium and non-equilibrium simulations — FEP, τRAMD, metadynamics, steered MD — to compute binding free energies and unbinding kinetics at scale.',
    tags: ['1,500+ simulations', 'FEP · ABFE / RBFE', 'τRAMD'],
  },
  {
    n: '03',
    title: 'Structure-aware machine learning',
    img: 'renders/trna.webp',
    caption: 'Yeast tRNA-Phe',
    body: 'Turning three-dimensional structure into representations models can learn from — and shipping them as platforms other scientists actually use, from pocket-aware molecule generation to formulation and activity prediction.',
    tags: ['Graph neural networks', 'PLAS-HES-5k dataset', 'Web platforms'],
  },
]

export const platforms = [
  {
    name: 'TargetGen',
    kind: 'Target-aware molecular design',
    body: 'Detects binding pockets, generates ligands that fit them, and reranks candidates live by drug-likeness.',
    href: 'https://targetgen.sphinovex.com',
  },
  {
    name: 'PharmDEx',
    kind: 'Drug–excipient compatibility',
    body: 'Physics-informed models and graph neural networks for early-stage formulation decisions.',
    href: 'https://www.drppresearchlab.in/pharmdex/',
  },
  {
    name: 'BreastCAR',
    kind: 'Breast cancer drug activity',
    body: 'A multi-target machine-learning framework trained on large-scale bioactivity data.',
    href: 'https://breastcar.dcubix.com/',
  },
]

export const pubThemes = [
  { id: 'rna', title: 'RNA as a drug target', blurb: 'Predicting how small molecules recognise structured RNA, and testing whether today\'s tools are up to it.', color: 'sky' },
  { id: 'ml', title: 'Machine-learning-driven discovery', blurb: 'Models and screening pipelines that move from chemical libraries to ranked, testable candidates.', color: 'leaf' },
  { id: 'protein', title: 'Proteins, kinetics & antibodies', blurb: 'Free energy, unbinding kinetics and engineered binders against protein targets.', color: 'gold' },
]

export const publications = [
  { th: 'rna', t: 'CAML-RNA: Commutative Algebra Machine Learning for RNA–Ligand Binding Affinity Prediction', s: 'Commutative-algebra descriptors meet machine learning to predict RNA–ligand affinity.', a: 'Arulsamy S, Krishna Y, Kumar R, Kumar V', j: 'J Comput Chem', y: '2026', doi: '10.1002/jcc.70511' },
  { th: 'rna', t: 'Advances in computational prediction of RNA–small molecule binding affinity', s: 'A review of how RNA–small-molecule affinity is predicted computationally, and where it falls short.', a: 'Arulsamy S, Arora P, Kumar S', j: 'J Comput Aided Mol Des', y: '2026', doi: '10.1007/s10822-026-00781-x' },
  { th: 'rna', t: "Covalent small-molecule RNA targeting in Alzheimer's disease: computational strategies, challenges and opportunities", s: "Computational routes to covalently targeting RNA in Alzheimer's disease.", a: 'Kumar V†, Arulsamy S†, Sharma S, Kumar S, Kakoty V', j: 'Drug Discov Today', y: '2026', doi: '10.1016/j.drudis.2026.104758' },
  { th: 'rna', t: 'Benchmarking Computational Binding Affinity Methods for RNA–Ligand Complexes: A Systematic Evaluation of Adapted Protein–Ligand Scoring Functions', s: 'Do protein–ligand scoring functions transfer to RNA? A systematic test.', a: 'Arulsamy S, Arora P, Kumar V, Kumar S', j: 'Under review', y: 'Review' },
  { th: 'rna', t: 'Spectral Graph Topology with Subtype-Specific Residual Correction for RNA–Ligand Binding Affinity Prediction', s: 'Spectral graph features with a correction for each RNA subtype.', a: 'Arulsamy S, Natarajan K, Kumar S, Kumar V', j: 'Under review', y: 'Review' },
  { th: 'ml', t: 'BreastCAR: A Machine Learning Framework for Breast Cancer Drug Activity Prediction', s: 'Multi-target ML for breast-cancer drug activity, released as a web platform.', a: 'Arulsamy S, Ramesh D, Kumar V, Kumar S, Arora P', j: 'Mol Inform', y: '2026', doi: '10.1002/minf.70062' },
  { th: 'ml', t: 'BCS-StackNet: Stacking ensemble prediction of BCS properties with conformal uncertainty quantification', s: 'Stacked ensembles predict BCS properties, with calibrated uncertainty.', a: 'Arulsamy S, Rajesh Kumar M, Kumar V', j: 'Eur J Pharm Biopharm', y: '2027', doi: '10.1016/j.ejpb.2026.115306' },
  { th: 'ml', t: 'Machine learning-guided virtual screening of the comprehensive marine natural products database identifies steroidal androgen receptor binder candidates', s: 'ML-guided screening of marine natural products for androgen-receptor binders.', a: 'Arulsamy S, Kumar V, Arora P, et al.', j: 'Sci Rep', y: '2026', doi: '10.1038/s41598-026-81932-w' },
  { th: 'ml', t: 'Machine Learning-Driven Discovery of Marine-Derived LasR Inhibitors on Pseudomonas aeruginosa to Combat Antimicrobial Resistance', s: 'Marine-derived LasR inhibitors against drug-resistant P. aeruginosa.', a: 'Arulsamy S, Mani PJ, Ravi S, Govindasamy T, Selvam T, Ramar M, et al.', j: 'J Indian Chem Soc', y: '2026', doi: '10.1016/j.jics.2026.102696' },
  { th: 'ml', t: 'Marine bioactive molecules as potential antiviral agents against HMPV key proteins: An integrated Machine Learning based in-silico approach', s: 'Marine molecules screened against key HMPV proteins.', a: 'Arulsamy S, Ramar M, Natarajan Kiruthiga, Natarajan Kartiga, Krishnan SK, Pavadai P', j: 'J Indian Chem Soc', y: '2025', doi: '10.1016/j.jics.2025.102133' },
  { th: 'protein', t: 'Equilibrium and non-equilibrium thermodynamics in drug repurposing: Machine learning-guided discovery of high-affinity WEE1 kinase inhibitors', s: 'Equilibrium and non-equilibrium thermodynamics to repurpose drugs as WEE1 inhibitors.', a: 'Arulsamy S, Chanda T, Khan WA, Sharma S, Kumar V', j: 'J Mol Graph Model', y: '2026', doi: '10.1016/j.jmgm.2026.109447' },
  { th: 'protein', t: 'Epitope-guided CDR engineering of VHH nanobodies targeting LasR quorum sensing in Pseudomonas aeruginosa validated by atomistic simulation and end-point binding free energy calculations', s: 'Epitope-guided nanobody design against LasR, validated by simulation.', a: 'Arulsamy S, Radhakrishnan V, Priya R, Khan S, Kumar V', j: 'Comput Biol Chem', y: '2027', doi: '10.1016/j.compbiolchem.2026.109604' },
  { th: 'protein', t: 'Design, Synthesis, Molecular Docking and Biological Evaluation of Coumarin-Based 1,3,4-Oxadiazole Hybrids as Anti-Prostate Cancer Agents', s: 'Coumarin–oxadiazole hybrids designed, made and tested against prostate cancer.', a: 'Kumar V, Arulsamy S, Kumar S, Wadhwa P', j: 'J Mol Struct', y: '2026', doi: '10.1016/j.molstruc.2026.147249' },
]

export const timeline = [
  { when: '2026 — now', what: 'Young Computational Researcher', where: 'IIIT Hyderabad · Prof. U. Deva Priyakumar', note: 'Protein–ligand affinities and unbinding kinetics; PLAS-HES-5k dataset; automated HPC simulation pipelines.' },
  { when: '2025 — 2027', what: 'M.Pharm, Pharmaceutical Chemistry', where: 'Lovely Professional University, Punjab', note: 'In progress', cgpa: 9.42 },
  { when: '2021 — 2025', what: 'B.Pharm', where: 'KMCH College of Pharmacy, Coimbatore', cgpa: 8.69 },
]

export const awards = [
  ['3rd Prize, Poster', 'IIT Mandi', 'Mar 2026'],
  ['1st Prize, E-Poster', 'M. S. Ramaiah University', 'Apr 2025'],
  ['1st Prize, E-Poster', 'Rathinam College of Pharmacy', 'Mar 2025'],
  ['Best Oral Presenter', 'Jamia Salafiya College of Pharmacy', 'Feb 2025'],
  ['2nd Prize, Oral', 'KTN College of Pharmacy', 'Dec 2023'],
]

export const certifications = [
  ['AI/ML in Precision Medicine', 'Stanford Medicine', '2025'],
  ['Computational Antibody Engineering', 'Schrödinger', '2024'],
  ['Molecular Diagnostics & Gene Expression', 'NPTEL', '2024'],
  ['R Programming', 'Coursera', '2024'],
  ['Precision Medicine', 'Coursera', '2023'],
  ['Immunology', 'NPTEL', '2022'],
]
