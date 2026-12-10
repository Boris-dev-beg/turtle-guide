import { prisma } from "@/lib/prisma";
import { randomUUID } from "node:crypto";

export const documentServices = {
  /**
   * Crée un achat et une transaction en attente à partir du prix stocké en base.
   * Le client ne fournit jamais de montant ni de référence de transaction.
   */
  async createPendingPurchase(
    documentId: string,
    userId: string,
    paymentMethod: "stripe" | "kpay",
    personalizedDocumentId?: string,
    personalizedDocumentKind?: "blank" | "personalized",
  ) {
    // ? Finding document to buy
    const document = await prisma.document.findUnique({
      where: { id: documentId },
      select: { id: true, name: true, price: true, customizable: true },
    });

    if (!document) {
      throw new Error("Document introuvable");
    }

    if (document.customizable && !personalizedDocumentId) {
      throw new Error(
        "Une version vierge ou personnalisée doit être préparée avant le paiement.",
      );
    }
    if (!document.customizable && personalizedDocumentId) {
      throw new Error("Ce document ne possède pas de version personnalisée.");
    }
    if (document.customizable && !personalizedDocumentKind) {
      throw new Error("Précisez si vous achetez la version vierge ou personnalisée.");
    }
    if (!document.customizable && personalizedDocumentKind) {
      throw new Error("Ce document ne possède pas de version personnalisée.");
    }

    return prisma.$transaction(async (transaction) => {
      let personalizedDocumentIdForPurchase: string | undefined;

      if (personalizedDocumentId) {
        const personalizedDocument =
          await transaction.personalizedDocument.findFirst({
            where: {
              id: personalizedDocumentId,
              userId,
              documentId,
              purchase: null,
            },
            select: { id: true, isBlank: true },
          });

        if (!personalizedDocument) {
          throw new Error("Document personnalisé introuvable ou déjà utilisé.");
        }
        if (
          (personalizedDocumentKind === "blank") !==
          personalizedDocument.isBlank
        ) {
          throw new Error("La version du document ne correspond pas à l'achat demandé.");
        }
        personalizedDocumentIdForPurchase = personalizedDocument.id;
      }

      // ? Create document purchase
      const purchase = await transaction.documentPurchase.create({
        data: {
          userId,
          documentId: document.id,
          amount: document.price,
          personalizedDocumentId: personalizedDocumentIdForPurchase,
        },
      });

      // ? Create transaction
      const payment = await transaction.transaction.create({
        data: {
          reference: randomUUID(),
          amount: document.price,
          paymentMethod,
          status: "INITIATED",
          documentPurchaseId: purchase.id,
        },
      });

      return { document, purchase, payment };
    });
  },

  /**
   * Attache l'identifiant de Stripe Checkout à la transaction créée pour l'achat.
   * Le paiement reste INITIATED jusqu'à la confirmation du webhook signé.
   */
  async attachCheckoutSession(paymentId: string, sessionId: string) {
    return prisma.transaction.update({
      where: { id: paymentId },
      data: { reference: sessionId },
    });
  },

  /**
   * Cherche une transaction de document par la référence Stripe pour traiter
   * les événements de Checkout sans accepter un identifiant de document client.
   */
  async findPurchaseTransactionByReference(reference: string) {
    return prisma.transaction.findFirst({
      where: { reference, documentPurchaseId: { not: null } },
      include: { documentPurchase: true },
    });
  },

  /**
   * Met à jour l'état du paiement; les transitions sont monotones pour qu'un
   * webhook tardif d'échec ne puisse pas annuler un paiement déjà réussi.
   */
  async updatePurchaseTransactionStatus(
    transactionId: string,
    status: "PENDING" | "SUCCESS" | "FAILED",
  ) {
    return prisma.$transaction(async (db) => {
      const current = await db.transaction.findUnique({
        where: { id: transactionId },
        select: { status: true },
      });

      if (!current || current.status === "SUCCESS") {
        return current;
      }

      return db.transaction.update({
        where: { id: transactionId },
        data: { status },
      });
    });
  },

  /**
   * Finalizes a Checkout webhook only when its transaction, purchase, amount,
   * currency and Stripe session all match the records created by our server.
   */
  async finalizeCheckoutPayment({
    transactionId,
    sessionId,
    purchaseId,
    amount,
    currency,
    status,
  }: {
    transactionId: string;
    sessionId: string;
    purchaseId: string;
    amount: number;
    currency: string;
    status: "PENDING" | "SUCCESS" | "FAILED";
  }) {
    return prisma.$transaction(async (db) => {
      // ? Find transaction
      const payment = await db.transaction.findUnique({
        where: { id: transactionId },
        include: { documentPurchase: true },
      });

      if (
        !payment ||
        !payment.documentPurchase ||
        payment.reference !== sessionId ||
        payment.documentPurchase.id !== purchaseId ||
        !payment.documentPurchase.amount.equals(amount) ||
        currency.toLowerCase() !== "xaf"
      ) {
        throw new Error(
          "Les données du paiement Stripe ne correspondent pas à l'achat.",
        );
      }

      if (payment.status === "SUCCESS") {
        return payment;
      }

      // ? Update transaction status
      return db.transaction.update({
        where: { id: payment.id },
        data: { status },
      });
    });
  },

  /**
   * Finalise un callback KPay signé uniquement si sa référence externe et son
   * montant correspondent à la transaction KPay créée par le serveur.
   */
  async finalizeKpayPayment({
    externalId,
    amount,
    status,
  }: {
    externalId: string;
    amount: number;
    status: "SUCCESS" | "FAILED";
  }) {
    return prisma.$transaction(async (db) => {
      const payment = await db.transaction.findUnique({
        where: { reference: externalId },
        include: { documentPurchase: true },
      });

      if (
        !payment ||
        payment.paymentMethod !== "kpay" ||
        !payment.documentPurchase ||
        !payment.amount.equals(amount) ||
        !payment.documentPurchase.amount.equals(amount)
      ) {
        throw new Error(
          "Les données du paiement KPay ne correspondent pas à l'achat.",
        );
      }

      if (payment.status === "SUCCESS") return payment;

      return db.transaction.update({
        where: { id: payment.id },
        data: { status },
      });
    });
  },

  /**
   * Vérifie que l'utilisateur a payé le document et retourne son URL de stockage.
   * Les documents non achetés ne révèlent jamais leur contentUrl.
   */
  async getPurchasedDocumentUrl(documentId: string, userId: string) {
    const purchase = await prisma.documentPurchase.findFirst({
      where: {
        documentId,
        userId,
        transactions: { some: { status: "SUCCESS" } },
      },
      select: { document: { select: { contentUrl: true } } },
    });

    return purchase?.document.contentUrl ?? null;
  },

  /** Liste les commandes confirmées de l'utilisateur avec leur fichier personnalisé éventuel. */
  async getPurchasedDocuments(userId: string) {
    const purchases = await prisma.documentPurchase.findMany({
      where: {
        userId,
        transactions: {
          some: {
            status: { in: ["SUCCESS", "PENDING", "INITIATED", "FAILED"] },
          },
        },
      },
      select: {
        id: true,
        purchaseDate: true,
        amount: true,
        document: { select: { id: true, name: true } },
        personalizedDocument: { select: { id: true } },
        transactions: {
          select: { status: true },
          orderBy: { date: "desc" },
          take: 1,
        },
      },
      orderBy: { purchaseDate: "desc" },
    });

    return purchases.map(({ transactions, ...purchase }) => ({
      ...purchase,
      amount: Number(purchase.amount),
      paymentStatus: transactions[0]?.status ?? "INITIATED",
    }));
  },

  /** Retourne le fichier d'une commande exacte uniquement si elle appartient à l'utilisateur et est payée. */
  async getPurchasedDocumentByPurchaseId(purchaseId: string, userId: string) {
    return prisma.documentPurchase.findFirst({
      where: {
        id: purchaseId,
        userId,
        transactions: { some: { status: "SUCCESS" } },
      },
      select: {
        document: { select: { name: true, contentUrl: true } },
        personalizedDocument: { select: { imageKitUrl: true } },
      },
    });
  },

  /** Retourne le dernier PDF personnalisé appartenant au compte pour l'aperçu. */
  async getLatestPersonalizedDocument(userId: string, documentId: string) {
    return prisma.personalizedDocument.findFirst({
      where: { userId, documentId },
      select: { id: true, isBlank: true },
      orderBy: { createdAt: "desc" },
    });
  },

  async getLatestBlankDocument(userId: string, documentId: string) {
    return prisma.personalizedDocument.findFirst({
      where: { userId, documentId, isBlank: true },
      select: { id: true },
      orderBy: { createdAt: "desc" },
    });
  },

  /** Retourne la dernière version remplie à proposer à l'achat personnalisé. */
  async getLatestUserCustomization(userId: string, documentId: string) {
    return prisma.personalizedDocument.findFirst({
      where: { userId, documentId, isBlank: false },
      select: { id: true },
      orderBy: { createdAt: "desc" },
    });
  },

  /** Lit un PDF prévisualisable uniquement par son propriétaire, avant achat. */
  async getPersonalizedDocumentForPreview(id: string, userId: string) {
    return prisma.personalizedDocument.findFirst({
      where: { id, userId },
      select: {
        imageKitUrl: true,
        document: { select: { name: true } },
      },
    });
  },

  /**
   * Lit un statut d'achat pour afficher un retour de checkout exact; cette
   * lecture n'accorde jamais l'accès, qui dépend de findFirstPurchase.
   */
  async findPurchaseStatus(userId: string, documentId: string) {
    return prisma.documentPurchase.findFirst({
      where: { userId, documentId },
      orderBy: { purchaseDate: "desc" },
      select: {
        transactions: {
          select: { status: true },
          orderBy: { date: "desc" },
          take: 1,
        },
      },
    });
  },

  async getOne(documentId: string) {
    return await prisma.document.findUniqueOrThrow({
      where: { id: documentId },
    });
  },
  async findFirstPurchase(userID: string, docId: string) {
    return await prisma.documentPurchase.findFirst({
      where: {
        userId: userID,
        documentId: docId,
        transactions: { some: { status: "SUCCESS" } },
      },
      orderBy: { purchaseDate: "desc" },
      select: { id: true },
    });
  },
};
