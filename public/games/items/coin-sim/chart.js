export function renderSingleSeriesChart({
  container,
  points,
  valueKey = "relativeFrequency",
  target,
  epsilon,
  targetLabel
}) {
  const width = 640;
  const height = 240;
  const pad = 22;
  const visiblePoints = points.slice(-80);
  const upper = Math.min(1, target + epsilon);
  const lower = Math.max(0, target - epsilon);
  const yFor = (value) => pad + (1 - value) * (height - pad * 2);
  const xFor = (index) => visiblePoints.length <= 1
    ? pad
    : pad + (index / (visiblePoints.length - 1)) * (width - pad * 2);
  const path = visiblePoints.map((point, index) =>
    `${index === 0 ? "M" : "L"} ${xFor(index).toFixed(2)} ${yFor(point[valueKey]).toFixed(2)}`
  ).join(" ");
  const theoryPath = visiblePoints.map((point, index) =>
    `${index === 0 ? "M" : "L"} ${xFor(index).toFixed(2)} ${yFor(point.target ?? target).toFixed(2)}`
  ).join(" ");
  const bandY = yFor(upper);
  const bandHeight = yFor(lower) - bandY;
  const lastPoint = visiblePoints[visiblePoints.length - 1];
  const lastX = visiblePoints.length ? xFor(visiblePoints.length - 1) : pad;
  const lastY = lastPoint ? yFor(lastPoint[valueKey]) : yFor(target);

  container.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${targetLabel} 상대도수 그래프">
      <rect class="coin-chart-band" x="${pad}" y="${bandY.toFixed(2)}" width="${width - pad * 2}" height="${bandHeight.toFixed(2)}"></rect>
      <line class="coin-chart-guide" x1="${pad}" y1="${yFor(upper).toFixed(2)}" x2="${width - pad}" y2="${yFor(upper).toFixed(2)}"></line>
      <line class="coin-chart-guide" x1="${pad}" y1="${yFor(lower).toFixed(2)}" x2="${width - pad}" y2="${yFor(lower).toFixed(2)}"></line>
      ${theoryPath ? `<path class="event-theory-line" d="${theoryPath}"></path>` : `<line class="event-theory-line" x1="${pad}" y1="${yFor(target).toFixed(2)}" x2="${width - pad}" y2="${yFor(target).toFixed(2)}"></line>`}
      ${path ? `<path class="coin-chart-line" d="${path}"></path>` : ""}
      ${lastPoint ? `<circle class="coin-chart-dot" cx="${lastX.toFixed(2)}" cy="${lastY.toFixed(2)}" r="5"></circle>` : ""}
      <text x="${pad}" y="${Math.max(14, yFor(target) - 6).toFixed(2)}">${targetLabel}</text>
      <text x="${width - pad - 76}" y="${Math.max(14, yFor(upper) - 6).toFixed(2)}">+ε</text>
      <text x="${width - pad - 76}" y="${Math.min(height - 8, yFor(lower) + 16).toFixed(2)}">-ε</text>
    </svg>
  `;
}

export function renderMultiSeriesChart({ container, points, target, epsilon, labels, colors }) {
  const width = 640;
  const height = 260;
  const pad = 24;
  const visiblePoints = points.slice(-80);
  const upper = Math.min(1, target + epsilon);
  const lower = Math.max(0, target - epsilon);
  const maxY = Math.max(0.36, upper + 0.05, ...visiblePoints.flatMap((point) => point.relativeFrequencies));
  const yFor = (value) => pad + (1 - value / maxY) * (height - pad * 2);
  const xFor = (index) => visiblePoints.length <= 1
    ? pad
    : pad + (index / (visiblePoints.length - 1)) * (width - pad * 2);
  const paths = labels.map((_, seriesIndex) => {
    const path = visiblePoints.map((point, index) => {
      const command = index === 0 ? "M" : "L";
      return `${command} ${xFor(index).toFixed(2)} ${yFor(point.relativeFrequencies[seriesIndex]).toFixed(2)}`;
    }).join(" ");
    return path ? `<path class="dice-chart-line" style="stroke: ${colors[seriesIndex]}" d="${path}"></path>` : "";
  }).join("");
  const bandY = yFor(upper);
  const bandHeight = yFor(lower) - bandY;

  container.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="여러 사건 상대도수 그래프">
      <rect class="coin-chart-band" x="${pad}" y="${bandY.toFixed(2)}" width="${width - pad * 2}" height="${bandHeight.toFixed(2)}"></rect>
      <line class="coin-chart-axis" x1="${pad}" y1="${yFor(target).toFixed(2)}" x2="${width - pad}" y2="${yFor(target).toFixed(2)}"></line>
      <line class="coin-chart-guide" x1="${pad}" y1="${yFor(upper).toFixed(2)}" x2="${width - pad}" y2="${yFor(upper).toFixed(2)}"></line>
      <line class="coin-chart-guide" x1="${pad}" y1="${yFor(lower).toFixed(2)}" x2="${width - pad}" y2="${yFor(lower).toFixed(2)}"></line>
      ${paths}
      <text x="${pad}" y="${Math.max(14, yFor(target) - 6).toFixed(2)}">${labels.length === 6 ? "1/6" : "p"}</text>
      <text x="${width - pad - 76}" y="${Math.max(14, yFor(upper) - 6).toFixed(2)}">+ε</text>
      <text x="${width - pad - 76}" y="${Math.min(height - 8, yFor(lower) + 16).toFixed(2)}">-ε</text>
    </svg>
  `;
}
