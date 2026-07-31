export type PalletStatus =
  | "waiting"
  | "inspected"
  | "assigned"
  | "stored";

export interface Pallet {
  id: string;
  sku: string;
  quantity: number;
  status: PalletStatus;
  assignedSlotId?: string;
}

export interface WarehouseSlot {
  id: string;
  zone: string;
  allowedSku?: string;
  occupiedBy?: string;
}

export interface SimulationState {
  elapsedSeconds: number;
  score: number;
  pallets: Pallet[];
  slots: WarehouseSlot[];
  completed: boolean;
}