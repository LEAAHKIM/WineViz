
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
  return (numerator / denominator).toFixed(3);
}

async function main() {
  //loading datasets 
  const whiteWines = await d3.dsv(";", "data/winequality-white.csv")
  const redWines = await d3.dsv(";", "data/winequality-red.csv");

  //combining the datasets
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

  //get the 11 attributes & calculate correlation coefficients
  const attributes = redWines.columns.filter(d => d !== "quality");
  // console.log(attributes);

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
  //  console.log(correlationCoeffs);

  // for visualization #1 ; correlation coefficients per attr.
  const margin = {top: 30, right: 20, bottom: 30, left: 60};
  const width = 600 - margin.left - margin.right;
  const height = 600 - margin.top - margin.bottom;
  const viz1 = d3.select("#viz1").append("svg")
    .attr("viewBox", [0,0, 600, 600])
    .append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);
  
  const y = d3.scaleBand()
    .domain()
}

main();