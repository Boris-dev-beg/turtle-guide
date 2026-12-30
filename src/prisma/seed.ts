/**
 * Remplace la procédure de permis d'études pour le Canada par un arbre de
 * décision adapté à la situation déclarée par le citoyen.
 *
 * Attention : la procédure précédente et les dossiers qui lui sont rattachés
 * (réponses et progression incluses) sont supprimés avant d'être recréés.
 * Le remplacement et la création sont effectués dans une transaction.
 *
 * Exécution : npx prisma db seed
 */
import "dotenv/config";
import { PrismaClient } from "../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL doit être défini pour exécuter ce seed.");
}

const adapter = new PrismaPg({ connectionString: databaseUrl });
const prisma = new PrismaClient({ adapter });

const CATEGORY_SLUG = "visa-etudes";
const PROCEDURE_TITLE = "Visa d’études pour le Canada";
const CAMEROON_REGIONS: Record<string, string[]> = {
  Centre: ["Yaoundé"],
  Littoral: ["Douala"],
  Ouest: ["Bafoussam"],
  "Nord-Ouest": ["Bamenda"],
};

const LEGAL_BASIS = [
  "Loi sur l'immigration et la protection des réfugiés (L.C. 2001, ch. 27), notamment les art. 11, 16, 20 et 91.",
  "Règlement sur l'immigration et la protection des réfugiés (DORS/2002-227), notamment les dispositions relatives aux permis d'études et à l'admissibilité.",
  "IRCC — demande de permis d'études depuis l'extérieur du Canada, lettre d'acceptation, PAL/TAL, CAQ, preuve financière, biométrie et étapes après la demande.",
  "LIR : https://laws-lois.justice.gc.ca/fra/lois/i-2.5/ ; RIPR : https://laws-lois.justice.gc.ca/fra/reglements/dors-2002-227/.",
  "IRCC — guide 5269 (demande de permis d'études depuis l'extérieur du Canada) : https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides/guide-5269-applying-study-permit-outside-canada.html ; documents : https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/study-permit/get-documents.html ; demande : https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/study-permit/apply.html ; PAL/TAL : https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/study-permit/get-documents/provincial-attestation-letter.html ; ressources financières : https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/study-permit/get-documents/financial-support.html.",
  "Québec — CAQ et autorisations d'études : https://www.quebec.ca/education/etudier-quebec/obtenir-autorisations.",
  "Les exigences et exemptions changent. Vérifier les pages officielles, la liste de contrôle personnalisée d'IRCC et les instructions du bureau des visas compétent à la date du dépôt.",
].join(" ");

function imageUrl(seed: string) {
  return `https://picsum.photos/seed/turtleguide-${seed}/900/600`;
}

type BodyKey = "ircc" | "school" | "quebec" | "vac";
type StepDefinition = {
  title: string;
  description: string;
  body?: BodyKey;
};
type ProcessDefinition = {
  key: string;
  title: string;
  description: string;
  steps: StepDefinition[];
};
type Target = { question: string } | { process: string };
type QuestionDefinition = {
  key: string;
  title: string;
  description: string;
  answers: { label: string; target: Target }[];
};

const commonApplicationSteps: StepDefinition[] = [
  {
    title: "Vérifier les exigences applicables à votre situation",
    description:
      "Utilisez l'outil et la liste de contrôle personnalisée d'IRCC. Confirmez les exigences de permis, les exemptions, le lieu de dépôt, les formulaires et les pièces qui s'appliquent à votre programme et aux personnes de votre famille qui vous accompagnent.",
    body: "ircc",
  },
  {
    title: "Réunir les pièces scolaires et personnelles",
    description:
      "Préparez la lettre d'acceptation vérifiable de l'établissement d'enseignement désigné, les relevés et diplômes, un passeport valide et les autres pièces indiquées dans votre liste. Ajoutez les documents familiaux et les traductions conformes aux instructions d'IRCC, s'il y a lieu.",
    body: "ircc",
  },
  {
    title: "Joindre le CAQ, la PAL/TAL ou la preuve d'exemption",
    description:
      "Pour le Québec, joignez l'attestation de délivrance d'un CAQ valide dans les champs demandés. Pour une autre province ou un territoire, joignez la PAL/TAL si elle est requise. Si vous êtes exempté, fournissez les justificatifs de l'exemption dans la section indiquée par IRCC.",
    body: "ircc",
  },
  {
    title: "Préparer les preuves financières",
    description:
      "Démontrez que vous pouvez payer les frais de scolarité, le transport et les dépenses de subsistance de votre famille sans compter sur un emploi au Canada. Fournissez des preuves cohérentes de la disponibilité, de la provenance et de la durée des fonds; vérifiez les montants en vigueur pour votre province et la date du dépôt.",
    body: "ircc",
  },
  {
    title: "Vérifier les exigences médicales et d'admissibilité",
    description:
      "Vérifiez si un examen médical ou un certificat de police est requis dans votre situation. Suivez les instructions d'IRCC et utilisez un médecin désigné lorsqu'un examen est demandé. Ces exigences ne sont pas identiques pour tous les demandeurs.",
    body: "ircc",
  },
  {
    title: "Remplir la demande en ligne et téléverser les pièces",
    description:
      "Répondez au questionnaire officiel pour recevoir la liste personnalisée, remplissez les formulaires applicables (dont IMM 1294 lorsque demandé) et téléversez chaque document dans le bon champ. Vérifiez la cohérence des noms, dates et renseignements avant l'envoi.",
    body: "ircc",
  },
  {
    title: "Payer les frais et soumettre la demande",
    description:
      "Payez les frais de traitement et, lorsque cela s'applique, les frais biométriques affichés par IRCC au moment du dépôt. Soumettez la demande en ligne depuis l'extérieur du Canada et conservez la confirmation et les reçus.",
    body: "ircc",
  },
  {
    title: "Fournir les données biométriques si IRCC vous le demande",
    description:
      "Lisez la lettre d'instructions biométriques. Si vous êtes assujetti à cette exigence, prenez rendez-vous dans un centre officiel et fournissez vos empreintes et votre photo avant la date limite indiquée.",
    body: "vac",
  },
  {
    title: "Suivre le dossier et répondre aux demandes",
    description:
      "Consultez régulièrement votre compte et votre courriel. Transmettez les documents supplémentaires et présentez-vous à une entrevue ou à un examen médical si IRCC le demande. Signalez tout changement pertinent selon les instructions officielles.",
    body: "ircc",
  },
  {
    title: "Lire la décision et suivre les instructions de voyage",
    description:
      "En cas de refus, lisez la lettre de décision et ses motifs. En cas d'approbation depuis l'étranger, suivez les instructions pour le passeport et la lettre d'introduction. IRCC délivre aussi le visa de résident temporaire ou l'autorisation de voyage électronique requise selon le passeport; la lettre d'introduction n'est pas le permis d'études.",
    body: "ircc",
  },
  {
    title: "Présenter les documents à l'arrivée et respecter le permis",
    description:
      "Voyagez avec les documents demandés. L'agent frontalier prend la décision d'entrée et délivre le permis si l'entrée est autorisée. Vérifiez ensuite les conditions et dates inscrites sur le permis et respectez les obligations liées à l'établissement et au programme.",
    body: "ircc",
  },
];

const processDefinitions: ProcessDefinition[] = [
  {
    key: "short-program",
    title: "Vérifier si un permis est nécessaire pour un programme court",
    description:
      "Parcours de vérification pour un programme de six mois ou moins. L'exception dépend notamment de la durée du séjour et de la possibilité de terminer le programme pendant la période de séjour autorisée.",
    steps: [
      {
        title: "Confirmer la durée totale et les dates du programme",
        description:
          "Demandez à l'établissement une confirmation écrite des dates et de la durée. Vérifiez si le programme peut être terminé pendant la période de séjour autorisée au Canada.",
        body: "school",
      },
      {
        title: "Vérifier l'exception au permis d'études",
        description:
          "Consultez l'outil officiel d'IRCC. Un programme de six mois ou moins peut être exempté dans certaines conditions, mais une personne qui veut poursuivre d'autres études doit vérifier si elle devrait obtenir un permis avant de commencer.",
        body: "ircc",
      },
      {
        title: "Vérifier les exigences de voyage selon votre passeport",
        description:
          "Même si un permis d'études n'est pas requis, vérifiez si vous devez obtenir un visa de résident temporaire ou une autorisation de voyage électronique pour voyager et demander l'entrée au Canada.",
        body: "ircc",
      },
      {
        title: "Si le permis est requis, reprendre le diagnostic avec le parcours long",
        description:
          "Si le programme dépasse six mois, ne peut pas être terminé pendant le séjour autorisé ou ne relève pas de l'exception, revenez au diagnostic et sélectionnez un programme de plus de six mois afin de suivre le parcours de demande de permis.",
        body: "ircc",
      },
    ],
  },
  {
    key: "admission-needed",
    title: "Obtenir une admission avant de demander le permis d'études",
    description:
      "Le diagnostic indique que la lettre d'admission n'a pas encore été reçue. Ce parcours aide à obtenir une admission vérifiable avant de préparer la demande fédérale.",
    steps: [
      {
        title: "Choisir un établissement d'enseignement désigné",
        description:
          "Vérifiez que l'établissement et le programme figurent dans les registres officiels des établissements d'enseignement désignés et qu'ils correspondent à votre projet d'études.",
        body: "school",
      },
      {
        title: "Déposer la demande d'admission auprès de l'établissement",
        description:
          "Suivez les conditions, les dates limites et les frais de l'établissement. Fournissez les relevés, diplômes, preuves linguistiques et autres pièces demandées pour l'admission.",
        body: "school",
      },
      {
        title: "Obtenir et vérifier la lettre d'acceptation",
        description:
          "Après l'admission, obtenez la lettre officielle indiquant le programme, l'établissement, les dates et les frais. Pour les demandes postsecondaires, vérifiez que l'établissement pourra confirmer la validité de l'admission à IRCC.",
        body: "school",
      },
      {
        title: "Reprendre le diagnostic après l'admission",
        description:
          "Une fois la lettre reçue, revenez au questionnaire et indiquez que vous avez une admission. Le parcours déterminera ensuite si vous devez obtenir un CAQ, une PAL/TAL ou une preuve d'exemption.",
        body: "ircc",
      },
    ],
  },
  {
    key: "inside-eligible",
    title: "Présenter une demande initiale depuis le Canada",
    description:
      "Parcours destiné à une personne qui a confirmé qu'elle relève d'une catégorie autorisée à présenter une demande initiale depuis le Canada.",
    steps: [
      {
        title: "Confirmer l'admissibilité au dépôt depuis le Canada",
        description:
          "Vérifiez que votre statut actuel et votre situation correspondent toujours à une catégorie autorisée par IRCC. La présence au Canada, à elle seule, ne rend pas admissible à ce parcours.",
        body: "ircc",
      },
      {
        title: "Obtenir l'admission et les attestations applicables",
        description:
          "Préparez une lettre d'acceptation valide. Obtenez une PAL/TAL ou, pour le Québec, l'attestation de délivrance du CAQ, sauf si une exemption documentée s'applique à votre situation.",
        body: "ircc",
      },
      {
        title: "Remplir le formulaire correspondant à une demande au Canada",
        description:
          "Suivez les instructions IRCC pour le parcours auquel vous êtes admissible et remplissez le formulaire de prolongation ou de changement de conditions pour étudiants lorsqu'il est requis. N'utilisez pas le formulaire destiné aux demandes depuis l'extérieur du Canada.",
        body: "ircc",
      },
      {
        title: "Préparer les pièces et suivre les instructions personnalisées",
        description:
          "Utilisez la liste de contrôle générée par IRCC, joignez les preuves financières et d'identité, payez les frais applicables et répondez aux demandes de biométrie ou de documents supplémentaires.",
        body: "ircc",
      },
    ],
  },
  {
    key: "outside-from-canada",
    title: "Suivre les instructions d'IRCC pour une demande depuis l'extérieur du Canada",
    description:
      "Le demandeur est au Canada, mais n'a pas confirmé son admissibilité à présenter une demande initiale depuis le pays. Il doit vérifier le parcours extérieur auprès d'IRCC avant de déposer.",
    steps: [
      {
        title: "Vérifier les options légales de dépôt et de séjour",
        description:
          "Consultez IRCC pour déterminer si vous devez présenter votre demande depuis l'extérieur du Canada et quelles règles de statut ou de voyage s'appliquent à votre cas. Ne quittez pas le Canada et ne déposez pas une demande selon une hypothèse non vérifiée.",
        body: "ircc",
      },
      {
        title: "Obtenir une admission valide auprès d'un établissement désigné",
        description:
          "Si vous n'avez pas encore de lettre d'acceptation, choisissez un établissement désigné et obtenez son admission avant de poursuivre la préparation du dossier.",
        body: "school",
      },
      {
        title: "Obtenir l'admission et les attestations applicables",
        description:
          "Préparez une lettre d'acceptation valide ainsi que la PAL/TAL, le CAQ ou la preuve d'exemption correspondant à votre établissement et à votre situation.",
        body: "ircc",
      },
      ...commonApplicationSteps,
    ],
  },
  {
    key: "caq-needed",
    title: "Obtenir le CAQ et son attestation avant la demande fédérale",
    description:
      "Pour les études au Québec qui exigent une autorisation, l'étudiant doit obtenir le CAQ et l'attestation de sa délivrance avant de déposer une demande fédérale complète.",
    steps: [
      {
        title: "Confirmer les exigences du Québec pour votre programme",
        description:
          "Vérifiez auprès du Québec si votre durée, votre programme et votre situation exigent une sélection temporaire pour études et un CAQ. Certaines exemptions existent et doivent être confirmées officiellement.",
        body: "quebec",
      },
      {
        title: "Présenter la demande de sélection temporaire pour études",
        description:
          "Après avoir obtenu votre admission, suivez la procédure du gouvernement du Québec, préparez les pièces et la preuve de capacité financière exigées, puis payez les frais provinciaux en vigueur.",
        body: "quebec",
      },
      {
        title: "Obtenir l'attestation de délivrance du CAQ",
        description:
          "Après la décision favorable, récupérez dans votre dossier en ligne l'attestation de délivrance du CAQ. Vérifiez sa validité, les dates et la correspondance avec votre programme avant de déposer la demande fédérale.",
        body: "quebec",
      },
      ...commonApplicationSteps,
    ],
  },
  {
    key: "pal-needed",
    title: "Obtenir une PAL/TAL avant de déposer la demande",
    description:
      "Le demandeur a indiqué qu'il n'est pas exempté et ne possède pas encore de PAL/TAL valide. La lettre doit être obtenue avant le dépôt lorsque requise.",
    steps: [
      {
        title: "Confirmer l'exigence et la province ou le territoire compétent",
        description:
          "Vérifiez les exemptions en vigueur et le territoire de l'établissement qui délivrera le diplôme. En cas de doute, confirmez l'exigence auprès de l'établissement et d'IRCC.",
        body: "ircc",
      },
      {
        title: "Demander à l'établissement la procédure pour obtenir la PAL/TAL",
        description:
          "Contactez votre établissement d'enseignement désigné. Dans la plupart des cas, il faut accepter l'offre et payer une partie ou la totalité des frais de scolarité avant que l'établissement puisse aider à obtenir la lettre.",
        body: "school",
      },
      {
        title: "Obtenir une lettre valide pour l'année de dépôt",
        description:
          "Vérifiez que la PAL/TAL correspond à l'établissement et à la province ou au territoire, et qu'elle est valide à la date où vous soumettez la demande. Une lettre expirée ou d'une ancienne année de contingentement peut ne pas être acceptée.",
        body: "ircc",
      },
      ...commonApplicationSteps,
    ],
  },
  {
    key: "funds-needed",
    title: "Compléter les preuves de capacité financière",
    description:
      "Le demandeur a une admission et l'attestation provinciale requise ou une exemption, mais indique que ses preuves financières ne sont pas encore prêtes.",
    steps: [
      {
        title: "Calculer le budget exigé pour la première année",
        description:
          "Additionnez les frais de scolarité, les dépenses de subsistance de toutes les personnes qui vous accompagnent et le transport. Utilisez les montants officiels en vigueur à la date prévue du dépôt; les montants du Québec sont établis selon ses propres règles.",
        body: "ircc",
      },
      {
        title: "Documenter la disponibilité et la provenance des fonds",
        description:
          "Rassemblez les relevés bancaires, preuves de bourse ou de prêt, reçus de frais déjà payés et documents du garant. Expliquez les dépôts importants et la relation avec la personne qui vous soutient.",
        body: "ircc",
      },
      {
        title: "Présenter un plan de financement pour toute la durée des études",
        description:
          "Si le programme dépasse un an, expliquez aussi comment les années suivantes seront financées. Ne fondez pas le plan sur un emploi au Canada pour satisfaire aux exigences initiales de capacité financière.",
        body: "ircc",
      },
      ...commonApplicationSteps,
    ],
  },
  {
    key: "ready-to-apply",
    title: "Déposer une demande complète de permis d'études",
    description:
      "Le demandeur indique avoir une admission, l'attestation applicable ou une exemption et les preuves financières. Le dossier reste soumis à la vérification de la liste personnalisée d'IRCC.",
    steps: commonApplicationSteps,
  },
];

const questionDefinitions: QuestionDefinition[] = [
  {
    key: "location",
    title: "Depuis où présenterez-vous votre demande initiale de permis d'études ?",
    description:
      "Les personnes déjà au Canada ne peuvent présenter une demande initiale depuis le pays que dans certaines situations.",
    answers: [
      { label: "Depuis l’extérieur du Canada", target: { question: "duration" } },
      { label: "Je suis déjà au Canada", target: { question: "inside-eligibility" } },
    ],
  },
  {
    key: "duration",
    title: "Votre programme d'études dure-t-il plus de six mois ?",
    description:
      "Un programme court peut relever d'une exception dans certaines conditions. Vérifiez toujours l'outil officiel d'IRCC.",
    answers: [
      { label: "Non, six mois ou moins", target: { question: "short-exemption" } },
      { label: "Oui, plus de six mois", target: { question: "admission" } },
    ],
  },
  {
    key: "short-exemption",
    title: "Pouvez-vous terminer le programme pendant votre séjour autorisé sans poursuivre d'autres études ?",
    description:
      "L'exception pour un programme de six mois ou moins dépend notamment de la possibilité de le terminer pendant la période de séjour autorisée et de votre intention de poursuivre d'autres études.",
    answers: [
      { label: "Oui, le programme sera terminé pendant mon séjour autorisé", target: { process: "short-program" } },
      { label: "Non ou je prévois de poursuivre d'autres études", target: { question: "admission" } },
    ],
  },
  {
    key: "inside-eligibility",
    title: "Avez-vous confirmé que votre situation vous autorise à présenter une demande initiale depuis le Canada ?",
    description:
      "IRCC n'autorise le dépôt initial depuis le Canada que pour certaines catégories. Vérifiez les critères officiels avant de répondre.",
    answers: [
      { label: "Oui, je réponds à une catégorie admissible", target: { process: "inside-eligible" } },
      { label: "Non ou je ne sais pas", target: { process: "outside-from-canada" } },
    ],
  },
  {
    key: "admission",
    title: "Avez-vous reçu une lettre d'admission d'un établissement d'enseignement désigné au Canada ?",
    description:
      "La plupart des demandes nécessitent une lettre d'acceptation valide. Une exception existe pour certaines personnes accompagnant un demandeur dont la demande a été approuvée par écrit.",
    answers: [
      { label: "Oui, j'ai reçu une lettre d'admission", target: { question: "province" } },
      { label: "Non, pas encore", target: { process: "admission-needed" } },
    ],
  },
  {
    key: "province",
    title: "Dans quelle province ou quel territoire se trouve l'établissement ?",
    description:
      "Le Québec utilise le CAQ et son attestation; ailleurs, une PAL/TAL est généralement nécessaire sauf exemption.",
    answers: [
      { label: "Québec", target: { question: "caq-exemption" } },
      { label: "Une autre province ou un territoire", target: { question: "pal-exemption" } },
    ],
  },
  {
    key: "caq-exemption",
    title: "Avez-vous vérifié si une exemption officielle au CAQ s'applique à votre situation ?",
    description:
      "Certaines personnes ou catégories de programmes peuvent relever d'une exemption. Confirmez-la auprès du gouvernement du Québec et d'IRCC et préparez-en la preuve avant de déposer.",
    answers: [
      { label: "Oui, une exemption s'applique et je peux la prouver", target: { question: "funds" } },
      { label: "Non, le CAQ est requis", target: { question: "caq" } },
    ],
  },
  {
    key: "caq",
    title: "Avez-vous l'attestation de délivrance d'un CAQ valide pour vos études au Québec ?",
    description:
      "Pour la plupart des demandes, le CAQ et son attestation servent aussi de PAL/TAL. Vérifiez les exemptions et la validité de l'attestation.",
    answers: [
      { label: "Oui, elle est valide", target: { question: "funds" } },
      { label: "Non, je ne l'ai pas encore", target: { process: "caq-needed" } },
    ],
  },
  {
    key: "pal-exemption",
    title: "Votre situation fait-elle partie des exemptions officielles de PAL/TAL ?",
    description:
      "Les exemptions dépendent notamment du niveau et du type de programme, de l'établissement et de la situation du demandeur. Vérifiez la liste actuelle d'IRCC et préparez la preuve de l'exemption.",
    answers: [
      { label: "Oui, je suis exempté(e)", target: { question: "funds" } },
      { label: "Non, une PAL/TAL est requise", target: { question: "pal" } },
    ],
  },
  {
    key: "pal",
    title: "Avez-vous déjà obtenu une PAL/TAL valide pour votre demande ?",
    description:
      "La lettre doit être valide au moment du dépôt. Elle est généralement liée à l'établissement et à l'année de contingentement.",
    answers: [
      { label: "Oui, je l'ai et elle est valide", target: { question: "funds" } },
      { label: "Non, je dois encore l'obtenir", target: { process: "pal-needed" } },
    ],
  },
  {
    key: "funds",
    title: "Vos preuves financières couvrent-elles les études et les personnes qui vous accompagnent ?",
    description:
      "Il faut démontrer les frais de scolarité, les dépenses de subsistance et le transport, puis expliquer le financement de toute la durée des études.",
    answers: [
      { label: "Oui, mes preuves sont prêtes", target: { process: "ready-to-apply" } },
      { label: "Non, je dois encore les préparer", target: { process: "funds-needed" } },
    ],
  },
];

async function main() {
  const result = await prisma.$transaction(async (tx) => {
    const category = await tx.category.upsert({
      where: { slug: CATEGORY_SLUG },
      update: {
        name: "Visa d’études",
        description: "Démarches de permis d’études pour le Canada.",
        isActive: true,
      },
      create: {
        name: "Visa d’études",
        slug: CATEGORY_SLUG,
        description: "Démarches de permis d’études pour le Canada.",
        isActive: true,
      },
    });

    const previousProcedures = await tx.procedure.findMany({
      where: { title: PROCEDURE_TITLE, categoryId: category.id },
      select: { id: true },
    });
    const previousProcedureIds = previousProcedures.map(({ id }) => id);
    let removedFolders = 0;
    let removedProcesses = 0;

    if (previousProcedureIds.length > 0) {
      const previousProcessOptions = await tx.answerOption.findMany({
        where: { question: { procedureId: { in: previousProcedureIds } } },
        select: { processId: true },
      });
      const previousProcessIds = [
        ...new Set(
          previousProcessOptions
            .map(({ processId }) => processId)
            .filter((id): id is string => Boolean(id)),
        ),
      ];

      const folderDelete = await tx.folder.deleteMany({
        where: { procedureId: { in: previousProcedureIds } },
      });
      removedFolders = folderDelete.count;

      await tx.answerOption.deleteMany({
        where: { question: { procedureId: { in: previousProcedureIds } } },
      });
      await tx.question.deleteMany({
        where: { procedureId: { in: previousProcedureIds } },
      });
      await tx.procedure.deleteMany({
        where: { id: { in: previousProcedureIds } },
      });

      if (previousProcessIds.length > 0) {
        const unusedProcesses = await tx.process.findMany({
          where: {
            id: { in: previousProcessIds },
            folders: { none: {} },
            answerOptions: { none: {} },
          },
          select: {
            id: true,
            steps: {
              select: {
                id: true,
                _count: { select: { documents: true, fraudAlerts: true } },
              },
            },
          },
        });
        const removableProcessIds = unusedProcesses
          .filter((process) =>
            process.steps.every(
              (step) =>
                step._count.documents === 0 && step._count.fraudAlerts === 0,
            ),
          )
          .map(({ id }) => id);

        if (removableProcessIds.length > 0) {
          await tx.step.deleteMany({
            where: { processId: { in: removableProcessIds } },
          });
          const processDelete = await tx.process.deleteMany({
            where: {
              id: { in: removableProcessIds },
              folders: { none: {} },
              answerOptions: { none: {} },
              steps: { none: {} },
            },
          });
          removedProcesses = processDelete.count;
        }
      }
    }

    const bodyNames: Record<BodyKey, string> = {
      ircc: "Immigration, Réfugiés et Citoyenneté Canada (IRCC)",
      school: "Établissement d’enseignement désigné (Canada)",
      quebec: "Ministère de l’Immigration et de l’Intégration du Québec",
      vac: "Centre de réception des demandes de visa du Canada (CRDV)",
    };
    const bodyIds = {} as Record<BodyKey, string>;
    for (const key of Object.keys(bodyNames) as BodyKey[]) {
      const existingBody = await tx.administrativeBody.findFirst({
        where: { name: bodyNames[key] },
        select: { id: true },
      });
      const body =
        existingBody ??
        (await tx.administrativeBody.create({
          data: { name: bodyNames[key] },
          select: { id: true },
        }));
      bodyIds[key] = body.id;
    }

    // Reuse the same region/city identities as seed_global.ts so the existing
    // diagnostic answer handler can persist the selected city on the folder.
    const locationIds: Record<string, string> = {};
    for (const [region, cities] of Object.entries(CAMEROON_REGIONS)) {
      for (const city of cities) {
        const existingLocation = await tx.location.findFirst({
          where: { city, address: region },
          select: { id: true },
        });
        const location =
          existingLocation ??
          (await tx.location.create({
            data: { city, address: region },
            select: { id: true },
          }));
        locationIds[city] = location.id;
      }
    }

    // The Canadian VAC in Yaoundé is the in-person biometric collection point
    // for Cameroon. Its area served includes the four cities offered above.
    const yaoundeLocationId = locationIds["Yaoundé"];
    const existingVacUnit = await tx.administrativeUnit.findFirst({
      where: {
        administrativeBodyId: bodyIds.vac,
        locationId: yaoundeLocationId,
      },
      select: { id: true },
    });
    const vacUnit =
      existingVacUnit ??
      (await tx.administrativeUnit.create({
        data: {
          name: "CRDV du Canada – Yaoundé",
          administrativeBodyId: bodyIds.vac,
          locationId: yaoundeLocationId,
        },
        select: { id: true },
      }));
    for (const [region, cities] of Object.entries(CAMEROON_REGIONS)) {
      for (const city of cities) {
        const locationId = locationIds[city];
        const existingArea = await tx.areaServed.findFirst({
          where: { administrativeUnitId: vacUnit.id, locationId },
          select: { id: true },
        });
        if (!existingArea) {
          await tx.areaServed.create({
            data: {
              name: `${city} (${region})`,
              locationId,
              administrativeUnitId: vacUnit.id,
            },
          });
        }
      }
    }

    const procedure = await tx.procedure.create({
      data: {
        title: PROCEDURE_TITLE,
        description:
          "Parcours de diagnostic pour les personnes qui préparent une demande de permis d’études pour le Canada. Les questions orientent vers des démarches différentes selon le lieu de dépôt, la durée du programme, l’admission, le Québec, la PAL/TAL et les preuves financières. Les exigences doivent être confirmées auprès des sources officielles d’IRCC et du Québec.",
        image: imageUrl("visa-etudes-canada-arbre-decision"),
        legalBasis: LEGAL_BASIS,
        isActive: true,
        categoryId: category.id,
      },
      select: { id: true },
    });

    const processIds: Record<string, string> = {};
    for (const definition of processDefinitions) {
      const process = await tx.process.create({
        data: {
          title: definition.title,
          description: definition.description,
          steps: {
            create: definition.steps.map((step) => ({
              title: step.title,
              description: step.description,
              administrativeBodyId: step.body
                ? bodyIds[step.body]
                : bodyIds.ircc,
            })),
          },
        },
        select: { id: true },
      });
      processIds[definition.key] = process.id;
    }

    const questionIds: Record<string, string> = {};
    const firstQuestionTimestamp = Date.now();
    for (const [index, definition] of questionDefinitions.entries()) {
      const question = await tx.question.create({
        data: {
          title: definition.title,
          description: definition.description,
          procedureId: procedure.id,
          createdAt: new Date(firstQuestionTimestamp + index),
        },
        select: { id: true },
      });
      questionIds[definition.key] = question.id;
    }

    // Each terminal diagnosis continues through the same location questions
    // as the global seed. The city options are the actual terminal options so
    // submitDiagnosticAnswer stores both processId and the selected location.
    const locationQuestionIds: Record<string, string> = {};
    let generatedQuestionIndex = questionDefinitions.length;
    for (const definition of processDefinitions) {
      const regionQuestion = await tx.question.create({
        data: {
          title: "Dans quelle région vous trouvez-vous ?",
          description:
            "Choisissez votre région de résidence afin d’identifier le centre administratif qui dessert votre zone.",
          procedureId: procedure.id,
          createdAt: new Date(firstQuestionTimestamp + generatedQuestionIndex++),
        },
        select: { id: true },
      });
      locationQuestionIds[definition.key] = regionQuestion.id;

      const regionOptions: {
        label: string;
        questionId: string;
        nextQuestionId: string;
      }[] = [];
      for (const [region, cities] of Object.entries(CAMEROON_REGIONS)) {
        const cityQuestion = await tx.question.create({
          data: {
            title: `Dans quelle ville de la région ${region} vous trouvez-vous ?`,
            description:
              "Cette réponse sert à afficher le centre administratif compétent pour votre zone.",
            procedureId: procedure.id,
            createdAt: new Date(
              firstQuestionTimestamp + generatedQuestionIndex++,
            ),
          },
          select: { id: true },
        });
        regionOptions.push({
          label: region,
          questionId: regionQuestion.id,
          nextQuestionId: cityQuestion.id,
        });
        await tx.answerOption.createMany({
          data: cities.map((city) => ({
            label: city,
            questionId: cityQuestion.id,
            processId: processIds[definition.key],
          })),
        });
      }
      await tx.answerOption.createMany({ data: regionOptions });
    }

    for (const definition of questionDefinitions) {
      await tx.answerOption.createMany({
        data: definition.answers.map(({ label, target }) => ({
          label,
          questionId: questionIds[definition.key],
          ...("question" in target
            ? { nextQuestionId: questionIds[target.question] }
            : { nextQuestionId: locationQuestionIds[target.process] }),
        })),
      });
    }

    return {
      questions:
        questionDefinitions.length +
        processDefinitions.length * (Object.keys(CAMEROON_REGIONS).length + 1),
      processes: processDefinitions.length,
      steps: processDefinitions.reduce(
        (total, process) => total + process.steps.length,
        0,
      ),
      removedFolders,
      removedProcesses,
    };
  });

  console.log(
    `Procédure « ${PROCEDURE_TITLE} » recréée : ${result.questions} questions, ${result.processes} parcours, ${result.steps} étapes. ${result.removedFolders} dossier(s) de l'ancienne procédure supprimé(s); ${result.removedProcesses} ancien(s) parcours inutilisé(s) nettoyé(s).`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
