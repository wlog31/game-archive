import { practice, report } from "../../runtime.js";
import { renderMultiSeriesChart } from "./chart.js";

export const meta = {
  category: 'simulation',
  id: "dice-sim",
  subject: "probability",
  type: "simulations",
  title: "주사위 던지기 수렴 실험",
  summary: "정한 단위 횟수만큼 주사위를 반복해서 던지고, 여섯 눈의 누적 상대도수가 각각 수학적 확률 1/6의 ε 반경 안으로 모이는지 확인합니다.",
  mark: "1/6",
  hash: "#dice-sim",
  cardClass: "content-item-card-simulation",
  stylesheet: "./games/items/dice-sim/style.css",
  standalone: "./games/items/dice-sim/standalone.html"
};

const state = {
  total: 0,
  counts: [0, 0, 0, 0, 0, 0],
  history: []
};

export function render() {
  return `
    <section class="form-section dice-sim-lab playground-content-page is-active" aria-labelledby="diceSimulationTitle">
      <div class="section-title-row">
        <div>
          <p class="eyebrow">Probability Simulation</p>
          <h3 id="diceSimulationTitle">주사위 던지기 수렴 실험</h3>
        </div>
        <div class="potion-page-actions">
          <button class="secondary small-button" data-back type="button">목록으로</button>
          <span class="current-record" data-total>0회</span>
        </div>
      </div>
      <div class="dice-sim-layout">
        <section class="coin-control-panel" aria-label="시뮬레이션 설정">
          <div class="dice-stage" aria-hidden="true">
            <div class="dice-visual" data-dice></div>
            <div class="epsilon-band-label">1/6 ± ε</div>
          </div>
          <div class="grid two">
            <label>단위 시행 횟수
              <input data-batch type="number" min="1" max="10000" step="1" value="120" />
            </label>
            <label>ε 반경
              <input data-epsilon type="number" min="0.001" max="0.5" step="0.001" value="0.03" />
            </label>
          </div>
          <div class="coin-actions">
            <button class="primary" data-run type="button">단위 시행 추가</button>
            <button class="secondary" data-run-ten type="button">10단위 빠르게</button>
            <button class="secondary" data-reset type="button">초기화</button>
          </div>
          <p class="panel-hint">각 눈이 나올 수학적 확률은 모두 1/6입니다. 시행이 누적될수록 여섯 상대도수가 같은 높이 근처로 모이는지 관찰합니다.</p>
        </section>
        <section class="coin-result-panel" aria-label="누적 결과">
          <div class="dice-bars" data-bars></div>
          <div class="coin-convergence" data-message>아직 시행 전입니다.</div>
          <div class="coin-chart" data-chart aria-label="여섯 눈 상대도수 변화 그래프"></div>
          <div class="coin-history" data-history></div>
        </section>
      </div>
    </section>
  `;
}

export function mount(root, { backToCatalog }) {
  const $ = (selector) => root.querySelector(selector);

  function relativeFrequencies() {
    return state.total ? state.counts.map((count) => count / state.total) : [0, 0, 0, 0, 0, 0];
  }

  function settings() {
    const batchSize = Math.max(1, Math.min(10000, Number.parseInt($("[data-batch]").value, 10) || 1));
    const epsilon = Math.max(0.001, Math.min(0.5, Number.parseFloat($("[data-epsilon]").value) || 0.03));
    $("[data-batch]").value = String(batchSize);
    $("[data-epsilon]").value = String(epsilon);
    return { batchSize, epsilon };
  }

  function run(multiplier = 1) {
    const { batchSize } = settings();
    const trials = batchSize * multiplier;
    const batchCounts = [0, 0, 0, 0, 0, 0];
    for (let trial = 0; trial < trials; trial += 1) {
      batchCounts[Math.floor(Math.random() * 6)] += 1;
    }
    state.counts = state.counts.map((count, index) => count + batchCounts[index]);
    state.total += trials;
    state.history.push({ total: state.total, counts: [...state.counts], relativeFrequencies: relativeFrequencies() });
    const face = batchCounts.reduce((best, count, index) => count >= batchCounts[best] ? index : best, 0) + 1;
    draw(face);
  }

  function reset() {
    state.total = 0;
    state.counts = [0, 0, 0, 0, 0, 0];
    state.history = [];
    draw();
  }

  function drawFace(face = 1) {
    const layouts = {
      1: [5],
      2: [1, 9],
      3: [1, 5, 9],
      4: [1, 3, 7, 9],
      5: [1, 3, 5, 7, 9],
      6: [1, 3, 4, 6, 7, 9]
    };
    const dots = layouts[face] || layouts[1];
    $("[data-dice]").innerHTML = Array.from({ length: 9 }, (_, index) =>
      `<span class="${dots.includes(index + 1) ? "is-on" : ""}"></span>`
    ).join("");
    $("[data-dice]").classList.remove("is-rolling");
    window.requestAnimationFrame(() => $("[data-dice]").classList.add("is-rolling"));
  }

  function drawBars(epsilon) {
    const target = 1 / 6;
    $("[data-bars]").innerHTML = relativeFrequencies().map((frequency, index) => {
      const inBand = state.total > 0 && Math.abs(frequency - target) <= epsilon;
      return `
        <article class="${inBand ? "is-inside" : ""}">
          <div>
            <strong>${index + 1}</strong>
            <span>${state.counts[index].toLocaleString("ko-KR")}회 · ${frequency.toFixed(3)}</span>
          </div>
          <div class="dice-bar-track"><span style="width: ${Math.min(100, frequency * 300).toFixed(1)}%"></span></div>
        </article>
      `;
    }).join("");
  }

  function draw(face = 1) {
    const { epsilon } = settings();
    const target = 1 / 6;
    const maxError = state.total
      ? Math.max(...relativeFrequencies().map((frequency) => Math.abs(frequency - target)))
      : 0;
    const inBand = state.total > 0 && maxError <= epsilon;
    $("[data-total]").textContent = `${state.total.toLocaleString("ko-KR")}회`;
    drawFace(face);
    drawBars(epsilon);
    $("[data-message]").classList.toggle("is-inside", inBand);
    $("[data-message]").classList.toggle("is-outside", state.total > 0 && !inBand);
    $("[data-message]").textContent = state.total
      ? inBand
        ? `여섯 눈의 상대도수가 모두 1/6 ± ${epsilon} 안에 있습니다. 최대 오차는 ${maxError.toFixed(3)}입니다.`
        : `아직 범위 밖인 눈이 있습니다. 최대 오차는 ${maxError.toFixed(3)}입니다.`
      : "아직 시행 전입니다.";
    renderMultiSeriesChart({
      container: $("[data-chart]"),
      points: state.history,
      target,
      epsilon,
      labels: ["1", "2", "3", "4", "5", "6"],
      colors: ["#2364aa", "#1b998b", "#c96d2c", "#b84a62", "#6c5ce7", "#475467"]
    });
    $("[data-history]").innerHTML = state.history.slice(-6).reverse().map((item, index) => {
      const frequencies = item.relativeFrequencies.map((frequency, faceIndex) => `${faceIndex + 1}:${frequency.toFixed(2)}`).join(" ");
      return `<span>${index === 0 ? "최근" : `${index + 1}번째 전`} · ${item.total.toLocaleString("ko-KR")}회 · ${frequencies}</span>`;
    }).join("") || `<span>단위 시행을 추가하면 누적 기록이 표시됩니다.</span>`;
  }

  $("[data-back]").addEventListener("click", backToCatalog);
  $("[data-run]").addEventListener("click", () => run());
  $("[data-run-ten]").addEventListener("click", () => run(10));
  $("[data-reset]").addEventListener("click", reset);
  $("[data-batch]").addEventListener("change", () => draw());
  $("[data-epsilon]").addEventListener("input", () => draw());
  draw();
  return null;
}
