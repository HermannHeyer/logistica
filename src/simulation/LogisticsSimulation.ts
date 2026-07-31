export type EvidenceKey =
  | "quantity"
  | "package"
  | "label";

export type DecisionAction =
  | "STORE"
  | "REVIEW"
  | "REPORT"
  | "VERIFY_LABEL";

export interface PalletCase {
  id: string;
  product: string;
  sku: string;
  expectedQuantity: number;
  receivedQuantity: number;
  expectedLabel: string;
  receivedLabel: string;
  packageCondition: "GOOD" | "DAMAGED";
  correctAction: DecisionAction;
  explanation: string;
  hint: string;
}

export interface PalletProgress {
  reviewedEvidence: Set<EvidenceKey>;
  resolved: boolean;
  attempts: number;
  usedHint: boolean;
}

export interface DecisionResult {
  correct: boolean;
  title: string;
  message: string;
}

export class LogisticsSimulation {
  public readonly cases: PalletCase[] = [
    {
      id: "P-1",
      product: "Alimentos empacados",
      sku: "ALI-100",
      expectedQuantity: 40,
      receivedQuantity: 40,
      expectedLabel: "ALI-100",
      receivedLabel: "ALI-100",
      packageCondition: "GOOD",
      correctAction: "STORE",
      explanation:
        "La cantidad, el embalaje y la etiqueta están correctos. El pallet puede pasar a almacenamiento.",
      hint:
        "Busca un pallet donde las tres evidencias coincidan con la orden.",
    },
    {
      id: "P-2",
      product: "Equipos electrónicos",
      sku: "ELE-200",
      expectedQuantity: 20,
      receivedQuantity: 20,
      expectedLabel: "ELE-200",
      receivedLabel: "ELE-200",
      packageCondition: "DAMAGED",
      correctAction: "REVIEW",
      explanation:
        "La cantidad y la etiqueta coinciden, pero el embalaje presenta daño. Debe revisarse antes de ingresar al inventario.",
      hint:
        "La cantidad puede estar bien y aun así existir un problema físico.",
    },
    {
      id: "P-3",
      product: "Productos de limpieza",
      sku: "LIM-310",
      expectedQuantity: 50,
      receivedQuantity: 44,
      expectedLabel: "LIM-310",
      receivedLabel: "LIM-310",
      packageCondition: "GOOD",
      correctAction: "REPORT",
      explanation:
        "Faltan unidades frente a la orden. La diferencia debe registrarse antes de continuar.",
      hint:
        "Compara con calma el número esperado y el número recibido.",
    },
    {
      id: "P-4",
      product: "Alimentos empacados",
      sku: "ALI-120",
      expectedQuantity: 36,
      receivedQuantity: 36,
      expectedLabel: "ALI-120",
      receivedLabel: "ALI-102",
      packageCondition: "GOOD",
      correctAction: "VERIFY_LABEL",
      explanation:
        "La cantidad y el embalaje están bien, pero el código de la etiqueta no coincide. Debe verificarse la identificación.",
      hint:
        "Los códigos se parecen. Revisa cada número de la etiqueta.",
    },
  ];

  public selectedId: string | null = null;

  private readonly progress = new Map<string, PalletProgress>(
    this.cases.map((item) => [
      item.id,
      {
        reviewedEvidence: new Set<EvidenceKey>(),
        resolved: false,
        attempts: 0,
        usedHint: false,
      },
    ]),
  );

  public selectPallet(id: string): PalletCase {
    const palletCase = this.getCase(id);
    this.selectedId = id;
    return palletCase;
  }

  public reviewEvidence(
    id: string,
    evidence: EvidenceKey,
  ): string {
    const palletCase = this.getCase(id);
    const palletProgress = this.getProgress(id);

    palletProgress.reviewedEvidence.add(evidence);

    switch (evidence) {
      case "quantity": {
        const matches =
          palletCase.expectedQuantity ===
          palletCase.receivedQuantity;

        return matches
          ? `Cantidad: la orden pide ${palletCase.expectedQuantity} y llegaron ${palletCase.receivedQuantity}. Coinciden.`
          : `Cantidad: la orden pide ${palletCase.expectedQuantity}, pero llegaron ${palletCase.receivedQuantity}. No coinciden.`;
      }

      case "package":
        return palletCase.packageCondition === "GOOD"
          ? "Embalaje: no se observan daños visibles."
          : "Embalaje: se observa una esquina golpeada. Requiere atención.";

      case "label": {
        const matches =
          palletCase.expectedLabel ===
          palletCase.receivedLabel;

        return matches
          ? `Etiqueta: se esperaba ${palletCase.expectedLabel} y se recibió ${palletCase.receivedLabel}. Coinciden.`
          : `Etiqueta: se esperaba ${palletCase.expectedLabel}, pero aparece ${palletCase.receivedLabel}. No coinciden.`;
      }
    }
  }

  public evaluateDecision(
    id: string,
    action: DecisionAction,
  ): DecisionResult {
    const palletCase = this.getCase(id);
    const palletProgress = this.getProgress(id);

    if (palletProgress.reviewedEvidence.size < 3) {
      return {
        correct: false,
        title: "Falta revisar información",
        message:
          "Antes de decidir, completa las tres evidencias. Esto ayuda a evitar errores.",
      };
    }

    palletProgress.attempts += 1;

    if (action !== palletCase.correctAction) {
      return {
        correct: false,
        title: "Buena oportunidad para revisar",
        message:
          "Esa decisión no corresponde a la evidencia. Observa otra vez el dato que no coincide y vuelve a intentarlo.",
      };
    }

    palletProgress.resolved = true;

    return {
      correct: true,
      title: "Decisión correcta",
      message: palletCase.explanation,
    };
  }

  public useHint(id: string): string {
    const palletCase = this.getCase(id);
    this.getProgress(id).usedHint = true;
    return palletCase.hint;
  }

  public getCase(id: string): PalletCase {
    const palletCase = this.cases.find(
      (candidate) => candidate.id === id,
    );

    if (!palletCase) {
      throw new Error(`No existe el pallet ${id}.`);
    }

    return palletCase;
  }

  public getProgress(id: string): PalletProgress {
    const palletProgress = this.progress.get(id);

    if (!palletProgress) {
      throw new Error(
        `No existe progreso para el pallet ${id}.`,
      );
    }

    return palletProgress;
  }

  public getCompletedCount(): number {
    return this.cases.filter(
      (item) => this.getProgress(item.id).resolved,
    ).length;
  }

  public isComplete(): boolean {
    return this.getCompletedCount() === this.cases.length;
  }

  public getRecommendedPalletId(): string | null {
    return (
      this.cases.find(
        (item) => !this.getProgress(item.id).resolved,
      )?.id ?? null
    );
  }
}