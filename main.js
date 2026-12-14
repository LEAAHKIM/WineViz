function pearsonCorrelation(x,y) {
  const n = x.length;
  const meanX = x.reduce((sum, val) => sum + val, 0) / n;
  const meanY = y.reduce((sum, val) => sum + val, 0) / n;
  let numerator = 0;
  let denominatorX = 0;
  let denominatorY = 0;

  for(let i = 0; i < n; i++) {
    const diffX = x[i] - meanX;
    const diffY = y[i] - meanY;
    numerator += diffX * diffY;
    denominatorX += diffX * diffX;
    denominatorY += diffY * diffY;
  }
  const denominator = Math.sqrt(denominatorX * denominatorY);
  if(denominator === 0) return 0;
  return numerator / denominator;
}
/* - - - - - - - - - - - - scrollama - - - - - - - - - - - - */
// https://github.com/russellsamora/scrollama

const introScroller = scrollama();
const mapScroller = scrollama();
const correlationScroller = scrollama();

introScroller
  .setup({ step: ".information-section div", offset: 0.85 })
  .onStepEnter(({ element }) => element.dataset.visible = "true")
  .onStepExit(({ element, direction }) => {
    if (direction === "up") element.dataset.visible = "false";
});
window.addEventListener("resize", () => {
  introScroller.resize();
  correlationScroller.resize();
});

function handleStepEnter({element, index, direction}) {
  document.querySelectorAll(".step").forEach(s => s.classList.remove("is-active"));
  element.classList.add("is-active");
  updateGraphic(element.dataset.step, direction);
}
function updateGraphic(stepName) {
  console.log(`entered ${stepName}`);
  d3.selectAll(".chart").style("opacity", 0).style("pointer-events", "none");
}
/* --------------------------------- Viz 2 + 3 --------------------------------- */
  let attribute = "alcohol";
  const attributeSettings = {
    alcohol: {
      label: "Alcohol Content",
      unit: "%",
      decimals: 1,
      min: 8,
      max: 15
    },
    "volatile acidity": {
      label: "Volatile Acidity",
      unit: "g/L",
      decimals: 2
    },
    density: {
      label: "Density",
      unit: "g/cm³",
      decimals: 4
    },
    chlorides: {
      label: "Chlorides",
      unit: "g/L",
      decimals: 3
    }
  };
/* ---------------------------------Viz 2 Functions--------------------------------- */
function drawWineScatterPlot(selector, data) {
  const margin = {top: 50, right: 20, bottom: 60, left: 95};
  const width = 700 - margin.left - margin.right;
  const height = 420 - margin.top - margin.bottom;
  const viz2 = d3.select(selector).append("svg")
  .attr("viewBox", [0,0, 700, 415])
  .append("g")
  .attr("transform", `translate(${margin.left},${margin.top})`);

  let selectedType = "both";
  let xVariable = "alcohol";
  let showExceptions = false;
  const x3 = d3.scaleLinear()
    .domain(d3.extent(data, d => d[xVariable]))
    .range([0, width]);

  const y3 = d3.scaleLinear()
    .domain([2.5, 9.5]) //accounting for jitter
    .range([height, 0]);

  const xAxis = viz2.append("g")
    .attr("class", "x-axis")
    .attr("transform", `translate(0, ${height})`)
    .call(d3.axisBottom(x3));
  viz2.append("g")
    .attr("class", "y-axis")
    .call(d3.axisLeft(y3).ticks(7).tickFormat(d3.format("d")));
  //axis labels
  viz2.append("text")
    .attr("class", "v2-xs-title")
    .attr("x", width / 2)
    .attr("y", height + 45)
    .attr("text-anchor", "middle")
    .text(`${attributeSettings[xVariable].label} (${attributeSettings[xVariable].unit})`);
  viz2.append("text")
    .attr("transform", "rotate(-90)")
    .attr("x", -height / 2)
    .attr("y", -45)
    .attr("text-anchor", "middle")
    .text("expert rated quality score")
  
    d3.select("#wine-attribute-filter")
      .selectAll("option")
      .data(Object.keys(attributeSettings))
      .join("option")
      .attr("value", d => d)
      .text(d => attributeSettings[d].label);

  const attributeTrends = { //based on viz1, what we expect 
    alcohol: "positive",
    "volatile acidity": "negative",
    density: "negative",
    chlorides: "negative"
  };

  function isOutlier(d, lowCutoff, highCutoff) {
    const trend = attributeTrends[xVariable];
    const lowAttr = d[xVariable] <= lowCutoff;
    const highAttr = d[xVariable] >= highCutoff;
    const highQuality = d.quality >= 7;
    const lowQuality = d.quality <= 4;

    if(trend === "positive") {
      return (lowAttr && highQuality) || (highAttr && lowQuality);
    }
    if(trend === "negative") {
      return (highAttr && highQuality) || (lowAttr && lowQuality);
    }
    return false;
  }

  function updatePlot() {
    const filteredData = selectedType === "both" ? data : data.filter(d => d.type.toLowerCase() === selectedType);
    const values = data.map(d => d[xVariable]).sort(d3.ascending);
    const lowCutoff = d3.quantile(values, 0.25);  
    const highCutoff = d3.quantile(values, 0.75);
    x3.domain(d3.extent(data, d => d[xVariable]));
    xAxis.call(d3.axisBottom(x3));
    viz2.select(".v2-xs-title")
      .text(`${attributeSettings[xVariable].label} (${attributeSettings[xVariable].unit})`);
        // add each wine row 
    viz2.selectAll(".viz2-wine")
      .data(filteredData)
      .join("image")
      .attr("class", "viz2-wine")
      .attr("href", d =>
        `public/${d.type.toLowerCase()}_grape.png`)
      .attr("x", d => x3(d[xVariable]) - 6)
      .attr("y", d => y3(d.jitteredQuality) - 6)
      .attr("width", 20)
      .attr("height", 20)
      .attr("opacity", d => {
        if(!showExceptions) return 0.7;
        return isOutlier(d, lowCutoff, highCutoff) ? 1 : 0.3;
      })
      .attr("filter", d => showExceptions && isOutlier(d, lowCutoff, highCutoff) ? 
        "drop-shadow(0px 1px 2px rgba(0,0,0,0.5))" : "none")
      // show each grape's profile
      .attr("data-description", d => 
        `Wine Type: ${d.type}\n` + 
        `Quality: ${d.quality}\n` +
        `Alcohol: ${d.alcohol}\n` +
        `Residual Sugar: ${d["residual sugar"]}\n` +
        `Fixed Acidity: ${d["fixed acidity"]}\n` +
        `Volatile Acidity: ${d["volatile acidity"]}\n` +
        `Citric Acid: ${d["citric acid"]}\n` +
        `Chlorides: ${d.chlorides}\n` +
        `Free Sulfur Dioxide: ${d["free sulfur dioxide"]}\n` +
        `Total Sulfur Dioxide: ${d["total sulfur dioxide"]}\n` +
        `Density: ${d.density}\n` +
        `pH: ${d.pH}`
      );
  }

  d3.select("#wine-type-filter").on("change", function() {
    selectedType = this.value; 
    updatePlot();
    });
  d3.select("#wine-attribute-filter").on("change", function() {
    xVariable = this.value;
    updatePlot();
  }); 
  d3.select("#outliers-toggle").on("change", function() {
    showExceptions = this.checked;
    updatePlot();
  })
  updatePlot();
  
  const viz2Container = document.querySelector(selector);
  viz2Container.addEventListener("pointerover", e => {
    const el = e.target.closest(".viz2-wine");
    if (el) showTooltip(el);
  });
  viz2Container.addEventListener("pointerout", e => {
    const el = e.target.closest(".viz2-wine");
    if(el && !el.contains(e.relatedTarget)) hideTooltip();
  });  
}

/* ------------------------------- Viz 3 Functions ------------------------------- */
function grapeColorFilter(percentage, wineType) {
  const t = Math.pow(Math.max(0, Math.min(percentage / 60, 1)), 0.7);

  let brightness;
  let saturation;

  if (wineType === "red") {
    brightness = 1.35 - 0.45 * t;
    saturation = 0.35 + 1.65 * t;
  } else if (wineType === "white") {
    brightness = 1.3 - 0.55 * t;
    saturation = 0.65 + 1.6 * t;
  } else {
    brightness = 1.35 - 0.60 * t;
    saturation = 0.6 + 1.7 * t;
  }

  return `brightness(${brightness}) saturate(${saturation})`;
}

function drawWineHeatmap(selector, data) {
  const nBins = 7;
  const qualityScores = [9, 8, 7, 6, 5, 4, 3];
  let selectedType = "both";

  const svg = d3.select(selector)
    .append("svg")
    .attr("viewBox", "0 0 1000 630")
    .attr("role", "img")
    .attr("aria-label",
      "Heatmap of wine quality by alcohol range"
    );

  const margin = {
    top: 100,
    right: 40,
    bottom: 90,
    left: 100
  };

  const width = 1000 - margin.left - margin.right;
  const height = 630 - margin.top - margin.bottom;

  const chart = svg.append("g")
    .attr(
      "transform",
      `translate(${margin.left},${margin.top})`
    );

  const x = d3.scaleBand()
    .domain(d3.range(nBins))
    .range([0, width])
    .padding(0.08);

  const y = d3.scaleBand()
    .domain(qualityScores)
    .range([0, height])
    .padding(0.08);

  function makeBinSettings(attr) {
    const settings = attributeSettings[attr];
    const extent = d3.extent(data, d => d[attr]);
    const min = settings.min ?? extent[0];
    const max = settings.max ?? extent[1];
    return {
      ...settings,
      min,
      max,
      binWidth: (max - min) / nBins
    };
  }

  let currentBins = makeBinSettings(attribute);

  function getBin(value) {
    return Math.min(
      nBins - 1,
      Math.max(
        0,
        Math.floor(
          (value - currentBins.min) / currentBins.binWidth
        )
      )
    );
  }

  function binLabel(index) {
    const lower =
      currentBins.min + index * currentBins.binWidth;

    const upper = lower + currentBins.binWidth;

    const decimals = currentBins.decimals;

    return (
      `${lower.toFixed(decimals)}–` +
      `<${upper.toFixed(decimals)}`
    );
  }

  // Column headings
  chart.selectAll(".viz3-column-label")
    .data(d3.range(nBins))
    .join("text")
    .attr("class", "viz3-column-label")
    .attr("x", d => x(d) + x.bandwidth() / 2)
    .attr("y", -20)
    .attr("text-anchor", "middle")
    .attr("font-size", 17)
    .text(binLabel);

  // Row headings
  chart.selectAll(".viz3-row-label")
    .data(qualityScores)
    .join("text")
    .attr("class", "viz3-row-label")
    .attr("x", -25)
    .attr("y", d => y(d) + y.bandwidth() / 2 + 5)
    .attr("text-anchor", "end")
    .attr("font-size", 20)
    .text(d => d);

  // Axis descriptions
  chart.append("text")
    .attr("class", "viz3-attribute-title")
    .attr("x", width / 2)
    .attr("y", -65)
    .attr("text-anchor", "middle")
    .attr("font-size", 22)
    .text(currentBins.label);

  chart.append("text")
    .attr("transform", "rotate(-90)")
    .attr("x", -height / 2)
    .attr("y", -75)
    .attr("text-anchor", "middle")
    .attr("font-size", 22)
    .text("Expert Quality Score");

  function calculateHeatmap() {
    const subset = selectedType === "both"
      ? data
      : data.filter(d =>
          d.type.toLowerCase() === selectedType
        );

    const binTotals = Array(nBins).fill(0);
    const counts = new Map();

    subset.forEach(wine => {
      const bin = getBin(wine[attribute]);

      binTotals[bin]++;

      const key = `${bin}-${wine.quality}`;
      counts.set(key, (counts.get(key) || 0) + 1);
    });

    const cells = [];

    for (let bin = 0; bin < nBins; bin++) {
      for (const quality of qualityScores) {

        const count =
          counts.get(`${bin}-${quality}`) || 0;

        const total = binTotals[bin];

        cells.push({
          bin,
          quality,
          count,
          total,
          percentage: total
            ? count / total * 100
            : 0
        });
      }
    }

    return cells;
  }

  function updateHeatmap() {
    chart.select(".viz3-attribute-title")
      .text(`${currentBins.label} (${currentBins.unit})`);
    chart.selectAll(".viz3-column-label")
      .text(binLabel);
    const cells = calculateHeatmap();
    const groups = chart.selectAll(".viz3-cell")
      .data(cells, d => `${d.bin}-${d.quality}`)
      .join(enter => {

        const group = enter.append("g")
          .attr("class", "viz3-cell");

        group.append("image")
          .attr("class", "viz3-grape")
          .attr("preserveAspectRatio", "xMidYMid meet");

        group.append("text")
          .attr("class", "viz3-percentage")
          .attr("text-anchor", "middle")
          .attr("font-size", 14);
          
        return group;
      });

    groups.attr("transform", d =>
      `translate(
        ${x(d.bin) + x.bandwidth() / 2},
        ${y(d.quality) + y.bandwidth() / 2}
      )`
    );

    const grapeSize = Math.min(x.bandwidth(), y.bandwidth()) * 0.95;

    groups.select(".viz3-grape")
      .attr("href", () => {
        if (selectedType === "red") {
          return "public/red_grape.png";
        }
        if (selectedType === "white") {
          return "public/white_grape.png";
        }
        return "public/both_grape.png";  
      })
      .attr("width", grapeSize)
      .attr("height", grapeSize)
      .attr("x", -grapeSize / 2)
      .attr("y", -grapeSize / 2)
      .style("filter", d => d.total
          ? grapeColorFilter(d.percentage, selectedType)
          : "brightness(1.08) saturate(0.55)"
      )
      .style("opacity", d => {
        if (!d.total) return 0.22;
        if (selectedType === "red") {
          const t = Math.pow(
            Math.max(0, Math.min(d.percentage / 60, 1)),
            0.7
          );
          return 0.45 + 0.55 * t;
        }
        return 1;
      });

    groups.select(".viz3-percentage")
      .attr("dy", 5)
      .attr("fill", "#211b1d")
      .attr("stroke", "#f5ede4")
      .attr("stroke-width", 1.5)
      .attr("stroke-linejoin", "round")
      .attr("paint-order", "stroke fill")
      .attr("font-weight", 600)
      .text(d =>
        d.total ? `${d.percentage.toFixed(0)}%` : ""
      );

    // Exact cell information for tooltips
    groups.attr("data-description", d =>
      `${currentBins.label}: ${binLabel(d.bin)}\n` +
      `Quality: ${d.quality}\n` +
      `Percentage: ${d.percentage.toFixed(1)}%\n` +
      `Wines in Cell: ${d.count}\n` +
      `Wines in ${currentBins.label} Range: ${d.total}`
    );
  }
  function changeHeatmapAttribute(newAttribute) {
    if (!attributeSettings[newAttribute]) return;
    if (attribute === newAttribute) return;

    attribute = newAttribute;
    currentBins = makeBinSettings(attribute);

    updateHeatmap();

    d3.select("#viz3-note")
      .text(
        `Each column shows the quality-score distribution ` +
        `within one ${currentBins.label.toLowerCase()} range.`
      );
  }

  d3.select("#wine-type-filter3")
    .on("change", function() {
      selectedType = this.value;
      updateHeatmap();
    });

  d3.select("#attribute-filter3")
    .on("change", function() {
      changeHeatmapAttribute(this.value);
    });

  const container = document.querySelector(selector);

  container.addEventListener("pointerover", e => {
    const cell = e.target.closest(".viz3-cell");
    if (cell) showTooltip(cell);
  });

  container.addEventListener("pointerout", e => {
    const cell = e.target.closest(".viz3-cell");

    if (cell && !cell.contains(e.relatedTarget)) {
      hideTooltip();
    }
  });

  updateHeatmap();
}

/* - - - - - - - - - - - - - - - Viz 2 - - - - - - - - - - - - - - */
function drawWineProfile(selector, data) {

  // 1. Define the attributes and quality groups
  const priorityAttributes = [
    "alcohol",
    "volatile acidity",
    "density",
    "chlorides"
  ];

  const allAttributes = [
    ...priorityAttributes,
    "fixed acidity",
    "citric acid",
    "residual sugar",
    "free sulfur dioxide",
    "total sulfur dioxide",
    "pH",
    "sulphates"
  ];

  const qualityGroups = [
    { name: "7–9", label: "Higher", color: "#6e213c",
      test: q => q >= 7 },
    { name: "5–6", label: "Medium", color: "#ad6171",
      test: q => q >= 5 && q <= 6 },
    { name: "3–4", label: "Lower", color: "#e6b2a4",
      test: q => q <= 4 }
  ];

  let selectedType = "Both";

  let selectedAttributes = [];

  const controls = d3.select("#attribute-controls");

  // 2. Calculate standardized weighted scores

  function calculateResults() {
    function distribution(rows) {
      return qualityGroups.map(group => {
        const count = rows.filter(
          d => group.test(d.quality)
        ).length;

        return {
          ...group,
          count,
          percentage: rows.length
            ? count / rows.length * 100
            : 0
        };
      });
    }

    const subset = selectedType === "Both"? data : data.filter(d => d.type === selectedType);
    if (selectedAttributes.length === 0) {
      return {
        distribution: distribution(subset),
        baseline: distribution(subset),
        selectedCount: subset.length,
        totalCount: subset.length
      };
    }

    const stats = selectedAttributes.map(item => {
      const attr = item.attribute;
      const mean = d3.mean(subset, d => d[attr]);
      const sd = d3.deviation(subset, d => d[attr]) || 1;

      const r = pearsonCorrelation(
        subset.map(d => d[attr]),
        subset.map(d => d.quality)
      );

      return {
        attribute: attr,
        weight: item.weight / 10,
        mean,
        sd,
        direction: r < 0 ? -1 : 1
      };
    });

    const ranked = subset.map((wine, index) => {
      const score = d3.sum(stats, s => {
        const z = (wine[s.attribute] - s.mean) / s.sd;

        return s.weight * s.direction * z;
      });
      return { wine, score, index };
    });

    ranked.sort((a, b) =>
      d3.descending(a.score, b.score) || a.index - b.index
    );

    // Select the top 20% of observations for composite scoring
    const topCount = Math.ceil(ranked.length * 0.20);
    const selectedWines = ranked
      .slice(0, topCount)
      .map(d => d.wine);

    return {
      distribution: distribution(selectedWines),
      baseline: distribution(subset),
      selectedCount: selectedWines.length,
      totalCount: subset.length
    };
  }

  // 3. Keep weights totaling 10
  function updateWeight(index, value) {
    const weights = selectedAttributes.map(d => d.weight);
    const units = weights.map(w => Math.round(w*10));
    const clamp = (v, min, max) =>
      Math.max(min, Math.min(max, v));

    const n = units.length;

    // Only one attribute
    if (n === 1) {
      selectedAttributes[0].weight = 10;
      return;
    }

    const newValue = Math.round(+value * 10);
    // If the last slider is changed, adjust the slider immediately above it
    if (index === n - 1) {
      const fixedTotal = d3.sum(units.slice(0, n - 2));
      const newUnits = clamp(newValue, 0, 100 - fixedTotal);
      units[index] = newUnits;
      units[index - 1] = 100 - fixedTotal - newUnits;
    } else {
      // Preserve all attributes above the changed slider
      const fixedTotal = d3.sum(units.slice(0, index));
      const newUnits = clamp(newValue, 0, 100 - fixedTotal);
      let difference = newUnits - units[index];
      units[index] = newUnits;

      // Adjust lower attributes, starting with the next one
      for (let i = index + 1; i < n; i++) {
        const adjusted = clamp(
          units[i] - difference, 0, 100
        );
        difference -= units[i] - adjusted;
        units[i] = adjusted;
      }
    }
    // Save new weights
    selectedAttributes.forEach((d, i) => {
      d.weight = units[i]/10;
    });
  }

  // 4. Generate dropdowns and sliders
  function addAttribute() {
    if (selectedAttributes.length >= 3) return;
    const next = allAttributes.find(attr =>
      !selectedAttributes.some(d => d.attribute === attr)
    );

    if (!next) return;

    if (selectedAttributes.length === 0) {
      selectedAttributes.push({
        attribute: next,
        weight: 10
      });
    } else {
      let remaining = 2;
      for (
        let i = selectedAttributes.length - 1;
        i >= 0 && remaining > 0;
        i--
      ) {
        const taken = Math.min(
          selectedAttributes[i].weight,
          remaining
        );
        selectedAttributes[i].weight -= taken;
        remaining -= taken;
      }
      selectedAttributes.push({
        attribute: next,
        weight: 2 - remaining
      });
    }

    renderControls();
    syncSliders();
    updateVisualization();
  }

  function removeAttribute(index) {
    if (
      index < 0 ||
      index >= selectedAttributes.length
    ) return;
    const removedWeight = selectedAttributes[index].weight;
    selectedAttributes.splice(index, 1);

    if (selectedAttributes.length > 0) {
      const recipient = index === 0 ? 0 : index - 1;
      selectedAttributes[recipient].weight += removedWeight;
    }
    renderControls();
    syncSliders();
    updateVisualization();
  }

  function renderControls() {
    controls.html("");
    selectedAttributes.forEach((item, index) => {

      const wrapper = controls.append("div")
        .attr("class", "attribute-control");

      const header = wrapper.append("div")
        .attr("class", "attribute-header");

      const dropdown = header.append("select")
        .attr("class", "attribute-select")
        .attr("aria-label", `Attribute ${index + 1}`);

      // Priority attributes at the top
      const priorityGroup = dropdown.append("optgroup")
        .attr("label", "Key Attributes");

      priorityAttributes.forEach(attr => {
        priorityGroup.append("option")
          .attr("value", attr)
          .attr("class", "key-attribute")
          .property("disabled",
            selectedAttributes.some(
              (d, i) => i !== index && d.attribute === attr
            )
          )
          .text("★ " + attr);
      });

      const otherGroup = dropdown.append("optgroup")
        .attr("label", "Other Attributes");

      allAttributes
        .filter(attr => !priorityAttributes.includes(attr))
        .forEach(attr => {
          otherGroup.append("option")
            .attr("value", attr)
            .property("disabled",
              selectedAttributes.some(
                (d, i) => i !== index && d.attribute === attr
              )
            )
            .text(attr);
        });

      dropdown.property("value", item.attribute);

      dropdown.on("change", function() {
        selectedAttributes[index].attribute = this.value;
        renderControls();
        updateVisualization();
      });

      // X removes the corresponding attribute
      header.append("button")
        .attr("type", "button")
        .attr("class", "remove-attribute")
        .attr("aria-label", `Remove ${item.attribute}`)
        .text("×")
        .on("click", () => removeAttribute(index));
      

      const weightHeader = wrapper.append("div")
        .attr("class", "attribute-weight-header");

      weightHeader.append("span")
        .text("Relative Importance Score (0-10)");

      weightHeader.append("strong")
        .attr("data-weight", index)
        .text(item.weight.toFixed(1));

      wrapper.append("input")
        .attr("type", "range")
        .attr("class", "weight-slider")
        .attr("min", 0)
        .attr("max", 10)
        .attr("step", 0.1)
        .attr("data-slider", index)
        .attr("aria-label", `Weight of ${item.attribute}`)
        .property("value", item.weight)
        .on("input", function() {
          updateWeight(index, this.value);
          syncSliders();
          updateVisualization();
        });
    });

    d3.select("#add-attribute-btn")
      .property("disabled", selectedAttributes.length >= 3);
  }

  function syncSliders() {
    selectedAttributes.forEach((d, i) => {
      d3.select(`[data-slider="${i}"]`)
        .property("value", d.weight);

      d3.select(`[data-weight="${i}"]`)
        .text(d.weight.toFixed(1));
    });
    d3.select("#weight-total")
      .text(`Total Importance Score: ${d3.sum(selectedAttributes, d => d.weight).toFixed(1)} / 10.0`);
  }

  // 5. Draw the wine glass visualization
  const svg = d3.select(selector)
    .append("svg")
    .attr("viewBox", "0, 0, 1120, 1528")
    .attr("role", "img")
    .attr("aria-label", "Distribution of wine quality scores");

  const defs = svg.append("defs");
  
  const glassOffsetX = -45;
  const glassGroup = svg.append("g")
    .attr("transform", `translate(${glassOffsetX}, 0)`);

  const bowlPath = `
    M 77 24
    L 531 24

    C 548 140 569 310 570 424
    C 570 555 513 644 440 690

    C 405 709 356 724 304 724
    C 252 724 203 709 168 690

    C 78 644 38 555 38 424
    C 39 310 60 140 77 24

    Z
  `;

  defs.append("clipPath")
    .attr("id", "quality-glass-clip")
    .append("path")
    .attr("d", bowlPath);
  
  const filling = glassGroup.append("g")
    .attr("clip-path", "url(#quality-glass-clip)");

  glassGroup.append("image")
    .attr("href", "public/glass_new.png")
    .attr("x", 0)
    .attr("y", 0)
    .attr("width", 608)
    .attr("height", 1528)
    .attr("preserveAspectRatio", "xMidYMid meet");

  const labelLayer = svg.append("g");

  // Draw quality groups from top to bottom
  function updateGlass(distribution) {

    const top = 24;
    const bottom = 724;
    const bowlHeight = bottom - top;

    let cumulative = 0;

    const segments = distribution.map(d => {
      const start = cumulative;
      cumulative += d.percentage;

      return {
        ...d,
        start,
        end: cumulative,
        centerY: top +
          (start + d.percentage / 2) / 100 * bowlHeight
      };
    });

    filling.selectAll(".quality-segment")
      .data(segments, d => d.name)
      .join("rect")
      .attr("class", "quality-segment")
      .attr("x", 0)
      .attr("width", 608)
      .attr("y", d => top + d.start / 100 * bowlHeight)
      .attr("height", d => d.percentage / 100 * bowlHeight)
      .attr("fill", d => d.color);

    // Positions for labels, preserving top-to-bottom order
    const labels = segments.map(d => ({...d}));
    const minGap = 150;
    const minY = 170;
    const maxY = 760;

    labels.forEach((d, i) => {
      d.labelY = i === 0
        ? Math.max(minY, d.centerY)
        : Math.max(d.centerY, labels[i - 1].labelY + minGap);
    });

    if (labels[2].labelY > maxY) {
      const shift = labels[2].labelY - maxY;
      labels.forEach(d => d.labelY -= shift);
    }

    labelLayer.selectAll("*").remove();

    labels.forEach(d => {
      labelLayer.append("path")
        .attr("d",
          `M 560 ${d.centerY}
           L 600 ${d.centerY}
           L 625 ${d.labelY}`
        )
        .attr("fill", "none")
        .attr("stroke", d.color)
        .attr("stroke-width", 2.5);

      labelLayer.append("text")
        .attr("class", "wine-glass-label")
        .attr("x", 650)
        .attr("y", d.labelY - 10)
        .attr("fill", d.color)
        .text(`${d.percentage.toFixed(1)}%`);

      labelLayer.append("text")
        .attr("class", "wine-glass-score")
        .attr("x", 650)
        .attr("y", d.labelY + 24)
        .attr("fill", "currentColor")
        .text(`Scores ${d.name} (${d.label})`);
    });
  }

  // 6. Draw the baseline bar chart

  function updateBaseline(baseline) {
    const container = d3.select("#quality-baseline");
    container.html("");
    const bar = container.append("div")
      .attr("class", "baseline-bar");

    baseline.forEach(d => {
      bar.append("div")
        .attr("class", "baseline-segment")
        .style("width", `${d.percentage}%`)
        .style("background", d.color)
        .attr("title",
          `Scores ${d.name}: ${d.percentage.toFixed(1)}%`
        );
    });

    const legend = container.append("div")
      .attr("class", "baseline-legend");

    baseline.forEach(d => {
      const item = legend.append("span");
      item.append("span")
        .attr("class", "baseline-dot")
        .style("background", d.color);

      item.append("span")
        .text(`${d.name}: ${d.percentage.toFixed(1)}%`);
    });
  }

  // 7. Recalculate after every interaction
  function updateVisualization() {
    const results = calculateResults();
    updateGlass(results.distribution);
    updateBaseline(results.baseline);
    const highQuality = results.distribution.find(
      d => d.name === "7–9"
    );

    const sampleSize = results.selectedCount;
    const highQualityCount = highQuality.count;

    d3.select("#wine-result-count")
      .text(
        `Sample size: ${sampleSize.toLocaleString()} wines   |   ` +
        `High-quality wines (7–9): ` +
        `${highQualityCount.toLocaleString()} wines`
      );

    const wineTypeLabel = {
      Red: "Red Wines",
      White: "White Wines",
      Both: "Red and White Wines"
    }[selectedType];

    const description = selectedAttributes.length === 0
      ? `All ${wineTypeLabel} in the Dataset`
      : `Top 20% of ${wineTypeLabel} by Selected Chemical Profile`;

    d3.select("#wine-distribution-description")
      .text(description);

    d3.select("#baseline-title")
      .text(
        selectedType === "Both" ?
          "Compared With All Wines" :
          `Compared with All ${wineTypeLabel}`
      )

  }

  // 8. Wine type controls

  d3.selectAll("#wine-type-buttons button")
    .on("click", function() {
      selectedType = this.dataset.type;
      d3.selectAll("#wine-type-buttons button")
        .classed("active", false);
      d3.select(this).classed("active", true);

      updateVisualization();
    });

  // 9. Initialize

  d3.select("#add-attribute-btn")
    .on("click", addAttribute);

  renderControls();
  syncSliders();
  updateVisualization();
}


/* - - - - - - - - - - - - - - - - - - - - - - - - - - - - - */
async function main() {
  //data source : https://archive.ics.uci.edu/dataset/186/wine+quality
  const whiteWines = await d3.dsv(";", "data/winequality-white.csv")
  const redWines = await d3.dsv(";", "data/winequality-red.csv");

  //combining the wine datasets
  const data = [
    ...redWines.map(d => ({...d, type: "Red"})),
    ...whiteWines.map(d => ({...d, type: "White"}))
  ];
  data.forEach(d => {
    for(const attr in d) {
      if(attr !== "type") {
        d[attr] = +d[attr];
      }
    }
    d.jitteredQuality = d.quality + (Math.random() - 0.5) * 0.4;
  });

/* - - - - - - - - - - - - map section - - - - - - - - - - - - */
  const mapWidth = window.innerWidth;
  const mapHeight = window.innerHeight;

  const svg = d3.select("#world-map")
    .append("svg")
    .attr("viewBox", [0, 0, mapWidth, mapHeight]);

  // globe view
  const projection = d3.geoOrthographic()
    .scale(Math.min(mapWidth, mapHeight) * 0.4)
    .translate([mapWidth / 2, mapHeight / 2])
    .rotate([0, -20])
    .clipAngle(90);
  const path = d3.geoPath(projection);

  //data source: https://geojson-maps.kyd.au/
  const worldMap = await d3.json("data/world_map.json");
  // console.log(Object.keys(worldMap.features[0].properties));
  const countries = svg.selectAll(".country")
    .data(worldMap.features)
    .join("path")
    .attr("class", d =>  d.properties.admin === "Portugal" ? "country portugal" : "country")
    .attr("data-continent", d => d.properties.continent)
    .attr("data-country", d => d.properties.admin)
    .attr("d", path);
  
  function redraw() {  // needed for user scrolling through multiple map views 
    countries.attr("d", path);
  }

  const maps = { //use google maps for lat/lon coordinates 
    world: {rotate: [0,-20], scale: Math.min(mapWidth, mapHeight) * 0.5},
    europe: {rotate: [10, -50], scale: Math.min(mapWidth, mapHeight)},
    portugal: {rotate: [9,-41], scale: Math.min(mapWidth, mapHeight) * 6},
    vinho: {rotate: [9, -41], scale: Math.min(mapWidth, mapHeight) * 14}
  };
  
  function moveMapView(step) {
    const view = maps[step];
    svg.transition()
      .duration(1800)
      .tween("projection", () => {
        //current rotation + scale of globe
        const startRotation = projection.rotate();
        const startScale = projection.scale();
        //interpolate between current and target map view 
        const interpolateRotation = d3.interpolate(startRotation, view.rotate);
        const interpolateScale = d3.interpolate(startScale, view.scale);
        return t => {
          projection.rotate(interpolateRotation(t)).scale(interpolateScale(t));
          redraw();
        };
      });
  }
  mapScroller
    .setup({step: ".map-step", offset: 0.6, progress: false})
    .onStepEnter(({element}) => {
      const step = element.dataset.step;
      document.querySelector("#world-map").dataset.focus = step;
      moveMapView(step);
    })
  redraw();
/* - - - - - - - - - - - - - - - - - - - - - - - - - - - - - */

  // for viz #1: get the 11 attributes & calculate correlation coefficients
  const attributes = redWines.columns.filter(d => d !== "quality");
  const correlationCoeffs = [];

  for(let [type, rows] of d3.group(data, d => d.type)) { //red or white
    // console.log(rows);
    for(let attr of attributes) {
      correlationCoeffs.push({
      type,
      attribute: attr,
      coefficient: pearsonCorrelation(rows.map(d => d[attr]), rows.map(d => d.quality))
      });
    }
  }

  const highlightViz1 = {
    none: [],
    four: ["alcohol", "volatile acidity", "density", "chlorides"],
    alcohol: ["alcohol"],
    "volatile-acidity": ["volatile acidity"],
    density: ["density"]
  };
  const margin = {top: 50, right: 20, bottom: 60, left: 95};
  const width = 700 - margin.left - margin.right;
  const height = 420 - margin.top - margin.bottom;
  const viz1 = d3.select("#viz1").append("svg")
    .attr("viewBox", [0,0, 700, 450])
    .append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);
  
  const x = d3.scaleLinear()
    .domain([-0.6, 0.6])
    .range([0, width]);

  const y = d3.scaleBand()
    .domain(attributes)
    .range([0, height])
    .padding(0.2);

  const ySubgroup = d3.scaleBand()
    .domain(["Red", "White"])
    .range([0, y.bandwidth()])
    .padding(0.1);

  const color = d3.scaleOrdinal()
    .domain(["Red", "White"])
    .range(["#945D5E", "#DDCB9C"]);
  
  // x axis
  viz1.append("g")
    .attr("transform", `translate(0, ${height})`)
    .call(d3.axisBottom(x).ticks(7));

  // y axis
  viz1.append("g")
    .call(d3.axisLeft(y))
    .attr("font-family", "Instrument Serif");

  // zero line
  viz1.append("line")
    .attr("x1", x(0))
    .attr("x2", x(0))
    .attr("y1", 0)
    .attr("y2", height)
    .attr("stroke", "black")
    .attr("stroke-width", 1)
    .attr("stroke-dasharray", "6 4");

  // each bar
  viz1.selectAll(".correlation-bar")
    .data(correlationCoeffs)
    .join("rect")
    .attr("class", "correlation-bar")
    .attr("x", d => x(Math.min(0, d.coefficient)))
    .attr("y", d => y(d.attribute) + ySubgroup(d.type))
    .attr("width", d => Math.abs(x(d.coefficient) - x(0)))
    .attr("height", ySubgroup.bandwidth())
    .attr("fill", d => color(d.type))
    .attr("rx", 2);

  // labels and title
  viz1.append("text")
    .attr("x", width/2)
    .attr("y", height+45)
    .attr("text-anchor", "middle")
    .text("Pearson Correlation with Wine Quality");
  viz1.append("text")
    .attr("x", x(-0.6))
    .attr("y", height + 45)
    .text("\u2190 lower quality")
    .attr("font-size", 12);
  viz1.append("text")
    .attr("x", x(0.4))
    .attr("y", height + 45)
    .text("higher quality \u2192")
    .attr("font-size", 12);
  // legend 
  const legend = viz1.append("g")
    .attr("transform", `translate(${width-100}, 0)`);
  
  legend.append("rect")
    .attr("x", 0)
    .attr("width", 12)
    .attr("height", 12)
    .attr("fill", "#945D5E");
  legend.append("text")
    .attr("x", 18)
    .attr("y", 10)
    .text("red wine")
    .attr("fill", "#black");
  legend.append("rect")
    .attr("x", 0)
    .attr("y", 22)
    .attr("width", 12)
    .attr("height", 12)
    .attr("fill", "#DDCB9C");
  legend.append("text")
    .attr("x", 18)
    .attr("y", 32)
    .text("white wine")
    .attr("fill", "#black");

  // display progress through viz1 using circles
  const progress = d3.select("#progress-indicator");
  const progressIndicator = progress.append("svg")
    .attr("width", 150)
    .attr("height", 20);

  const progressCircles = progressIndicator
    .selectAll("circle")
    .data(Object.keys(highlightViz1))
    .join("circle")
    .attr("cx", (d, i) => 10 + i * 25)
    .attr("cy", 15)
    .attr("r", 4)
    .attr("fill", "white")
    .attr("stroke", "black");

  // change the viz1 appearance as user scrolls
  function updateCorrelationHighlight(stepName) {
    const highlighted = highlightViz1[stepName];
    viz1.selectAll(".correlation-bar")
      .transition()
      .duration(500)
      .attr("opacity", d => highlighted.length === 0 || highlighted.includes(d.attribute) ? 1 : 0.2);
  }
  correlationScroller
  .setup({ step: ".correlation-step", offset: 0.5 })
  .onStepEnter(({ element }) => {
    const step = element.dataset.highlight;
    const description = document.querySelector("#correlation-description");
    const newText = element.querySelector("p").textContent;
    description.textContent = newText;
    updateCorrelationHighlight(element.dataset.highlight);
    progressCircles.attr("fill", d => d ===  step ? "black ": "white")
  });
/* - - - - - - - - - - - - - - - - - - - - - - - - - - - - - */

/* - - - - viz 2  - - - - */
  drawWineScatterPlot("#viz2", data);

/* - - - - - - - - - - - - - - - viz 3 - - - - - - - - - - - - - - */
  drawWineHeatmap("#viz3", data);


/* - - - - - - - - - - - - - - - viz 4 - - - - - - - - - - */
  drawWineProfile("#viz4", data);
}

/* - - - - - - - - - - - - tool tip - - - - - - - - - - - - */
const tooltip = document.querySelector("#tooltip");
const characteristics = document.querySelector("#wine-characteristics");

function showTooltip(el) {
  tooltip.textContent = el.dataset.description;
  tooltip.dataset.visible = "true";

  const r = el.getBoundingClientRect();
  const t = tooltip.getBoundingClientRect();

  let left = r.left + r.width / 2 - t.width / 2;
  left = Math.max(8, Math.min(left, window.innerWidth - t.width - 8));

  let top = r.top - t.height - 10;
  if (top < 8) top = r.bottom + 10;

  tooltip.style.transform = `translate(${left}px, ${top}px)`;
}

function hideTooltip() {
  delete tooltip.dataset.visible;
}

characteristics.addEventListener("mouseover", e => {
  const el = e.target.closest("[data-description]");
  if (el) showTooltip(el);
});
characteristics.addEventListener("mouseout", e => {
  if (!e.relatedTarget || !e.relatedTarget.closest("[data-description]")) hideTooltip();
});

characteristics.addEventListener("focusin", e => {
  const el = e.target.closest("data-description]");
  if (el) showTooltip(el);
});
characteristics.addEventListener("focusout", hideTooltip);
window.addEventListener("scroll", hideTooltip, { passive: true });

/* - - - - - - - - - - - - - - - - - - - - - - - - - - - - - */

main();
