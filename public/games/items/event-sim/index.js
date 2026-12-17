import { practice, report } from "../../runtime.js";
import { renderSingleSeriesChart } from "./chart.js";

export const meta = {
  category: 'simulation',
  id: "event-sim",
  subject: "probability",
  type: "simulations",
  title: "사건 확률 수렴 실험",
  summary: "전체 대상의 개수와 사건에 해당하는 대상의 개수를 정한 뒤, 무작위 시행을 누적하며 사건이 일어나는 상대도수가 수학적 확률 K/N에 가까워지는지 확인합니다.",
  mark: "K/N",
  hash: "#event-sim",
  cardClass: "content-item-card-simulation",
  stylesheet: "./games/items/event-sim/style.css",
  standalone: "./games/items/event-sim/standalone.html"
};

const state = {
  total: 0,
  successes: 0,
  failures: 0,
  history: []
};

export function render() {
  return `
    <section class="form-section event-sim-lab playground-content-page is-active" aria-labelledby="eventSimulationTitle">
      <div class="section-title-row">
        <div>
          <p class="eyebrow">Probability Simulation</p>
          <h3 id="eventSimulationTitle">사건 확률 수렴 실험</h3>
        </div>
        <div class="potion-page-actions">
          <button class="secondary small-button" data-back type="button">목록으로</button>
          <span class="current-record" data-total>0회</span>
        </div>
      </div>
      <div class="event-sim-layout">
        <section class="coin-control-panel" aria-label="시뮬레이션 설정">
          <div class="event-stage" aria-hidden="true">
            <div class="event-universe">
              <span class="event-subset" data-subset></span>
              <span class="event-picker" data-picker></span>
            </div>
            <div class="epsilon-band-label" data-target-label>K/N ± ε</div>
          </div>
          <div class="grid two">
            <label>전체 대상 수 N
              <input data-total-objects type="number" min="1" max="1000000" step="1" value="20" />
            </label>
            <label>사건 대상 수 K
              <input data-success-objects type="number" min="0" max="1000000" step="1" value="5" />
            </label>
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
          <p class="panel-hint">매 시행마다 전체 N개 중 하나를 같은 가능성으로 뽑고, 그 대상이 사건 K개 안에 있으면 사건이 일어난 것으로 기록합니다.</p>
        </section>
        <section class="coin-result-panel" aria-label="누적 결과">
          <div class="coin-stats">
            <article><span>사건 발생</span><strong data-successes>0</strong></article>
            <article><span>사건 미발생</span><strong data-failures>0</strong></article>
            <article><span>상대도수</span><strong data-relative>0.000</strong></article>
            <article><span>이론 확률 K/N</span><strong data-theory>0.250</strong></article>
          </div>
          <div class="coin-convergence" data-message>아직 시행 전입니다.</div>
          <div class="coin-chart" data-chart aria-label="사건 상대도수 변화 그래프"></div>
          <div class="coin-history" data-history></div>
        </section>
      </div>
    </section>
  `;
}

export function mount(root, { backToCatalog }) {
  const $ = (selector) => root.querySelector(selector);

  function relativeFrequency() {
    return state.total ? state.successes / state.total : 0;
  }

  function settings() {
    const totalObjects = Math.max(1, Math.min(1000000, Number.parseInt($("[data-total-objects]").value, 10) || 1));
    const successObjects = Math.max(0, Math.min(totalObjects, Number.parseInt($("[data-success-objects]").value, 10) || 0));
    const batchSize = Math.max(1, Math.min(10000, Number.parseInt($("[data-batch]").value, 10) || 1));
    const epsilon = Math.max(0.001, Math.min(0.5, Number.parseFloat($("[data-epsilon]").value) || 0.05));
    $("[data-total-objects]").value = String(totalObjects);
    $("[data-success-objects]").value = String(successObjects);
    $("[data-batch]").value = String(batchSize);
    $("[data-epsilon]").value = String(epsilon);
    return { totalObjects, successObjects, batchSize, epsilon, target: successObjects / totalObjects };
  }

  function run(multiplier = 1) {
    const { totalObjects, successObjects, batchSize } = settings();
    const trials = batchSize * multiplier;
    let successes = 0;
    for (let trial = 0; trial < trials; trial += 1) {
      if (Math.floor(Math.random() * totalObjects) < successObjects) successes += 1;
    }
    state.successes += successes;
    state.failures += trials - successes;
    state.total += trials;
    state.history.push({
      total: state.total,
      relativeFrequency: relativeFrequency(),
      target: successObjects / totalObjects
    });
    draw(successes > trials - successes);
  }

  function reset() {
    state.total = 0;
    state.successes = 0;
    state.failures = 0;
    state.history = [];
    draw();
  }

  function draw(success = false) {
    const { totalObjects, successObjects, epsilon, target } = settings();
    const relative = relativeFrequency();
    const error = state.total ? Math.abs(relative - target) : 0;
    const inBand = state.total > 0 && error <= epsilon;
    $("[data-total]").textContent = `${state.total.toLocaleString("ko-KR")}회`;
    $("[data-successes]").textContent = state.successes.toLocaleString("ko-KR");
    $("[data-failures]").textContent = state.failures.toLocaleString("ko-KR");
    $("[data-relative]").textContent = relative.toFixed(3);
    $("[data-theory]").textContent = target.toFixed(3);
    $("[data-target-label]").textContent = `${successObjects}/${totalObjects} ± ε`;
    $("[data-subset]").style.width = `${target * 100}%`;
    $("[data-picker]").classList.remove("is-success", "is-failure", "is-picking");
    $("[data-picker]").classList.add(success ? "is-success" : "is-failure", "is-picking");
    $("[data-message]").classList.toggle("is-inside", inBand);
    $("[data-message]").classList.toggle("is-outside", state.total > 0 && !inBand);
    $("[data-message]").textContent = state.total
      ? inBand
        ? `현재 상대도수 ${relative.toFixed(3)}은 ${target.toFixed(3)} ± ${epsilon} 안에 있습니다.`
        : `현재 상대도수 ${relative.toFixed(3)}은 ${target.toFixed(3)} ± ${epsilon} 밖에 있습니다.`
      : `수학적 확률은 ${successObjects}/${totalObjects} = ${target.toFixed(3)}입니다.`;
    renderSingleSeriesChart({
      container: $("[data-chart]"),
      points: state.history,
      target,
      epsilon,
      targetLabel: "K/N"
    });
    $("[data-history]").innerHTML = state.history.slice(-6).reverse().map((item, index) =>
      `<span>${index === 0 ? "최근" : `${index + 1}번째 전`} · ${item.total.toLocaleString("ko-KR")}회 · 상대도수 ${item.relativeFrequency.toFixed(3)} · 이론 ${item.target.toFixed(3)}</span>`
    ).join("") || `<span>단위 시행을 추가하면 누적 기록이 표시됩니다.</span>`;
  }

  $("[data-back]").addEventListener("click", backToCatalog);
  $("[data-run]").addEventListener("click", () => run());
  $("[data-run-ten]").addEventListener("click", () => run(10));
  $("[data-reset]").addEventListener("click", reset);
  $("[data-total-objects]").addEventListener("change", reset);
  $("[data-success-objects]").addEventListener("change", reset);
  $("[data-batch]").addEventListener("change", () => draw());
  $("[data-epsilon]").addEventListener("input", () => draw());
  draw();
  return null;
}
