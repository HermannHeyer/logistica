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

import "@babylonjs/loaders/glTF";

import {
  type DecisionAction,
  type EvidenceKey,
  LogisticsSimulation,
} from "./simulation/LogisticsSimulation";

const canvas = requiredElement<HTMLCanvasElement>(
  "#renderCanvas",
);

const engine = new Engine(
  canvas,
  true,
  {
    preserveDrawingBuffer: true,
    stencil: true,
  },
);

const scene = new Scene(engine);
scene.clearColor = new Color4(0.83, 0.88, 0.91, 1);

const simulation = new LogisticsSimulation();
const palletMeshes = new Map<string, Mesh>();

const camera = new ArcRotateCamera(
  "camera",
  -Math.PI / 2,
  Math.PI / 3.15,
  19,
  new Vector3(0, 1.4, 0),
  scene,
);

camera.attachControl(canvas, true);
camera.lowerRadiusLimit = 10;
camera.upperRadiusLimit = 27;
camera.lowerBetaLimit = 0.35;
camera.upperBetaLimit = Math.PI / 2.08;
camera.wheelPrecision = 35;
camera.panningSensibility = 0;

const ambientLight = new HemisphericLight(
  "ambient-light",
  new Vector3(0, 1, 0),
  scene,
);
ambientLight.intensity = 0.72;

const sun = new DirectionalLight(
  "sun",
  new Vector3(-0.45, -1, 0.35),
  scene,
);
sun.position = new Vector3(8, 14, -10);
sun.intensity = 0.7;

const shadows = new ShadowGenerator(1024, sun);
shadows.useBlurExponentialShadowMap = true;
shadows.blurKernel = 20;

const highlight = new HighlightLayer(
  "selection-highlight",
  scene,
);
highlight.blurHorizontalSize = 1.2;
highlight.blurVerticalSize = 1.2;

const materials = {
  floor: material(
    "floor",
    new Color3(0.53, 0.58, 0.6),
  ),
  wall: material(
    "wall",
    new Color3(0.82, 0.84, 0.84),
  ),
  rack: material(
    "rack",
    new Color3(0.12, 0.2, 0.27),
  ),
  shelf: material(
    "shelf",
    new Color3(0.31, 0.37, 0.4),
  ),
  wood: material(
    "wood",
    new Color3(0.49, 0.27, 0.12),
  ),
  box: material(
    "box",
    new Color3(0.73, 0.4, 0.16),
  ),
  completed: material(
    "completed",
    new Color3(0.24, 0.5, 0.43),
  ),
  storeZone: material(
    "store-zone",
    new Color3(0.25, 0.51, 0.43),
    0.58,
  ),
  reviewZone: material(
    "review-zone",
    new Color3(0.73, 0.49, 0.2),
    0.58,
  ),
  reportZone: material(
    "report-zone",
    new Color3(0.29, 0.45, 0.62),
    0.58,
  ),
  labelZone: material(
    "label-zone",
    new Color3(0.46, 0.35, 0.6),
    0.58,
  ),
};

createWarehouse();
createPallets();

const progressBadge = requiredElement<HTMLElement>(
  "#progressBadge",
);
const progressBar = requiredElement<HTMLElement>(
  "#progressBar",
);
const progressTrack = requiredElement<HTMLElement>(
  ".progress-track",
);
const stepNumber = requiredElement<HTMLElement>(
  "#stepNumber",
);
const instructionTitle = requiredElement<HTMLElement>(
  "#instructionTitle",
);
const instructionText = requiredElement<HTMLElement>(
  "#instructionText",
);
const palletList = requiredElement<HTMLElement>(
  "#palletList",
);
const casePanel = requiredElement<HTMLElement>(
  "#casePanel",
);
const caseKicker = requiredElement<HTMLElement>(
  "#caseKicker",
);
const caseTitle = requiredElement<HTMLElement>(
  "#caseTitle",
);
const caseStatus = requiredElement<HTMLElement>(
  "#caseStatus",
);
const productName = requiredElement<HTMLElement>(
  "#productName",
);
const productSku = requiredElement<HTMLElement>(
  "#productSku",
);
const evidenceCounter = requiredElement<HTMLElement>(
  "#evidenceCounter",
);
const evidenceResults = requiredElement<HTMLElement>(
  "#evidenceResults",
);
const decisionHelp = requiredElement<HTMLElement>(
  "#decisionHelp",
);
const feedbackBox = requiredElement<HTMLElement>(
  "#feedbackBox",
);
const feedbackIcon = requiredElement<HTMLElement>(
  "#feedbackIcon",
);
const feedbackTitle = requiredElement<HTMLElement>(
  "#feedbackTitle",
);
const feedbackText = requiredElement<HTMLElement>(
  "#feedbackText",
);
const completionDialog = requiredElement<HTMLElement>(
  "#completionDialog",
);

const evidenceButtons = Array.from(
  document.querySelectorAll<HTMLButtonElement>(
    ".evidence-button",
  ),
);

const decisionButtons = Array.from(
  document.querySelectorAll<HTMLButtonElement>(
    ".decision-button",
  ),
);

requiredElement<HTMLButtonElement>(
  "#hintButton",
).addEventListener("click", showHint);

requiredElement<HTMLButtonElement>(
  "#repeatButton",
).addEventListener("click", () => {
  speakCurrentInstruction();
  setFeedback(
    "Instrucción repetida",
    `${instructionTitle.textContent}. ${instructionText.textContent}`,
    "info",
  );
});

requiredElement<HTMLButtonElement>(
  "#readCurrentButton",
).addEventListener(
  "click",
  speakCurrentInstruction,
);

requiredElement<HTMLButtonElement>(
  "#resetButton",
).addEventListener(
  "click",
  resetApplication,
);

requiredElement<HTMLButtonElement>(
  "#playAgainButton",
).addEventListener(
  "click",
  resetApplication,
);

evidenceButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const selectedId = simulation.selectedId;
    const evidence = button.dataset
      .evidence as EvidenceKey | undefined;

    if (!selectedId || !evidence) {
      return;
    }

    const result = simulation.reviewEvidence(
      selectedId,
      evidence,
    );

    setFeedback(
      "Evidencia revisada",
      result,
      "info",
    );

    speak(result);
    renderSelectedCase();
  });
});

decisionButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const selectedId = simulation.selectedId;
    const action = button.dataset
      .action as DecisionAction | undefined;

    if (!selectedId || !action) {
      return;
    }

    const result = simulation.evaluateDecision(
      selectedId,
      action,
    );

    if (!result.correct) {
      setFeedback(
        result.title,
        result.message,
        "retry",
      );
      speak(`${result.title}. ${result.message}`);
      return;
    }

    const mesh = palletMeshes.get(selectedId);

    if (mesh) {
      highlight.removeAllMeshes();
      mesh.material = materials.completed;
      mesh.isPickable = false;
      animateMeshTo(
        mesh,
        destinationForAction(action),
      );
    }

    setFeedback(
      result.title,
      result.message,
      "success",
    );
    speak(`${result.title}. ${result.message}`);

    renderAll();

    if (simulation.isComplete()) {
      window.setTimeout(() => {
        completionDialog.hidden = false;
        requiredElement<HTMLButtonElement>(
          "#playAgainButton",
        ).focus();
      }, 850);
      return;
    }

    const nextId =
      simulation.getRecommendedPalletId();

    if (nextId) {
      window.setTimeout(() => {
        selectPallet(nextId, false);
      }, 900);
    }
  });
});

scene.onPointerObservable.add((pointerInfo) => {
  if (
    pointerInfo.type !==
    PointerEventTypes.POINTERPICK
  ) {
    return;
  }

  const mesh = pointerInfo.pickInfo
    ?.pickedMesh as Mesh | null;

  const palletId = mesh?.metadata
    ?.palletId as string | undefined;

  if (!palletId) {
    return;
  }

  selectPallet(palletId, true);
});

function createWarehouse(): void {
  const ground = MeshBuilder.CreateGround(
    "ground",
    {
      width: 28,
      height: 22,
    },
    scene,
  );
  ground.material = materials.floor;
  ground.receiveShadows = true;

  createWall(
    "back-wall",
    new Vector3(0, 3.2, 11),
    28,
    6.4,
    0.25,
  );

  createWall(
    "left-wall",
    new Vector3(-14, 3.2, 0),
    0.25,
    6.4,
    22,
  );

  createWall(
    "right-wall",
    new Vector3(14, 3.2, 0),
    0.25,
    6.4,
    22,
  );

  [-7.2, -2.4, 2.4, 7.2].forEach(
    (x, index) => {
      createRack(
        `rack-${index + 1}`,
        new Vector3(x, 0, 2.2),
      );
    },
  );

  createZone(
    "store",
    new Vector3(-9, 0.018, 7.8),
    materials.storeZone,
  );
  createZone(
    "review",
    new Vector3(-3, 0.018, 7.8),
    materials.reviewZone,
  );
  createZone(
    "report",
    new Vector3(3, 0.018, 7.8),
    materials.reportZone,
  );
  createZone(
    "label",
    new Vector3(9, 0.018, 7.8),
    materials.labelZone,
  );
}

function createPallets(): void {
  simulation.cases.forEach((item, index) => {
    const root = MeshBuilder.CreateBox(
      item.id,
      {
        width: 1.55,
        height: 0.95,
        depth: 1.25,
      },
      scene,
    );

    root.position = new Vector3(
      -5.1 + index * 3.4,
      0.62,
      -4.5,
    );
    root.material = materials.box;
    root.metadata = {
      palletId: item.id,
    };
    root.isPickable = true;

    const base = MeshBuilder.CreateBox(
      `${item.id}-base`,
      {
        width: 1.7,
        height: 0.18,
        depth: 1.38,
      },
      scene,
    );
    base.parent = root;
    base.position.y = -0.56;
    base.material = materials.wood;
    base.isPickable = false;

    const band = MeshBuilder.CreateBox(
      `${item.id}-band`,
      {
        width: 1.59,
        height: 0.14,
        depth: 1.29,
      },
      scene,
    );
    band.parent = root;
    band.position.y = 0.08;
    band.material = materials.wood;
    band.isPickable = false;

    shadows.addShadowCaster(root);
    shadows.addShadowCaster(base);
    shadows.addShadowCaster(band);

    palletMeshes.set(item.id, root);
  });
}

function createRack(
  name: string,
  position: Vector3,
): void {
  const rackWidth = 3.2;
  const rackHeight = 4.2;
  const rackDepth = 1.15;

  [-1, 1].forEach((side) => {
    [-1, 1].forEach((depthSide) => {
      const post = MeshBuilder.CreateBox(
        `${name}-post-${side}-${depthSide}`,
        {
          width: 0.13,
          height: rackHeight,
          depth: 0.13,
        },
        scene,
      );

      post.position = position.add(
        new Vector3(
          side * rackWidth * 0.48,
          rackHeight / 2,
          depthSide * rackDepth * 0.42,
        ),
      );
      post.material = materials.rack;
      shadows.addShadowCaster(post);
    });
  });

  [0.65, 2.05, 3.45].forEach(
    (height, shelfIndex) => {
      const shelf = MeshBuilder.CreateBox(
        `${name}-shelf-${shelfIndex}`,
        {
          width: rackWidth,
          height: 0.12,
          depth: rackDepth,
        },
        scene,
      );

      shelf.position = position.add(
        new Vector3(0, height, 0),
      );
      shelf.material = materials.shelf;
      shadows.addShadowCaster(shelf);
    },
  );
}

function createZone(
  name: string,
  position: Vector3,
  zoneMaterial: StandardMaterial,
): void {
  const zone = MeshBuilder.CreateGround(
    `zone-${name}`,
    {
      width: 4.8,
      height: 3.1,
    },
    scene,
  );

  zone.position = position;
  zone.material = zoneMaterial;
  zone.isPickable = false;
}

function createWall(
  name: string,
  position: Vector3,
  width: number,
  height: number,
  depth: number,
): void {
  const wall = MeshBuilder.CreateBox(
    name,
    {
      width,
      height,
      depth,
    },
    scene,
  );

  wall.position = position;
  wall.material = materials.wall;
  wall.receiveShadows = true;
}

function material(
  name: string,
  color: Color3,
  alpha = 1,
): StandardMaterial {
  const result = new StandardMaterial(
    `${name}-material`,
    scene,
  );

  result.diffuseColor = color;
  result.specularColor = new Color3(
    0.08,
    0.08,
    0.08,
  );
  result.alpha = alpha;

  return result;
}

function selectPallet(
  id: string,
  announce: boolean,
): void {
  const palletCase = simulation.selectPallet(id);
  const mesh = palletMeshes.get(id);

  highlight.removeAllMeshes();

  if (mesh && !simulation.getProgress(id).resolved) {
    highlight.addMesh(
      mesh,
      new Color3(0.2, 0.75, 0.66),
    );
  }

  casePanel.hidden = false;

  setFeedback(
    `${palletCase.id} seleccionado`,
    "Revisa las tres evidencias antes de decidir.",
    "info",
  );

  if (announce) {
    speak(
      `${palletCase.id}, ${palletCase.product}. Revisa las tres evidencias antes de decidir.`,
    );
  }

  renderAll();
}

function renderAll(): void {
  renderPalletList();
  renderSelectedCase();
  renderProgress();
  renderInstruction();
}

function renderPalletList(): void {
  palletList.replaceChildren();

  simulation.cases.forEach((item) => {
    const progress =
      simulation.getProgress(item.id);

    const button = document.createElement(
      "button",
    );
    button.type = "button";
    button.className = "pallet-card";
    button.dataset.selected = String(
      item.id === simulation.selectedId,
    );
    button.dataset.resolved = String(
      progress.resolved,
    );

    const status = progress.resolved
      ? "Resuelto"
      : item.id === simulation.selectedId
        ? "Seleccionado"
        : "Pendiente";

    button.innerHTML = `
      <span class="pallet-id">${item.id}</span>
      <span class="pallet-name">${item.product}</span>
      <span class="pallet-status">${status}</span>
    `;

    button.addEventListener("click", () => {
      selectPallet(item.id, true);
    });

    palletList.append(button);
  });
}

function renderSelectedCase(): void {
  const selectedId = simulation.selectedId;

  if (!selectedId) {
    casePanel.hidden = true;
    return;
  }

  const palletCase =
    simulation.getCase(selectedId);
  const progress =
    simulation.getProgress(selectedId);

  casePanel.hidden = false;
  caseKicker.textContent = `PALLET ${palletCase.id}`;
  caseTitle.textContent = palletCase.product;
  productName.textContent = palletCase.product;
  productSku.textContent = palletCase.sku;
  caseStatus.textContent = progress.resolved
    ? "Resuelto"
    : "En revisión";
  caseStatus.dataset.state = progress.resolved
    ? "resolved"
    : "active";

  evidenceCounter.textContent =
    `${progress.reviewedEvidence.size} de 3`;

  evidenceButtons.forEach((button) => {
    const evidence = button.dataset
      .evidence as EvidenceKey;
    const reviewed =
      progress.reviewedEvidence.has(evidence);

    button.dataset.reviewed = String(reviewed);
    button.disabled = progress.resolved;

    const state = button.querySelector(
      ".evidence-state",
    );

    if (state) {
      state.textContent = reviewed
        ? "Visto"
        : "Revisar";
    }
  });

  const evidenceItems: string[] = [];

  if (
    progress.reviewedEvidence.has("quantity")
  ) {
    evidenceItems.push(
      simulation.reviewEvidence(
        selectedId,
        "quantity",
      ),
    );
  }

  if (
    progress.reviewedEvidence.has("package")
  ) {
    evidenceItems.push(
      simulation.reviewEvidence(
        selectedId,
        "package",
      ),
    );
  }

  if (
    progress.reviewedEvidence.has("label")
  ) {
    evidenceItems.push(
      simulation.reviewEvidence(
        selectedId,
        "label",
      ),
    );
  }

  evidenceResults.replaceChildren();

  if (evidenceItems.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent =
      "Aquí aparecerá lo que descubras.";
    evidenceResults.append(empty);
  } else {
    const list = document.createElement("ul");

    evidenceItems.forEach((item) => {
      const listItem =
        document.createElement("li");
      listItem.textContent = item;
      list.append(listItem);
    });

    evidenceResults.append(list);
  }

  const canDecide =
    progress.reviewedEvidence.size === 3 &&
    !progress.resolved;

  decisionButtons.forEach((button) => {
    button.disabled = !canDecide;
  });

  decisionHelp.textContent = progress.resolved
    ? "Este pallet ya fue resuelto."
    : canDecide
      ? "Ya tienes la información. Elige la acción que mejor corresponde."
      : `Te faltan ${3 - progress.reviewedEvidence.size} evidencias por revisar.`;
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

function renderInstruction(): void {
  if (!simulation.selectedId) {
    stepNumber.textContent = "1";
    instructionTitle.textContent =
      "Elige un pallet";
    instructionText.textContent =
      "Selecciona un pallet en la bodega o usa los botones de abajo.";
    return;
  }

  const progress = simulation.getProgress(
    simulation.selectedId,
  );

  if (progress.resolved) {
    stepNumber.textContent = "4";
    instructionTitle.textContent =
      "Busca el siguiente caso";
    instructionText.textContent =
      "Has resuelto este pallet. Continúa con uno que esté pendiente.";
    return;
  }

  if (progress.reviewedEvidence.size < 3) {
    stepNumber.textContent = "2";
    instructionTitle.textContent =
      "Revisa las evidencias";
    instructionText.textContent =
      "Compara cantidad, embalaje y etiqueta. Puedes hacerlo en cualquier orden.";
    return;
  }

  stepNumber.textContent = "3";
  instructionTitle.textContent =
    "Toma una decisión";
  instructionText.textContent =
    "Usa lo que descubriste para elegir el destino correcto del pallet.";
}

function showHint(): void {
  const selectedId = simulation.selectedId;

  if (!selectedId) {
    const recommended =
      simulation.getRecommendedPalletId();

    setFeedback(
      "Primera pista",
      recommended
        ? `Empieza por el pallet ${recommended}.`
        : "Selecciona cualquier pallet pendiente.",
      "hint",
    );
    return;
  }

  const hint = simulation.useHint(selectedId);

  setFeedback(
    "Pista",
    hint,
    "hint",
  );
  speak(`Pista. ${hint}`);
}

function setFeedback(
  title: string,
  message: string,
  type: "info" | "success" | "retry" | "hint",
): void {
  feedbackTitle.textContent = title;
  feedbackText.textContent = message;
  feedbackBox.dataset.type = type;

  const icons = {
    info: "i",
    success: "✓",
    retry: "↻",
    hint: "?",
  };

  feedbackIcon.textContent = icons[type];
}

function speakCurrentInstruction(): void {
  speak(
    `${instructionTitle.textContent}. ${instructionText.textContent}`,
  );
}

function speak(text: string): void {
  if (
    !("speechSynthesis" in window) ||
    typeof SpeechSynthesisUtterance ===
      "undefined"
  ) {
    return;
  }

  window.speechSynthesis.cancel();

  const message =
    new SpeechSynthesisUtterance(text);
  message.lang = "es-ES";
  message.rate = 0.88;
  message.pitch = 1;

  window.speechSynthesis.speak(message);
}

function destinationForAction(
  action: DecisionAction,
): Vector3 {
  const destinations: Record<
    DecisionAction,
    Vector3
  > = {
    STORE: new Vector3(-9, 0.62, 7.8),
    REVIEW: new Vector3(-3, 0.62, 7.8),
    REPORT: new Vector3(3, 0.62, 7.8),
    VERIFY_LABEL: new Vector3(
      9,
      0.62,
      7.8,
    ),
  };

  return destinations[action];
}

function animateMeshTo(
  mesh: Mesh,
  target: Vector3,
): void {
  const start = mesh.position.clone();
  const startTime = performance.now();
  const duration = 760;

  const observer =
    scene.onBeforeRenderObservable.add(() => {
      const elapsed =
        performance.now() - startTime;
      const amount = Math.min(
        elapsed / duration,
        1,
      );
      const eased =
        1 - Math.pow(1 - amount, 3);

      mesh.position = Vector3.Lerp(
        start,
        target,
        eased,
      );

      if (amount >= 1 && observer) {
        scene.onBeforeRenderObservable.remove(
          observer,
        );
      }
    });
}

function resetApplication(): void {
  window.speechSynthesis?.cancel();
  window.location.reload();
}

function requiredElement<
  T extends Element,
>(selector: string): T {
  const element =
    document.querySelector<T>(selector);

  if (!element) {
    throw new Error(
      `No se encontró el elemento ${selector}.`,
    );
  }

  return element;
}

engine.runRenderLoop(() => {
  scene.render();
});

window.addEventListener("resize", () => {
  engine.resize();
});

renderAll();

const firstPallet =
  simulation.getRecommendedPalletId();

if (firstPallet) {
  selectPallet(firstPallet, false);
}
