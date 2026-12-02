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
const vizScroller = scrollama();
const charts = {};

introScroller
  .setup({ step: ".information-section [data-step]", offset: 0.85 })
  .onStepEnter(({ element }) => element.dataset.visible = "true")
  .onStepExit(({ element, direction }) => {
    if (direction === "up") element.dataset.visible = "false";
});
vizScroller
  .setup({ step: "section[data-viz]", offset: 0.5 })    
  .onStepEnter(({ element }) => charts[element.dataset.viz]?.show())
  .onStepExit(({ element }) => charts[element.dataset.viz]?.hide()
);
window.addEventListener("resize", () => {
  introScroller.resize();
  vizScroller.resize();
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

  const countries = svg.selectAll(".country")
    .data(worldMap.features)
    .join("path")
    .attr("class", d => {
      return d.properties.ADMIN === "Portugal" ? "country portugal" : "country"
    })
    .attr("d", path);
  
  function redraw() {  // needed for user scrolling through multiple map views 
    countries.attr("d", path);
  }

  const maps = { //use google maps for lat/lon coordinates 
    world: {rotate: [0,-20], scale: Math.min(mapWidth, mapHeight) * 0.5},
    europe: {rotate: [10, -50], scale: Math.min(mapWidth, mapHeight) * 1},
    portugal: {rotate: [9,-41], scale: Math.min(mapWidth, mapHeight) * 6},
    vinho: {rotate: [9, -41], scale: Math.min(mapWidth, mapHeight) * 14}
  };

  function moveMapView(step)
  {
    const view = maps[step];
    svg.transition()
      .duration(1800)
      .ease(d3.easeCubicInOut)
      .tween("projection", () => {
        const startRotation = projection.rotate();
        const startScale = projection.scale();
        const rotate = d3.interpolate(startRotation, view.rotate);
        const scale = d3.interpolate(startScale, view.scale);
        return t => {
          projection.rotate(rotate(t)).scale(scale(t));
          redraw();
        };
      });
  }
  mapScroller
    .setup({step: ".map-step", offset: 0.6, progress: false})
    .onStepEnter(({element}) => {
      const step = element.dataset.step;
      moveMapView(step);
    })
  redraw();
/* - - - - - - - - - - - - - - - - - - - - - - - - - - - - - */

  // for visualization #1 get the 11 attributes & calculate correlation coefficients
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
    .range(["darkred", "gold"]);
  
  // x axis
  viz1.append("g")
    .attr("transform", `translate(0, ${height})`)
    .call(d3.axisBottom(x).ticks(7));

  // y axis
  viz1.append("g")
    .call(d3.axisLeft(y));

  // zero line
  viz1.append("line")
    .attr("x1", x(0))
    .attr("x2", x(0))
    .attr("y1", 0)
    .attr("y2", height)
    .attr("stroke", "black")
    .attr("stroke-width", 1);

  // each bar
  viz1.selectAll(".correlation-bar")
    .data(correlationCoeffs)
    .join("rect")
    .attr("class", "correlation-bar")
    .attr("x", d => x(Math.min(0, d.coefficient)))
    .attr("y", d => y(d.attribute) + ySubgroup(d.type))
    .attr("width", d => Math.abs(x(d.coefficient) - x(0)))
    .attr("height", ySubgroup.bandwidth())
    .attr("fill", d => color(d.type));

  // labels and title
  viz1.append("text")
    .attr("x", width/2)
    .attr("y", height+45)
    .attr("text-anchor", "middle")
    .text("Pearson Correlation with Wine Quality");

  viz1.append("text")
    .attr("x", width/2)
    .attr("y", -20)
    .attr("text-anchor", "middle")
    .attr("font-size", "18px")
    .attr("font-weight", "bold")
    .text("Overview of Wine Chemistry and Quality");

  charts.correlation = drawCorrelationChart("#viz1", correlationCoeffs, attributes);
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

characteristics.addEventListener("focusin", e => showTooltip(e.target.closest("[data-description]")));
characteristics.addEventListener("focusout", hideTooltip);
window.addEventListener("scroll", hideTooltip, { passive: true });
/* - - - - - - - - - - - - - - - - - - - - - - - - - - - - - */

main();
