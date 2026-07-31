export type TransportFactor =
  | "capacity"
  | "temperature"
  | "distance"
  | "access";

export type VehicleId =
  | "URBAN_VAN"
  | "BOX_TRUCK"
  | "REFRIGERATED_TRUCK"
  | "SEMI_TRAILER";

export interface VehicleSpec {
  id: VehicleId;
  name: string;
  shortName: string;
  description: string;
  maxWeightKg: number;
  maxVolumeM3: number;
  refrigerated: boolean;
  maxRecommendedKm: number;
  narrowAccess: boolean;
  costLevel: 1 | 2 | 3 | 4;
}

export interface ShipmentCase {
  id: string;
  title: string;
  product: string;
  pallets: number;
  weightKg: number;
  volumeM3: number;
  temperature: "AMBIENT" | "CHILLED";
  distanceKm: number;
  access: "NARROW" | "STANDARD";
  correctVehicleId: VehicleId;
  explanation: string;
  hint: string;
}

export interface TransportProgress {
  reviewedFactors: Set<TransportFactor>;
  resolved: boolean;
  attempts: number;
  usedHint: boolean;
}

export interface VehicleDecisionResult {
  correct: boolean;
  title: string;
  message: string;
  factor?: TransportFactor;
}

export class TransportSimulation {
  public readonly vehicles: VehicleSpec[] = [
    {
      id: "URBAN_VAN",
      name: "Furgón urbano",
      shortName: "Furgón",
      description:
        "Para cargas pequeñas y entregas en calles con poco espacio.",
      maxWeightKg: 1200,
      maxVolumeM3: 8,
      refrigerated: false,
      maxRecommendedKm: 120,
      narrowAccess: true,
      costLevel: 1,
    },

    {
      id: "BOX_TRUCK",
      name: "Camión rígido",
      shortName: "Rígido",
      description:
        "Para carga mediana en recorridos urbanos y regionales.",
      maxWeightKg: 5500,
      maxVolumeM3: 30,
      refrigerated: false,
      maxRecommendedKm: 450,
      narrowAccess: false,
      costLevel: 2,
    },

    {
      id: "REFRIGERATED_TRUCK",
      name: "Camión refrigerado",
      shortName: "Refrigerado",
      description:
        "Mantiene una temperatura controlada durante el recorrido.",
      maxWeightKg: 5000,
      maxVolumeM3: 28,
      refrigerated: true,
      maxRecommendedKm: 550,
      narrowAccess: false,
      costLevel: 3,
    },

    {
      id: "SEMI_TRAILER",
      name: "Tractocamión",
      shortName: "Tractocamión",
      description:
        "Para grandes volúmenes y recorridos largos por carretera.",
      maxWeightKg: 24000,
      maxVolumeM3: 85,
      refrigerated: false,
      maxRecommendedKm: 1500,
      narrowAccess: false,
      costLevel: 4,
    },
  ];

  public readonly cases: ShipmentCase[] = [
    {
      id: "E-1",
      title: "Entrega en el centro",
      product: "Material escolar",
      pallets: 1,
      weightKg: 650,
      volumeM3: 4.5,
      temperature: "AMBIENT",
      distanceKm: 22,
      access: "NARROW",
      correctVehicleId: "URBAN_VAN",
      explanation:
        "El furgón tiene capacidad suficiente y puede entrar en calles estrechas. Un camión mayor gastaría más espacio y recursos.",
      hint:
        "La carga es pequeña y el destino está en una calle estrecha.",
    },

    {
      id: "E-2",
      title: "Despacho regional",
      product: "Productos de limpieza",
      pallets: 6,
      weightKg: 3600,
      volumeM3: 19,
      temperature: "AMBIENT",
      distanceKm: 180,
      access: "STANDARD",
      correctVehicleId: "BOX_TRUCK",
      explanation:
        "El camión rígido soporta el peso y el volumen, y es apropiado para una ruta regional sin refrigeración.",
      hint:
        "Busca un vehículo mediano: el furgón queda pequeño y no se necesita frío.",
    },

    {
      id: "E-3",
      title: "Cadena de frío",
      product: "Alimentos refrigerados",
      pallets: 4,
      weightKg: 2400,
      volumeM3: 14,
      temperature: "CHILLED",
      distanceKm: 240,
      access: "STANDARD",
      correctVehicleId:
        "REFRIGERATED_TRUCK",
      explanation:
        "La mercancía debe mantenerse entre 2 y 8 °C. El camión refrigerado conserva la cadena de frío y tiene capacidad suficiente.",
      hint:
        "La condición más importante de este envío es la temperatura.",
    },

    {
      id: "E-4",
      title: "Carga de gran volumen",
      product: "Alimentos empacados",
      pallets: 22,
      weightKg: 16500,
      volumeM3: 63,
      temperature: "AMBIENT",
      distanceKm: 780,
      access: "STANDARD",
      correctVehicleId: "SEMI_TRAILER",
      explanation:
        "El tractocamión es el único que soporta el peso y el volumen de la carga para un recorrido largo.",
      hint:
        "Compara primero el peso y el volumen con la capacidad máxima de cada vehículo.",
    },
  ];

  public selectedCaseId: string =
    this.cases[0].id;

  public selectedVehicleId:
    | VehicleId
    | null = null;

  private readonly progress = new Map<
    string,
    TransportProgress
  >(
    this.cases.map((item) => [
      item.id,
      {
        reviewedFactors:
          new Set<TransportFactor>(),
        resolved: false,
        attempts: 0,
        usedHint: false,
      },
    ]),
  );

  public selectCase(
    id: string,
  ): ShipmentCase {
    const shipment = this.getCase(id);

    this.selectedCaseId = id;
    this.selectedVehicleId = null;

    return shipment;
  }

  public selectVehicle(
    id: VehicleId,
  ): VehicleSpec {
    const vehicle = this.getVehicle(id);

    this.selectedVehicleId = id;

    return vehicle;
  }

  public reviewFactor(
    caseId: string,
    factor: TransportFactor,
  ): string {
    const shipment = this.getCase(caseId);

    this.getProgress(
      caseId,
    ).reviewedFactors.add(factor);

    switch (factor) {
      case "capacity":
        return (
          `Carga: ${shipment.pallets} pallets, ` +
          `${this.formatNumber(
            shipment.weightKg,
          )} kg y ${shipment.volumeM3} m³.`
        );

      case "temperature":
        return shipment.temperature ===
          "CHILLED"
          ? "Temperatura: debe mantenerse entre 2 y 8 °C durante todo el recorrido."
          : "Temperatura: puede viajar a temperatura ambiente.";

      case "distance":
        return (
          `Recorrido: ${shipment.distanceKm} km ` +
          "hasta el destino."
        );

      case "access":
        return shipment.access === "NARROW"
          ? "Acceso: el destino está en una calle estrecha y necesita un vehículo compacto."
          : "Acceso: el destino permite el ingreso de camiones de tamaño estándar.";
    }
  }

  public evaluateVehicle(
    caseId: string,
    vehicleId: VehicleId,
  ): VehicleDecisionResult {
    const shipment = this.getCase(caseId);
    const vehicle =
      this.getVehicle(vehicleId);

    const shipmentProgress =
      this.getProgress(caseId);

    if (
      shipmentProgress.reviewedFactors
        .size < 4
    ) {
      return {
        correct: false,
        title:
          "Falta revisar información",
        message:
          "Antes de confirmar, revisa carga, temperatura, distancia y acceso.",
      };
    }

    shipmentProgress.attempts += 1;

    if (
      vehicleId ===
      shipment.correctVehicleId
    ) {
      shipmentProgress.resolved = true;

      return {
        correct: true,
        title: "Transporte adecuado",
        message: shipment.explanation,
      };
    }

    if (
      shipment.weightKg >
        vehicle.maxWeightKg ||
      shipment.volumeM3 >
        vehicle.maxVolumeM3
    ) {
      return {
        correct: false,
        title:
          "La capacidad no alcanza",
        message:
          `${vehicle.name} admite hasta ` +
          `${this.formatNumber(
            vehicle.maxWeightKg,
          )} kg y ` +
          `${vehicle.maxVolumeM3} m³. ` +
          "La carga necesita más capacidad.",
        factor: "capacity",
      };
    }

    if (
      shipment.temperature ===
        "CHILLED" &&
      !vehicle.refrigerated
    ) {
      return {
        correct: false,
        title:
          "Falta control de temperatura",
        message:
          "Esta mercancía necesita cadena de frío. El vehículo elegido no tiene refrigeración.",
        factor: "temperature",
      };
    }

    if (
      shipment.distanceKm >
      vehicle.maxRecommendedKm
    ) {
      return {
        correct: false,
        title:
          "No es adecuado para la distancia",
        message:
          `${vehicle.name} está pensado ` +
          "en este ejercicio para recorridos " +
          `de hasta ${vehicle.maxRecommendedKm} km.`,
        factor: "distance",
      };
    }

    if (
      shipment.access === "NARROW" &&
      !vehicle.narrowAccess
    ) {
      return {
        correct: false,
        title:
          "El vehículo es demasiado grande",
        message:
          "El destino tiene acceso estrecho. Se necesita un vehículo compacto que pueda maniobrar allí.",
        factor: "access",
      };
    }

    return {
      correct: false,
      title:
        "Puede llevarla, pero no es la mejor opción",
      message:
        "El vehículo cumple varias condiciones, pero es más grande o costoso de lo necesario. Busca el que se ajuste mejor sin desperdiciar capacidad.",
      factor: "capacity",
    };
  }

  public useHint(
    caseId: string,
  ): string {
    const shipment = this.getCase(caseId);

    this.getProgress(
      caseId,
    ).usedHint = true;

    return shipment.hint;
  }

  public getCase(
    id: string,
  ): ShipmentCase {
    const shipment = this.cases.find(
      (candidate) =>
        candidate.id === id,
    );

    if (!shipment) {
      throw new Error(
        `No existe el envío ${id}.`,
      );
    }

    return shipment;
  }

  public getVehicle(
    id: VehicleId,
  ): VehicleSpec {
    const vehicle = this.vehicles.find(
      (candidate) =>
        candidate.id === id,
    );

    if (!vehicle) {
      throw new Error(
        `No existe el vehículo ${id}.`,
      );
    }

    return vehicle;
  }

  public getProgress(
    id: string,
  ): TransportProgress {
    const shipmentProgress =
      this.progress.get(id);

    if (!shipmentProgress) {
      throw new Error(
        `No existe progreso para el envío ${id}.`,
      );
    }

    return shipmentProgress;
  }

  public getCompletedCount(): number {
    return this.cases.filter(
      (item) =>
        this.getProgress(item.id).resolved,
    ).length;
  }

  public getNextPendingCaseId():
    | string
    | null {
    return (
      this.cases.find(
        (item) =>
          !this.getProgress(item.id)
            .resolved,
      )?.id ?? null
    );
  }

  public isComplete(): boolean {
    return (
      this.getCompletedCount() ===
      this.cases.length
    );
  }

  private formatNumber(
    value: number,
  ): string {
    return new Intl.NumberFormat(
      "es-419",
    ).format(value);
  }
}