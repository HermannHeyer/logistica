import "./style.css";

import {
  ArcRotateCamera,
  Color3,
  Color4,
  DirectionalLight,
  Engine,
  HemisphericLight,
  HighlightLayer,
  Mesh,
  MeshBuilder,
  PointerEventTypes,
  Scene,
  ShadowGenerator,
  StandardMaterial,
  Vector3,
} from "@babylonjs/core";

import {
  type ShipmentCase,
  type TransportFactor,
  TransportSimulation,
  type VehicleId,
  type VehicleSpec,
} from "./simulation/TransportSimulation";

interface VehicleVisual {
  root: Mesh;
  parts: Mesh[];
  startPosition: Vector3;
  startScaling: Vector3;
  parkingPad: Mesh;
}

type FeedbackType =
  | "info"
  | "success"
  | "retry"
  | "hint";

/* =========================================================
   CANVAS, MOTOR Y ESCENA
========================================================= */

const canvas = requiredElement<HTMLCanvasElement>(
  "#transportCanvas",
);

const engine = new Engine(
  canvas,
  true,
  {
    preserveDrawingBuffer: true,
    stencil: true,
    antialias: true,
  },
);

engine.setHardwareScalingLevel(
  Math.max(
    1,
    window.devicePixelRatio / 1.5,
  ),
);

const scene = new Scene(engine);

scene.clearColor = new Color4(
  0.78,
  0.85,
  0.88,
  1,
);

scene.ambientColor = new Color3(
  0.14,
  0.16,
  0.18,
);

const simulation = new TransportSimulation();

const vehicleVisuals = new Map<
  VehicleId,
  VehicleVisual
>();

/* =========================================================
   CÁMARA
========================================================= */

const camera = new ArcRotateCamera(
  "transport-camera",
  -Math.PI / 2,
  Math.PI / 2.75,
  18.5,
  new Vector3(0, 1.45, 1),
  scene,
);

camera.attachControl(canvas, true);

camera.lowerRadiusLimit = 11;
camera.upperRadiusLimit = 27;

camera.lowerBetaLimit = 0.42;
camera.upperBetaLimit =
  Math.PI / 2.08;

camera.wheelPrecision = 34;
camera.panningSensibility = 0;
camera.angularSensibilityX = 2600;
camera.angularSensibilityY = 2600;

canvas.style.cursor = "grab";

canvas.addEventListener(
  "pointerdown",
  () => {
    canvas.style.cursor = "grabbing";
  },
);

window.addEventListener(
  "pointerup",
  () => {
    canvas.style.cursor = "grab";
  },
);

/* =========================================================
   ILUMINACIÓN Y SOMBRAS
========================================================= */

const ambientLight =
  new HemisphericLight(
    "transport-ambient",
    new Vector3(0, 1, -0.2),
    scene,
  );

ambientLight.intensity = 0.78;
ambientLight.groundColor = new Color3(
  0.31,
  0.35,
  0.37,
);

const sun = new DirectionalLight(
  "transport-sun",
  new Vector3(-0.45, -1, 0.32),
  scene,
);

sun.position = new Vector3(
  10,
  15,
  -12,
);

sun.intensity = 0.82;

const shadows = new ShadowGenerator(
  1024,
  sun,
);

shadows.useBlurExponentialShadowMap =
  true;

shadows.blurKernel = 20;
shadows.bias = 0.0005;

const highlight = new HighlightLayer(
  "vehicle-highlight",
  scene,
);

highlight.blurHorizontalSize = 1.15;
highlight.blurVerticalSize = 1.15;

/* =========================================================
   MATERIALES
========================================================= */

const materials = {
  yard: createMaterial(
    "yard",
    new Color3(0.53, 0.58, 0.6),
  ),

  road: createMaterial(
    "road",
    new Color3(0.16, 0.19, 0.21),
  ),

  building: createMaterial(
    "building",
    new Color3(0.77, 0.8, 0.81),
  ),

  roof: createMaterial(
    "roof",
    new Color3(0.2, 0.27, 0.31),
  ),

  dock: createMaterial(
    "dock",
    new Color3(0.18, 0.25, 0.3),
  ),

  dockDoor: createMaterial(
    "dock-door",
    new Color3(0.09, 0.14, 0.18),
  ),

  tire: createMaterial(
    "tire",
    new Color3(0.035, 0.04, 0.045),
  ),

  rim: createMaterial(
    "rim",
    new Color3(0.48, 0.51, 0.52),
  ),

  window: createMaterial(
    "window",
    new Color3(0.1, 0.24, 0.31),
  ),

  white: createMaterial(
    "white",
    new Color3(0.9, 0.92, 0.92),
  ),

  metal: createMaterial(
    "metal",
    new Color3(0.38, 0.42, 0.44),
  ),

  light: createMaterial(
    "vehicle-light",
    new Color3(0.96, 0.86, 0.51),
    new Color3(0.34, 0.26, 0.05),
  ),

  redLight: createMaterial(
    "vehicle-red-light",
    new Color3(0.72, 0.09, 0.07),
    new Color3(0.22, 0.02, 0.01),
  ),

  van: createMaterial(
    "van",
    new Color3(0.19, 0.51, 0.45),
  ),

  box: createMaterial(
    "box-truck",
    new Color3(0.25, 0.43, 0.63),
  ),

  refrigerated: createMaterial(
    "refrigerated",
    new Color3(0.76, 0.79, 0.8),
  ),

  semi: createMaterial(
    "semi",
    new Color3(0.59, 0.31, 0.18),
  ),

  line: createMaterial(
    "parking-line",
    new Color3(0.93, 0.82, 0.45),
  ),

  centerLine: createMaterial(
    "road-center-line",
    new Color3(0.93, 0.91, 0.78),
  ),

  pad: createMaterial(
    "parking-pad",
    new Color3(0.39, 0.45, 0.47),
  ),

  selectedPad: createMaterial(
    "selected-parking-pad",
    new Color3(0.23, 0.65, 0.58),
    new Color3(0.04, 0.14, 0.12),
  ),
};

materials.pad.alpha = 0.38;
materials.selectedPad.alpha = 0.68;

/* =========================================================
   CREAR ESCENARIO Y VEHÍCULOS
========================================================= */

createTransportYard();
createVehicles();

/* =========================================================
   ELEMENTOS HTML
========================================================= */

const progressBadge =
  requiredElement<HTMLElement>(
    "#transportProgressBadge",
  );

const progressBar =
  requiredElement<HTMLElement>(
    "#transportProgressBar",
  );

const progressTrack =
  requiredElement<HTMLElement>(
    "#transportProgressTrack",
  );

const stepNumber =
  requiredElement<HTMLElement>(
    "#transportStepNumber",
  );

const instructionTitle =
  requiredElement<HTMLElement>(
    "#transportInstructionTitle",
  );

const instructionText =
  requiredElement<HTMLElement>(
    "#transportInstructionText",
  );

const shipmentList =
  requiredElement<HTMLElement>(
    "#shipmentList",
  );

const shipmentKicker =
  requiredElement<HTMLElement>(
    "#shipmentKicker",
  );

const shipmentTitle =
  requiredElement<HTMLElement>(
    "#shipmentTitle",
  );

const shipmentStatus =
  requiredElement<HTMLElement>(
    "#shipmentStatus",
  );

const shipmentProduct =
  requiredElement<HTMLElement>(
    "#shipmentProduct",
  );

const shipmentPallets =
  requiredElement<HTMLElement>(
    "#shipmentPallets",
  );

const shipmentWeight =
  requiredElement<HTMLElement>(
    "#shipmentWeight",
  );

const shipmentVolume =
  requiredElement<HTMLElement>(
    "#shipmentVolume",
  );

const evidenceCounter =
  requiredElement<HTMLElement>(
    "#transportEvidenceCounter",
  );

const evidenceResults =
  requiredElement<HTMLElement>(
    "#transportEvidenceResults",
  );

const vehicleHelp =
  requiredElement<HTMLElement>(
    "#vehicleHelp",
  );

const vehicleList =
  requiredElement<HTMLElement>(
    "#vehicleList",
  );

const confirmVehicleButton =
  requiredElement<HTMLButtonElement>(
    "#confirmVehicleButton",
  );

const feedbackBox =
  requiredElement<HTMLElement>(
    "#transportFeedbackBox",
  );

const feedbackIcon =
  requiredElement<HTMLElement>(
    "#transportFeedbackIcon",
  );

const feedbackTitle =
  requiredElement<HTMLElement>(
    "#transportFeedbackTitle",
  );

const feedbackText =
  requiredElement<HTMLElement>(
    "#transportFeedbackText",
  );

const completionDialog =
  requiredElement<HTMLElement>(
    "#transportCompletionDialog",
  );

const evidenceButtons = Array.from(
  document.querySelectorAll<HTMLButtonElement>(
    ".transport-evidence-button",
  ),
);

/* =========================================================
   EVENTOS DE INTERFAZ
========================================================= */

requiredElement<HTMLButtonElement>(
  "#readTransportButton",
).addEventListener(
  "click",
  speakCurrentInstruction,
);

requiredElement<HTMLButtonElement>(
  "#transportRepeatButton",
).addEventListener(
  "click",
  () => {
    speakCurrentInstruction();

    setFeedback(
      "Instrucción repetida",
      `${instructionTitle.textContent}. ${instructionText.textContent}`,
      "info",
    );
  },
);

requiredElement<HTMLButtonElement>(
  "#transportHintButton",
).addEventListener(
  "click",
  showHint,
);

requiredElement<HTMLButtonElement>(
  "#repeatTransportButton",
).addEventListener(
  "click",
  () => {
    window.location.reload();
  },
);

evidenceButtons.forEach((button) => {
  button.addEventListener(
    "click",
    () => {
      const factor = button.dataset
        .factor as
        | TransportFactor
        | undefined;

      if (!factor) {
        return;
      }

      const result =
        simulation.reviewFactor(
          simulation.selectedCaseId,
          factor,
        );

      clearFactorAttention();

      setFeedback(
        "Condición revisada",
        result,
        "info",
      );

      speak(result);
      renderAll();
    },
  );
});

confirmVehicleButton.addEventListener(
  "click",
  () => {
    const vehicleId =
      simulation.selectedVehicleId;

    if (!vehicleId) {
      setFeedback(
        "Elige un vehículo",
        "Selecciona una tarjeta o un vehículo en el escenario 3D.",
        "retry",
      );

      return;
    }

    const result =
      simulation.evaluateVehicle(
        simulation.selectedCaseId,
        vehicleId,
      );

    if (!result.correct) {
      setFeedback(
        result.title,
        result.message,
        "retry",
      );

      if (result.factor) {
        showFactorAttention(
          result.factor,
        );
      }

      speak(
        `${result.title}. ${result.message}`,
      );

      return;
    }

    clearFactorAttention();

    setFeedback(
      result.title,
      result.message,
      "success",
    );

    speak(
      `${result.title}. ${result.message}`,
    );

    const visual =
      vehicleVisuals.get(vehicleId);

    if (visual) {
      animateVehicleForward(visual);
    }

    renderAll();

    if (simulation.isComplete()) {
      window.setTimeout(
        () => {
          completionDialog.hidden =
            false;

          requiredElement<HTMLButtonElement>(
            "#repeatTransportButton",
          ).focus();
        },
        950,
      );

      return;
    }

    const nextCaseId =
      simulation.getNextPendingCaseId();

    if (nextCaseId) {
      window.setTimeout(
        () => {
          selectShipment(
            nextCaseId,
            false,
          );
        },
        1050,
      );
    }
  },
);

/* =========================================================
   EVENTOS DE ESCENA 3D
========================================================= */

scene.onPointerObservable.add(
  (pointerInfo) => {
    const pickedMesh =
      pointerInfo.pickInfo
        ?.pickedMesh as Mesh | null;

    const vehicleId =
      pickedMesh?.metadata
        ?.vehicleId as
        | VehicleId
        | undefined;

    if (
      pointerInfo.type ===
      PointerEventTypes.POINTERMOVE
    ) {
      canvas.style.cursor =
        vehicleId
          ? "pointer"
          : "grab";

      return;
    }

    if (
      pointerInfo.type !==
      PointerEventTypes.POINTERPICK
    ) {
      return;
    }

    if (!vehicleId) {
      return;
    }

    selectVehicle(
      vehicleId,
      true,
    );
  },
);

/* =========================================================
   ESCENARIO 3D
========================================================= */

function createTransportYard(): void {
  const yard =
    MeshBuilder.CreateGround(
      "transport-yard",
      {
        width: 32,
        height: 24,
      },
      scene,
    );

  yard.material = materials.yard;
  yard.receiveShadows = true;

  const road =
    MeshBuilder.CreateGround(
      "transport-road",
      {
        width: 30,
        height: 7,
      },
      scene,
    );

  road.position = new Vector3(
    0,
    0.018,
    6.2,
  );

  road.material = materials.road;
  road.receiveShadows = true;

  createRoadMarkings();

  const building =
    MeshBuilder.CreateBox(
      "distribution-center",
      {
        width: 31,
        height: 6.4,
        depth: 2.5,
      },
      scene,
    );

  building.position =
    new Vector3(
      0,
      3.2,
      10.7,
    );

  building.material =
    materials.building;

  building.receiveShadows = true;

  const roof =
    MeshBuilder.CreateBox(
      "distribution-center-roof",
      {
        width: 31.5,
        height: 0.28,
        depth: 2.9,
      },
      scene,
    );

  roof.position = new Vector3(
    0,
    6.5,
    10.7,
  );

  roof.material = materials.roof;

  shadows.addShadowCaster(roof);

  const dockPositions = [
    -8.1,
    -2.7,
    2.7,
    8.1,
  ];

  dockPositions.forEach(
    (x, index) => {
      createLoadingDock(
        x,
        index + 1,
      );
    },
  );

  createSafetyBarriers();
}

function createRoadMarkings(): void {
  for (
    let index = -5;
    index <= 5;
    index += 1
  ) {
    const dash =
      MeshBuilder.CreateBox(
        `road-dash-${index}`,
        {
          width: 1.45,
          height: 0.025,
          depth: 0.12,
        },
        scene,
      );

    dash.position = new Vector3(
      index * 2.65,
      0.04,
      6.2,
    );

    dash.material =
      materials.centerLine;

    dash.isPickable = false;
  }

  const parkingXs = [
    -8.1,
    -2.7,
    2.7,
    8.1,
  ];

  parkingXs.forEach(
    (x, index) => {
      const leftLine =
        MeshBuilder.CreateBox(
          `parking-left-${index}`,
          {
            width: 0.075,
            height: 0.03,
            depth: 8.7,
          },
          scene,
        );

      leftLine.position =
        new Vector3(
          x - 2.25,
          0.035,
          1.9,
        );

      leftLine.material =
        materials.line;

      leftLine.isPickable = false;

      const rightLine =
        MeshBuilder.CreateBox(
          `parking-right-${index}`,
          {
            width: 0.075,
            height: 0.03,
            depth: 8.7,
          },
          scene,
        );

      rightLine.position =
        new Vector3(
          x + 2.25,
          0.035,
          1.9,
        );

      rightLine.material =
        materials.line;

      rightLine.isPickable = false;
    },
  );
}

function createLoadingDock(
  x: number,
  number: number,
): void {
  const dock =
    MeshBuilder.CreateBox(
      `dock-${number}`,
      {
        width: 4.2,
        height: 2.65,
        depth: 0.36,
      },
      scene,
    );

  dock.position = new Vector3(
    x,
    1.45,
    9.27,
  );

  dock.material = materials.dock;

  const door =
    MeshBuilder.CreateBox(
      `dock-door-${number}`,
      {
        width: 3.28,
        height: 2.15,
        depth: 0.12,
      },
      scene,
    );

  door.position = new Vector3(
    x,
    1.5,
    9.03,
  );

  door.material =
    materials.dockDoor;

  const bumperLeft =
    MeshBuilder.CreateBox(
      `dock-bumper-left-${number}`,
      {
        width: 0.25,
        height: 0.7,
        depth: 0.25,
      },
      scene,
    );

  bumperLeft.position =
    new Vector3(
      x - 1.75,
      0.48,
      8.8,
    );

  bumperLeft.material =
    materials.tire;

  const bumperRight =
    bumperLeft.clone(
      `dock-bumper-right-${number}`,
    );

  bumperRight.position.x =
    x + 1.75;

  shadows.addShadowCaster(dock);
  shadows.addShadowCaster(door);
}

function createSafetyBarriers(): void {
  [-14.3, 14.3].forEach(
    (x, index) => {
      const barrier =
        MeshBuilder.CreateBox(
          `safety-barrier-${index}`,
          {
            width: 0.3,
            height: 1,
            depth: 8,
          },
          scene,
        );

      barrier.position =
        new Vector3(
          x,
          0.5,
          3.1,
        );

      barrier.material =
        materials.line;

      shadows.addShadowCaster(
        barrier,
      );
    },
  );
}

/* =========================================================
   VEHÍCULOS 3D
========================================================= */

function createVehicles(): void {
  const positions = [
    -8.1,
    -2.7,
    2.7,
    8.1,
  ];

  simulation.vehicles.forEach(
    (vehicle, index) => {
      const visual =
        createVehicleVisual(
          vehicle,
          new Vector3(
            positions[index],
            0,
            0.25,
          ),
        );

      vehicleVisuals.set(
        vehicle.id,
        visual,
      );
    },
  );
}

function createVehicleVisual(
  vehicle: VehicleSpec,
  position: Vector3,
): VehicleVisual {
  const dimensions =
    getVehicleDimensions(
      vehicle.id,
    );

  const bodyMaterial =
    getVehicleMaterial(
      vehicle.id,
    );

  const parts: Mesh[] = [];

  const parkingPad =
    MeshBuilder.CreateCylinder(
      `${vehicle.id}-parking-pad`,
      {
        diameter:
          dimensions.width * 2.25,
        height: 0.035,
        tessellation: 48,
      },
      scene,
    );

  parkingPad.position =
    position.add(
      new Vector3(
        0,
        0.035,
        0.1,
      ),
    );

  parkingPad.scaling.z = 1.65;
  parkingPad.material =
    materials.pad;

  parkingPad.isPickable = false;

  const root =
    MeshBuilder.CreateBox(
      `${vehicle.id}-cargo`,
      {
        width: dimensions.width,
        height:
          dimensions.cargoHeight,
        depth:
          dimensions.length *
          0.61,
      },
      scene,
    );

  root.position = position.add(
    new Vector3(
      0,
      dimensions.wheelRadius *
        1.6 +
        dimensions.cargoHeight /
          2,
      dimensions.length *
        0.11,
    ),
  );

  root.material =
    vehicle.id ===
    "REFRIGERATED_TRUCK"
      ? materials.white
      : bodyMaterial;

  parts.push(root);

  const cab =
    MeshBuilder.CreateBox(
      `${vehicle.id}-cab`,
      {
        width:
          dimensions.width *
          0.93,
        height:
          dimensions.cabHeight,
        depth:
          dimensions.length *
          0.29,
      },
      scene,
    );

  cab.parent = root;

  cab.position = new Vector3(
    0,
    -dimensions.cargoHeight *
      0.14,
    -dimensions.length * 0.46,
  );

  cab.material = bodyMaterial;
  parts.push(cab);

  const hood =
    MeshBuilder.CreateBox(
      `${vehicle.id}-hood`,
      {
        width:
          dimensions.width *
          0.88,
        height:
          dimensions.cabHeight *
          0.27,
        depth:
          dimensions.length *
          0.13,
      },
      scene,
    );

  hood.parent = cab;

  hood.position = new Vector3(
    0,
    -dimensions.cabHeight *
      0.27,
    -dimensions.length * 0.19,
  );

  hood.material = bodyMaterial;
  parts.push(hood);

  const windshield =
    MeshBuilder.CreateBox(
      `${vehicle.id}-windshield`,
      {
        width:
          dimensions.width *
          0.7,
        height:
          dimensions.cabHeight *
          0.34,
        depth: 0.05,
      },
      scene,
    );

  windshield.parent = cab;

  windshield.position =
    new Vector3(
      0,
      dimensions.cabHeight *
        0.16,
      -dimensions.length *
        0.15,
    );

  windshield.material =
    materials.window;

  parts.push(windshield);

  createVehicleLights(
    vehicle.id,
    cab,
    dimensions,
    parts,
  );

  createVehicleWheels(
    vehicle.id,
    root,
    dimensions,
    parts,
  );

  if (
    vehicle.id ===
    "REFRIGERATED_TRUCK"
  ) {
    const coolingUnit =
      MeshBuilder.CreateBox(
        `${vehicle.id}-cooling-unit`,
        {
          width:
            dimensions.width *
            0.64,
          height: 0.42,
          depth: 0.28,
        },
        scene,
      );

    coolingUnit.parent = root;

    coolingUnit.position =
      new Vector3(
        0,
        dimensions.cargoHeight *
          0.3,
        -dimensions.length *
          0.312,
      );

    coolingUnit.material =
      materials.window;

    parts.push(coolingUnit);
  }

  if (
    vehicle.id ===
    "SEMI_TRAILER"
  ) {
    const connector =
      MeshBuilder.CreateBox(
        `${vehicle.id}-connector`,
        {
          width:
            dimensions.width *
            0.78,
          height: 0.18,
          depth: 0.65,
        },
        scene,
      );

    connector.parent = root;

    connector.position =
      new Vector3(
        0,
        -dimensions.cargoHeight /
          2 -
          0.05,
        -dimensions.length *
          0.29,
      );

    connector.material =
      materials.metal;

    parts.push(connector);
  }

  if (
    vehicle.id ===
    "URBAN_VAN"
  ) {
    root.scaling.z = 0.9;
  }

  parts.forEach((part) => {
    part.metadata = {
      vehicleId: vehicle.id,
    };

    part.isPickable = true;

    shadows.addShadowCaster(
      part,
    );
  });

  return {
    root,
    parts,
    parkingPad,
    startPosition:
      root.position.clone(),
    startScaling:
      root.scaling.clone(),
  };
}

function createVehicleLights(
  vehicleId: VehicleId,
  cab: Mesh,
  dimensions: ReturnType<
    typeof getVehicleDimensions
  >,
  parts: Mesh[],
): void {
  [-1, 1].forEach(
    (side, index) => {
      const headlight =
        MeshBuilder.CreateBox(
          `${vehicleId}-headlight-${index}`,
          {
            width: 0.25,
            height: 0.16,
            depth: 0.06,
          },
          scene,
        );

      headlight.parent = cab;

      headlight.position =
        new Vector3(
          side *
            dimensions.width *
            0.31,
          -dimensions.cabHeight *
            0.25,
          -dimensions.length *
            0.152,
        );

      headlight.material =
        materials.light;

      parts.push(headlight);
    },
  );
}

function createVehicleWheels(
  vehicleId: VehicleId,
  root: Mesh,
  dimensions: ReturnType<
    typeof getVehicleDimensions
  >,
  parts: Mesh[],
): void {
  const wheelZPositions =
    vehicleId ===
    "SEMI_TRAILER"
      ? [
          -dimensions.length *
            0.34,
          dimensions.length *
            0.14,
          dimensions.length *
            0.36,
        ]
      : [
          -dimensions.length *
            0.28,
          dimensions.length *
            0.27,
        ];

  wheelZPositions.forEach(
    (z, axleIndex) => {
      [-1, 1].forEach(
        (side) => {
          const wheel =
            MeshBuilder.CreateCylinder(
              `${vehicleId}-wheel-${axleIndex}-${side}`,
              {
                diameter:
                  dimensions.wheelRadius *
                  2,
                height: 0.2,
                tessellation: 24,
              },
              scene,
            );

          wheel.parent = root;
          wheel.rotation.z =
            Math.PI / 2;

          wheel.position =
            new Vector3(
              side *
                dimensions.width *
                0.53,
              -dimensions.cargoHeight /
                2 -
                dimensions.wheelRadius *
                  0.43,
              z,
            );

          wheel.material =
            materials.tire;

          parts.push(wheel);

          const rim =
            MeshBuilder.CreateCylinder(
              `${vehicleId}-rim-${axleIndex}-${side}`,
              {
                diameter:
                  dimensions.wheelRadius *
                  0.92,
                height: 0.215,
                tessellation: 24,
              },
              scene,
            );

          rim.parent = root;
          rim.rotation.z =
            Math.PI / 2;

          rim.position =
            wheel.position.clone();

          rim.material =
            materials.rim;

          parts.push(rim);
        },
      );
    },
  );
}

function getVehicleDimensions(
  vehicleId: VehicleId,
): {
  width: number;
  length: number;
  cargoHeight: number;
  cabHeight: number;
  wheelRadius: number;
} {
  const dimensions = {
    URBAN_VAN: {
      width: 1.7,
      length: 3.7,
      cargoHeight: 1.45,
      cabHeight: 1.22,
      wheelRadius: 0.34,
    },

    BOX_TRUCK: {
      width: 2,
      length: 4.85,
      cargoHeight: 1.95,
      cabHeight: 1.48,
      wheelRadius: 0.41,
    },

    REFRIGERATED_TRUCK: {
      width: 2.05,
      length: 5,
      cargoHeight: 2.02,
      cabHeight: 1.5,
      wheelRadius: 0.42,
    },

    SEMI_TRAILER: {
      width: 2.15,
      length: 7.25,
      cargoHeight: 2.2,
      cabHeight: 1.68,
      wheelRadius: 0.46,
    },
  } satisfies Record<
    VehicleId,
    {
      width: number;
      length: number;
      cargoHeight: number;
      cabHeight: number;
      wheelRadius: number;
    }
  >;

  return dimensions[vehicleId];
}

function getVehicleMaterial(
  vehicleId: VehicleId,
): StandardMaterial {
  switch (vehicleId) {
    case "URBAN_VAN":
      return materials.van;

    case "BOX_TRUCK":
      return materials.box;

    case "REFRIGERATED_TRUCK":
      return materials.refrigerated;

    case "SEMI_TRAILER":
      return materials.semi;
  }
}

/* =========================================================
   MATERIALES
========================================================= */

function createMaterial(
  name: string,
  color: Color3,
  emissiveColor = Color3.Black(),
): StandardMaterial {
  const result =
    new StandardMaterial(
      `${name}-material`,
      scene,
    );

  result.diffuseColor = color;

  result.specularColor =
    new Color3(
      0.08,
      0.08,
      0.08,
    );

  result.emissiveColor =
    emissiveColor;

  return result;
}

/* =========================================================
   SELECCIÓN Y FLUJO PEDAGÓGICO
========================================================= */

function selectShipment(
  caseId: string,
  announce: boolean,
): void {
  const shipment =
    simulation.selectCase(caseId);

  resetVehiclePositions();
  resetVehicleSelection();

  clearFactorAttention();

  setFeedback(
    shipment.title,
    "Revisa las cuatro condiciones antes de elegir un vehículo.",
    "info",
  );

  if (announce) {
    speak(
      `${shipment.title}. ${shipment.product}. Revisa las cuatro condiciones antes de elegir un vehículo.`,
    );
  }

  renderAll();
}

function selectVehicle(
  vehicleId: VehicleId,
  announce: boolean,
): void {
  const progress =
    simulation.getProgress(
      simulation.selectedCaseId,
    );

  if (progress.resolved) {
    return;
  }

  const vehicle =
    simulation.selectVehicle(
      vehicleId,
    );

  resetVehicleSelection();

  const visual =
    vehicleVisuals.get(vehicleId);

  if (visual) {
    visual.parts.forEach(
      (part) => {
        highlight.addMesh(
          part,
          new Color3(
            0.18,
            0.8,
            0.7,
          ),
        );
      },
    );

    visual.parkingPad.material =
      materials.selectedPad;

    visual.root.scaling =
      visual.startScaling.scale(
        1.04,
      );
  }

  setFeedback(
    `${vehicle.name} seleccionado`,
    "Ahora confirma tu elección cuando hayas revisado las cuatro condiciones.",
    "info",
  );

  if (announce) {
    speak(
      `${vehicle.name} seleccionado. ${vehicle.description}`,
    );
  }

  renderAll();
}

function resetVehicleSelection(): void {
  highlight.removeAllMeshes();

  vehicleVisuals.forEach(
    (visual) => {
      visual.parkingPad.material =
        materials.pad;

      visual.root.scaling.copyFrom(
        visual.startScaling,
      );
    },
  );
}

/* =========================================================
   RENDERIZADO DE INTERFAZ
========================================================= */

function renderAll(): void {
  renderProgress();
  renderShipmentList();
  renderCurrentShipment();
  renderVehicleList();
  renderInstruction();
}

function renderProgress(): void {
  const completed =
    simulation.getCompletedCount();

  progressBadge.textContent =
    `${completed} de ${simulation.cases.length}`;

  progressBar.style.width =
    `${(completed / simulation.cases.length) * 100}%`;

  progressTrack.setAttribute(
    "aria-valuenow",
    String(completed),
  );
}

function renderShipmentList(): void {
  shipmentList.replaceChildren();

  simulation.cases.forEach(
    (shipment) => {
      const progress =
        simulation.getProgress(
          shipment.id,
        );

      const button =
        document.createElement(
          "button",
        );

      button.type = "button";
      button.className =
        "shipment-card";

      button.dataset.selected =
        String(
          shipment.id ===
            simulation.selectedCaseId,
        );

      button.dataset.resolved =
        String(progress.resolved);

      button.setAttribute(
        "aria-pressed",
        String(
          shipment.id ===
            simulation.selectedCaseId,
        ),
      );

      const status =
        progress.resolved
          ? "Resuelto"
          : shipment.id ===
              simulation.selectedCaseId
            ? "Actual"
            : "Pendiente";

      button.innerHTML = `
        <span class="shipment-card-top">
          <span class="shipment-card-id">${shipment.id}</span>
          <span class="shipment-card-state">${status}</span>
        </span>

        <strong class="shipment-card-title">
          ${shipment.title}
        </strong>

        <span class="shipment-card-product">
          ${shipment.product}
        </span>
      `;

      button.addEventListener(
        "click",
        () => {
          selectShipment(
            shipment.id,
            true,
          );
        },
      );

      shipmentList.append(button);
    },
  );
}

function renderCurrentShipment(): void {
  const shipment =
    simulation.getCase(
      simulation.selectedCaseId,
    );

  const progress =
    simulation.getProgress(
      shipment.id,
    );

  shipmentKicker.textContent =
    `ENVÍO ${shipment.id}`;

  shipmentTitle.textContent =
    shipment.title;

  shipmentProduct.textContent =
    shipment.product;

  shipmentPallets.textContent =
    String(shipment.pallets);

  shipmentWeight.textContent =
    `${formatNumber(
      shipment.weightKg,
    )} kg`;

  shipmentVolume.textContent =
    `${shipment.volumeM3} m³`;

  shipmentStatus.textContent =
    progress.resolved
      ? "Resuelto"
      : "En análisis";

  shipmentStatus.dataset.state =
    progress.resolved
      ? "resolved"
      : "active";

  evidenceCounter.textContent =
    `${progress.reviewedFactors.size} de 4`;

  evidenceButtons.forEach(
    (button) => {
      const factor =
        button.dataset
          .factor as TransportFactor;

      const reviewed =
        progress.reviewedFactors.has(
          factor,
        );

      button.dataset.reviewed =
        String(reviewed);

      button.disabled =
        progress.resolved;

      const state =
        button.querySelector(
          ".evidence-state",
        );

      if (state) {
        state.textContent =
          reviewed
            ? "Visto"
            : "Revisar";
      }
    },
  );

  renderEvidenceResults(
    shipment,
    progress.reviewedFactors,
  );

  const allReviewed =
    progress.reviewedFactors.size ===
    4;

  vehicleHelp.textContent =
    progress.resolved
      ? "Este envío ya fue resuelto. Puedes revisar otro caso."
      : allReviewed
        ? simulation.selectedVehicleId
          ? "Comprueba la tarjeta seleccionada y confirma tu decisión."
          : "Ya tienes los datos. Elige el vehículo que mejor se ajuste."
        : `Te faltan ${4 - progress.reviewedFactors.size} condiciones por revisar.`;

  confirmVehicleButton.disabled =
    progress.resolved ||
    !allReviewed ||
    !simulation.selectedVehicleId;
}

function renderEvidenceResults(
  shipment: ShipmentCase,
  reviewedFactors: Set<TransportFactor>,
): void {
  evidenceResults.replaceChildren();

  if (reviewedFactors.size === 0) {
    const empty =
      document.createElement("p");

    empty.className =
      "empty-state";

    empty.textContent =
      "Aquí aparecerá la información que revises.";

    evidenceResults.append(empty);

    return;
  }

  const list =
    document.createElement("ul");

  const order: TransportFactor[] = [
    "capacity",
    "temperature",
    "distance",
    "access",
  ];

  order.forEach((factor) => {
    if (
      !reviewedFactors.has(factor)
    ) {
      return;
    }

    const item =
      document.createElement("li");

    item.textContent =
      describeFactor(
        shipment,
        factor,
      );

    list.append(item);
  });

  evidenceResults.append(list);
}

function renderVehicleList(): void {
  vehicleList.replaceChildren();

  const caseProgress =
    simulation.getProgress(
      simulation.selectedCaseId,
    );

  simulation.vehicles.forEach(
    (vehicle) => {
      const button =
        document.createElement(
          "button",
        );

      button.type = "button";
      button.className =
        "vehicle-card";

      button.dataset.selected =
        String(
          vehicle.id ===
            simulation.selectedVehicleId,
        );

      button.disabled =
        caseProgress.resolved;

      button.setAttribute(
        "aria-pressed",
        String(
          vehicle.id ===
            simulation.selectedVehicleId,
        ),
      );

      const coldLabel =
        vehicle.refrigerated
          ? "Sí, 2–8 °C"
          : "No";

      const accessLabel =
        vehicle.narrowAccess
          ? "Acceso estrecho"
          : "Acceso estándar";

      button.innerHTML = `
        <span class="vehicle-card-top">
          <strong class="vehicle-name">
            ${vehicle.name}
          </strong>

          <span class="vehicle-tag">
            Costo ${vehicle.costLevel}/4
          </span>
        </span>

        <span class="vehicle-description">
          ${vehicle.description}
        </span>

        <span class="vehicle-specs">
          <span>
            <small>Peso máximo</small>
            <strong>${formatNumber(vehicle.maxWeightKg)} kg</strong>
          </span>

          <span>
            <small>Volumen máximo</small>
            <strong>${vehicle.maxVolumeM3} m³</strong>
          </span>

          <span>
            <small>Refrigeración</small>
            <strong>${coldLabel}</strong>
          </span>

          <span>
            <small>Acceso</small>
            <strong>${accessLabel}</strong>
          </span>
        </span>
      `;

      button.addEventListener(
        "click",
        () => {
          selectVehicle(
            vehicle.id,
            true,
          );
        },
      );

      vehicleList.append(button);
    },
  );
}

function renderInstruction(): void {
  const progress =
    simulation.getProgress(
      simulation.selectedCaseId,
    );

  if (progress.resolved) {
    stepNumber.textContent = "4";

    instructionTitle.textContent =
      "Continúa con otro envío";

    instructionText.textContent =
      "Este caso está resuelto. Selecciona un envío pendiente.";

    return;
  }

  if (
    progress.reviewedFactors.size <
    4
  ) {
    stepNumber.textContent = "1";

    instructionTitle.textContent =
      "Revisa el envío";

    instructionText.textContent =
      "Abre carga, temperatura, distancia y acceso. Puedes hacerlo en cualquier orden.";

    return;
  }

  if (
    !simulation.selectedVehicleId
  ) {
    stepNumber.textContent = "2";

    instructionTitle.textContent =
      "Compara los vehículos";

    instructionText.textContent =
      "Busca un vehículo con capacidad suficiente y las condiciones necesarias.";

    return;
  }

  stepNumber.textContent = "3";

  instructionTitle.textContent =
    "Confirma tu elección";

  instructionText.textContent =
    "Revisa por última vez los datos y pulsa Confirmar transporte.";
}

/* =========================================================
   AYUDAS Y RETROALIMENTACIÓN
========================================================= */

function showHint(): void {
  const hint = simulation.useHint(
    simulation.selectedCaseId,
  );

  setFeedback(
    "Pista",
    hint,
    "hint",
  );

  speak(`Pista. ${hint}`);
}

function showFactorAttention(
  factor: TransportFactor,
): void {
  clearFactorAttention();

  const button =
    evidenceButtons.find(
      (candidate) =>
        candidate.dataset.factor ===
        factor,
    );

  if (!button) {
    return;
  }

  button.dataset.attention =
    "true";

  button.scrollIntoView({
    behavior: "smooth",
    block: "center",
  });
}

function clearFactorAttention(): void {
  evidenceButtons.forEach(
    (button) => {
      delete button.dataset.attention;
    },
  );
}

function setFeedback(
  title: string,
  message: string,
  type: FeedbackType,
): void {
  feedbackTitle.textContent =
    title;

  feedbackText.textContent =
    message;

  feedbackBox.dataset.type =
    type;

  const icons: Record<
    FeedbackType,
    string
  > = {
    info: "i",
    success: "✓",
    retry: "↻",
    hint: "?",
  };

  feedbackIcon.textContent =
    icons[type];
}

/* =========================================================
   VOZ
========================================================= */

function speakCurrentInstruction(): void {
  speak(
    `${instructionTitle.textContent}. ${instructionText.textContent}`,
  );
}

function speak(text: string): void {
  if (
    !(
      "speechSynthesis" in window
    ) ||
    typeof SpeechSynthesisUtterance ===
      "undefined"
  ) {
    return;
  }

  window.speechSynthesis.cancel();

  const message =
    new SpeechSynthesisUtterance(
      text,
    );

  message.lang = "es-ES";
  message.rate = 0.88;
  message.pitch = 1;

  window.speechSynthesis.speak(
    message,
  );
}

/* =========================================================
   ANIMACIONES
========================================================= */

function resetVehiclePositions(): void {
  vehicleVisuals.forEach(
    (visual) => {
      visual.root.position.copyFrom(
        visual.startPosition,
      );

      visual.root.scaling.copyFrom(
        visual.startScaling,
      );

      visual.root.setEnabled(true);
    },
  );
}

function animateVehicleForward(
  visual: VehicleVisual,
): void {
  const start =
    visual.root.position.clone();

  const target =
    start.add(
      new Vector3(
        0,
        0,
        7.8,
      ),
    );

  const startTime =
    performance.now();

  const duration = 900;

  const observer =
    scene.onBeforeRenderObservable.add(
      () => {
        const elapsed =
          performance.now() -
          startTime;

        const amount = Math.min(
          elapsed / duration,
          1,
        );

        const eased =
          1 -
          Math.pow(
            1 - amount,
            3,
          );

        visual.root.position =
          Vector3.Lerp(
            start,
            target,
            eased,
          );

        if (
          amount >= 1 &&
          observer
        ) {
          scene.onBeforeRenderObservable.remove(
            observer,
          );
        }
      },
    );
}

/* =========================================================
   DESCRIPCIONES
========================================================= */

function describeFactor(
  shipment: ShipmentCase,
  factor: TransportFactor,
): string {
  switch (factor) {
    case "capacity":
      return (
        `Carga: ${shipment.pallets} pallets, ` +
        `${formatNumber(shipment.weightKg)} kg y ` +
        `${shipment.volumeM3} m³.`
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
      return shipment.access ===
        "NARROW"
        ? "Acceso: el destino está en una calle estrecha y necesita un vehículo compacto."
        : "Acceso: el destino permite el ingreso de camiones de tamaño estándar.";
  }
}

/* =========================================================
   UTILIDADES
========================================================= */

function formatNumber(
  value: number,
): string {
  return new Intl.NumberFormat(
    "es-419",
  ).format(value);
}

function requiredElement<
  T extends Element,
>(selector: string): T {
  const element =
    document.querySelector<T>(
      selector,
    );

  if (!element) {
    throw new Error(
      `No se encontró el elemento ${selector}.`,
    );
  }

  return element;
}

/* =========================================================
   CICLO PRINCIPAL
========================================================= */

engine.runRenderLoop(() => {
  scene.render();
});

window.addEventListener(
  "resize",
  () => {
    engine.resize();
  },
);

renderAll();

window.requestAnimationFrame(
  () => {
    engine.resize();
  },
);