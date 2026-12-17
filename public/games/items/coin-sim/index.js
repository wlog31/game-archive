import { practice, report } from "../../runtime.js";
import { renderSingleSeriesChart } from "./chart.js";

export const meta = {
  category: 'simulation',
  id: "coin-sim",
  subject: "probability",
  type: "simulations",
  title: "동전 던지기 수렴 실험",
  summary: "정한 단위 횟수만큼 동전 던지기를 반복 시행하며, 앞면의 누적 상대도수가 수학적 확률 0.5의 ε 반경 안으로 들어오는지 확인합니다.",
  mark: "1/2",
  hash: "#coin-sim",
  cardClass: "content-item-card-simulation",
  stylesheet: "./games/items/coin-sim/style.css",
  standalone: "./games/items/coin-sim/standalone.html"
};

const state = {
  total: 0,
  heads: 0,
  tails: 0,
  history: []
};

export function render() {
  return `
    <section class="form-section coin-sim-lab playground-content-page is-active" aria-labelledby="coinSimulationTitle">
      <div class="section-title-row">
        <div>
          <p class="eyebrow">Probability Simulation</p>
          <h3 id="coinSimulationTitle">동전 던지기 수렴 실험</h3>
        </div>
        <div class="potion-page-actions">
          <button class="secondary small-button" data-back type="button">목록으로</button>
          <span class="current-record" data-total>0회</span>
        </div>
      </div>
      <div class="coin-sim-layout">
        <section class="coin-control-panel" aria-label="시뮬레이션 설정">
          <div class="coin-stage" aria-hidden="true">
            <div class="coin-visual" data-coin>H</div>
            <div class="epsilon-band-label">0.5 ± ε</div>
          </div>
          <div class="grid two">
            <label>단위 시행 횟수
              <input data-batch type="number" min="1" max="10000" step="1" value="100" />
            </label>
            <label>ε 반경
              <input data-epsilon type="number" min="0.001" max="0.5" step="0.001" value="0.05" />
            </label>
          </div>
          <div class="coin-actions">
            <button class="primary" data-run type="button">단위 시행 추가</button>
            <button class="secondary" data-run-ten type="button">10단위 빠르게</button>
            <button class="secondary" data-reset type="button">초기화</button>
          </div>
          <p class="panel-hint">앞면이 나올 수학적 확률은 0.5입니다. 시행이 누적될수록 상대도수가 이 값 주변에서 안정되는지 살펴봅니다.</p>
        </section>
        <section class="coin-result-panel" aria-label="누적 결과">
          <div class="coin-stats">
            <article><span>앞면</span><strong data-heads>0</strong></article>
            <article><span>뒷면</span><strong data-tails>0</strong></article>
            <article><span>앞면 상대도수</span><strong data-relative>0.000</strong></article>
            <article><span>오차 |p̂ - 0.5|</span><strong data-error>0.000</strong></article>
          </div>
          <div class="coin-convergence" data-message>아직 시행 전입니다.</div>
          <div class="coin-chart" data-chart aria-label="앞면 상대도수 변화 그래프"></div>
          <div class="coin-history" data-history></div>
        </section>
      </div>
    </section>
  `;
}

export function mount(root, { backToCatalog }) {
  const $ = (selector) => root.querySelector(selector);

  function relativeFrequency() {
    return state.total ? state.heads / state.total : 0;
  }

  function settings() {
    const batchSize = Math.max(1, Math.min(10000, Number.parseInt($("[data-batch]").value, 10) || 1));
    const epsilon = Math.max(0.001, Math.min(0.5, Number.parseFloat($("[data-epsilon]").value) || 0.05));
    $("[data-batch]").value = String(batchSize);
    $("[data-epsilon]").value = String(epsilon);
    return { batchSize, epsilon };
  }

  function run(multiplier = 1) {
    const { batchSize } = settings();
    const trials = batchSize * multiplier;
    let heads = 0;
    for (let trial = 0; trial < trials; trial += 1) {
      if (Math.random() < 0.5) heads += 1;
    }
    state.heads += heads;
    state.tails += trials - heads;
    state.total += trials;
    state.history.push({ total: state.total, relativeFrequency: relativeFrequency(), target: 0.5 });
    draw(heads >= trials - heads ? "H" : "T");
  }

  function reset() {
    state.total = 0;
    state.heads = 0;
    state.tails = 0;
    state.history = [];
    draw();
  }

  function draw(face = "H") {
    const { epsilon } = settings();
    const relative = relativeFrequency();
    const error = state.total ? Math.abs(relative - 0.5) : 0;
    const inBand = state.total > 0 && error <= epsilon;
    $("[data-total]").textContent = `${state.total.toLocaleString("ko-KR")}회`;
    $("[data-heads]").textContent = state.heads.toLocaleString("ko-KR");
    $("[data-tails]").textContent = state.tails.toLocaleString("ko-KR");
    $("[data-relative]").textContent = relative.toFixed(3);
    $("[data-error]").textContent = error.toFixed(3);
    $("[data-coin]").textContent = face;
    $("[data-coin]").classList.remove("is-heads", "is-tails", "is-flipping");
    $("[data-coin]").classList.add(face === "H" ? "is-heads" : "is-tails", "is-flipping");
    $("[data-message]").classList.toggle("is-inside", inBand);
    $("[data-message]").classList.toggle("is-outside", state.total > 0 && !inBand);
    $("[data-message]").textContent = state.total
      ? inBand
        ? `현재 상대도수 ${relative.toFixed(3)}은 0.5 ± ${epsilon} 안에 있습니다.`
        : `현재 상대도수 ${relative.toFixed(3)}은 0.5 ± ${epsilon} 밖에 있습니다.`
      : "아직 시행 전입니다.";
    renderSingleSeriesChart({
      container: $("[data-chart]"),
      points: state.history,
      target: 0.5,
      epsilon,
      targetLabel: "0.5"
    });
    $("[data-history]").innerHTML = state.history.slice(-6).reverse().map((item, index) =>
      `<span>${index === 0 ? "최근" : `${index + 1}번째 전`} · ${item.total.toLocaleString("ko-KR")}회 · 앞면 상대도수 ${item.relativeFrequency.toFixed(3)}</span>`
    ).join("") || `<span>단위 시행을 추가하면 누적 기록이 표시됩니다.</span>`;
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
