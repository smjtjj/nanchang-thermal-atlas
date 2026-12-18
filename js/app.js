/* ==========================================================================
   NANCHANG THERMAL° · 南昌主城区热环境科研交互工作台 (2000–2025)
   布局：UrbanCool 风格三栏圆角科研工作台 + 悬浮磨砂药丸导航
   配色：沿用国家公园设计系统（深森林绿 #173F35 / 米白 #F5F2EA / 大地米砂 #D8CBB5）
   数据规程：全部 5 份毕业论文真实成果数据均通过 fetch('./data/...') 读取
   ========================================================================== */

(function () {
  "use strict";

  const DEFAULT_TDT_KEY = "a56f5a69ff21b89b748ccbc76d5faa18";
  const INITIAL_CENTER = [115.89, 28.675];
  const INITIAL_ZOOM = window.innerWidth <= 960 ? 10.0 : 10.55;

  const YEARS = [
    { year: 2000, field: "s00", mean: "+0.64℃" },
    { year: 2005, field: "s05", mean: "+0.72℃" },
    { year: 2010, field: "s10", mean: "+1.09℃" },
    { year: 2015, field: "s15", mean: "+1.19℃" },
    { year: 2020, field: "s20", mean: "+1.56℃" },
    { year: 2025, field: "s25", mean: "+2.01℃" }
  ];

  const TOPIC_META = {
    suhii: { kicker: "CHAPTER 01 / 04 · WORKBENCH", title: "热岛时空演变" },
    daynight: { kicker: "CHAPTER 02 / 04 · DAY & NIGHT", title: "昼夜热反转" },
    shap: { kicker: "CHAPTER 03 / 04 · GEOSHAPLEY", title: "3D 形态归因" },
    equity: { kicker: "CHAPTER 04 / 04 · THERMAL EQUITY", title: "老年热公平" }
  };

  // ColorBrewer 科学数据色带（保证地图学表达严谨）
  const COLOR_SCHEMES = {
    suhii: {
      title: (yr) => `${yr} 年相对热岛强度 SUHII (℃)`,
      stops: [[-6, "#2166AC"], [-2.5, "#67A9CF"], [0, "#F7F7F7"], [2.5, "#F4A582"], [6, "#B2182B"]],
      labels: ["≤ -6℃", "-2.5", "0℃", "+2.5", "≥ +6℃"]
    },
    delta: {
      title: () => "2000–2025 年 25 年热岛变化 ΔSUHII (℃)",
      stops: [[-4, "#2166AC"], [-1.5, "#67A9CF"], [0, "#F7F7F7"], [3, "#F4A582"], [7, "#B2182B"]],
      labels: ["≤ -4℃", "-1.5", "0℃", "+3.0", "≥ +7℃"]
    },
    ld: {
      title: () => "2020 年夏季白天 Landsat 地表温度 (℃)",
      stops: [[34, "#FFFFD4"], [38, "#FED98E"], [41, "#FE9929"], [44, "#D95F0E"], [47, "#993404"]],
      labels: ["34℃", "38", "41", "44", "≥ 47℃"]
    },
    ln: {
      title: () => "夏季夜间 ECOSTRESS 地表温度 (℃)",
      stops: [[24.5, "#2166AC"], [26.2, "#92C5DE"], [27.5, "#F7F7F7"], [28.6, "#F4A582"], [29.8, "#B2182B"]],
      labels: ["24.5℃", "26.2", "27.5", "28.6", "≥ 29.8℃"]
    },
    bd: {
      title: () => "GeoShapley · 建筑密度白天贡献 BCR_Day (℃)",
      stops: [[-0.5, "#2166AC"], [0, "#F7F7F7"], [0.8, "#F4A582"], [1.8, "#B2182B"]],
      labels: ["-0.5℃", "0℃", "+0.8", "≥ +1.8℃"]
    },
    td: {
      title: () => "GeoShapley · 高大乔木白天降温 Tree_Day (℃)",
      stops: [[-2.0, "#1B7837"], [-0.8, "#7FBF7B"], [0, "#F7F7F7"], [0.6, "#D95F0E"]],
      labels: ["≤ -2.0℃", "-0.8", "0℃", "+0.6℃"]
    },
    gd: {
      title: () => "GeoShapley · 白天纯空间区位效应 GEO_Day (℃)",
      stops: [[-2.5, "#2166AC"], [-1.0, "#92C5DE"], [0, "#F7F7F7"], [1.0, "#F4A582"], [2.5, "#B2182B"]],
      labels: ["-2.5℃", "-1.0", "0℃", "+1.0", "+2.5℃"]
    },
    gn: {
      title: () => "GeoShapley · 夜间纯空间区位效应 GEO_Night (℃)",
      stops: [[-1.0, "#2166AC"], [-0.4, "#92C5DE"], [0, "#F7F7F7"], [0.4, "#F4A582"], [1.0, "#B2182B"]],
      labels: ["-1.0℃", "-0.4", "0℃", "+0.4", "+1.0℃"]
    },
    risk: {
      title: () => "IPCC 综合高温热风险指数 (Heat_Risk_IPCC)",
      stops: [[0.15, "#FFFFD4"], [0.35, "#FED98E"], [0.5, "#FE9929"], [0.65, "#D95F0E"], [0.8, "#993404"]],
      labels: ["低 0.15", "0.35", "0.50", "0.65", "极高 0.8+"]
    },
    p65: {
      title: () => "≥65岁老年人口空间分布 (人 / 300m格网)",
      stops: [[0, "#F7F7F7"], [25, "#FED98E"], [80, "#FE9929"], [180, "#D95F0E"], [350, "#993404"]],
      labels: ["0", "25", "80", "180", "≥ 350人"]
    }
  };

  // 4 站空间故事导览
  const STORY_STOPS = {
    overview: { center: INITIAL_CENTER, zoom: INITIAL_ZOOM, pitch: 0, bearing: 0, topic: "suhii", caption: "" },
    oldtown: {
      center: [115.906, 28.682], zoom: 12.6, pitch: 44, bearing: -12, topic: "equity", subField: "risk",
      caption: "01 东岸老城高龄热岛：东湖/西湖区高密建筑（BCR > 0.25）与 ≥65 岁高龄人口高度叠加，老年热暴露 PWHE 达 0.6513 居全龄最高。"
    },
    ganjiang: {
      center: [115.868, 28.684], zoom: 12.2, pitch: 18, bearing: 0, topic: "daynight", subField: "ln",
      caption: "02 赣江冷廊昼夜反转：12–13 km 赣江水面白天形成 -11℃ 超强冷谷（33.3℃），夜间因水体高热容反而呈现 28℃ 相对暖带。"
    },
    honggutan: {
      center: [115.842, 28.686], zoom: 12.1, pitch: 46, bearing: 16, topic: "suhii", metric: "delta",
      caption: "03 红谷滩 25 年热扩张：2000–2025 年西岸大量农田（LCZ D）转为紧凑中高层建筑，局地 ΔSUHII 跃升 +5~+9℃。"
    },
    bluegreen: {
      center: [115.918, 28.638], zoom: 11.7, pitch: 0, bearing: 0, topic: "shap", subField: "td",
      caption: "04 象湖艾溪湖蓝绿冷岛：84 处蓝绿斑块平均最大降温 2.2–6.1℃；S4 精准投放可使 ≥65 岁老年暴露下降 -0.384℃。"
    }
  };

  const state = {
    basemap: "tdt-vec",
    is3D: false,
    topic: "suhii",
    yearIdx: 5,
    suhiiMetric: "year",
    dnField: "ld",
    shapField: "bd",
    eqField: "risk",
    opacity: 0.78,
    showTransect: true,
    showSde: true,
    showCore: true,
    playing: false,
    playTimer: null,
    selectedGridId: null,
    tileErrorCount: 0,
    data: { grid: null, core: null, transectLine: null, transectPts: null, summary: null }
  };

  let map = null;

  function getTdtKey() {
    try {
      const k = (localStorage.getItem("ucasmap.tdt.key") || "").trim();
      if (k) return k;
    } catch (_) {}
    return DEFAULT_TDT_KEY;
  }

  function tdtTiles(code) {
    const tk = getTdtKey();
    return [0, 1, 2, 3].map((i) => `https://t${i}.tianditu.gov.cn/DataServer?T=${code}&x={x}&y={y}&l={z}&tk=${tk}`);
  }

  // 三组天地图底图常驻底层，切换底图时仅控显隐，热力格网永不丢失且零闪烁
  function buildBaseStyle(bmId) {
    const sources = {
      "tdt-vec-b": { type: "raster", tiles: tdtTiles("vec_w"), tileSize: 256, maxzoom: 18 },
      "tdt-vec-a": { type: "raster", tiles: tdtTiles("cva_w"), tileSize: 256, maxzoom: 18 },
      "tdt-img-b": { type: "raster", tiles: tdtTiles("img_w"), tileSize: 256, maxzoom: 18 },
      "tdt-img-a": { type: "raster", tiles: tdtTiles("cia_w"), tileSize: 256, maxzoom: 18 },
      "tdt-ter-b": { type: "raster", tiles: tdtTiles("ter_w"), tileSize: 256, maxzoom: 14 },
      "tdt-ter-a": { type: "raster", tiles: tdtTiles("cta_w"), tileSize: 256, maxzoom: 14 }
    };
    const layers = [
      { id: "bg-base", type: "background", paint: { "background-color": bmId === "tdt-img" ? "#0E1C19" : "#EAE6DC" } },
      { id: "tdt-vec-b-l", type: "raster", source: "tdt-vec-b", layout: { visibility: bmId === "tdt-vec" ? "visible" : "none" }, paint: { "raster-saturation": -0.45, "raster-brightness-min": 0.08 } },
      { id: "tdt-vec-a-l", type: "raster", source: "tdt-vec-a", layout: { visibility: bmId === "tdt-vec" ? "visible" : "none" }, paint: { "raster-opacity": 0.85 } },
      { id: "tdt-img-b-l", type: "raster", source: "tdt-img-b", layout: { visibility: bmId === "tdt-img" ? "visible" : "none" } },
      { id: "tdt-img-a-l", type: "raster", source: "tdt-img-a", layout: { visibility: bmId === "tdt-img" ? "visible" : "none" }, paint: { "raster-opacity": 0.9 } },
      { id: "tdt-ter-b-l", type: "raster", source: "tdt-ter-b", layout: { visibility: bmId === "tdt-ter" ? "visible" : "none" }, paint: { "raster-saturation": -0.25 } },
      { id: "tdt-ter-a-l", type: "raster", source: "tdt-ter-a", layout: { visibility: bmId === "tdt-ter" ? "visible" : "none" }, paint: { "raster-opacity": 0.88 } }
    ];
    return { version: 8, glyphs: "https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf", sources, layers };
  }

  function activeFieldAndScheme() {
    if (state.topic === "suhii") {
      if (state.suhiiMetric === "delta") {
        return { field: "ds", scheme: COLOR_SCHEMES.delta, badge: "25年 ΔSUHII", kpi: "均值 +1.37℃", title: COLOR_SCHEMES.delta.title() };
      }
      const yrObj = YEARS[state.yearIdx];
      return { field: yrObj.field, scheme: COLOR_SCHEMES.suhii, badge: `${yrObj.year} SUHII`, kpi: `均值 ${yrObj.mean}`, title: COLOR_SCHEMES.suhii.title(yrObj.year) };
    }
    if (state.topic === "daynight") {
      const f = state.dnField;
      return {
        field: f,
        scheme: COLOR_SCHEMES[f],
        badge: f === "ld" ? "白天 Landsat LST" : "夜间 ECOSTRESS",
        kpi: f === "ld" ? "R² = 0.800" : "水体夜暖反转",
        title: COLOR_SCHEMES[f].title()
      };
    }
    if (state.topic === "shap") {
      const f = state.shapField;
      const info = {
        bd: ["BCR_Day", "拐点 > 0.135"],
        td: ["Tree_Day", "拐点 < 45.6%"],
        gd: ["GEO_Day", "白天空间效应"],
        gn: ["GEO_Night", "夜间空间效应"]
      }[f];
      return { field: f, scheme: COLOR_SCHEMES[f], badge: info[0], kpi: info[1], title: COLOR_SCHEMES[f].title() };
    }
    const f = state.eqField;
    return {
      field: f,
      scheme: COLOR_SCHEMES[f],
      badge: f === "risk" ? "IPCC 热风险" : "≥65岁老年分布",
      kpi: f === "risk" ? "S4降 -0.384℃" : "PWHE 0.6513",
      title: COLOR_SCHEMES[f].title()
    };
  }

  function buildColorExpr(field, stops) {
    const interp = ["interpolate", ["linear"], ["get", field]];
    stops.forEach(([v, c]) => { interp.push(v, c); });
    return ["case", ["==", ["get", field], null], "rgba(216,203,181,0.35)", interp];
  }

  function showBanner(msg) {
    document.getElementById("map-banner-text").textContent = msg;
    document.getElementById("map-banner").classList.remove("is-hidden");
  }
  function hideBanner() { document.getElementById("map-banner").classList.add("is-hidden"); }

  async function loadAllData() {
    const urls = [
      ["grid", "./data/nanchang-grid-300m.geojson"],
      ["core", "./data/nanchang-core-boundary.geojson"],
      ["transectLine", "./data/transect-line.geojson"],
      ["transectPts", "./data/transect-profile.json"],
      ["summary", "./data/analytics-summary.json"]
    ];
    try {
      const resList = await Promise.all(
        urls.map(async ([k, u]) => {
          const r = await fetch(u);
          if (!r.ok) throw new Error(`HTTP ${r.status}: ${u}`);
          return [k, await r.json()];
        })
      );
      resList.forEach(([k, v]) => { state.data[k] = v; });
      return true;
    } catch (_) {
      showBanner("无法通过 fetch() 读取 ./data/ 论文数据，请双击 一键预览.bat 或部署至 GitHub Pages 打开。");
      return false;
    }
  }

  function buildSdeGeoJSON() {
    const pts = (state.data.summary && state.data.summary.sdePeriods) || [];
    const features = [];
    if (pts.length >= 2) {
      features.push({
        type: "Feature",
        properties: { kind: "line" },
        geometry: { type: "LineString", coordinates: pts.map((p) => [p.lon, p.lat]) }
      });
    }
    pts.forEach((p) => {
      features.push({
        type: "Feature",
        properties: { kind: "point", year: String(p.year), suhii: p.suhii },
        geometry: { type: "Point", coordinates: [p.lon, p.lat] }
      });
    });
    return { type: "FeatureCollection", features };
  }

  function addThematicLayers() {
    if (!map || !state.data.grid) return;
    const { field, scheme } = activeFieldAndScheme();
    const colorExpr = buildColorExpr(field, scheme.stops);

    map.addSource("nc-grid", { type: "geojson", data: state.data.grid });
    map.addLayer({
      id: "nc-grid-fill",
      type: "fill",
      source: "nc-grid",
      layout: { visibility: state.is3D ? "none" : "visible" },
      paint: { "fill-color": colorExpr, "fill-opacity": state.opacity, "fill-outline-color": "rgba(255,255,255,0.08)" }
    });
    map.addLayer({
      id: "nc-grid-3d",
      type: "fill-extrusion",
      source: "nc-grid",
      layout: { visibility: state.is3D ? "visible" : "none" },
      paint: {
        "fill-extrusion-color": colorExpr,
        "fill-extrusion-height": ["*", ["coalesce", ["get", "mbh"], 0], 18],
        "fill-extrusion-base": 0,
        "fill-extrusion-opacity": Math.min(0.92, state.opacity + 0.08)
      }
    });
    map.addLayer({
      id: "nc-grid-selected",
      type: "line",
      source: "nc-grid",
      filter: ["==", ["get", "id"], state.selectedGridId || ""],
      paint: { "line-color": "#102C27", "line-width": 2.8 }
    });

    map.addSource("nc-core", { type: "geojson", data: state.data.core });
    map.addLayer({
      id: "nc-core-line",
      type: "line",
      source: "nc-core",
      layout: { visibility: state.showCore ? "visible" : "none" },
      paint: { "line-color": "#173F35", "line-width": 1.6, "line-dasharray": [4, 2] }
    });

    map.addSource("nc-transect", { type: "geojson", data: state.data.transectLine });
    map.addLayer({
      id: "nc-transect-casing",
      type: "line",
      source: "nc-transect",
      layout: { visibility: state.showTransect ? "visible" : "none" },
      paint: { "line-color": "#F5F2EA", "line-width": 5 }
    });
    map.addLayer({
      id: "nc-transect-line",
      type: "line",
      source: "nc-transect",
      layout: { visibility: state.showTransect ? "visible" : "none" },
      paint: { "line-color": "#102C27", "line-width": 2.4 }
    });

    map.addSource("transect-cursor", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
    map.addLayer({
      id: "transect-cursor-dot",
      type: "circle",
      source: "transect-cursor",
      paint: { "circle-radius": 7.5, "circle-color": "#A83226", "circle-stroke-color": "#F5F2EA", "circle-stroke-width": 2.5 }
    });

    map.addSource("nc-sde", { type: "geojson", data: buildSdeGeoJSON() });
    map.addLayer({
      id: "nc-sde-line",
      type: "line",
      source: "nc-sde",
      filter: ["==", ["get", "kind"], "line"],
      layout: { visibility: state.showSde ? "visible" : "none" },
      paint: { "line-color": "#C8A24B", "line-width": 2.4, "line-dasharray": [3, 2] }
    });
    map.addLayer({
      id: "nc-sde-pts",
      type: "circle",
      source: "nc-sde",
      filter: ["==", ["get", "kind"], "point"],
      layout: { visibility: state.showSde ? "visible" : "none" },
      paint: { "circle-radius": 4.8, "circle-color": "#C8A24B", "circle-stroke-color": "#102C27", "circle-stroke-width": 1.4 }
    });
    map.addLayer({
      id: "nc-sde-labels",
      type: "symbol",
      source: "nc-sde",
      filter: ["==", ["get", "kind"], "point"],
      layout: {
        visibility: state.showSde ? "visible" : "none",
        "text-field": ["get", "year"],
        "text-font": ["Noto Sans Regular"],
        "text-size": 10.5,
        "text-offset": [0, -1.25]
      },
      paint: { "text-color": "#102C27", "text-halo-color": "#F5F2EA", "text-halo-width": 1.6 }
    });

    updateMapColorsAndLegend();
  }

  function updateMapColorsAndLegend() {
    const { field, scheme, badge, kpi, title } = activeFieldAndScheme();
    const colorExpr = buildColorExpr(field, scheme.stops);

    if (map && map.getLayer("nc-grid-fill")) {
      map.setPaintProperty("nc-grid-fill", "fill-color", colorExpr);
      map.setPaintProperty("nc-grid-fill", "fill-opacity", state.opacity);
    }
    if (map && map.getLayer("nc-grid-3d")) {
      map.setPaintProperty("nc-grid-3d", "fill-extrusion-color", colorExpr);
      map.setPaintProperty("nc-grid-3d", "fill-extrusion-opacity", Math.min(0.92, state.opacity + 0.08));
    }

    document.getElementById("active-layer-badge").textContent = badge;
    document.getElementById("float-kpi-val").textContent = kpi;
    document.getElementById("legend-title").textContent = title;
    document.getElementById("legend-ramp").style.background = `linear-gradient(90deg, ${scheme.stops.map((s) => s[1]).join(", ")})`;
    document.getElementById("legend-labels").innerHTML = scheme.labels.map((l) => `<span>${l}</span>`).join("");

    renderDynamicChart();
  }

  // 右侧联动科研图表
  function renderDynamicChart() {
    const wrap = document.getElementById("dynamic-chart");
    const titleEl = document.getElementById("chart-title");
    const subEl = document.getElementById("chart-sub");
    const sum = state.data.summary;
    if (!wrap || !sum) return;

    if (state.topic === "suhii") {
      titleEl.textContent = "热岛强度 25 年演变趋势";
      subEl.textContent = "MODIS 26YR + LANDSAT 6P";
      const modis = sum.modis26yr;
      const landsat = sum.sdePeriods;
      const W = 286, H = 138, padL = 28, padR = 10, padT = 16, padB = 22;
      const xScale = (yr) => padL + ((yr - 2000) / 25) * (W - padL - padR);
      const yScale = (v) => padT + (1 - v / 2.5) * (H - padT - padB);
      const mPath = modis.map((d, i) => `${i === 0 ? "M" : "L"}${xScale(d.year).toFixed(1)},${yScale(d.suhii).toFixed(1)}`).join(" ");
      const lPath = landsat.map((d, i) => `${i === 0 ? "M" : "L"}${xScale(d.year).toFixed(1)},${yScale(d.suhii).toFixed(1)}`).join(" ");
      const curYr = YEARS[state.yearIdx].year;

      let svg = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="2000至2025年SUHII演变折线图">`;
      [0, 1, 2].forEach((tick) => {
        const y = yScale(tick);
        svg += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#DFD8CA" stroke-dasharray="3,2"/>`;
        svg += `<text x="${padL - 4}" y="${y + 3}" text-anchor="end" font-size="9" fill="#7A847F">${tick}℃</text>`;
      });
      [2000, 2005, 2010, 2015, 2020, 2025].forEach((yr) => {
        svg += `<text x="${xScale(yr)}" y="${H - 5}" text-anchor="middle" font-size="9" fill="#7A847F">${yr}</text>`;
      });
      svg += `<path d="${mPath}" fill="none" stroke="#78906F" stroke-width="1.6"/>`;
      svg += `<path d="${lPath}" fill="none" stroke="#173F35" stroke-width="2.2"/>`;
      landsat.forEach((d, idx) => {
        const cx = xScale(d.year), cy = yScale(d.suhii);
        const isOn = state.suhiiMetric === "year" && d.year === curYr;
        svg += `<circle class="yr-dot" data-idx="${idx}" cx="${cx}" cy="${cy}" r="${isOn ? 5 : 3.5}" fill="${isOn ? "#A83226" : "#FCFBF7"}" stroke="${isOn ? "#A83226" : "#173F35"}" stroke-width="2" style="cursor:pointer"><title>${d.year}年 Landsat SUHII: +${d.suhii}℃</title></circle>`;
      });
      svg += `<circle cx="${padL + 6}" cy="9" r="3" fill="#173F35"/><text x="${padL + 12}" y="12" font-size="9" fill="#252525">Landsat 6期(点击切年份)</text>`;
      svg += `<line x1="${padL + 132}" y1="9" x2="${padL + 144}" y2="9" stroke="#78906F" stroke-width="2"/><text x="${padL + 148}" y="12" font-size="9" fill="#545E5A">MODIS 26年</text>`;
      svg += "</svg>";
      wrap.innerHTML = svg;
      wrap.querySelectorAll(".yr-dot").forEach((c) => {
        c.addEventListener("click", () => { state.suhiiMetric = "year"; setYearIndex(Number(c.dataset.idx)); });
      });
    } else if (state.topic === "daynight") {
      titleEl.textContent = "昼夜热岛 Spatial-CV 对比";
      subEl.textContent = "5-FOLD SPATIAL CROSS-VALIDATION";
      wrap.innerHTML = `
        <table class="th-table">
          <thead><tr><th>因变量</th><th>R²</th><th>RMSE</th><th>主导机制</th></tr></thead>
          <tbody>
            <tr><td>白天 Landsat</td><td><strong>0.800</strong></td><td>1.63℃</td><td>BCR 建筑密度与乔木</td></tr>
            <tr><td>夜间 ECOSTRESS</td><td><strong>0.400</strong></td><td>0.74℃</td><td>水体热容与 SVF 辐射</td></tr>
            <tr><td>改良温湿 MTHI</td><td><strong>0.841</strong></td><td>0.076</td><td>水热耦合综合表征</td></tr>
          </tbody>
        </table>
      `;
    } else if (state.topic === "shap") {
      titleEl.textContent = "南昌本地 3D 形态临界阈值";
      subEl.textContent = "GEOSHAPLEY ZERO-CROSSING";
      const rows = sum.thresholds.map((t) =>
        `<tr><td>${t.label}</td><td><strong>${t.dir}${t.threshold}${t.unit}</strong></td><td>${t.dayRange}</td></tr>`
      ).join("");
      wrap.innerHTML = `
        <table class="th-table">
          <thead><tr><th>形态因子</th><th>临界阈值</th><th>白天 SHAP</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      `;
    } else {
      titleEl.textContent = "S1–S4 情景老年热暴露对比";
      subEl.textContent = "ELDERLY ΔPWHE (≥65 YRS)";
      const scens = sum.scenarios.filter((s) => !s.name.startsWith("S1"));
      const maxAbs = 0.42;
      let svg = `<svg viewBox="0 0 286 122" width="100%" height="122" role="img" aria-label="S2至S4情景老年热暴露变化柱状图">`;
      const zeroX = 204;
      svg += `<line x1="${zeroX}" y1="6" x2="${zeroX}" y2="108" stroke="#C8C0B0" stroke-width="1"/>`;
      scens.forEach((s, i) => {
        const y = 10 + i * 25;
        const val = s.dPWHE_65p;
        const w = Math.round((Math.abs(val) / maxAbs) * 86);
        const x = val < 0 ? zeroX - w : zeroX;
        const col = s.name.startsWith("S4") ? "#173F35" : val < 0 ? "#78906F" : "#C8A24B";
        svg += `<text x="2" y="${y + 11}" font-size="10" fill="#252525" font-weight="${s.name.startsWith("S4") ? "700" : "500"}">${s.name}</text>`;
        svg += `<rect x="${x}" y="${y}" width="${Math.max(3, w)}" height="13" rx="6.5" fill="${col}"/>`;
        const textX = val > 0 ? zeroX + Math.max(3, w) + 5 : zeroX + 5;
        svg += `<text x="${textX}" y="${y + 10.5}" font-size="10" font-weight="700" fill="${col}">${val > 0 ? "+" : ""}${val.toFixed(3)}℃</text>`;
      });
      svg += `<text x="2" y="119" font-size="9" fill="#545E5A">★ S4 精准靶向使老年暴露降 -0.384℃，基尼系数降至 0.1059</text>`;
      svg += "</svg>";
      wrap.innerHTML = svg;
    }
  }

  // 右侧蓝绿斑块降温效能排行
  function renderCoolingRank() {
    const ul = document.getElementById("cooling-rank");
    const patches = (state.data.summary && state.data.summary.topCoolingPatches) || [];
    if (!ul || !patches.length) return;
    ul.innerHTML = patches.slice(0, 6).map((p, idx) => `
      <li class="rank-item">
        <div class="rank-left">
          <span class="rank-no">0${idx + 1}</span>
          <div style="min-width:0">
            <div class="rank-name" title="${p.name}">${p.name}</div>
            <span class="rank-meta">${p.cat} · 面积 ${p.areaHa} ha · 辐射 ${p.lmax}m</span>
          </div>
        </div>
        <span class="rank-val">-${p.dt}℃</span>
      </li>
    `).join("");
  }

  // 底部跨赣江 23.4 km 交互剖面
  function renderTransectChart() {
    const wrap = document.getElementById("transect-chart");
    const pts = state.data.transectPts;
    if (!wrap || !pts || !pts.length) return;

    const W = 720, H = 80, padL = 32, padR = 12, padT = 8, padB = 16;
    const maxX = pts[pts.length - 1].x || 23.4;
    const xS = (x) => padL + (x / maxX) * (W - padL - padR);
    const yDay = (v) => padT + (1 - (v - 32) / 17) * (H - padT - padB);
    const yNight = (v) => padT + (1 - (v - 24) / 7) * (H - padT - padB);

    const dayPath = pts.map((p, i) => `${i === 0 ? "M" : "L"}${xS(p.x).toFixed(1)},${yDay(p.ld).toFixed(1)}`).join(" ");
    const nightPath = pts.map((p, i) => `${i === 0 ? "M" : "L"}${xS(p.x).toFixed(1)},${yNight(p.ln).toFixed(1)}`).join(" ");
    const riverX1 = xS(11.8), riverX2 = xS(13.4);

    let svg = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" preserveAspectRatio="none">`;
    svg += `<rect x="${riverX1}" y="${padT}" width="${riverX2 - riverX1}" height="${H - padT - padB}" fill="rgba(23,63,53,0.12)"/>`;
    svg += `<text x="${(riverX1 + riverX2) / 2}" y="${padT + 9}" text-anchor="middle" font-size="8.5" fill="#173F35" font-weight="700">赣江冷廊</text>`;
    svg += `<text x="${padL + 6}" y="${padT + 9}" font-size="8.5" fill="#7A847F">← 西岸红谷滩</text>`;
    svg += `<text x="${W - padR - 6}" y="${padT + 9}" text-anchor="end" font-size="8.5" fill="#7A847F">东岸老城区 →</text>`;
    svg += `<path d="${dayPath}" fill="none" stroke="#A83226" stroke-width="2"/>`;
    svg += `<path d="${nightPath}" fill="none" stroke="#173F35" stroke-width="1.8" stroke-dasharray="4,2"/>`;
    pts.forEach((p, idx) => {
      svg += `<circle class="tr-hit" data-idx="${idx}" cx="${xS(p.x)}" cy="${yDay(p.ld)}" r="7" fill="transparent" style="cursor:pointer"/>`;
    });
    svg += `<text x="${padL - 4}" y="${padT + 6}" text-anchor="end" font-size="8.5" fill="#A83226">48℃</text>`;
    svg += `<text x="${padL - 4}" y="${H - padB}" text-anchor="end" font-size="8.5" fill="#A83226">32℃</text>`;
    svg += `<text x="${padL}" y="${H - 3}" font-size="8.5" fill="#7A847F">0 km</text>`;
    svg += `<text x="${xS(12)}" y="${H - 3}" text-anchor="middle" font-size="8.5" fill="#173F35">12 km</text>`;
    svg += `<text x="${W - padR}" y="${H - 3}" text-anchor="end" font-size="8.5" fill="#7A847F">${maxX} km (红实=白天LST · 墨绿虚=夜间LST)</text>`;
    svg += "</svg>";

    wrap.innerHTML = svg;
    const readout = document.getElementById("transect-readout");
    const highlightPoint = (idx, fly) => {
      const p = pts[idx];
      if (!p) return;
      readout.innerHTML = `<strong>${p.x} km</strong> · ${p.lcz} · 白天 <strong>${p.ld}℃</strong> / 夜间 <strong>${p.ln}℃</strong> · ≥65岁 ${p.p65}人/ha`;
      if (map && map.getSource("transect-cursor")) {
        map.getSource("transect-cursor").setData({
          type: "FeatureCollection",
          features: [{ type: "Feature", geometry: { type: "Point", coordinates: [p.lon, p.lat] }, properties: {} }]
        });
      }
      if (fly && map) map.easeTo({ center: [p.lon, p.lat], zoom: Math.max(map.getZoom(), 12.2), duration: 500 });
    };

    wrap.querySelectorAll(".tr-hit").forEach((el) => {
      el.addEventListener("mouseenter", () => highlightPoint(Number(el.dataset.idx), false));
      el.addEventListener("click", () => highlightPoint(Number(el.dataset.idx), true));
    });
  }

  // 点击 300m 格网在右侧洞察栏展示诊断卡片
  function openCellCard(props) {
    state.selectedGridId = props.id;
    if (map && map.getLayer("nc-grid-selected")) {
      map.setFilter("nc-grid-selected", ["==", ["get", "id"], props.id]);
    }

    // 若右侧抽屉收起则自动展开
    const rd = document.getElementById("right-drawer");
    if (window.innerWidth <= 960) {
      rd.classList.add("is-mobile-open");
      document.getElementById("left-rail").classList.remove("is-mobile-open");
    } else if (rd.classList.contains("is-collapsed")) {
      rd.classList.remove("is-collapsed");
      document.getElementById("btn-expand-right").classList.add("is-hidden");
      setTimeout(() => map && map.resize(), 240);
    }

    document.getElementById("c-kicker").textContent = `${props.dist} · 300m 格网 #${props.id}`;
    document.getElementById("c-title").textContent = `LCZ 演变：${props.lcz00} → ${props.lcz}`;

    const fmt = (v, unit = "") => (v === null || v === undefined ? "—" : `${v}${unit}`);
    document.getElementById("c-metrics").innerHTML = `
      <div class="cm-item"><span>2025 SUHII / 25年变化</span><strong>${fmt(props.s25, "℃")} (${props.ds > 0 ? "+" : ""}${fmt(props.ds, "℃")})</strong></div>
      <div class="cm-item"><span>白天 / 夜间 LST</span><strong>${fmt(props.ld, "℃")} / ${fmt(props.ln, "℃")}</strong></div>
      <div class="cm-item"><span>总人口 / ≥65岁老年</span><strong>${fmt(props.pop, "人")} / ${fmt(props.p65, "人")}</strong></div>
      <div class="cm-item"><span>IPCC 热风险 / 等级</span><strong>${fmt(props.risk)} (${props.rlvl})</strong></div>
    `;

    const bcrOver = props.bcr !== null && props.bcr > 0.135;
    const svfOver = props.svf !== null && props.svf < 0.930;
    const treeOver = props.tree !== null && props.tree < 45.6;
    document.getElementById("c-thresholds").innerHTML = `
      <div class="ct-row"><span>建筑密度 BCR（拐点 0.135）</span><span>${fmt(props.bcr)} <i class="${bcrOver ? "badge-over" : "badge-ok"}">${bcrOver ? "超阈值" : "达标"}</i></span></div>
      <div class="ct-row"><span>天空开阔度 SVF（拐点 0.930）</span><span>${fmt(props.svf)} <i class="${svfOver ? "badge-over" : "badge-ok"}">${svfOver ? "偏低" : "开阔"}</i></span></div>
      <div class="ct-row"><span>高大乔木覆盖（拐点 45.6%）</span><span>${fmt(props.tree, "%")} <i class="${treeOver ? "badge-over" : "badge-ok"}">${treeOver ? "不足" : "充分"}</i></span></div>
      <div class="ct-row"><span>平均高度 mBH / 绿地率</span><span>${fmt(props.mbh, " m")} / ${fmt(props.grn, "%")}</span></div>
    `;
    document.getElementById("c-shap").innerHTML = `
      <strong>GeoShapley 边际归因：</strong>
      BCR ${fmt(props.bd, "℃")} · 乔木 ${fmt(props.td, "℃")} · 白天空间 ${fmt(props.gd, "℃")} · 夜间空间 ${fmt(props.gn, "℃")}
    `;

    const card = document.getElementById("cell-card");
    card.classList.remove("is-hidden");
    card.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function closeCellCard() {
    state.selectedGridId = null;
    document.getElementById("cell-card").classList.add("is-hidden");
    if (map && map.getLayer("nc-grid-selected")) map.setFilter("nc-grid-selected", ["==", ["get", "id"], ""]);
  }

  function setTopic(topic, subOpt) {
    state.topic = topic;
    document.querySelectorAll("#topic-controls .nav-pill-item").forEach((b) => b.classList.toggle("is-active", b.dataset.topic === topic));
    ["suhii", "daynight", "shap", "equity"].forEach((t) => {
      document.getElementById(`sub-${t}`).classList.toggle("is-hidden", t !== topic);
    });
    const meta = TOPIC_META[topic];
    if (meta) {
      document.getElementById("rail-kicker").textContent = meta.kicker;
      document.getElementById("rail-title").textContent = meta.title;
    }

    if (topic === "suhii" && subOpt && subOpt.metric) {
      state.suhiiMetric = subOpt.metric;
      document.querySelectorAll("#suhii-metric-group .seg-item").forEach((b) => b.classList.toggle("is-active", b.dataset.metric === state.suhiiMetric));
    }
    if (topic === "daynight" && subOpt && subOpt.subField) {
      state.dnField = subOpt.subField;
      document.querySelectorAll("#dn-group .seg-item").forEach((b) => b.classList.toggle("is-active", b.dataset.field === state.dnField));
    }
    if (topic === "shap" && subOpt && subOpt.subField) {
      state.shapField = subOpt.subField;
      document.querySelectorAll("#shap-group .step-btn").forEach((b) => b.classList.toggle("is-active", b.dataset.field === state.shapField));
    }
    if (topic === "equity" && subOpt && subOpt.subField) {
      state.eqField = subOpt.subField;
      document.querySelectorAll("#eq-group .seg-item").forEach((b) => b.classList.toggle("is-active", b.dataset.field === state.eqField));
    }

    updateMapColorsAndLegend();
  }

  function setYearIndex(idx) {
    state.yearIdx = idx;
    document.getElementById("year-slider").value = String(idx);
    document.querySelectorAll("#year-ticks button").forEach((b) => b.classList.toggle("is-on", Number(b.dataset.idx) === idx));
    document.querySelectorAll("#suhii-metric-group .seg-item").forEach((b) => b.classList.toggle("is-active", b.dataset.metric === state.suhiiMetric));
    updateMapColorsAndLegend();
  }

  function toggle3D(forceVal) {
    state.is3D = typeof forceVal === "boolean" ? forceVal : !state.is3D;
    const btn = document.getElementById("btn-3d-toggle");
    btn.classList.toggle("is-active", state.is3D);
    btn.textContent = state.is3D ? "2D 平面" : "3D 形态";
    if (map && map.getLayer("nc-grid-fill") && map.getLayer("nc-grid-3d")) {
      map.setLayoutProperty("nc-grid-fill", "visibility", state.is3D ? "none" : "visible");
      map.setLayoutProperty("nc-grid-3d", "visibility", state.is3D ? "visible" : "none");
      map.easeTo({ pitch: state.is3D ? 48 : 0, duration: 550 });
    }
  }

  function switchBasemap(bmId, forceReload = false) {
    state.basemap = bmId;
    state.tileErrorCount = 0;
    document.querySelectorAll(".bm-btn").forEach((b) => b.classList.toggle("is-active", b.dataset.bm === bmId));
    document.getElementById("status-credit").textContent = bmId === "minimal"
      ? "底图：无底图科研模式（离线可用）· EPSG:4326 · 300m 规则格网"
      : "底图：天地图（CGCS2000）· 审图号 GS(2024)0650号 · 300m 规则格网";
    if (bmId !== "minimal") hideBanner();

    if (forceReload) {
      map.once("style.load", addThematicLayers);
      map.setStyle(buildBaseStyle(bmId), { diff: false });
      return;
    }

    const groups = {
      "tdt-vec": ["tdt-vec-b-l", "tdt-vec-a-l"],
      "tdt-img": ["tdt-img-b-l", "tdt-img-a-l"],
      "tdt-ter": ["tdt-ter-b-l", "tdt-ter-a-l"]
    };
    Object.entries(groups).forEach(([id, layerIds]) => {
      const v = id === bmId ? "visible" : "none";
      layerIds.forEach((lid) => { if (map.getLayer(lid)) map.setLayoutProperty(lid, "visibility", v); });
    });
    if (map.getLayer("bg-base")) {
      map.setPaintProperty("bg-base", "background-color", bmId === "tdt-img" ? "#0E1C19" : "#EAE6DC");
    }
  }

  // 一键导出论文核心指标汇总 CSV
  function exportSummaryCSV() {
    const sum = state.data.summary;
    if (!sum) return;
    const lines = [
      "模块,指标/名称,数值1,数值2,说明",
      ...sum.sdePeriods.map((p) => `时空演变,${p.year}年SUHII,+${p.suhii}℃,基准${p.baseTemp}℃,Landsat主城均值`),
      ...sum.scenarios.map((s) => `情景模拟,${s.name},ΔLST ${s.dLST_Day}℃,老年ΔPWHE ${s.dPWHE_65p}℃,Gini ${s.giniExcess35}`),
      ...sum.topCoolingPatches.map((p) => `蓝绿冷岛,${p.name},-${p.dt}℃,${p.areaHa}ha,${p.cat} 辐射${p.lmax}m`)
    ];
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "nanchang-thermal-atlas-summary.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function bindMapInteractions() {
    map.on("mousemove", (e) => {
      document.getElementById("status-coords").textContent = `${e.lngLat.lat.toFixed(4)}°N, ${e.lngLat.lng.toFixed(4)}°E · EPSG:4326`;
      const layer = state.is3D ? "nc-grid-3d" : "nc-grid-fill";
      if (!map.getLayer(layer)) return;
      const feats = map.queryRenderedFeatures(e.point, { layers: [layer] });
      map.getCanvas().style.cursor = feats.length ? "pointer" : "";
    });

    map.on("zoom", () => { document.getElementById("status-zoom").textContent = `z ${map.getZoom().toFixed(1)}`; });

    map.on("click", (e) => {
      const layer = state.is3D ? "nc-grid-3d" : "nc-grid-fill";
      if (!map.getLayer(layer)) return;
      const feats = map.queryRenderedFeatures(e.point, { layers: [layer] });
      if (feats.length) openCellCard(feats[0].properties);
    });

    map.on("error", (e) => {
      if (e && e.sourceId && e.sourceId.startsWith("tdt-")) {
        state.tileErrorCount += 1;
        if (state.tileErrorCount >= 10 && state.basemap !== "minimal") {
          state.tileErrorCount = 0;
          switchBasemap("minimal");
          showBanner("天地图在线瓦片受限，已自动降级为「无底图科研模式」。您可点击左上角配置自定义 Key。");
        }
      }
    });
  }

  function bindUIEvents() {
    document.querySelectorAll(".bm-btn").forEach((b) => {
      b.addEventListener("click", () => { if (b.dataset.bm !== state.basemap) switchBasemap(b.dataset.bm); });
    });

    document.getElementById("btn-3d-toggle").addEventListener("click", () => toggle3D());
    document.querySelectorAll("#topic-controls .nav-pill-item").forEach((b) => {
      b.addEventListener("click", () => setTopic(b.dataset.topic));
    });

    document.getElementById("year-slider").addEventListener("input", (e) => { state.suhiiMetric = "year"; setYearIndex(Number(e.target.value)); });
    document.querySelectorAll("#year-ticks button").forEach((b) => {
      b.addEventListener("click", () => { state.suhiiMetric = "year"; setYearIndex(Number(b.dataset.idx)); });
    });

    const playBtn = document.getElementById("btn-play-years");
    playBtn.addEventListener("click", () => {
      if (state.playing) {
        clearInterval(state.playTimer);
        state.playing = false;
        playBtn.classList.remove("is-playing");
        playBtn.textContent = "▶ 播放";
      } else {
        state.suhiiMetric = "year";
        state.playing = true;
        playBtn.classList.add("is-playing");
        playBtn.textContent = "⏸ 暂停";
        state.playTimer = setInterval(() => setYearIndex((state.yearIdx + 1) % YEARS.length), 1200);
      }
    });

    document.querySelectorAll("#suhii-metric-group .seg-item").forEach((b) => {
      b.addEventListener("click", () => {
        state.suhiiMetric = b.dataset.metric;
        document.querySelectorAll("#suhii-metric-group .seg-item").forEach((x) => x.classList.toggle("is-active", x === b));
        updateMapColorsAndLegend();
      });
    });
    document.querySelectorAll("#dn-group .seg-item").forEach((b) => {
      b.addEventListener("click", () => {
        state.dnField = b.dataset.field;
        document.querySelectorAll("#dn-group .seg-item").forEach((x) => x.classList.toggle("is-active", x === b));
        updateMapColorsAndLegend();
      });
    });
    document.querySelectorAll("#shap-group .step-btn").forEach((b) => {
      b.addEventListener("click", () => {
        state.shapField = b.dataset.field;
        document.querySelectorAll("#shap-group .step-btn").forEach((x) => x.classList.toggle("is-active", x === b));
        updateMapColorsAndLegend();
      });
    });
    document.querySelectorAll("#eq-group .seg-item").forEach((b) => {
      b.addEventListener("click", () => {
        state.eqField = b.dataset.field;
        document.querySelectorAll("#eq-group .seg-item").forEach((x) => x.classList.toggle("is-active", x === b));
        updateMapColorsAndLegend();
      });
    });

    // 4 站空间故事导览
    const capEl = document.getElementById("story-caption");
    document.querySelectorAll("#story-controls .story-row").forEach((b) => {
      b.addEventListener("click", () => {
        const stop = STORY_STOPS[b.dataset.stop];
        if (!stop) return;
        document.querySelectorAll("#story-controls .story-row").forEach((x) => x.classList.toggle("is-active", x === b));
        setTopic(stop.topic, stop);
        if (stop.pitch > 30 && !state.is3D) toggle3D(true);
        if (stop.pitch === 0 && state.is3D) toggle3D(false);
        map.flyTo({ center: stop.center, zoom: stop.zoom, pitch: stop.pitch, bearing: stop.bearing, duration: 850 });
        if (stop.caption) {
          capEl.textContent = stop.caption;
          capEl.classList.remove("is-hidden");
        } else {
          capEl.classList.add("is-hidden");
        }
        if (window.innerWidth <= 960) document.getElementById("left-rail").classList.remove("is-mobile-open");
      });
    });

    // 叠加要素与透明度
    const vis = (ids, on) => ids.forEach((id) => { if (map && map.getLayer(id)) map.setLayoutProperty(id, "visibility", on ? "visible" : "none"); });
    document.getElementById("chk-transect").addEventListener("change", (e) => {
      state.showTransect = e.target.checked;
      vis(["nc-transect-casing", "nc-transect-line"], state.showTransect);
    });
    document.getElementById("chk-sde").addEventListener("change", (e) => {
      state.showSde = e.target.checked;
      vis(["nc-sde-line", "nc-sde-pts", "nc-sde-labels"], state.showSde);
    });
    document.getElementById("chk-core").addEventListener("change", (e) => {
      state.showCore = e.target.checked;
      vis(["nc-core-line"], state.showCore);
    });
    document.getElementById("opacity-slider").addEventListener("input", (e) => {
      state.opacity = Number(e.target.value);
      document.getElementById("opacity-val").textContent = `${Math.round(state.opacity * 100)}%`;
      updateMapColorsAndLegend();
    });

    // 左右三栏折叠（桌面端 + 移动端）
    const leftRail = document.getElementById("left-rail");
    const rightDrawer = document.getElementById("right-drawer");
    const expLeft = document.getElementById("btn-expand-left");
    const expRight = document.getElementById("btn-expand-right");

    document.getElementById("btn-toggle-left").addEventListener("click", () => {
      if (window.innerWidth <= 960) {
        leftRail.classList.remove("is-mobile-open");
      } else {
        leftRail.classList.add("is-collapsed");
        expLeft.classList.remove("is-hidden");
        setTimeout(() => map && map.resize(), 240);
      }
    });
    expLeft.addEventListener("click", () => {
      leftRail.classList.remove("is-collapsed");
      expLeft.classList.add("is-hidden");
      setTimeout(() => map && map.resize(), 240);
    });

    document.getElementById("btn-toggle-right").addEventListener("click", () => {
      if (window.innerWidth <= 960) {
        rightDrawer.classList.remove("is-mobile-open");
      } else {
        rightDrawer.classList.add("is-collapsed");
        expRight.classList.remove("is-hidden");
        setTimeout(() => map && map.resize(), 240);
      }
    });
    expRight.addEventListener("click", () => {
      rightDrawer.classList.remove("is-collapsed");
      expRight.classList.add("is-hidden");
      setTimeout(() => map && map.resize(), 240);
    });

    document.getElementById("btn-mobile-left").addEventListener("click", () => {
      const open = leftRail.classList.toggle("is-mobile-open");
      if (open) rightDrawer.classList.remove("is-mobile-open");
    });
    document.getElementById("btn-mobile-right").addEventListener("click", () => {
      const open = rightDrawer.classList.toggle("is-mobile-open");
      if (open) leftRail.classList.remove("is-mobile-open");
    });

    // 底部剖面折叠
    const dock = document.getElementById("transect-dock");
    const leg = document.getElementById("legend-box");
    const trBtn = document.getElementById("btn-transect-toggle");
    trBtn.addEventListener("click", () => {
      const col = dock.classList.toggle("is-collapsed");
      leg.classList.toggle("is-low", col);
      trBtn.textContent = col ? "展开 ▸" : "收起 ▾";
      trBtn.setAttribute("aria-expanded", String(!col));
    });
    if (window.innerWidth <= 960) {
      dock.classList.add("is-collapsed");
      leg.classList.add("is-low");
      trBtn.textContent = "展开 ▸";
      trBtn.setAttribute("aria-expanded", "false");
    }

    // 复位、导出 CSV、弹窗
    document.getElementById("btn-reset-view").addEventListener("click", () => {
      closeCellCard();
      capEl.classList.add("is-hidden");
      document.querySelectorAll("#story-controls .story-row").forEach((x) => x.classList.toggle("is-active", x.dataset.stop === "overview"));
      map.flyTo({ center: INITIAL_CENTER, zoom: INITIAL_ZOOM, pitch: state.is3D ? 48 : 0, bearing: 0, duration: 650 });
    });
    document.getElementById("btn-close-cell").addEventListener("click", closeCellCard);
    document.getElementById("btn-banner-close").addEventListener("click", hideBanner);
    document.getElementById("btn-export-csv").addEventListener("click", exportSummaryCSV);

    const notesModal = document.getElementById("notes-modal");
    document.getElementById("btn-notes").addEventListener("click", () => notesModal.classList.remove("is-hidden"));
    document.getElementById("btn-close-notes").addEventListener("click", () => notesModal.classList.add("is-hidden"));
    notesModal.addEventListener("click", (e) => { if (e.target === notesModal) notesModal.classList.add("is-hidden"); });

    const keyModal = document.getElementById("key-modal");
    const keyInput = document.getElementById("input-tdt-key");
    document.getElementById("btn-tdt-key").addEventListener("click", () => {
      keyInput.value = localStorage.getItem("ucasmap.tdt.key") || "";
      keyModal.classList.remove("is-hidden");
    });
    document.getElementById("btn-close-key").addEventListener("click", () => keyModal.classList.add("is-hidden"));
    document.getElementById("btn-save-key").addEventListener("click", () => {
      const val = keyInput.value.trim();
      try { if (val) localStorage.setItem("ucasmap.tdt.key", val); else localStorage.removeItem("ucasmap.tdt.key"); } catch (_) {}
      keyModal.classList.add("is-hidden");
      switchBasemap(state.basemap === "minimal" ? "tdt-vec" : state.basemap, true);
    });
  }

  async function init() {
    bindUIEvents();
    map = new maplibregl.Map({
      container: "map",
      style: buildBaseStyle(state.basemap),
      center: INITIAL_CENTER,
      zoom: INITIAL_ZOOM,
      minZoom: 9.2,
      maxZoom: 16,
      attributionControl: false
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), "top-right");
    map.addControl(new maplibregl.ScaleControl({ maxWidth: 100, unit: "metric" }), "bottom-right");
    bindMapInteractions();

    const ok = await loadAllData();
    if (!ok) return;

    renderCoolingRank();
    renderTransectChart();
    if (map.isStyleLoaded()) {
      addThematicLayers();
    } else {
      map.once("load", addThematicLayers);
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
